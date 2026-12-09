/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.setAttribute('class', v);
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
// replaceChildren with lists and empty slots: lists are flattened, null and false are skipped
const put = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CH = Object.fromEntries(CHAPTERS.map(c => [c.id, c]));
const chapTitle = id => CH[id].title;   // chapters are named by their title, as the other courses do

/* ================= storage (per-viewer convenience) ================= */
const KEY = 'macro-lab-v1';
let S = { fc: {}, deck: 'all', chap: 'c2', mcqBest: null, mcqLast: null, mcqDone: 0, mcq: null, pick: null, len: 20, cases: {}, exams: [], exam: null, open: null, fchap: 'all' };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
// chapters came later (5 in November 2026, then 6, 7 and 8): an MCQ choice that had every earlier chapter ticked gets the new ones, once
// (S.chs is the number of chapters the saved choice knew)
if (S.pick && (S.chs || (S.pick.includes('c5') ? 4 : 3)) < CHAPTERS.length) {
  const had = S.chs || (S.pick.includes('c5') ? 4 : 3);
  CHAPTERS.slice(had).forEach((c, k) => { if (CHAPTERS.slice(0, had + k).every(x => S.pick.includes(x.id))) S.pick.push(c.id); });
}
S.chs = CHAPTERS.length;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= shell ================= */
const shell = RH.shell({ course: 'macro', color: '#d99a1e', hero: '#hero' });

/* ================= router ================= */
const VIEWS = {};
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  let v = location.hash.slice(1); if (!VIEWS[v]) v = 'home'; window.scrollTo(0, 0);
  const app = $('#app'); app.replaceChildren();
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  shell.show(v, node);
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));
addEventListener('hashchange', render);

/* ================= OVERVIEW: the hero and one line of progress, as on the other courses ================= */
VIEWS.home = function () {
  let confirmBox = null;
  const resetBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('span', { class: 'confirm' }, 'Erase your progress on this device?',
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = { fc: {}, deck: 'all', chap: 'c2', mcqBest: null, mcqLast: null, mcqDone: 0, mcq: null, pick: null, len: 20, cases: {}, exams: [], exam: null, open: null, fchap: 'all' }; save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  const stat = (v, l) => h('span', null, h('b', { text: v }), ' ' + l);
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: 'Macroeconomics' }),
      h('p', { text: 'How economic activity is measured, what drives consumption, saving and investment, where growth comes from, and what causes inflation. Learn each chapter, then practise with MCQs, and sit the final exam in its own format with new numbers every time.' }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => go('learn') }, 'Start learning'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('exam') }, 'Final exam'))),
    h('div', { class: 'progress' },
      stat(`${(S.exams || []).length}`, 'exams done'),
      stat(S.mcqBest != null ? `${S.mcqBest}%` : '—', 'best MCQ'),
      resetBtn));
};

/* ================= LEARN ================= */
// The chapters slide round without end, the open one always in the middle: the arrows, a drag or swipe, a sideways scroll
// or the arrow keys open the chapter that comes to the middle, and a side card comes to the middle when tapped. The strip is
// a ring of 2R + 1 cards around the open one (the cards past its neighbours are inert); --shift and --drag move it (m_head.html).
// A slide opens the new chapter at once: the view is drawn again and the strip carries on from where the old one stood.
const RING = 3, STILL = matchMedia('(prefers-reduced-motion: reduce)');
let chapFrom = null;   // { n, off, focus }: the slide the redrawn strip finishes
const ARROW = d => {   // the hub's chevrons
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', d); svg.append(path);
  return svg;
};
/* the key notions of Learn, in bold the first time each one comes up in a paragraph or list item. In French the text
   is the dictionary's sentence (uiT) and each notion is found by its French name, so the sentence stays whole */
const KEY_TERMS = ['gross domestic product', 'GDP', 'gross national product', 'GNP', 'aggregate demand', 'aggregate supply',
  'consumption', 'disposable income', 'saving', 'marginal propensity to consume', 'average propensity to consume', 'break-even income', 'multiplier', 'investment',
  'interest rate', 'real GDP', 'nominal GDP', 'GDP per capita', 'purchasing power parity', 'PPP', 'Human Development Index',
  'economic growth', 'growth rate', 'inflation', 'deflation', 'stagflation', 'hyperinflation', 'consumer price index',
  'real interest rate', 'nominal interest rate', 'quantity theory of money', 'Phillips curve', 'unemployment rate',
  'unemployment', 'labor force', 'frictional unemployment', 'structural unemployment', 'cyclical unemployment',
  'involuntary unemployment', 'voluntary unemployment', 'potential GDP', 'full employment', 'budget balance',
  'government debt', 'tax wedge', 'Laffer curve', 'automatic stabilizers', 'fiscal policy', 'monetary policy',
  'transmission mechanism', 'central bank', 'greenhouse gas', 'climate change', 'Paris Agreement', 'biodiversity',
  'planetary boundaries', 'tragedy of the commons', 'externality', 'Pigouvian tax', 'polluter pays principle',
  'sustainable development', 'circular economy',
  'income', 'wages', 'wage', 'minimum wage', 'profits', 'value added', 'intermediate consumption', 'final consumption', 'output',
  'production', 'household', 'firm', 'economic agents', 'leakages', 'injections', 'fiscal stimulus', 'public spending',
  'taxes', 'recession', 'budget deficit', 'budget surplus', 'public debt', 'productivity', 'labor market', 'money supply',
  'price level', 'real wage', 'natural resources', 'exports', 'imports', 'net exports', 'Keynesian', 'monetarist',
  'classical model', 'wage-price spiral', 'cost-push inflation', 'demand-led inflation', 'Solow', 'Schumpeter',
  'carbon price', 'emissions', 'Pigou', 'Coase', 'transaction costs', 'Ostrom', 'precautionary principle',
  'strong sustainability', 'Phillips', 'tax revenues', 'expenditure'];
