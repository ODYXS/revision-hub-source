/* skip empty slots (null/false) so they never show up as the text "null" */
(() => { const rc = Element.prototype.replaceChildren; Element.prototype.replaceChildren = function (...k) { return rc.apply(this, k.filter(x => x != null && x !== false)); }; })();

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
function lines(text) { const f = document.createDocumentFragment(); String(text).split('\n').forEach((l, i) => { if (i) f.append(h('br')); f.append(l); }); return f; }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

/* ================= storage (per-viewer convenience) ================= */
const KEY = 'ccs-revision-desk-v1';
let S = { fc: {}, drills: {}, quizBest: null, mock: [], essay: {}, theme: 'system' };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= theme ================= */
function applyTheme() {
  const r = document.documentElement;
  if (S.theme === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.theme);
  $('#themeBtn').textContent = 'Theme: ' + S.theme;
}
$('#themeBtn').addEventListener('click', () => { S.theme = { system: 'light', light: 'dark', dark: 'system' }[S.theme]; save(); applyTheme(); });
applyTheme();

/* ================= data prep ================= */
const FC = FLASH.map((c, i) => ({ id: c[0] + ':' + i, t: c[0], q: c[1], a: c[2] }));
function quizQ(q) { return { t: q[0], prompt: q[1], a: q[2], opts: shuffle([q[2], ...q[3]]), ex: q[4], src: TOPICS[q[0]] }; }
function drillQ(d, it, forMock) {
  const own = it[3];
  return { t: d.t, label: d.title, prompt: forMock ? d.title + ': ' + it[0] : it[0], a: it[1], ex: it[2],
           opts: own ? shuffle(own) : d.opts.slice(), src: d.title };
}
const ALL_DRILL_ITEMS = DRILLS.length;
const TOTAL_DRILL_ITEMS = DRILLS.reduce((n, d) => n + d.items.length, 0);

/* ================= router ================= */
const VIEWS = { today: viewToday, cards: viewCards, flash: viewFlash, drills: viewDrills, lab: viewLab, quiz: viewQuiz, essay: viewEssay };
let cleanup = [];
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  cleanup.forEach(f => f()); cleanup = [];
  let v = location.hash.slice(1); if (!VIEWS[v]) v = 'today';
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.view === v)));
  const app = $('#app'); app.replaceChildren();
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  const tab = document.querySelector(`.tab[data-view="${v}"]`); if (tab) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
function onKeys(fn) { keyHandler = fn; cleanup.push(() => { if (keyHandler === fn) keyHandler = null; }); }

