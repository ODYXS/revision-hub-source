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
const KEY = 'sgc-loop-lab-v1';
let S = { fc: {}, drills: {}, quizBest: null, tests: [], builder: null, loopStreak: 0, loopBest: 0, theme: 'system' };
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

/* ================= router ================= */
const VIEWS = {};
let cleanup = [];
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  cleanup.forEach(f => f()); cleanup = []; keyHandler = null;
  let v = location.hash.slice(1); if (!VIEWS[v]) v = 'home';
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
function onKeys(fn) { keyHandler = fn; }

/* ================= RUNNER (drills, quiz, tests) ================= */
function runner(cfg) {
  const root = h('div', { class: 'runner stack' });
  const qs = cfg.qs; const ans = new Array(qs.length).fill(null);
  let i = 0, timerId = null, left = (cfg.minutes || 0) * 60, finished = false;
  const timerEl = h('span', { class: 'timer' });
  function tick() { const m = Math.floor(left / 60), sec = left % 60; timerEl.textContent = `${m}:${String(sec).padStart(2, '0')}`; timerEl.classList.toggle('low', left <= 300); }
  if (cfg.mode === 'exam') { tick(); timerId = setInterval(() => { left--; tick(); if (left <= 0) finish(); }, 1000); cleanup.push(() => clearInterval(timerId)); }
  function draw() {
    const q = qs[i];
    const score = ans.reduce((n, a, k) => n + (a != null && a === qs[k].a ? 1 : 0), 0);
    const answered = ans.filter(a => a != null).length;
    const head = h('div', { class: 'row' },
      h('span', { class: 'label grow', text: `${cfg.title} · ${i + 1} / ${qs.length}` }),
      cfg.mode === 'exam' ? timerEl : h('span', { class: 'label', text: `Score ${score} / ${answered}` }),
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => { clearInterval(timerId); cfg.onBack(); } }, 'Quit'));
    const bar = h('div', { class: 'bar' }, h('i', { style: `width:${pct(cfg.mode === 'exam' ? answered : i, qs.length)}%` }));
    const opts = h('div', { class: 'opts' }, q.opts.map((o, k) => {
      const b = h('button', { class: 'opt', type: 'button', onclick: () => choose(o) }, h('span', { class: 'k', text: String(k + 1) }), h('span', { class: 'grow' }, lines(o)));
      if (cfg.mode === 'practice' && ans[i] != null) { b.disabled = true; if (o === q.a) b.classList.add('right'); else if (o === ans[i]) b.classList.add('wrong'); }
      if (cfg.mode === 'exam' && ans[i] === o) b.classList.add('picked');
      return b;
    }));
    let fb = null;
    if (cfg.mode === 'practice' && ans[i] != null) {
      const ok = ans[i] === q.a;
      fb = h('div', { class: 'feedback ' + (ok ? 'ok' : 'no') }, h('b', { text: ok ? 'Correct. ' : 'Not quite. ' }), ok ? '' : h('span', null, 'Answer: ', h('b', { text: q.a }), '. '), q.ex || '');
    }
    const nav = h('div', { class: 'row' });
    if (cfg.mode === 'exam') {
      nav.append(h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => { i--; draw(); } }, 'Previous'),
        h('button', { class: 'btn', type: 'button', disabled: i === qs.length - 1, onclick: () => { i++; draw(); } }, 'Next'),
        h('span', { class: 'grow' }),
        h('button', { class: 'btn primary', type: 'button', onclick: finish }, `Finish (${answered}/${qs.length})`));
    } else if (ans[i] != null) {
      nav.append(h('button', { class: 'btn primary', type: 'button', onclick: next }, i === qs.length - 1 ? 'See results' : 'Next'));
    }
    root.replaceChildren(head, bar, q.visual ? q.visual() : null, h('div', { class: 'prompt' }, lines(q.prompt)), opts, fb, nav);
  }
  function choose(o) {
    if (finished) return;
    if (cfg.mode === 'practice') { if (ans[i] != null) return; ans[i] = o; cfg.onAnswer && cfg.onAnswer(o === qs[i].a); draw(); }
    else { ans[i] = o; if (i < qs.length - 1) i++; draw(); }
  }
  function next() { if (i < qs.length - 1) { i++; draw(); } else finish(); }
  function finish() {
    if (finished) return; finished = true; clearInterval(timerId);
    const correct = ans.reduce((n, a, k) => n + (a === qs[k].a ? 1 : 0), 0);
    cfg.onFinish && cfg.onFinish(correct, qs.length, ans);
    const wrong = qs.map((q, k) => ({ q, a: ans[k] })).filter(x => x.a !== x.q.a);
    const byTopic = {};
    qs.forEach((q, k) => { const t = q.src || 'Other'; byTopic[t] = byTopic[t] || [0, 0]; byTopic[t][1]++; if (ans[k] === q.a) byTopic[t][0]++; });
    const weak = Object.entries(byTopic).filter(([, v]) => v[0] < v[1]).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 5);
    root.replaceChildren(
      h('div', { class: 'sheet stack' },
        h('span', { class: 'label', text: cfg.title + ' · result' }),
        h('div', { class: 'row' }, h('span', { class: 'score', text: `${correct} / ${qs.length}` }), h('span', { class: 'muted', text: `${pct(correct, qs.length)}%` })),
        weak.length ? h('p', null, h('b', { text: 'Review first: ' }), weak.map(([t, v]) => `${t} (${v[0]}/${v[1]})`).join(' · ')) : h('p', { text: 'No mistakes.' }),
        h('div', { class: 'row' },
          wrong.length && cfg.retry ? h('button', { class: 'btn primary', type: 'button', onclick: () => cfg.retry(wrong.map(x => ({ ...x.q, opts: shuffle(x.q.opts) }))) }, `Retry the ${wrong.length} mistake${wrong.length > 1 ? 's' : ''}`) : null,
          h('button', { class: 'btn', type: 'button', onclick: cfg.restart }, 'Start again'),
          h('button', { class: 'btn ghost', type: 'button', onclick: cfg.onBack }, 'Back'))),
      wrong.length ? h('h3', { text: 'Your mistakes' }) : null,
      h('div', { class: 'review' }, wrong.map(x => h('div', { class: 'rv' },
        h('div', null, lines(x.q.prompt)),
        h('div', { class: 'muted' }, 'Your answer: ', x.a == null ? 'none' : x.a),
        h('div', null, h('b', { text: 'Correct: ' }), x.q.a, x.q.ex ? ' — ' + x.q.ex : '')))));
    root.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  onKeys(e => {
    if (finished) return;
    const n = Number(e.key);
    if (n >= 1 && n <= qs[i].opts.length) { e.preventDefault(); choose(qs[i].opts[n - 1]); }
    else if (e.key === 'Enter' && cfg.mode === 'practice' && ans[i] != null) { e.preventDefault(); next(); }
    else if (cfg.mode === 'exam' && e.key === 'ArrowRight' && i < qs.length - 1) { i++; draw(); }
    else if (cfg.mode === 'exam' && e.key === 'ArrowLeft' && i > 0) { i--; draw(); }
  });
  draw();
  return root;
}