const emph = t => {
  const fr = (window.UI_LANG || 'en') !== 'en';
  const shown = fr ? window.uiT(t) : t, low = shown.toLowerCase(), taken = [];
  const word = i => /[\p{L}\d]/u.test(low[i] || '');
  for (const k of KEY_TERMS.slice().sort((a, b) => b.length - a.length)) {   // longest first: "unemployment rate" before "unemployment"
    const label = (fr ? window.uiT(k) : k).toLowerCase();
    let at = low.indexOf(label);
    while (at >= 0 && (word(at - 1) || word(at + label.length))) at = low.indexOf(label, at + 1);
    if (!label || at < 0 || taken.some(([a, b]) => at < b && a < at + label.length)) continue;
    taken.push([at, at + label.length]);
  }
  const out = []; let last = 0;
  for (const [a, b] of taken.sort((x, y) => x[0] - y[0])) { out.push(shown.slice(last, a), h('b', { text: shown.slice(a, b) })); last = b; }
  out.push(shown.slice(last)); return out;
};
// the French page draws its Learn once the dictionary is in (the first draw may have come before it)
window.addEventListener('i18n:ready', () => { if (typeof render === 'function') render(); });

VIEWS.learn = function () {
  const c = CH[S.chap] || CHAPTERS[0], N = CHAPTERS.length, at = CHAPTERS.indexOf(c);
  const track = h('div', { class: 'chapnav' }, Array.from({ length: 2 * RING + 1 }, (_, k) => {
    const x = CHAPTERS[((at + k - RING) % N + N) % N];
    return h('button', { class: 'chapbtn', type: 'button', 'data-ch': x.id, 'aria-pressed': String(k === RING), inert: Math.abs(k - RING) > 1,
      onclick: () => slide(k - RING, k === RING ? null : 'mid') }, h('b', { text: x.title }));
  }));
  const view = h('div', { class: 'chapview', role: 'group', 'aria-label': 'Chapters' }, track);
  const mid = () => track.children[RING], step = () => mid().offsetWidth + 10;   // a card and the gap (--gap)
  function slide(n, focus) {   // n chapters on (back if negative); 0 brings a short drag back
    n = Math.max(1 - RING, Math.min(RING - 1, n));
    if (!n) { track.classList.add('sliding'); track.style.setProperty('--drag', '0px'); return; }
    const r = mid().getBoundingClientRect(), v = view.getBoundingClientRect();   // where the middle card stands now, off its place
    chapFrom = { n, off: r.left - v.left - (v.width - r.width) / 2, focus };
    S.chap = CHAPTERS[((at + n) % N + N) % N].id; save(); render();
  }
  track.style.setProperty('--shift', RING);
  if (chapFrom) {
    const f = chapFrom; chapFrom = null;
    if (!STILL.matches) {
      track.style.setProperty('--shift', RING - f.n); track.style.setProperty('--drag', f.off + 'px');
      queueMicrotask(() => {   // render() has put the view in the page by now: its first style is the old place
        void track.offsetWidth; track.classList.add('sliding');
        track.style.setProperty('--shift', RING); track.style.setProperty('--drag', '0px');
      });
    }
    if (f.focus) queueMicrotask(() => (f.focus === 'mid' ? mid() : nav.querySelector(f.focus)).focus({ preventScroll: true }));
  }
  track.addEventListener('transitionend', e => { if (e.target === track) track.classList.remove('sliding'); });
  let drag = null, dragged = false, wheelLast = 0, armed = true;
  view.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, v: 0, lx: e.clientX, lt: performance.now() };
  });
  view.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.moved = true; view.setPointerCapture(drag.id); view.classList.add('dragging'); track.classList.remove('sliding');
    }
    const now = performance.now(); drag.v = (e.clientX - drag.lx) / Math.max(now - drag.lt, 1); drag.lx = e.clientX; drag.lt = now;
    const lim = (RING - 1) * step();
    track.style.setProperty('--drag', Math.max(-lim, Math.min(lim, dx)) + 'px');
  });
  const endDrag = () => {
    const d = drag; drag = null;
    if (!d || !d.moved) return;
    dragged = true; setTimeout(() => dragged = false, 0); view.classList.remove('dragging');
    const v = performance.now() - d.lt > 90 ? 0 : d.v;   // a flick carries on one chapter at most (a hand that stopped does not)
    slide(-Math.round((parseFloat(track.style.getPropertyValue('--drag')) || 0) / step() + Math.max(-1, Math.min(1, v * 0.35))));
  };
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  view.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  view.addEventListener('wheel', e => {   // a sideways scroll (a trackpad swipe) moves one chapter; an up-and-down scroll is the page's
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now(); if (now - wheelLast > 220) armed = true; wheelLast = now;
    if (armed && Math.abs(e.deltaX) > 6) { armed = false; slide(Math.sign(e.deltaX)); }
  }, { passive: false });
  view.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); slide(d, 'mid'); }
  });
  const nav = h('div', { class: 'chapslide' }, view,
    h('div', { class: 'dock lg chapdock' },
      h('button', { class: 'chaparrow chapprev', type: 'button', 'aria-label': 'Previous chapter', onclick: () => slide(-1, '.chapprev') }, ARROW('M15 5l-7 7 7 7')),
      h('button', { class: 'chaparrow chapnext', type: 'button', 'aria-label': 'Next chapter', onclick: () => slide(1, '.chapnext') }, ARROW('M9 5l7 7-7 7'))));
  const sec = s => h('article', { class: 'sheet lsec' },
    h('h3', { text: s.t }),
    (s.p || []).map(t => h('p', null, ...emph(t))),
    s.f ? h('div', { class: 'formulas' }, s.f.map(([l, f]) => h('div', { class: 'formula' }, h('span', { text: l }), h('b', null, eqNode(f))))) : null,
    s.lh ? h('p', { class: 'lh', text: s.lh }) : null,
    s.list ? h('ul', null, s.list.map(t => h('li', null, ...emph(t)))) : null,
    s.table ? h('div', { class: 'tw' }, h('table', { class: 'ltable' }, h('thead', null, h('tr', null, s.table.head.map(t => h('th', { text: t })))),
      h('tbody', null, s.table.rows.map(r => h('tr', null, r.map((t, k) => h('td', { class: k && /^[\d.,%–\s]+%?$/.test(t) ? 'r' : null, text: t }))))))) : null,
    s.ex ? h('div', { class: 'example' }, h('h4', { text: s.ex.t }), h('div', { class: 'tw' }, h('table', { class: 'ltable' }, h('tbody', null, s.ex.rows.map(([a, b]) => h('tr', null, h('td', { text: a }), h('td', { class: 'r', text: b })))))),
      s.ex.note ? h('p', { class: 'muted', text: s.ex.note }) : null) : null,
    s.key ? h('p', { class: 'key' }, ...emph(s.key)) : null);
  const i = CHAPTERS.indexOf(c);
  return h('section', null, nav,
    h('div', { class: 'stack' }, RH.voice.mount('macro', c.id), h('h2', { text: c.title }), h('p', { class: 'muted', text: c.lead })),
    c.sections.map(sec),
    h('div', { class: 'row center' },
      i < CHAPTERS.length - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { S.chap = CHAPTERS[i + 1].id; save(); render(); } }, 'Next chapter') : null));
};