/* ================= TODAY ================= */
function daysUntil(iso) {
  const [y, m, d] = iso.split('-').map(Number); const t = new Date(y, m - 1, d);
  const now = new Date(); const n = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((t - n) / 86400000);
}
function fcStats() {
  const c = { new: 0, l: 0, k: 0, m: 0 };
  FC.forEach(f => { const b = S.fc[f.id]; if (b == null) c.new++; else if (b <= 1) c.l++; else if (b === 2) c.k++; else c.m++; });
  return c;
}
function viewToday() {
  const d = daysUntil(MCQ_DATE);
  const when = d > 1 ? `in ${d} days` : d === 1 ? 'Tomorrow' : d === 0 ? 'Today' : 'Done';
  const verbs = ['reveals', 'develops', 'directs', 'organizes', 'tests'];
  const ins = h('span', { class: 'ins', text: verbs[0] });
  let vi = 0;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const iv = setInterval(() => { vi = (vi + 1) % verbs.length; ins.textContent = verbs[vi]; }, 2200);
    cleanup.push(() => clearInterval(iv));
  }
  const st = fcStats();
  const drillsDone = Object.keys(S.drills).length;
  const drillAcc = (() => { let c = 0, n = 0; Object.values(S.drills).forEach(r => { c += r.best; n += r.n; }); return n ? pct(c, n) + '%' : '—'; })();
  const mockBest = S.mock.length ? Math.max(...S.mock.map(m => m.score)) + ' / 50' : '—';
  const steps = [
    ['cards', 'Read the key cards', 'One card per session and grammar sheet. 10 minutes.'],
    ['flash', 'Flashcards until everything is "Got it"', `${FC.length} cards, weakest first.`],
    ['drills', 'Run the drills', `${DRILLS.length} drills, ${TOTAL_DRILL_ITEMS} items with explanations.`],
    ['quiz', 'Sit a mock MCQ', '50 questions, 30 minutes, like Session 6.'],
    ['lab', 'Paragraph lab', 'Label Point / Illustration / Explanation and fix the order.'],
    ['essay', 'Essay trainer (final exam)', '250–300 words with a thesis builder and timer.']
  ];
  let confirmBox = null;
  const resetBtn = h('button', { class: 'btn ghost', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('div', { class: 'confirm' }, 'Erase all your progress on this device?',
      h('button', { class: 'btn', type: 'button', onclick: () => { S = { fc: {}, drills: {}, quizBest: null, mock: [], essay: {}, theme: S.theme }; save(); render(); } }, 'Erase'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  return h('section', null,
    h('div', { class: 'hero' },
      h('div', { class: 'sheet stack' },
        h('div', { class: 'label', text: 'EDHEC BBA1 · CCS #8606 · Sessions 1–5' }),
        h('h1', null, 'Writing ', ins, ' thought.'),
        h('p', { class: 'muted' }, 'Everything from the slides, e-learning and homework: key cards, flashcards, drills, a paragraph lab, a timed mock MCQ and an essay trainer. Progress is saved in this browser.'),
        h('div', { class: 'verbs' }, ['Reveals', 'Develops', 'Directs', 'Organizes', 'Tests'].map((v, i) => h('span', null, `S${i + 1} `, h('b', { text: v }))))),
      h('div', { class: 'sheet count' },
        h('div', { class: 'label', text: 'Session 6 · MCQ · 20 Oct 2026' }),
        h('div', { class: 'big', text: when }),
        h('p', { class: 'muted' }, '50 questions · 30 minutes · 20% of the grade. Covers E-learning 1–2 and homework S1–5.'),
        h('button', { class: 'btn primary', type: 'button', onclick: () => { pendingMock = true; go('quiz'); } }, 'Start a mock MCQ'))),
    h('div', { class: 'tiles' },
      tile('Flashcards known', `${st.k + st.m} / ${FC.length}`),
      tile('Drills completed', `${drillsDone} / ${DRILLS.length}`),
      tile('Drill accuracy (best)', drillAcc),
      tile('Best mock MCQ', mockBest)),
    h('div', { class: 'stack' },
      h('h2', { text: 'Revision plan for tonight' }),
      h('div', { class: 'plan' }, steps.map((s, i) => h('button', { class: 'step', type: 'button', onclick: () => go(s[0]) },
        h('span', { class: 'n', text: String(i + 1).padStart(2, '0') }),
        h('span', { class: 'stack', style: 'gap:2px' }, h('b', { text: s[1] }), h('span', { class: 'muted', text: s[2] })))))),
    h('div', { class: 'row' }, resetBtn));
}
function tile(l, v) { return h('div', { class: 'tile' }, h('span', { class: 'label', text: l }), h('span', { class: 'v', text: v })); }

/* ================= KEY CARDS ================= */
let cardFilter = 'all';
function viewCards() {
  const grid = h('div', { class: 'kgrid' });
  const topics = ['all', ...new Set(KEYCARDS.map(k => k.t))];
  const chips = h('div', { class: 'filters' });
  function draw() {
    chips.replaceChildren(...topics.map(t => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(cardFilter === t), onclick: () => { cardFilter = t; draw(); } }, t === 'all' ? 'All' : TOPICS[t])));
    grid.replaceChildren(...KEYCARDS.filter(k => cardFilter === 'all' || k.t === cardFilter).map(k => h('article', { class: 'kcard' },
      h('span', { class: 'tag', text: TOPICS[k.t] }),
      h('h3', { text: k.title }),
      h('div', { class: 'must', text: k.must }),
      k.table ? h('div', { style: 'overflow-x:auto' }, h('table', null, h('tbody', null, k.table.map(r => h('tr', null, r.map((c, i) => h(i ? 'td' : 'th', { text: c }))))))) : null,
      h('ul', null, k.bullets.map(b => h('li', { text: b }))))));
  }
  draw();
  return h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Key cards' }), h('p', { class: 'muted', text: 'The one-line "must know" in blue is the thing to remember if you remember nothing else.' })),
    chips, grid);
}

