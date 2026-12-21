/* skip empty slots (null/false) so they never show up as the text "null" */
(() => { const rc = Element.prototype.replaceChildren; Element.prototype.replaceChildren = function (...k) { return rc.apply(this, k.filter(x => x != null && x !== false)); }; })();

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const SVGNS = 'http://www.w3.org/2000/svg';
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  setProps(e, props); append(e, kids); return e;
}
function s(tag, props, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  setProps(e, props); append(e, kids); return e;
}
function setProps(e, props) {
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.setAttribute('class', v);
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
}
function append(e, kids) { for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k))); }
function lines(text) { const f = document.createDocumentFragment(); String(text).split('\n').forEach((l, i) => { if (i) f.append(h('br')); f.append(l); }); return f; }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ================= storage (per-viewer convenience) ================= */
const KEY = 'it4u-ledger-lab-v1';
let S = { fc: {}, drills: {}, mcqBestPct: null, spotBest10: null, trained: 0, streak: 0, bestStreak: 0, caseShown: {}, theme: 'system', done: {}, pct: 0, weak: {} };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= shell: one Night/Day choice for the whole site, tabs dock, last course ================= */
// the old dark/light choice carries over once (S.theme stays saved)
const shell = RH.shell({ course: 'fa', color: '#0f9d6b', legacyTheme: S.theme, hero: '#hero' });

/* ================= router ================= */
const VIEWS = {};
/* the timer pill of the other courses' exams: bottom left where Ask AI sits (it is hidden meanwhile); H:MM:SS on a PC, the minutes
   left inside a ring that empties on a phone. set(msLeft) draws it; it turns red under five minutes. */
function rhTimer(totalMs) {
  const NS = 'http://www.w3.org/2000/svg', LEN = 2 * Math.PI * 21;
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const icon = mk('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  icon.append(mk('circle', { cx: 12, cy: 13, r: 8 }), mk('path', { d: 'M12 9v4l2.5 2M9.5 2.5h5' }));
  const hm = h('span', { class: 'hm' }), sec = h('span', { class: 'sec' }), mn = h('span', { class: 'mn' });
  const ring = mk('circle', { cx: 24, cy: 24, r: 21, class: 'xt-fill' }); ring.style.strokeDasharray = String(LEN);
  const rsvg = mk('svg', { viewBox: '0 0 48 48', class: 'xt-ring', 'aria-hidden': 'true' });
  rsvg.append(mk('circle', { cx: 24, cy: 24, r: 21, class: 'xt-track' }), ring);
  const el = h('div', { class: 'exam-timer lg rh-timer', role: 'timer', 'aria-label': 'Time left' }, icon, h('b', null, hm, sec, mn), rsvg);
  const set = ms => {
    const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), t = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    hm.textContent = t.slice(0, 5); sec.textContent = t.slice(5); mn.textContent = String(Math.ceil(Math.max(0, ms) / 60000));
    ring.style.strokeDashoffset = String(LEN * (1 - Math.max(0, Math.min(1, ms / totalMs))));
    el.classList.toggle('low', ms < 300000);
  };
  return { el, set };
}
const EX_TYPES = ['spot', 'mcq', 'weak'];   // the exercises (weak = Spot the error on the kinds of case missed); the full cases are the Exam tab
let cleanup = [];
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  cleanup.forEach(f => f()); cleanup = []; keyHandler = null;
  let v = location.hash.slice(1); if (v === 'case' || v === 'full') v = 'exam';   // the full cases are the Exam tab
  if (EX_TYPES.includes(v)) { S.exType = v; v = 'exercises'; }   // Spot the error and the MCQ are the two kinds of exercise: one tab, the kind is in the address
  if (!VIEWS[v]) v = 'home'; window.scrollTo(0, 0);
  const app = $('#app'); app.replaceChildren();
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  shell.show(v, node);
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));
window.addEventListener('hashchange', render);
let keyHandler = null;
document.addEventListener('keydown', e => {
  if (!keyHandler) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  keyHandler(e);
});
function onKeys(fn) { keyHandler = fn; }