/* An equation line with every " / " drawn as a stacked fraction. An operand is a (bracketed group), its brackets dropped, or a run
   of characters without spaces: the data brackets multi-word operands. The whole line is the aria-label, read in one piece. */
const eqNode = text => {
  const kids = []; const g = t => t.replace(/× /g, '×' + String.fromCharCode(160)); let s = text, m;
  while ((m = / \/ /.exec(s))) {
    const e = m.index, r = e + m[0].length;
    let l, num, j, den;
    if (s[e - 1] === ')') { l = e - 1; for (let d = 0; l >= 0; l--) { if (s[l] === ')') d++; else if (s[l] === '(' && --d === 0) break; } num = s.slice(l + 1, e - 1); }
    else { l = s.slice(0, e).search(/\S+$/); num = s.slice(l, e); }
    if (s[r] === '(') { j = r; for (let d = 0; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) break; } den = s.slice(r + 1, j); j++; }
    else { den = s.slice(r).match(/^[^\s,]+/)[0]; j = r + den.length; }
    const frac = h('span', { class: 'frac' }, h('span', { class: 'num', text: num }), h('span', { class: 'den', text: den }));
    // a trailing "× 100" stays with its fraction, so it never drops onto a line of its own
    const tail = s.slice(j).match(/^ × \S+/);
    kids.push(g(s.slice(0, l)), tail ? h('span', { class: 'eq-g' }, frac, g(tail[0])) : frac);
    s = s.slice(j + (tail ? tail[0].length : 0));
  }
  return h('span', { class: 'eq', role: 'math', 'aria-label': text }, kids, g(s));
};