/* ================= data prep ================= */
const FC = FLASH.map((c, i) => ({ id: c[0] + ':' + i, t: c[0], q: c[1], a: c[2] }));
function quizQ(q) { return { t: q[0], prompt: q[1], a: q[2], opts: shuffle([q[2], ...q[3]]), ex: q[4], src: TOPICS[q[0]] }; }
function drillQ(d, it, forTest) {
  const own = it[3];
  return { t: d.t, prompt: forTest ? d.title + '\n' + it[0] : it[0], a: it[1], ex: it[2], opts: own ? shuffle(own) : d.opts.slice(), src: d.title };
}

/* ================= KEY CARDS ================= */
let cardFilter = 'all';
VIEWS.cards = function () {
  const grid = h('div', { class: 'kgrid' });
  const topics = ['all', ...new Set(KEYCARDS.map(k => k.t))];
  const chips = h('div', { class: 'filters' });
  function draw() {
    chips.replaceChildren(...topics.map(t => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(cardFilter === t), onclick: () => { cardFilter = t; draw(); } }, t === 'all' ? 'All' : TOPICS[t])));
    grid.replaceChildren(...KEYCARDS.filter(k => cardFilter === 'all' || k.t === cardFilter).map(k => h('article', { class: 'kcard' },
      h('span', { class: 'tag', text: TOPICS[k.t] }), h('h3', { text: k.title }), h('div', { class: 'must', text: k.must }),
      k.table ? h('div', { style: 'overflow-x:auto' }, h('table', null, h('tbody', null, k.table.map(r => h('tr', null, r.map((c, i) => h(i ? 'td' : 'th', { text: c }))))))) : null,
      h('ul', null, k.bullets.map(b => h('li', { text: b }))))));
  }
  draw();
  return h('section', null, h('div', { class: 'stack' }, h('h2', { text: 'Key cards' }), h('p', { class: 'muted', text: 'The highlighted line on each card is the one to know by heart. The exam asks you to define key concepts and know the lessons from the research shown in class.' })), chips, grid);
};

