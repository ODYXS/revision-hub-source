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
let S = { fc: {}, drills: {}, mcqBestPct: null, spotBest10: null, trained: 0, streak: 0, bestStreak: 0, caseShown: {}, theme: 'system' };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= shell: one Night/Day choice for the whole site, tabs dock, last course ================= */
RH.theme.seed(S.theme);   // first visit on the new design: this site's old dark/light choice carries over (S.theme stays saved)
RH.mountThemeControl($('#themeHost'));
const tabsBubble = RH.bubble($('#tabs'));
RH.scrollFades($('#tabs'));
try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: 'fa' })); } catch (e) {}
RH.arrive('#hero');   // from the hub's Enter course, its card morphs into the Overview hero
$('.rh-back').addEventListener('click', e => {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab or window: a plain link
  e.preventDefault(); RH.go('./', { course: 'fa', color: '#0f9d6b', from: document.getElementById('hero') });
});

/* ================= router ================= */
const VIEWS = {};
let cleanup = [];
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  cleanup.forEach(f => f()); cleanup = []; keyHandler = null;
  let v = location.hash.slice(1); if (v === 'case') v = 'full'; if (!VIEWS[v]) v = 'home'; window.scrollTo(0, 0);
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.view === v)));
  const app = $('#app'); app.replaceChildren();
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  const tab = document.querySelector(`.tab[data-view="${v}"]`); if (tab) { tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); tabsBubble.to(tab); }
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

/* ================= data prep ================= */
const FC = FLASH.map((c, i) => ({ id: 'f' + i, t: 'all', q: c[0], a: c[1] }));
/* ================= FLASHCARDS ================= */
let flashTopic = 'all';
VIEWS.flash = function () {

  const boxes = h('div', { class: 'boxes' }); const area = h('div', { class: 'flash-area' });
  let queue = [], idx = 0, flipped = false, done = 0;
  const deckNow = () => FC.filter(f => flashTopic === 'all' || f.t === flashTopic);
  function build() { queue = shuffle(deckNow()).sort((a, b) => (S.fc[a.id] ?? -1) - (S.fc[b.id] ?? -1)); idx = 0; done = 0; drawCard(); }
  function drawBoxes() {
    const c = { n: 0, l: 0, k: 0, m: 0 };
    deckNow().forEach(f => { const b = S.fc[f.id]; if (b == null) c.n++; else if (b <= 1) c.l++; else if (b === 2) c.k++; else c.m++; });
    boxes.replaceChildren(h('span', null, `New ${c.n}`), h('span', null, `Learning ${c.l}`), h('span', null, `Known ${c.k}`), h('span', null, `Mastered ${c.m}`));
  }
  function drawCard() {
    drawBoxes(); flipped = false;
    if (idx >= queue.length) {
      area.replaceChildren(h('div', { class: 'sheet stack', style: 'text-align:center' }, h('h3', { text: 'Round complete' }),
        h('p', { class: 'muted', text: `${done} cards reviewed. Cards marked "Again" come back first next round.` }),
        h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn primary', type: 'button', onclick: build }, 'New round'))));
      area._flip = null; return;
    }
    const c = queue[idx];
    const card = h('div', { class: 'card3d', tabindex: '0', role: 'button', 'aria-label': 'Flip card', onclick: flip },
      h('div', { class: 'inner' },
        h('div', { class: 'face front' }, h('span', { class: 'tag', text: 'Financial accounting' }), h('div', { class: 'q', text: c.q }), h('span', { class: 'hint', text: 'click or Space to flip' })),
        h('div', { class: 'face back' }, h('span', { class: 'tag', text: 'Answer' }), h('div', { class: 'a', text: c.a }), h('span', { class: 'hint', text: '1 Again · 2 Hard · 3 Got it' }))));
    const gb = (cls, label, g) => h('button', { class: 'btn ' + cls, type: 'button', disabled: true, onclick: () => grade(g) }, label);
    const grades = h('div', { class: 'grade' }, gb('again', 'Again', 0), gb('hard', 'Hard', 1), gb('good', 'Got it', 2));
    area.replaceChildren(h('span', { class: 'label', text: `Card ${idx + 1} of ${queue.length}` }), h('div', { class: 'bar' }, h('i', { style: `width:${pct(idx, queue.length)}%` })), card, grades);
    function flip() { flipped = !flipped; card.classList.toggle('flipped', flipped); grades.querySelectorAll('button').forEach(b => b.disabled = !flipped); }
    area._flip = flip;
  }
  function grade(g) {
    if (!flipped) return;
    const c = queue[idx]; const b = S.fc[c.id] ?? 0;
    S.fc[c.id] = g === 0 ? 0 : g === 1 ? Math.max(1, b) : Math.min(4, b + 1); save(); done++;
    if (g === 0) queue.splice(Math.min(queue.length, idx + 4), 0, c);
    idx++; drawCard();
  }
  onKeys(e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); area._flip && area._flip(); }
    else if (flipped && ['1', '2', '3'].includes(e.key)) grade(Number(e.key) - 1);
  });
  build();
  return h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Flashcards' }), h('p', { class: 'muted' }, 'Weakest cards first. ', h('kbd', { text: 'Space' }), ' flips, ', h('kbd', { text: '1' }), ' ', h('kbd', { text: '2' }), ' ', h('kbd', { text: '3' }), ' grade.')),
    h('div', { class: 'row' }, boxes), area);
};