/* ================= FORMULAS: every equation of the course, by chapter ================= */
VIEWS.formulas = function () {
  const pick = CH[S.fchap] ? S.fchap : 'all';
  const card = f => h('article', { class: 'sheet fcell' },
    h('h4', { text: f.name }), h('div', { class: 'feq' }, eqNode(f.eq)), h('p', { class: 'why', text: f.why }),
    f.ex ? h('p', { class: 'fex' }, h('small', { text: 'Example' }), h('span', { text: f.ex })) : null);
  return h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Formulas' }),
      h('p', { class: 'muted', text: 'Every equation of the course in one place, with a line on what it means. Read the line under the equation, then check it on the example.' })),
    h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Chapters' }, [['all', 'All chapters'], ...CHAPTERS.filter(c => FORMULAS.some(g => g.ch === c.id)).map(c => [c.id, c.title])].map(([id, t]) =>   // a chapter with no equation (8) has no pill
      h('button', { class: 'chip', type: 'button', 'aria-pressed': String(pick === id), onclick: () => { S.fchap = id; save(); render(); } }, t))),
    FORMULAS.filter(g => pick === 'all' || g.ch === pick).map(g => h('div', { class: 'stack fgroup', 'data-ch': g.ch },
      h('h3', { text: chapTitle(g.ch) }), h('div', { class: 'fgrid' }, g.items.map(card)))));
};