/* ================= FLASHCARDS ================= */
let flashTopic = 'all';
function viewFlash() {
  const sel = h('select', { id: 'fcTopic', 'aria-label': 'Deck' },
    h('option', { value: 'all', text: `All topics (${FC.length})` }),
    Object.keys(TOPICS).filter(t => FC.some(f => f.t === t)).map(t => h('option', { value: t, text: `${TOPICS[t]} (${FC.filter(f => f.t === t).length})` })));
  sel.value = flashTopic;
  const boxes = h('div', { class: 'boxes' });
  const area = h('div', { class: 'flash-area' });
  let queue = [], idx = 0, flipped = false, done = 0;
  function build() {
    const deck = FC.filter(f => flashTopic === 'all' || f.t === flashTopic);
    queue = shuffle(deck).sort((a, b) => (S.fc[a.id] ?? -1) - (S.fc[b.id] ?? -1));
    idx = 0; done = 0; drawCard();
  }
  function drawBoxes() {
    const deck = FC.filter(f => flashTopic === 'all' || f.t === flashTopic);
    const c = { n: 0, l: 0, k: 0, m: 0 };
    deck.forEach(f => { const b = S.fc[f.id]; if (b == null) c.n++; else if (b <= 1) c.l++; else if (b === 2) c.k++; else c.m++; });
    boxes.replaceChildren(h('span', null, `New ${c.n}`), h('span', null, `Learning ${c.l}`), h('span', null, `Known ${c.k}`), h('span', null, `Mastered ${c.m}`));
  }
  function drawCard() {
    drawBoxes();
    flipped = false;
    if (idx >= queue.length) {
      area.replaceChildren(h('div', { class: 'sheet stack', style: 'text-align:center' },
        h('h3', { text: 'Round complete' }),
        h('p', { class: 'muted', text: `${done} cards reviewed. Cards you marked "Again" come back first next round.` }),
        h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn primary', type: 'button', onclick: build }, 'New round'))));
      return;
    }
    const c = queue[idx];
    const card = h('div', { class: 'card3d', tabindex: '0', role: 'button', 'aria-label': 'Flip card', onclick: flip },
      h('div', { class: 'inner' },
        h('div', { class: 'face front' }, h('span', { class: 'tag', text: TOPICS[c.t] }), h('div', { class: 'q', text: c.q }), h('span', { class: 'hint', text: 'click or Space to flip' })),
        h('div', { class: 'face back' }, h('span', { class: 'tag', text: 'Answer' }), h('div', { class: 'a', text: c.a }), h('span', { class: 'hint', text: '1 Again · 2 Hard · 3 Got it' }))));
    const gb = (cls, label, g) => h('button', { class: 'btn ' + cls, type: 'button', disabled: true, onclick: () => grade(g) }, label);
    const grades = h('div', { class: 'grade' }, gb('again', 'Again', 0), gb('hard', 'Hard', 1), gb('good', 'Got it', 2));
    const bar = h('div', { class: 'bar' }, h('i', { style: `width:${pct(idx, queue.length)}%` }));
    area.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'label grow', text: `Card ${idx + 1} of ${queue.length}` })), bar, card, grades);
    function flip() { flipped = !flipped; card.classList.toggle('flipped', flipped); grades.querySelectorAll('button').forEach(b => b.disabled = !flipped); }
    area._flip = flip;
  }
  function grade(g) {
    if (!flipped) return;
    const c = queue[idx]; const b = S.fc[c.id] ?? 0;
    S.fc[c.id] = g === 0 ? 0 : g === 1 ? Math.max(1, b) : Math.min(4, b + 1);
    save(); done++;
    if (g === 0) queue.splice(Math.min(queue.length, idx + 4), 0, c);
    idx++; drawCard();
  }
  onKeys(e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); area._flip && area._flip(); }
    else if (flipped && ['1', '2', '3'].includes(e.key)) grade(Number(e.key) - 1);
  });
  sel.addEventListener('change', () => { flashTopic = sel.value; build(); });
  build();
  return h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Flashcards' }), h('p', { class: 'muted' }, 'Weakest cards come first. ', h('kbd', { text: 'Space' }), ' flips, ', h('kbd', { text: '1' }), ' ', h('kbd', { text: '2' }), ' ', h('kbd', { text: '3' }), ' grade.')),
    h('div', { class: 'row' }, sel, boxes), area);
}