/* ================= FLASHCARDS ================= */
let flashTopic = 'all';
VIEWS.flash = function () {
  const sel = h('select', { id: 'fcTopic', 'aria-label': 'Deck' },
    h('option', { value: 'all', text: `All topics (${FC.length})` }),
    Object.keys(TOPICS).filter(t => FC.some(f => f.t === t)).map(t => h('option', { value: t, text: `${TOPICS[t]} (${FC.filter(f => f.t === t).length})` })));
  sel.value = flashTopic;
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
        h('div', { class: 'face front' }, h('span', { class: 'tag', text: TOPICS[c.t] }), h('div', { class: 'q', text: c.q }), h('span', { class: 'hint', text: 'click or Space to flip' })),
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
  sel.addEventListener('change', () => { flashTopic = sel.value; build(); });
  build();
  return h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Flashcards' }), h('p', { class: 'muted' }, 'Weakest cards first. ', h('kbd', { text: 'Space' }), ' flips, ', h('kbd', { text: '1' }), ' ', h('kbd', { text: '2' }), ' ', h('kbd', { text: '3' }), ' grade.')),
    h('div', { class: 'row' }, sel, boxes), area);
};

/* ================= DRILLS ================= */
VIEWS.drills = function () {
  const wrap = h('section', null);
  const all = [...CLD_DRILLS(), ...DRILLS];
  function menu() {
    keyHandler = null;
    const total = all.reduce((n, d) => n + (d.gen ? 0 : d.items.length), 0);
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Drills' }), h('p', { class: 'muted', text: `${all.length} drills. The causal-diagram drills generate new questions every time; the others hold ${total} items with explanations. Keys 1–4 answer, Enter goes on.` })),
      h('div', { class: 'drill-list' }, all.map(d => {
        const r = S.drills[d.id];
        return h('button', { class: 'dbtn', type: 'button', onclick: () => start(d) },
          h('span', { class: 'tag', text: TOPICS[d.t] }), h('b', { text: d.title }), h('span', { class: 'muted', text: d.desc }),
          h('span', { class: 'best', text: r ? `Best ${r.best}/${r.n}` : (d.gen ? 'Endless · 10 per round' : `${d.items.length} items · not tried yet`) }));
      })));
  }
  function questions(d) { return d.gen ? d.gen(10) : shuffle(d.items.map(it => drillQ(d, it))); }
  function start(d, qs, isRetry) {
    wrap.replaceChildren(h('p', { class: 'muted', text: d.desc }), runner({
      title: d.title, qs: qs || questions(d), mode: 'practice',
      onFinish: (c, n) => { if (!isRetry) { const r = S.drills[d.id]; if (!r || c / n > r.best / r.n) S.drills[d.id] = { best: c, n }; save(); } },
      onBack: menu, retry: w => start(d, w, true), restart: () => start(d)
    }));
  }
  menu();
  return wrap;
};