/* ================= MCQ: pick the chapters and the length, then every question on one page ================= */
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
VIEWS.mcq = function () {
  const run = S.mcq, wrap = h('section', null);
  let barPct = null;   // the last width of the progress fill, so the next one glides from it
  if (!run) {   // the start page
    const pick = new Set(S.pick && S.pick.length ? S.pick : CHAPTERS.map(c => c.id));
    const bankOf = id => QUIZ.filter(q => q[0] === id).length;
    const draw = () => {
      const pool = CHAPTERS.filter(c => pick.has(c.id)).reduce((s, c) => s + bankOf(c.id), 0), n = Math.min(S.len, pool);
      const toggle = c => { const b = h('button', { class: 'mcq-ch', type: 'button', 'aria-pressed': String(pick.has(c.id)),
        onclick: () => { if (pick.has(c.id) && pick.size > 1) pick.delete(c.id); else pick.add(c.id); S.pick = [...pick]; save(); draw(); } },
        h('span', { class: 'tick', 'aria-hidden': 'true' }), h('b', { text: c.title }), h('small', { text: `${bankOf(c.id)} questions` }));
        b.querySelector('.tick').innerHTML = CHECK; return b; };
      put(wrap,
        h('div', { class: 'mcq-start', id: 'hero' },
          h('div', { class: 'mcq-intro' }, h('h1', { text: 'Test yourself' }),
            h('p', { text: 'Questions from the course, mixed at random. Answer them in any order on one page, then see your score and the reason for every answer.' })),
          h('div', { class: 'mcq-set' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Chapters' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Chapters' }, CHAPTERS.map(toggle))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Length' }),
              h('div', { class: 'mcq-len', role: 'radiogroup', 'aria-label': 'Length' }, [10, 20, 30].map(x => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.len === x), onclick: () => { S.len = x; save(); draw(); } },
                h('b', { text: String(x) }), h('small', { text: `about ${Math.round(x * 0.6)} min` }))))),
            h('button', { class: 'btn primary mcq-go', type: 'button', onclick: () => {
              const ids = QUIZ.map((_, i) => i).filter(i => pick.has(QUIZ[i][0]));
              S.mcq = { ids: shuffle(ids).slice(0, n).map(i => ({ i, order: shuffle([0, 1, 2, 3]) })), ans: {}, done: false }; save(); render(); } }, `Start: ${n} questions`))),
        h('div', { class: 'facts' },
          h('div', { class: 'fact' }, h('b', { text: S.mcqBest != null ? `${S.mcqBest}%` : '—' }), h('span', { text: 'your best score' })),
          h('div', { class: 'fact' }, h('b', { text: S.mcqLast != null ? `${S.mcqLast}%` : '—' }), h('span', { text: 'your last score' })),
          h('div', { class: 'fact' }, h('b', { text: String(S.mcqDone || 0) }), h('span', { text: 'MCQs finished' }))));
    };
    draw(); return wrap;
  }
  const N = run.ids.length, answered = () => Object.keys(run.ans).length, right = k => run.ans[k] === 0;
  function submit() {
    run.done = true; const correct = run.ids.filter((_, k) => right(k)).length, p = Math.round(correct / N * 100);
    if (S.mcqBest == null || p > S.mcqBest) S.mcqBest = p;
    S.mcqLast = p; S.mcqDone = (S.mcqDone || 0) + 1; run.wrongOnly = false;
    save(); draw(); window.scrollTo(0, 0);
    window.trackEvent && window.trackEvent('macro-mcq', 'Finished: macro-mcq');
    window.RH && RH.progress && RH.progress.record({ course: 'macro', mode: 'mcq', score: correct, max: N });   // for the account dashboard
  }
  function draw() {
    const correct = run.ids.filter((_, k) => right(k)).length, pct = Math.round(correct / N * 100);
    const qs = run.ids.map(({ i, order }, k) => {
      const q = QUIZ[i];
      if (run.done && run.wrongOnly && right(k)) return null;
      return h('article', { class: 'mq' + (run.done ? (right(k) ? ' ok' : ' no') : run.ans[k] != null ? ' done' : ''), 'data-q': i },
        h('div', { class: 'mq-top' }, h('span', { class: 'mq-n', text: String(k + 1) }), h('span', { class: 'mq-ch', text: chapTitle(q[0]) })),
        h('p', { class: 'mq-q', text: q[1] }),
        h('div', { class: 'opts' }, order.map((o, j) => h('button', { class: 'opt' + (run.done ? (o === 0 ? ' right' : run.ans[k] === o ? ' wrong' : '') : ''), type: 'button', disabled: run.done ? true : null, 'data-o': o,
          'aria-pressed': String(run.ans[k] === o), onclick: () => { run.ans[k] = o; save(); draw(); } }, h('span', { class: 'key2', text: 'ABCD'[j] }), h('span', { text: q[2 + o] })))),
        run.done ? h('p', { class: 'why' }, h('span', { class: 'pill ' + (right(k) ? 'ok' : 'err'), text: right(k) ? 'Right' : run.ans[k] == null ? 'Not answered' : 'Wrong' }), ' ', q[6]) : null);
    });
    const again = () => { S.mcq = null; save(); render(); };
    if (run.done) {
      const per = CHAPTERS.map(c => { const ks = run.ids.map((x, k) => [x, k]).filter(([x]) => QUIZ[x.i][0] === c.id); return [c, ks.filter(([, k]) => right(k)).length, ks.length]; }).filter(([, , n]) => n);
      const wrong = N - correct;
      put(wrap,
        h('div', { class: 'rh-hero wide stack score', id: 'hero' },
          h('div', { class: 'ring', style: `--p:${pct}`, role: 'img', 'aria-label': `${pct}%` }, h('b', { class: 'num', text: `${pct}%` })),
          h('h1', { class: 'num', text: `${correct} / ${N}` }),
          h('p', { text: pct >= 80 ? 'Very good. Read the reasons to lock it in.' : pct >= 50 ? 'Good start. Read the reasons under the questions you missed.' : 'Keep going: read the reasons, then go back to Learn.' }),
          h('div', { class: 'doms' }, per.map(([c, r, n]) => h('div', { class: 'dom' }, h('span', { text: c.title }), h('div', { class: 'bar' }, h('i', { style: `width:${r / n * 100}%` })), h('b', { class: 'num', text: `${r} / ${n}` })))),
          h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'New MCQ'),
            wrong ? h('button', { class: 'btn', type: 'button', 'aria-pressed': String(!!run.wrongOnly), onclick: () => { run.wrongOnly = !run.wrongOnly; save(); draw(); } }, run.wrongOnly ? 'Show every question' : 'Show only my mistakes') : null)),
        qs, h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'New MCQ')));
      return;
    }
    let ask = null;
    // the fill keeps the width it had and glides to the new one after the redraw (see below)
    const pctNow = answered() / N * 100, fill = h('i', { style: `width:${barPct == null ? pctNow : barPct}%` }), bar = h('div', { class: 'mq-bar' }, fill);
    const sub = h('button', { class: 'btn primary', type: 'button', onclick: () => {
      if (answered() === N) return submit();
      if (ask) return;
      ask = h('span', { class: 'confirm' }, 'Some questions have no answer. Submit anyway?', h('button', { class: 'btn small', type: 'button', onclick: submit }, 'Submit'), h('button', { class: 'btn small ghost', type: 'button', onclick: () => { ask.remove(); ask = null; } }, 'Keep answering'));
      foot.before(ask); } }, 'Submit');
    const quit = h('button', { class: 'btn ghost small', type: 'button', onclick: again }, 'Leave this MCQ');
    const foot = h('div', { class: 'mq-foot' }, h('div', { class: 'count' }, h('span', { text: `${answered()} / ${N} answered` }), bar), sub);
    put(wrap, h('div', { class: 'row' }, h('h2', { text: 'Test yourself' }), h('span', { class: 'grow' }), quit), qs, foot);
    if (barPct != null && barPct !== pctNow) { void fill.offsetWidth; fill.style.width = pctNow + '%'; }   // glide
    barPct = pctNow;
  }
  draw(); return wrap;
};