/* ================= RUNNER (drills, quiz, mock) ================= */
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
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { clearInterval(timerId); cfg.onBack(); } }, 'Quit'));
    const done = instant && ans[i] != null;
    const opts = h('div', { class: 'opts' }, q.opts.map((o, k) => {
      const b = h('button', { class: 'opt', type: 'button', onclick: () => pick(o) }, h('span', { class: 'k', text: String(k + 1) }), h('span', { class: 'grow' }, lines(o)));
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
      h('div', { class: 'qcard' + (done ? (ans[i] === q.a ? ' ok' : ' no') : '') }, h('div', { class: 'prompt' }, lines(q.prompt)), opts, fb), nav].filter(Boolean));
  }
  function pick(o) {
    if (finished) return;
    if (instant) { if (ans[i] != null) return; ans[i] = o; fresh = true; draw(); }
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
    if (n >= 1 && n <= qs[i].opts.length) { e.preventDefault(); pick(qs[i].opts[n - 1]); }
    else if (e.key === 'Enter' && instant && ans[i] != null) { e.preventDefault(); next(); }
    else if (!instant && e.key === 'ArrowRight' && i < qs.length - 1) { i++; draw(); }
    else if (!instant && e.key === 'ArrowLeft' && i > 0) { i--; draw(); }
  });
  draw();
  return root;
}

/* ================= DRILLS ================= */
function viewDrills() {
  const wrap = h('section', null);
  function menu() {
    keyHandler = null;
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Drills' }), h('p', { class: 'muted', text: `${DRILLS.length} drills, ${TOTAL_DRILL_ITEMS} items. Instant feedback with the rule behind each answer. Keys 1–4 answer, Enter goes on.` })),
      h('div', { class: 'drill-list' }, DRILLS.map(d => {
        const r = S.drills[d.id];
        return h('button', { class: 'dbtn', type: 'button', onclick: () => start(d, shuffle(d.items.map(it => drillQ(d, it)))) },
          h('span', { class: 'tag', text: TOPICS[d.t] }), h('b', { text: d.title }), h('span', { class: 'muted', text: d.desc }),
          h('span', { class: 'best', text: r ? `Best ${r.best}/${r.n}` : `${d.items.length} items · not tried yet` }));
      })));
  }
  function start(d, qs, isRetry) {
    wrap.replaceChildren(h('p', { class: 'muted', text: d.desc }), runner({
      title: d.title, qs, mode: 'practice', hideLabel: true,
      onFinish: (c, n) => { if (!isRetry) { const r = S.drills[d.id]; if (!r || c > r.best) S.drills[d.id] = { best: c, n }; save(); } },
      onBack: menu, retry: w => start(d, w, true), restart: () => start(d, shuffle(d.items.map(it => drillQ(d, it))))
    }));
  }
  menu();
  return wrap;
}