/* ================= RUNNER (drills, quiz, tests) ================= */
function runner(cfg) {
  // cfg: {title, qs, mode:'practice'|'exam', minutes, onFinish(correct,total,answers), onBack, retry, restart}
  // practice = right/wrong shown after each answer; exam = no feedback until the end.
  const root = h('div', { class: 'runner stack' });
  const qs = cfg.qs; const ans = new Array(qs.length).fill(null);
  const instant = cfg.mode === 'practice';
  let i = 0, timerId = null, left = (cfg.minutes || 0) * 60, finished = false, fresh = false;
  const timerEl = h('span', { class: 'timer' });
  function tick() { const m = Math.floor(left / 60), s = left % 60; timerEl.textContent = `${m}:${String(s).padStart(2, '0')}`; timerEl.classList.toggle('low', left <= 300); }
  if (cfg.minutes) { tick(); timerId = setInterval(() => { left--; tick(); if (left <= 0) finish(); }, 1000); cleanup.push(() => clearInterval(timerId)); }
  const isRight = k => ans[k] != null && ans[k] === qs[k].a;
  function track(answered) {
    if (qs.length > 60) return h('div', { class: 'bar' }, h('i', { style: `width:${pct(instant ? i : answered, qs.length)}%` }));
    return h('div', { class: 'track' }, qs.map((q, k) => {
      const st = ans[k] == null ? 'todo' : instant ? (isRight(k) ? 'ok' : 'no') : 'done';
      const name = `Question ${k + 1}` + (st === 'ok' ? ': right' : st === 'no' ? ': wrong' : st === 'done' ? ': answered' : '');
      const d = h(instant ? 'span' : 'button', { class: `dot ${st}${k === i ? ' cur' : ''}`, title: name, 'aria-label': name, type: instant ? null : 'button' });
      if (!instant) d.addEventListener('click', () => { i = k; draw(); });
      return d;
    }));
  }
  function draw() {
    const q = qs[i];
    const nOk = ans.filter((a, k) => a != null && a === qs[k].a).length;
    const answered = ans.filter(a => a != null).length;
    const head = h('div', { class: 'row' },
      h('span', { class: 'label grow', text: `${cfg.title} · ${i + 1} / ${qs.length}` }),
      instant ? h('span', { class: 'tally' }, h('span', { class: 'pill-ok', title: 'Right answers', text: `✓ ${nOk}` }), h('span', { class: 'pill-no', title: 'Wrong answers', text: `✗ ${answered - nOk}` })) : null,
      cfg.minutes ? timerEl : null,
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => { clearInterval(timerId); cfg.onBack(); } }, 'Quit'));
    const done = instant && ans[i] != null;
    const opts = h('div', { class: 'opts' }, q.opts.map((o, k) => {
      const b = h('button', { class: 'opt', type: 'button', onclick: () => choose(o) }, h('span', { class: 'k', text: String(k + 1) }), h('span', { class: 'grow' }, lines(o)));
      if (done) {
        b.disabled = true;
        if (o === q.a) { b.classList.add('right'); b.append(h('span', { class: 'tag-ok', text: ans[i] === o ? '✓ Your answer' : '✓ Right answer' })); if (fresh && ans[i] === o) b.classList.add('anim-pop'); }
        else if (o === ans[i]) { b.classList.add('wrong'); b.append(h('span', { class: 'tag-no', text: '✗ Your answer' })); if (fresh) b.classList.add('anim-shake'); }
        else b.classList.add('dim');
      }
      if (!instant && ans[i] === o) b.classList.add('picked');
      return b;
    }));
    let fb = null;
    if (done) {
      const ok = ans[i] === q.a;
      fb = h('div', { class: 'verdict ' + (ok ? 'ok' : 'no') + (fresh ? ' anim-pop' : ''), role: 'status' },
        h('span', { class: 'vicon', 'aria-hidden': 'true', text: ok ? '✓' : '✗' }),
        h('div', { class: 'vbody' },
          h('b', { class: 'vhead', text: ok ? 'Correct!' : 'Wrong answer' }),
          ok ? null : h('div', null, 'Right answer: ', h('b', null, lines(q.a))),
          q.ex ? h('div', { class: 'vex', text: q.ex }) : null));
    }
    fresh = false;
    const nav = h('div', { class: 'row' });
    if (!instant) {
      nav.append(h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => { i--; draw(); } }, 'Previous'),
        h('button', { class: 'btn', type: 'button', disabled: i === qs.length - 1, onclick: () => { i++; draw(); } }, 'Next'),
        h('span', { class: 'grow' }),
        h('button', { class: 'btn primary', type: 'button', onclick: finish }, `Finish (${answered}/${qs.length} answered)`));
    } else if (ans[i] != null) {
      nav.append(h('button', { class: 'btn primary', type: 'button', onclick: next }, i === qs.length - 1 ? 'See results' : 'Next question'));
    }
    root.replaceChildren(...[head, track(answered),
      q.label && !cfg.hideLabel ? h('div', { class: 'label', text: q.label }) : null,
      h('div', { class: 'qcard' + (done ? (ans[i] === q.a ? ' ok' : ' no') : '') }, q.visual ? q.visual() : null, h('div', { class: 'prompt' }, lines(q.prompt)), opts, fb), nav].filter(Boolean));
  }
  function choose(o) {
    if (finished) return;
    if (instant) { if (ans[i] != null) return; ans[i] = o; fresh = true; cfg.onAnswer && cfg.onAnswer(o === qs[i].a); draw(); }
    else { ans[i] = o; if (i < qs.length - 1) { i++; } draw(); }
  }
  function next() { if (i < qs.length - 1) { i++; draw(); const t = document.querySelector('.top'), y = root.getBoundingClientRect().top - ((t && t.offsetHeight) || 0) - 10; if (y < 0) window.scrollBy(0, y); } else finish(); }
  function finish() {
    if (finished) return; finished = true; clearInterval(timerId);
    const correct = ans.reduce((n, a, k) => n + (a === qs[k].a ? 1 : 0), 0);
    const skipped = ans.filter(a => a == null).length, wrongN = qs.length - correct - skipped;
    cfg.onFinish && cfg.onFinish(correct, qs.length, ans);
    const items = qs.map((q, k) => ({ q, a: ans[k], k, ok: ans[k] === q.a }));
    const wrong = items.filter(x => !x.ok);
    const byTopic = {};
    qs.forEach((q, k) => { const t = q.src || 'Other'; byTopic[t] = byTopic[t] || [0, 0]; byTopic[t][1]++; if (ans[k] === q.a) byTopic[t][0]++; });
    const weak = Object.entries(byTopic).filter(([, v]) => v[0] < v[1]).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 5);
    let filter = wrong.length ? 'wrong' : 'all';
    const list = h('div', { class: 'review' }), seg = h('div', { class: 'seg' });
    const stOf = x => x.ok ? 'ok' : x.a == null ? 'skip' : 'no';
    function card(x) {
      const st = stOf(x);
      return h('div', { class: 'rv2 ' + st, id: 'rv-' + x.k },
        h('div', { class: 'rvhead' }, h('span', { class: 'rvnum', text: `Q${x.k + 1}` }), h('span', { class: 'st st-' + st, text: st === 'ok' ? '✓ Right' : st === 'no' ? '✗ Wrong' : '– Not answered' })),
        h('div', { class: 'rvq' }, lines(x.q.prompt)),
        x.a != null ? h('div', { class: 'ansbox ' + (x.ok ? 'ok' : 'no') }, h('span', { class: 'ansk', text: x.ok ? '✓ Your answer' : '✗ Your answer' }), h('span', null, lines(x.a))) : null,
        x.ok ? null : h('div', { class: 'ansbox ok' }, h('span', { class: 'ansk', text: '✓ Correct answer' }), h('span', null, lines(x.q.a))),
        x.q.ex ? h('div', { class: 'rvex', text: x.q.ex }) : null);
    }
    function drawList() {
      const b = (key, label) => h('button', { class: 'segb' + (filter === key ? ' on' : ''), type: 'button', 'aria-pressed': String(filter === key), onclick: () => { filter = key; drawList(); } }, label);
      seg.replaceChildren(b('wrong', `Mistakes (${wrong.length})`), b('all', `All questions (${qs.length})`));
      list.replaceChildren(...(filter === 'wrong' ? wrong : items).map(card));
      if (!list.children.length) list.append(h('p', { class: 'muted', text: 'No mistakes. Well done.' }));
    }
    drawList();
    const grid = h('div', { class: 'agrid' }, items.map(x => {
      const st = stOf(x), name = `Question ${x.k + 1}: ${st === 'ok' ? 'right' : st === 'no' ? 'wrong' : 'not answered'}`;
      return h('button', { class: 'acell ' + st, type: 'button', title: name, 'aria-label': name, onclick: () => {
        if (x.ok && filter === 'wrong') { filter = 'all'; drawList(); }
        const el = document.getElementById('rv-' + x.k);
        if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
      } }, String(x.k + 1));
    }));
    root.replaceChildren(
      h('div', { class: 'sheet stack' },
        h('span', { class: 'label', text: cfg.title + ' · result' }),
        h('div', { class: 'row' }, h('span', { class: 'score', text: `${correct} / ${qs.length}` }), h('span', { class: 'muted', text: `${pct(correct, qs.length)}%` })),
        h('div', { class: 'split', 'aria-hidden': 'true' }, h('i', { class: 'ok', style: `width:${100 * correct / qs.length}%` }), h('i', { class: 'no', style: `width:${100 * wrongN / qs.length}%` })),
        h('div', { class: 'row' }, h('span', { class: 'pill-ok big', text: `✓ ${correct} right` }), h('span', { class: 'pill-no big', text: `✗ ${wrongN} wrong` }),
          skipped ? h('span', { class: 'pill-skip big', text: `– ${skipped} not answered` }) : null),
        weak.length ? h('p', null, h('b', { text: 'Review first: ' }), weak.map(([t, v]) => `${t} (${v[0]}/${v[1]})`).join(' · ')) : h('p', { text: 'No mistakes. Well done.' }),
        h('div', { class: 'row' },
          wrong.length ? h('button', { class: 'btn primary', type: 'button', onclick: () => cfg.retry(wrong.map(x => ({ ...x.q, opts: shuffle(x.q.opts) }))) }, `Retry the ${wrong.length} mistake${wrong.length > 1 ? 's' : ''}`) : null,
          h('button', { class: 'btn', type: 'button', onclick: cfg.restart }, 'Start again'),
          h('button', { class: 'btn ghost', type: 'button', onclick: cfg.onBack }, 'Back'))),
      h('div', { class: 'stack', style: 'gap:8px' }, h('h3', { text: 'Question by question' }),
        h('p', { class: 'muted', text: 'Green = right, red = wrong' + (skipped ? ', grey = not answered' : '') + '. Tap a number to see that question.' }), grid),
      h('div', { class: 'row' }, h('h3', { class: 'grow', text: 'Review' }), seg),
      list);
    root.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  onKeys(e => {
    if (finished) return;
    const n = Number(e.key);
    if (n >= 1 && n <= qs[i].opts.length) { e.preventDefault(); choose(qs[i].opts[n - 1]); }
    else if (e.key === 'Enter' && instant && ans[i] != null) { e.preventDefault(); next(); }
    else if (!instant && e.key === 'ArrowRight' && i < qs.length - 1) { i++; draw(); }
    else if (!instant && e.key === 'ArrowLeft' && i > 0) { i--; draw(); }
  });
  draw();
  return root;
}