/* ================= EXAM: the final exam in its format, with new numbers and an essay topic every time (m2_exam.js) ================= */
const EXAM_MS = 120 * 60 * 1000;   // two hours
let examClock = null;
const examLang = () => (window.UI_LANG === 'fr' ? 'fr' : 'en');
const examDate = t => new Date(t).toLocaleDateString(tx('en-GB', 'fr-FR'), { day: 'numeric', month: 'short', year: 'numeric' });
const clockText = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const examRules = () => [
  tx('2 hours. The timer starts when you press Start, and the paper is handed in at 0:00.', '2 heures. Le chronomètre démarre au bouton Commencer, et l\'épreuve est rendue à 0:00.'),
  tx('No documents and no appendix.', 'Aucun document et aucune annexe.'),
  tx('Non-programmable calculator (one of the 4 models approved by EDHEC).', 'Calculatrice non programmable (l\'un des 4 modèles approuvés par l\'EDHEC).'),
  tx('Marked out of 20: Part 1 (exercises) 12 points, Part 2 (essay) 8 points.', 'Noté sur 20 : partie 1 (exercices) 12 points, partie 2 (dissertation) 8 points.'),
  tx('The written answers are marked by the AI against key ideas; the figures are checked to two decimal places.', 'Les réponses écrites sont corrigées par l\'IA selon des idées clés ; les chiffres sont vérifiés à deux décimales.')];

// the marks of a paper: each item's points, and the totals out of 12 (Part 1) and 8 (Part 2)
function scoreOf(run, items) {
  const num = gradeNumeric(items, run.ans), pts = {};
  for (const it of items) pts[it.id] = it.kind === 'num' ? num[it.id] : writtenPts(it, run.ai);
  const p2 = pts.essay || 0, p1 = Object.entries(pts).filter(([id]) => id !== 'essay').reduce((s, [, v]) => s + v, 0);
  return { pts, p1: rnd(p1, 2), p2: rnd(p2, 2), total: rnd(p1 + p2, 2) };
}

VIEWS.exam = function () {
  clearInterval(examClock); examClock = null;
  const run = S.exam;
  if (!run) return examIntro();
  const P = paperOf(run.seed), items = itemsOf(P, examLang());
  if (run.phase === 'paper') return examPaper(run, P, items);
  if (run.phase === 'done') return examResults(run, items);
  return examMarking(run);
};

function examIntro() {
  const past = S.exams || [];
  const start = () => { S.exam = { seed: Math.floor(Math.random() * 4294967296), start: Date.now(), ans: {}, phase: 'paper' }; save(); render(); };
  const stat = (v, l) => h('div', { class: 'exam-stat' }, h('b', { text: v }), h('span', { text: l }));
  return h('section', { class: 'exam-intro' },
    h('div', { class: 'mcq-start' },
      h('div', { class: 'mcq-intro' },
        h('h1', { text: tx('Final exam', 'Examen final') }),
        h('p', { text: tx('The course\'s final exam in its own format: new numbers and a new essay topic every time.',
          'L\'examen final du cours, dans son format : de nouveaux chiffres et un nouveau sujet de dissertation à chaque fois.') }),
        h('div', { class: 'exam-stats' }, stat('2 h', tx('no documents', 'sans documents')), stat('20', tx('points', 'points')), stat(String(past.length), tx('exams finished', 'examens terminés')))),
      h('div', { class: 'mcq-set' },
        h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Rules', 'Règles') }),
          h('ul', { class: 'exam-rules' }, examRules().map(t => h('li', { text: t })))),
        h('button', { class: 'btn primary mcq-go', type: 'button', onclick: start }, tx('Start the exam', 'Commencer l\'examen')))),
    past.length ? h('div', { class: 'sheet stack exam-past' }, h('h3', { text: tx('Past exams', 'Examens passés') }),
      h('ul', { class: 'past' }, past.map(e => h('li', null,
        h('span', { text: examDate(e.date) }), h('b', { class: 'num', text: `${sf(e.total)} / 20` }),
        h('button', { class: 'btn small ghost', type: 'button', onclick: () => { S.exam = Object.assign({}, e, { phase: 'done', review: true }); save(); render(); } }, tx('Open', 'Ouvrir')))))) : null);
}