/* ================= PARAGRAPH LAB ================= */
let labMode = 'pie', labIdx = 0;
function viewLab() {
  const wrap = h('section', null);
  const LBL = { P: 'Point', I: 'Illustration', E: 'Explanation', C: 'Conclusion' };
  function draw() {
    const modeChips = h('div', { class: 'filters' },
      h('button', { class: 'chip', type: 'button', 'aria-pressed': String(labMode === 'pie'), onclick: () => { labMode = 'pie'; labIdx = 0; draw(); } }, 'Label the functions'),
      h('button', { class: 'chip', type: 'button', 'aria-pressed': String(labMode === 'order'), onclick: () => { labMode = 'order'; labIdx = 0; draw(); } }, 'Rebuild reader order'));
    const list = labMode === 'pie' ? PIE_PARAS : ORDER_PARAS;
    const paraChips = h('div', { class: 'filters' }, list.map((p, k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(labIdx === k), onclick: () => { labIdx = k; draw(); } }, p.title)));
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Paragraph lab' }),
        h('p', { class: 'muted', text: 'Session 4 in practice. PIE describes functions, not a fixed number of sentences, and the Conclusion is optional.' })),
      modeChips, paraChips,
      labMode === 'pie' ? pieTask(PIE_PARAS[labIdx]) : orderTask(ORDER_PARAS[labIdx]));
  }
  function pieTask(p) {
    const picks = p.s.map(() => null);
    const rows = p.s.map((s, k) => {
      const btns = h('div', { class: 'pie', role: 'group', 'aria-label': 'Function' }, ['P', 'I', 'E', 'C'].map(L => h('button', { type: 'button', title: LBL[L], 'aria-pressed': 'false', onclick: () => { picks[k] = L; btns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === L))); row.classList.remove('right', 'wrong'); } }, L)));
      const row = h('div', { class: 'sent' }, h('span', { text: s[0] }), btns);
      return row;
    });
    const msg = h('div');
    const check = () => {
      let ok = 0;
      rows.forEach((r, k) => { const good = picks[k] === p.s[k][1]; if (good) ok++; r.classList.toggle('right', good); r.classList.toggle('wrong', !good); });
      msg.replaceChildren(h('div', { class: 'feedback ' + (ok === rows.length ? 'ok' : 'no') },
        h('b', { text: `${ok} / ${rows.length} correct. ` }), p.note, ' ',
        ok === rows.length ? '' : h('span', null, 'Answer: ', p.s.map(x => x[1]).join(' – '), '.')));
    };
    return h('div', { class: 'sheet stack' },
      h('div', { class: 'legend' }, Object.entries(LBL).map(([k, v]) => h('span', null, h('b', { text: k }), ' ' + v))),
      h('div', { class: 'para' }, rows),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check'),
        h('button', { class: 'btn', type: 'button', onclick: () => { labIdx = (labIdx + 1) % PIE_PARAS.length; draw(); } }, 'Next paragraph')),
      msg);
  }
  function orderTask(p) {
    let pool = shuffle(p.s.map((t, k) => ({ t, k })));
    if (pool.every((x, k) => x.k === k)) pool.reverse();
    const built = [];
    const poolEl = h('div', { class: 'pool' }), builtEl = h('div', { class: 'built' }), msg = h('div');
    function paint() {
      poolEl.replaceChildren(...pool.map(x => h('button', { class: 'piece', type: 'button', onclick: () => { pool = pool.filter(y => y !== x); built.push(x); paint(); } }, x.t)));
      builtEl.replaceChildren(...(built.length ? built.map((x, n) => h('button', { class: 'piece', type: 'button', title: 'Send back', onclick: () => { built.splice(n, 1); pool.push(x); paint(); } }, h('span', { class: 'no', text: String(n + 1) }), x.t)) : [h('span', { class: 'muted', text: 'Tap the sentences in the order a reader needs them.' })]));
      msg.replaceChildren();
    }
    paint();
    const check = () => {
      if (pool.length) { msg.replaceChildren(h('div', { class: 'feedback no', text: 'Place every sentence first.' })); return; }
      const ok = built.every((x, n) => x.k === n);
      [...builtEl.children].forEach((b, n) => { b.style.borderColor = built[n].k === n ? 'var(--good)' : 'var(--bad)'; });
      msg.replaceChildren(h('div', { class: 'feedback ' + (ok ? 'ok' : 'no') }, h('b', { text: ok ? 'Reader order. ' : 'Not yet. ' }), p.note,
        ok ? '' : h('ol', { style: 'margin:8px 0 0;padding-left:20px' }, p.s.map(t => h('li', { text: t })))));
    };
    return h('div', { class: 'sheet stack' },
      h('span', { class: 'label', text: 'Sentences' }), poolEl,
      h('span', { class: 'label', text: 'Your paragraph' }), builtEl,
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check'),
        h('button', { class: 'btn', type: 'button', onclick: draw }, 'Shuffle again'),
        h('button', { class: 'btn', type: 'button', onclick: () => { labIdx = (labIdx + 1) % ORDER_PARAS.length; draw(); } }, 'Next paragraph')),
      msg);
  }
  draw();
  return wrap;
}

/* ================= QUIZ & MOCK ================= */
let pendingMock = false;
let quizTopics = new Set(Object.keys(TOPICS)), quizCount = 20;
const SRC_LABEL = { course: 'From the course', new: 'New practice questions', mix: 'Mix of both' };
const SRC_DESC = { course: 'Questions on the knowledge from the slides, readings and homework. No questions about the sessions themselves.',
  new: 'New questions written for practice: the same knowledge, tested with new sentences and examples that are not in the PDFs.',
  mix: 'Half course questions, half new practice questions.' };