/* ================= QUIZ & TEST ================= */
let quizTopics = new Set(Object.keys(TOPICS)), quizCount = 20, pendingTest = false;
function buildTest() {
  const q = shuffle(QUIZ).slice(0, 28).map(quizQ);
  const cl = CLD_GEN.signs(4).concat(CLD_GEN.loops(4), CLD_GEN.chains(4));
  return shuffle([...q, ...cl]);
}
VIEWS.quiz = function () {
  const wrap = h('section', null);
  const ALL = Object.keys(TOPICS);
  function menu() {
    keyHandler = null;
    const counts = {}; QUIZ.forEach(q => counts[q[0]] = (counts[q[0]] || 0) + 1);
    const chips = h('div', { class: 'filters' });
    function paint() {
      const allOn = quizTopics.size === ALL.length;
      chips.replaceChildren(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(allOn), onclick: () => { quizTopics = new Set(ALL); paint(); } }, 'All'),
        ...ALL.filter(t => counts[t]).map(t => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!allOn && quizTopics.has(t)), onclick: () => {
          if (quizTopics.size === ALL.length) quizTopics = new Set([t]); else if (quizTopics.has(t)) { quizTopics.delete(t); if (!quizTopics.size) quizTopics = new Set(ALL); } else quizTopics.add(t);
          paint(); } }, `${TOPICS[t]} (${counts[t]})`)));
    }
    paint();
    const cnt = h('select', { id: 'quizCount', 'aria-label': 'Number of questions' }, [10, 20, 40, 999].map(n => h('option', { value: n, text: n === 999 ? 'All' : `${n} questions` })));
    cnt.value = String(quizCount); cnt.addEventListener('change', () => quizCount = Number(cnt.value));
    const hist = S.tests.slice(-5).reverse();
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Quiz' }), h('p', { class: 'muted', text: `${QUIZ.length} exam-style questions, plus generated causal-diagram questions in the mixed test.` })),
      h('div', { class: 'sheet stack' },
        h('span', { class: 'label', text: 'Mixed test · 40 questions · 40 minutes' }),
        h('h3', { text: 'All sessions, no feedback until the end' }),
        h('p', { class: 'muted', text: 'The slides don\'t give the Hub exam format, so this is a practice format: 28 course questions + 12 causal-diagram questions. You can go back with Previous or the arrow keys.' }),
        hist.length ? h('p', null, h('b', { text: 'Last attempts: ' }), hist.map(m => `${m.score}/40`).join(' · ')) : null,
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: startTest }, 'Start the mixed test'))),
      h('div', { class: 'sheet stack' },
        h('span', { class: 'label', text: 'Practice quiz · instant feedback' }),
        h('p', { class: 'muted', text: 'Tap one topic to focus on it, tap more to add them.' }), chips,
        h('div', { class: 'row' }, cnt, h('button', { class: 'btn primary', type: 'button', onclick: () => startPractice() }, 'Start practice'),
          S.quizBest != null ? h('span', { class: 'muted', text: `Best: ${S.quizBest}%` }) : null)));
  }
  function startPractice(qs) {
    qs = qs || shuffle(QUIZ.filter(q => quizTopics.has(q[0]))).slice(0, quizCount).map(quizQ);
    wrap.replaceChildren(runner({ title: 'Practice quiz', qs, mode: 'practice',
      onFinish: (c, n) => { window.trackEvent && window.trackEvent('sgc-practice-quiz', 'Finished: sgc-practice-quiz'); const p = pct(c, n); if (n >= 10 && (S.quizBest == null || p > S.quizBest)) { S.quizBest = p; save(); } },
      onBack: menu, retry: w => startPractice(w), restart: () => startPractice() }));
  }
  function startTest() {
    wrap.replaceChildren(runner({ title: 'Mixed test', qs: buildTest(), mode: 'exam', minutes: 40,
      onFinish: c => { window.trackEvent && window.trackEvent('sgc-mixed-test', 'Finished: sgc-mixed-test'); S.tests.push({ score: c }); S.tests = S.tests.slice(-20); save(); },
      onBack: menu, retry: w => wrap.replaceChildren(runner({ title: 'Mistakes from the test', qs: w, mode: 'practice', onBack: menu, restart: startTest })), restart: startTest }));
  }
  if (pendingTest) { pendingTest = false; startTest(); } else menu();
  return wrap;
};