function examPaper(run, P, items) {
  const A = run.ans;
  const inp = (id, unit) => h('span', { class: 'exam-field' }, h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'exam-in', 'aria-label': id, value: A[id] ?? '', oninput: e => { A[id] = e.target.value; save(); } }), unit ? h('span', { class: 'unit', text: unit }) : null);
  const area = (id, rows, label) => h('textarea', { class: 'exam-area', rows, maxlength: 2500, 'aria-label': label, oninput: e => { A[id] = e.target.value; save(); words(); } }, A[id] ?? '');
  const wc = h('span', { class: 'exam-words muted', text: '' });
  const words = () => { const n = (A.essay || '').trim().split(/\s+/).filter(Boolean).length; wc.textContent = tx(`${n} words`, `${n} mots`); };
  const clock = h('span', { class: 'exam-clock', id: 'examClock', text: clockText(run.start + EXAM_MS - Date.now()) });
  const tick = () => {
    const left = run.start + EXAM_MS - Date.now(), el = $('#examClock');
    if (el) el.textContent = clockText(left);
    if (left <= 0) submitExam('time');
  };
  examClock = setInterval(tick, 1000);
  // a question: a figure in a box with its unit, or a written answer
  const answer = it => (it.kind === 'num' ? inp(it.id, it.unit) : area(it.id, 3, it.id));
  const q = (it, key) => h('div', { class: 'exam-q' }, h('p', { class: 'cq-q', text: it.text }), hint(key, it.id), answer(it));
  // a data table of the exercise: the first column names the row, the others are the values
  const dataTable = t => h('div', { class: 'tw' }, h('table', { class: 'ltable exam-t' },
    h('thead', null, h('tr', null, t.head.map((c, k) => (k ? h('th', { class: 'r', text: c }) : h('th', { text: c }))))),
    h('tbody', null, t.rows.map(r => h('tr', null, r.map((c, k) => (k ? h('td', { class: 'r', text: c }) : h('td', { text: c }))))))));
  // an answer grid: one row per question, one box per year (null = no box)
  const gridTable = (g, key) => h('div', { class: 'tw' }, h('table', { class: 'ltable exam-t' },
    h('thead', null, h('tr', null, g.head.map((c, k) => (k ? h('th', { class: 'r', text: c }) : h('th', { text: c }))))),
    h('tbody', null, g.rows.map(r => h('tr', null, h('td', null, h('span', { text: r.label }), hint(key, r.key)), r.ids.map(id => h('td', null, id ? inp(id) : h('span', { class: 'muted', text: '—' }))))))));
  // the "?" of a question: the method, shown on demand (never the answer)
  const hint = (key, id) => {
    const text = HINTS[`${key}.${id}`] || (id === 'essay' ? HINTS.essay : null);
    if (!text) return null;
    const box = h('p', { class: 'exam-hint', hidden: true, text: text[examLang()] });
    const btn = h('button', { class: 'exam-hint-btn', type: 'button', 'aria-expanded': 'false', 'aria-label': tx('Method for this question', 'Méthode pour cette question'), text: '?',
      onclick: e => { box.toggleAttribute('hidden'); e.currentTarget.setAttribute('aria-expanded', String(!box.hasAttribute('hidden'))); } });
    return h('div', { class: 'exam-hint-wrap' }, btn, box);
  };
  words(); tick();
  // a grid is answered in its boxes only: its questions are not repeated below it
  const family = fam => {
    const inGrid = new Set(fam.grid ? fam.grid.rows.flatMap(r => r.ids).filter(Boolean) : []);
    return h('div', { class: 'sheet stack' },
      h('h4', { text: fam.title }),
      h('p', { text: fam.lead }),
      fam.list ? h('ul', null, fam.list.map(t => h('li', { text: t }))) : null,
      fam.table ? dataTable(fam.table) : null,
      fam.grid ? gridTable(fam.grid, fam.key) : null,
      fam.qs.filter(x => !inGrid.has(x.id)).map(x => q(x, fam.key)));
  };
  const essay = items.find(it => it.id === 'essay');
  return h('section', { class: 'exam' },
    h('div', { class: 'row exam-top' }, h('h2', { text: tx('Final exam', 'Examen final') }), h('span', { class: 'grow' }), clock,
      h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam('hand-in') }, tx('Hand in the exam', 'Rendre l\'examen'))),
    h('h3', { class: 'exam-part', text: tx('Part 1: exercises (12 points)', 'Partie 1 : exercices (12 points)') }),
    family(P.ex1),
    family(P.ex2),
    h('h3', { class: 'exam-part', text: tx('Part 2: essay (8 points)', 'Partie 2 : dissertation (8 points)') }),
    h('div', { class: 'sheet stack' },
      h('p', { text: essay.text }), hint('', 'essay'),
      h('p', { class: 'muted', text: tx('Your answer should be no longer than about 20 lines.', 'Votre réponse ne doit pas dépasser environ 20 lignes.') }),
      area('essay', 12, 'essay'), wc),
    h('div', { class: 'mq-foot' }, h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam('hand-in') }, tx('Hand in the exam', 'Rendre l\'examen'))));
}