const qsrc = () => SRC_LABEL[S.qsrc] ? S.qsrc : 'course';
function quizNewQ(q) { return { ...quizQ(q), label: 'New practice question · not from the PDFs' }; }
function bankOf(src) { const c = QUIZ.map(q => [q, false]), n = QUIZ_NEW.map(q => [q, true]); return src === 'new' ? n : src === 'mix' ? [...c, ...n] : c; }
function buildMock() {
  const src = qsrc();
  const course = k => { const nd = Math.round(k * 14 / 50); return [...shuffle(QUIZ).slice(0, k - nd).map(quizQ), ...shuffle(DRILLS.flatMap(d => d.items.map(it => drillQ(d, it, true)))).slice(0, nd)]; };
  const fresh = k => shuffle(QUIZ_NEW).slice(0, k).map(quizNewQ);
  return shuffle(src === 'new' ? fresh(50) : src === 'mix' ? [...course(25), ...fresh(25)] : course(50));
}
function viewQuiz() {
  const wrap = h('section', null);
  function menu() {
    keyHandler = null;
    const chips = h('div', { class: 'filters' });
    const src = qsrc(), counts = {}; bankOf(src).forEach(([q]) => counts[q[0]] = (counts[q[0]] || 0) + 1);
    const segBtn = k => h('button', { class: 'segb' + (src === k ? ' on' : ''), type: 'button', 'aria-pressed': String(src === k), onclick: () => { S.qsrc = k; save(); menu(); } }, SRC_LABEL[k]);
    function paintChips() {
      chips.replaceChildren(
        h('button', { class: 'chip', type: 'button', 'aria-pressed': String(quizTopics.size === Object.keys(TOPICS).length), onclick: () => { quizTopics = new Set(Object.keys(TOPICS)); paintChips(); } }, 'All'),
        ...Object.keys(TOPICS).filter(t => counts[t]).map(t => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(quizTopics.has(t) && quizTopics.size !== Object.keys(TOPICS).length), onclick: () => {
          if (quizTopics.size === Object.keys(TOPICS).length) quizTopics = new Set([t]); else if (quizTopics.has(t)) { quizTopics.delete(t); if (!quizTopics.size) quizTopics = new Set(Object.keys(TOPICS)); } else quizTopics.add(t);
          paintChips(); } }, `${TOPICS[t]} (${counts[t]})`)));
    }
    paintChips();
    const cnt = h('select', { id: 'quizCount', 'aria-label': 'Number of questions' }, [10, 20, 40, 999].map(n => h('option', { value: n, text: n === 999 ? 'All' : `${n} questions` })));
    cnt.value = String(quizCount); cnt.addEventListener('change', () => quizCount = Number(cnt.value));
    const hist = S.mock.slice(-5).reverse();
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Quiz & mock MCQ' }), h('p', { class: 'muted', text: `${QUIZ.length} course questions and ${QUIZ_NEW.length} new practice questions. Keys 1–4 answer.` })),
      h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Questions · applies to the mock and the practice quiz' }),
        h('div', { class: 'seg src' }, ['course', 'new', 'mix'].map(segBtn)), h('p', { class: 'muted', style: 'margin:0', text: SRC_DESC[src] })),
      h('div', { class: 'sheet stack' },
        h('span', { class: 'label', text: 'Mock MCQ · Session 6 format' }),
        h('h3', { text: `50 questions in 30 minutes · ${SRC_LABEL[src].toLowerCase()}` }),
        h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: S.mockInstant !== false, onchange: e => { S.mockInstant = e.target.checked; save(); } }),
          h('span', null, 'Show right / wrong after each answer', h('br'), h('span', { class: 'muted', style: 'font-weight:400', text: 'Untick for real test conditions: no feedback until the end, and you can go back with Previous or the arrow keys.' }))),
        hist.length ? h('p', null, h('b', { text: 'Last attempts: ' }), hist.map(m => `${m.score}/50`).join(' · ')) : null,
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: startMock }, 'Start mock MCQ'))),
      h('div', { class: 'sheet stack' },
        h('span', { class: 'label', text: 'Practice quiz · instant feedback' }),
        h('p', { class: 'muted', text: 'Pick topics (tap one to focus on it, tap more to add them).' }),
        chips,
        h('div', { class: 'row' }, cnt, h('button', { class: 'btn primary', type: 'button', onclick: startPractice }, 'Start practice'),
          S.quizBest != null ? h('span', { class: 'muted', text: `Best: ${S.quizBest}%` }) : null)));
  }
  function startPractice(_, qs) {
    const pool = bankOf(qsrc()).filter(([q]) => quizTopics.has(q[0]));
    qs = qs || shuffle(pool).slice(0, quizCount).map(([q, isNew]) => isNew ? quizNewQ(q) : quizQ(q));
    wrap.replaceChildren(runner({ title: 'Practice quiz', qs, mode: 'practice',
      onFinish: (c, n) => { window.trackEvent && window.trackEvent('ccs-practice-quiz', 'Finished: ccs-practice-quiz'); const p = pct(c, n); if (n >= 10 && (S.quizBest == null || p > S.quizBest)) { S.quizBest = p; save(); } },
      onBack: menu, retry: w => startPractice(null, w), restart: () => startPractice() }));
  }
  function startMock() {
    wrap.replaceChildren(runner({ title: 'Mock MCQ', qs: buildMock(), mode: S.mockInstant !== false ? 'practice' : 'exam', minutes: 30,
      onFinish: c => { window.trackEvent && window.trackEvent('ccs-mock-mcq', 'Finished: ccs-mock-mcq'); S.mock.push({ score: c, at: new Date().toISOString().slice(0, 10) }); S.mock = S.mock.slice(-20); save(); },
      onBack: menu, retry: w => wrap.replaceChildren(runner({ title: 'Mistakes from the mock', qs: w, mode: 'practice', onBack: menu, retry: w2 => startPractice(null, w2), restart: startMock })), restart: startMock }));
  }
  if (pendingMock) { pendingMock = false; startMock(); } else menu();
  return wrap;
}