// the paper is handed in: the numbers are checked at once, the written answers go to the AI marker
function submitExam(why) {
  const run = S.exam;
  if (!run || run.phase !== 'paper') return;
  clearInterval(examClock); examClock = null;
  run.phase = 'marking'; run.why = why; run.aiErr = null; save(); render();
  markWritten();
}
async function markWritten() {
  const run = S.exam, lang = examLang(), paper = paperOf(run.seed), items = itemsOf(paper, lang);
  try {
    run.ai = await gradeWritten(lang, items, run.ans, paper);
    run.phase = 'done'; run.date = Date.now();
    const sc = scoreOf(run, items);
    S.exams = [{ seed: run.seed, date: run.date, total: sc.total, p1: sc.p1, p2: sc.p2, ans: run.ans, ai: run.ai }].concat(S.exams || []).slice(0, 30);
    save();
    window.RH && RH.progress && RH.progress.record({ course: 'macro', mode: 'exam', score: sc.total, max: 20 });   // for the account dashboard
  } catch (e) {
    run.aiErr = true; save();
  }
  if (location.hash.slice(1) === 'exam') render();
}

function examMarking(run) {
  return h('section', { class: 'sheet stack', style: 'align-items:center;text-align:center' },
    h('h2', { text: tx('Marking your exam', 'Correction de votre examen') }),
    run.aiErr
      ? h('p', { class: 'muted', text: tx('The AI marker did not answer. Your answers are saved: try again.', 'Le correcteur IA n\'a pas répondu. Vos réponses sont enregistrées : réessayez.') })
      : h('p', { class: 'muted', text: tx('The figures are checked; the written answers are being marked by the AI.', 'Les chiffres sont vérifiés ; les réponses écrites sont en cours de correction par l\'IA.') }),
    h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: e => { e.currentTarget.disabled = true; run.aiErr = null; save(); markWritten(); render(); } }, tx('Mark the written answers', 'Corriger les réponses écrites'))));
}

function examResults(run, items) {
  const sc = scoreOf(run, items), num = gradeNumeric(items, run.ans), lang = examLang();
  const status = (it, pts) => {
    const full = pts >= it.pts - 1e-9;
    return h('span', { class: 'pill ' + (full ? 'ok' : pts > 0 ? 'mid' : 'err'), text: full ? tx('Right', 'Juste') : pts > 0 ? tx('Partly', 'En partie') : tx('Not quite', 'Pas tout à fait') });
  };
  const mark = { 1: tx('present', 'présente'), 0.5: tx('partly', 'en partie'), 0: tx('missing', 'absente') };
  const row = it => {
    const pts = sc.pts[it.id];
    if (it.kind === 'num') {
      return h('div', { class: 'cq ' + (pts >= it.pts - 1e-9 ? 'ok' : 'no') }, h('p', { class: 'cq-q', text: it.text }),
        h('div', { class: 'cq-res' }, status(it, pts), h('span', null, `${tx('Your answer', 'Votre réponse')} : `, h('span', { class: 'ans', text: run.ans[it.id] || '—' })),
          h('span', null, `${tx('Answer', 'Réponse')} : `, h('span', { class: 'ans', text: nf(it.ans, 2) + (it.unit ? ' ' + it.unit : '') })), h('span', { class: 'muted', text: `${sf(pts)} / ${sf(it.pts)}` })));
    }
    const g = (run.ai || []).find(x => x.id === it.id) || { ideas: [], comment: '' };
    return h('div', { class: 'cq ' + (pts >= it.pts - 1e-9 ? 'ok' : 'no') }, h('p', { class: 'cq-q', text: it.text }),
      h('div', { class: 'cq-res' }, status(it, pts), h('span', { class: 'muted', text: `${sf(pts)} / ${sf(it.pts)}` })),
      h('ul', { class: 'exam-ideas' }, it.ideas.map((t, k) => h('li', null, h('span', { class: 'pill ' + (g.ideas[k] === 1 ? 'ok' : g.ideas[k] === 0.5 ? 'mid' : 'err'), text: mark[g.ideas[k] ?? 0] }), ' ', t))),
      g.comment ? h('p', { class: 'why', text: g.comment }) : null,
      h('details', null, h('summary', { text: tx('Your answer', 'Votre réponse') }), h('p', { class: 'exam-text', text: run.ans[it.id] || '—' })));
  };
  const close = () => { S.exam = null; save(); render(); };
  return h('section', { class: 'stack' },
    h('div', { class: 'sheet stack', style: 'align-items:center;text-align:center' },
      h('h2', { class: 'num', text: `${sf(sc.total)} / 20` }),
      h('p', { class: 'muted', text: `${tx('Part 1', 'Partie 1')} : ${sf(sc.p1)} / 12 · ${tx('Part 2', 'Partie 2')} : ${sf(sc.p2)} / 8` }),
      h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: close }, run.review ? tx('Close', 'Fermer') : tx('Back to the exam page', 'Retour à l\'examen')))),
    h('h3', { class: 'exam-part', text: tx('Part 1: exercises', 'Partie 1 : exercices') }),
    items.filter(it => it.id !== 'essay').map(row),
    h('h3', { class: 'exam-part', text: tx('Part 2: essay', 'Partie 2 : dissertation') }),
    row(items.find(it => it.id === 'essay')));
}

render();