/* ================= ESSAY TRAINER ================= */
function viewEssay() {
  const E = S.essay; E.prompt = E.prompt || PROMPTS[0];
  const persist = () => save();
  const input = (id, label, ph, rows) => {
    const el = rows ? h('textarea', { id, rows, placeholder: ph }) : h('input', { id, type: 'text', placeholder: ph });
    el.value = E[id] || ''; el.addEventListener('input', () => { E[id] = el.value; persist(); update(); });
    return h('div', { class: 'field' }, h('label', { for: id, text: label }), el);
  };
  const promptSel = h('select', { id: 'essayPrompt', 'aria-label': 'Essay question', style: 'width:100%' }, PROMPTS.map(p => h('option', { value: p, text: p })));
  promptSel.value = E.prompt;
  promptSel.addEventListener('change', () => { E.prompt = promptSel.value; persist(); });
  const thesisOut = h('div', { class: 'thesis-out' });
  const wc = h('span', { class: 'wc' });
  const essayBox = h('textarea', { id: 'essayText', rows: 16, placeholder: 'Introduction: paraphrase the question + thesis.\n\nBody 1: Point – Illustration – Explanation.\n\nBody 2: Point – Illustration – Explanation.\n\n(Objection / concession.)\n\nConclusion.' });
  essayBox.value = E.essayText || '';
  essayBox.addEventListener('input', () => { E.essayText = essayBox.value; persist(); update(); });
  const clean = s => (s || '').trim().replace(/[.\s]+$/, '');
  function update() {
    const c = clean(E.claim), s1 = clean(E.sup1), s2 = clean(E.sup2), con = clean(E.concede);
    if (!c) thesisOut.textContent = 'Fill in your overall claim and two supporting claims to build your thesis.';
    else {
      const low = s => { const w = s.split(/\s+/)[0] || ''; return (/^[A-Z]{2,}/.test(w) || /^(I|France|French|Europe|European|Paris|Lille|Nice|EDHEC)$/.test(w)) ? s : s.charAt(0).toLowerCase() + s.slice(1); };
      let t = (con ? `While ${low(con)}, ${low(c)}` : c);
      if (s1 || s2) t += ' because ' + [s1, s2].filter(Boolean).join(' and ');
      thesisOut.textContent = t.charAt(0).toUpperCase() + t.slice(1) + '.';
    }
    const n = (E.essayText || '').trim().split(/\s+/).filter(Boolean).length;
    wc.textContent = `${n} words`; wc.className = 'wc ' + (n >= 250 && n <= 300 ? 'ok' : n > 300 ? 'no' : '');
  }
  // timer
  const tEl = h('span', { class: 'timer', text: '—' });
  let tId = null, tLeft = 0;
  const startT = m => { clearInterval(tId); tLeft = m * 60; const paint = () => { tEl.textContent = `${Math.floor(tLeft / 60)}:${String(tLeft % 60).padStart(2, '0')}`; tEl.classList.toggle('low', tLeft <= 300); };
    paint(); tId = setInterval(() => { tLeft--; paint(); if (tLeft <= 0) { clearInterval(tId); tEl.textContent = 'Time!'; } }, 1000); };
  cleanup.push(() => clearInterval(tId));
  const checks = ['I paraphrased the question instead of copying it', 'My thesis = overall claim + two supporting claims', 'Each body paragraph has a clear Point, a relevant Illustration and a real Explanation', 'Ideas appear in the order the reader needs', 'I acknowledged a reasonable objection (People, Practicality or Principles)', 'My examples are specific, not vague', 'No fragments, run-ons or comma splices', 'Connectors are punctuated correctly (; however, — , so)', 'Relative pronouns, capitals and dates are correct', '250–300 words'];
  E.checks = E.checks || [];
  const checkList = h('div', { class: 'checks' }, checks.map((c, k) => { const cb = h('input', { type: 'checkbox', id: 'chk' + k }); cb.checked = !!E.checks[k];
    cb.addEventListener('change', () => { E.checks[k] = cb.checked; persist(); }); return h('label', { for: 'chk' + k }, cb, h('span', { text: c })); }));
  const pSel = h('select', { id: 'objP', 'aria-label': 'Type of objection' }, ['People', 'Practicality', 'Principles'].map(p => h('option', { value: p, text: p })));
  pSel.value = E.objP || 'People'; pSel.addEventListener('change', () => { E.objP = pSel.value; persist(); });
  const node = h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Essay trainer' }), h('p', { class: 'muted', text: 'Final exam part 2: one essay of 250–300 words. Diverge, converge, then write in reader order. Your draft is saved in this browser.' })),
    h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Question (all taken from the course)' }), promptSel,
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => { const p = shuffle(PROMPTS.filter(x => x !== promptSel.value))[0]; promptSel.value = p; E.prompt = p; persist(); } }, 'Random question'))),
    h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Step 1 · Diverge (about 5 minutes)' }),
      h('div', { class: 'egrid' }, input('persp', 'Different perspectives: who is affected?', 'Students, commuters, taxpayers…', 3), input('systems', 'Hidden systems: what makes it possible?', 'Funding, infrastructure, regulation…', 3)),
      input('conseq', 'Consequence chain: then what happens?', 'Change → consequence → new consequence…', 3)),
    h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Step 2 · Converge: build the thesis' }),
      input('claim', 'Overall claim (what readers should accept)', 'e.g. Public transport should be free for students'),
      h('div', { class: 'egrid' }, input('sup1', 'Supporting claim 1 (why)', 'e.g. it reduces congestion'), input('sup2', 'Supporting claim 2 (why)', 'e.g. it widens access to education and jobs')),
      h('div', { class: 'egrid' }, h('div', { class: 'field' }, h('label', { for: 'objP', text: 'Strongest objection is about…' }), pSel), input('objection', 'The objection', 'Yes, BUT what about…?')),
      input('concede', 'What you grant (optional, makes a "While…" thesis)', 'e.g. free transport has a real cost for taxpayers'),
      h('span', { class: 'label', text: 'Your thesis' }), thesisOut),
    h('div', { class: 'sheet stack' }, h('div', { class: 'row' }, h('span', { class: 'label grow', text: 'Step 3 · Write' }), wc, tEl,
        h('button', { class: 'btn', type: 'button', onclick: () => startT(25) }, '25 min'), h('button', { class: 'btn', type: 'button', onclick: () => startT(35) }, '35 min'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { clearInterval(tId); tEl.textContent = '—'; } }, 'Stop')),
      essayBox,
      h('p', { class: 'muted', text: 'Suggested budget: introduction ~45 words · two body paragraphs ~90 words each · objection + conclusion ~50 words.' })),
    h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Step 4 · Self-check before you submit' }), checkList));
  update();
  return node;
}

render();
