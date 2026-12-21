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
let S = { fc: {}, deck: 'all', chap: 'c2', mcqBest: null, mcqLast: null, mcqDone: 0, mcq: null, pick: null, len: 20, cases: {}, exams: [], exam: null, open: null, fchap: 'all', done: {}, pct: 0, weak: {}, mcqType: 'all' };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
// chapters came later (5 in November 2026, then 6, 7 and 8): an MCQ choice that had every earlier chapter ticked gets the new ones, once
// (S.chs is the number of chapters the saved choice knew)
if (S.pick && (S.chs || (S.pick.includes('c5') ? 4 : 3)) < CHAPTERS.length) {
  const had = S.chs || (S.pick.includes('c5') ? 4 : 3);
  CHAPTERS.slice(had).forEach((c, k) => { if (CHAPTERS.slice(0, had + k).every(x => S.pick.includes(x.id))) S.pick.push(c.id); });
}
S.chs = CHAPTERS.length;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= weak spots: the MCQ questions missed, kept on this device until they are answered right twice in a row.
   An MCQ has no id, so its text is its key ('m' + a hash). S.weak = { key: { n: right in a row } } ================= */
const hashOf = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); };
const mkey = q => 'm' + hashOf(q[1]);
const weakNote = (key, ok) => { const w = S.weak || (S.weak = {}); if (!ok) w[key] = { n: 0 }; else if (w[key] && ++w[key].n >= 2) delete w[key]; };
const weakIdx = () => QUIZ.map((_, i) => i).filter(i => S.weak && S.weak[mkey(QUIZ[i])]);

/* ================= shell ================= */
const shell = RH.shell({ course: 'macro', color: '#d99a1e', hero: '#hero' });

/* ================= router ================= */
const VIEWS = {};
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  let v = location.hash.slice(1); if (v === 'formulas') v = 'learn'; if (!VIEWS[v]) v = 'home';   // Formulas went into Learn (13 December 2026) window.scrollTo(0, 0);
  const app = $('#app'); app.replaceChildren();
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  shell.show(v, node);
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));
addEventListener('hashchange', render);

/* ================= OVERVIEW: the hero and one line of progress, as on the other courses ================= */
VIEWS.home = function () {
  const prog = RH.learn.stats(S, CHAPTERS);   // the ticks: once there is some progress, the main button picks up where the student stopped
  let confirmBox = null;
  const resetBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('span', { class: 'confirm' }, 'Erase your progress on this device?',
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = { fc: {}, deck: 'all', chap: 'c2', mcqBest: null, mcqLast: null, mcqDone: 0, mcq: null, pick: null, len: 20, cases: {}, exams: [], exam: null, open: null, fchap: 'all' }; save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: 'Macroeconomics' }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { if (prog.pct > 0) { S.chap = prog.next ? prog.next.chap : CHAPTERS[0].id; jumpTo = prog.next ? prog.next.at : null; save(); } go('learn'); } }, prog.pct > 0 ? `Continue learning · ${prog.pct}%` : 'Start learning'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('mcq') }, 'Exercises'))),
    h('div', { class: 'progress' }, resetBtn));
};

/* ================= LEARN ================= */
// The chapters slide round without end, the open one always in the middle: the arrows, a drag or swipe, a sideways scroll
// or the arrow keys open the chapter that comes to the middle, and a side card comes to the middle when tapped. The strip is
// a ring of 2R + 1 cards around the open one (the cards past its neighbours are inert); --shift and --drag move it (m_head.html).
// A slide opens the new chapter at once: the view is drawn again and the strip carries on from where the old one stood.
const RING = 3, STILL = matchMedia('(prefers-reduced-motion: reduce)');
let jumpTo = null;   // Overview's Continue: the section to scroll to once Learn is drawn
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
  const secText = s => [...(s.p || []), s.lh, ...(s.list || []), s.table && s.table.rows.map(r => r.join(' ')).join('. '), s.ex && s.ex.rows.map(r => r.join(' ')).join('. '), s.key].filter(Boolean).join(' ');
  const sec = (s, k) => h('article', { class: 'sheet lsec' },
    RH.learn.tick(S, save, CHAPTERS, c, k),
    h('h3', { text: s.t }),
    (s.p || []).map(t => h('p', null, ...emph(t))),
    formulaBox(c.id, k, s),
    s.lh ? h('p', { class: 'lh', text: s.lh }) : null,
    s.list ? h('ul', null, s.list.map(t => h('li', null, ...emph(t)))) : null,
    s.table ? h('div', { class: 'tw' }, h('table', { class: 'ltable' }, h('thead', null, h('tr', null, s.table.head.map(t => h('th', { text: t })))),
      h('tbody', null, s.table.rows.map(r => h('tr', null, r.map((t, k) => h('td', { class: k && /^[\d.,%–\s]+%?$/.test(t) ? 'r' : null, text: t }))))))) : null,
    s.ex ? h('div', { class: 'example' }, h('h4', { text: s.ex.t }), h('div', { class: 'tw' }, h('table', { class: 'ltable' }, h('tbody', null, s.ex.rows.map(([a, b]) => h('tr', null, h('td', { text: a }), h('td', { class: 'r', text: b })))))),
      s.ex.note ? h('p', { class: 'muted', text: s.ex.note }) : null) : null,
    s.key ? h('p', { class: 'key' }, ...emph(s.key)) : null,
    RH.learn.ask(s.t, () => secText(s)));
  const i = CHAPTERS.indexOf(c);
  const page = h('section', null, nav,
    RH.voice.mount('macro', c.id),   // outside the card: a glass bar inside a blurred card makes the card's text vanish
    h('div', { class: 'sheet stack lhead' }, h('h2', { text: c.title }), h('p', { class: 'muted', text: c.lead }),
      RH.learn.sheet(SHEET_OF, c)),
    c.sections.map((s, k) => sec(s, k)),
    h('div', { class: 'row center lnav' },
      h('button', { class: 'btn' + (i < CHAPTERS.length - 1 ? '' : ' primary'), type: 'button', onclick: () => {   // the MCQ with only this chapter ticked (a finished MCQ is cleared so its start screen shows)
        S.pick = [c.id]; if (S.mcq && S.mcq.done) S.mcq = null; save(); go('mcq'); } }, 'Exercise this chapter'),
      i < CHAPTERS.length - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { S.chap = CHAPTERS[i + 1].id; save(); render(); } }, 'Next chapter') : null));
  if (jumpTo != null) { const k = jumpTo; jumpTo = null; setTimeout(() => { const n = page.querySelectorAll('.lsec')[k]; if (n) n.scrollIntoView({ behavior: STILL.matches ? 'auto' : 'smooth', block: 'start' }); }, 500); }
  return page;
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

// the cheat sheet of a chapter (RH.learn.sheet), also what tools/sheets/make.py prints as PDFs
const SHEET_OF = { id: 'macro', course: 'Macroeconomics', sub: 'key ideas and every formula', chapters: CHAPTERS, title: c => c.title, lead: c => c.lead, kicker: c => 'Chapter ' + c.id.slice(1), eq: eqNode,
  of: c => ({ pts: SHEET[c.id], look: SHEET_LOOK[c.id], label: 'Formulas', head: ['Name', 'Formula'], rows: ((FORMULAS.find(g => g.ch === c.id) || {}).items || []).map(it => [it.name, it.eq]) }) };

/* ================= FORMULAS: the course's equations sit inside the lesson section that teaches them (they were their own tab until 13 December 2026) =================
   A section's own equations (s.f) are matched by their text to FORMULAS (m1_data.js), which adds what the equation means and a worked line.
   Six equations that no section shows are placed by hand in FEXTRA (chapter:section index -> names in FORMULAS). */
const normEq = t => t.replace(/\s+/g, ' ').trim();
const FBY = new Map(FORMULAS.flatMap(g => g.items.map(it => [g.ch + '|' + normEq(it.eq), it])));
const FEXTRA = { 'c2:6': ['Net foreign demand'], 'c2:10': ['Leakages and injections rarely match'], 'c7:3': ['Government debt'],
  'c7:7': ['Tax wedge with a tax on consumption'], 'c7:11': ['Cyclical balance'], 'c7:14': ['First round of a tax cut'] };
const formulaRow = (label, eq, it) => it
  ? h('div', { class: 'formula rich' }, h('span', { class: 'fname', text: it.name }), h('b', { class: 'feq' }, eqNode(eq)), h('p', { class: 'why', text: it.why }),
    it.ex ? h('p', { class: 'fex' }, h('small', { text: 'Example' }), h('span', { text: it.ex })) : null)
  : h('div', { class: 'formula' }, h('span', { text: label }), h('b', null, eqNode(eq)));
const formulaBox = (ch, k, s) => {
  const rows = (s.f || []).map(([l, f]) => formulaRow(l, f, FBY.get(ch + '|' + normEq(f))));
  for (const name of FEXTRA[ch + ':' + k] || []) { const it = FORMULAS.find(g => g.ch === ch).items.find(x => x.name === name); rows.push(formulaRow(name, it.eq, it)); }
  return rows.length ? h('div', { class: 'formulas' }, rows) : null;
};

/* ================= MCQ: pick the chapters and the length, then every question on one page ================= */
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17L4 12"/></svg>';
VIEWS.mcq = function () {
  const run = S.mcq, wrap = h('section', null);
  let barPct = null;   // the last width of the progress fill, so the next one glides from it
  if (!run) {   // the start page
    const pick = new Set(S.pick && S.pick.length ? S.pick : CHAPTERS.map(c => c.id));
    const isWeak = () => S.mcqType === 'weak' && weakIdx().length > 0;   // the drill: only the questions missed
    const bankOf = id => (isWeak() ? weakIdx().filter(i => QUIZ[i][0] === id).length : QUIZ.filter(q => q[0] === id).length);
    const paint = () => {   // the selected state changes in place: no redraw, so it glides
      wrap.querySelectorAll('.mcq-type button').forEach((b, k) => b.setAttribute('aria-checked', String((isWeak() ? 'weak' : 'all') === ['all', 'weak'][k])));
      const n = Math.min(S.len, CHAPTERS.filter(c => pick.has(c.id)).reduce((s, c) => s + bankOf(c.id), 0));
      wrap.querySelectorAll('.mcq-ch').forEach((b, k) => b.setAttribute('aria-pressed', String(pick.has(CHAPTERS[k].id))));
      wrap.querySelectorAll('.mcq-len button').forEach((b, k) => b.setAttribute('aria-checked', String([10, 20, 30][k] === S.len)));
      const go = wrap.querySelector('.mcq-go'); if (go) { go.disabled = !n; go.textContent = `Start: ${n} questions`; }
    };
    const draw = () => {
      const pool = CHAPTERS.filter(c => pick.has(c.id)).reduce((s, c) => s + bankOf(c.id), 0), n = Math.min(S.len, pool);
      const toggle = c => { const b = h('button', { class: 'mcq-ch', type: 'button', 'aria-pressed': String(pick.has(c.id)),
        onclick: () => { if (pick.has(c.id) && pick.size > 1) pick.delete(c.id); else pick.add(c.id); S.pick = [...pick]; save(); paint(); } },
        h('span', { class: 'tick', 'aria-hidden': 'true' }), h('b', { text: c.title }));
        b.querySelector('.tick').innerHTML = CHECK; return b; };
      put(wrap,
        h('div', { class: 'mcq-start', id: 'hero' },
          h('div', { class: 'mcq-intro' }, h('h1', { text: 'Test yourself' }),
            h('p', { text: 'Mixed questions from the course, on one page.' })),
          h('div', { class: 'mcq-set' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Type' }),
              h('div', { class: 'mcq-len two mcq-type', role: 'radiogroup', 'aria-label': 'Type' }, [['all', 'Mixed', 'all questions'], ['weak', 'Weak spots', weakIdx().length ? `${weakIdx().length} to review` : 'none yet']].map(([k, l, sm]) => h('button', { type: 'button', role: 'radio',
                'aria-checked': String((isWeak() ? 'weak' : 'all') === k), disabled: k === 'weak' && !weakIdx().length ? true : null, onclick: () => { S.mcqType = k; save(); paint(); } }, h('b', { text: l }), h('small', { text: sm }))))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Chapters' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Chapters' }, CHAPTERS.map(toggle))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Length' }),
              h('div', { class: 'mcq-len', role: 'radiogroup', 'aria-label': 'Length' }, [10, 20, 30].map(x => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.len === x), onclick: () => { S.len = x; save(); paint(); } },
                h('b', { text: String(x) }), h('small', { text: `about ${Math.round(x * 0.6)} min` }))))),
            h('button', { class: 'btn primary mcq-go', type: 'button', onclick: () => {
              const ids = (isWeak() ? weakIdx() : QUIZ.map((_, i) => i)).filter(i => pick.has(QUIZ[i][0]));
              S.mcq = { ids: shuffle(ids).slice(0, Math.min(S.len, ids.length)).map(i => ({ i, order: shuffle([0, 1, 2, 3]) })), ans: {}, done: false, weak: isWeak() || undefined }; save(); render(); } }, `Start: ${n} questions`))),
        h('div', { class: 'facts' },
          h('div', { class: 'fact' }, h('b', { text: S.mcqBest != null ? `${S.mcqBest}%` : '—' }), h('span', { text: 'your best score' })),
          h('div', { class: 'fact' }, h('b', { text: S.mcqLast != null ? `${S.mcqLast}%` : '—' }), h('span', { text: 'your last score' })),
          h('div', { class: 'fact' }, h('b', { text: String(S.mcqDone || 0) }), h('span', { text: 'MCQs finished' }))));
      wrap.querySelector('#hero .mcq-intro').append(wrap.querySelector('.facts'));   // the stats sit under the title, so the starter fits the screen
    };
    draw(); return wrap;
  }
  const N = run.ids.length, answered = () => Object.keys(run.ans).length, right = k => run.ans[k] === 0;
  function submit() {
    run.done = true; const correct = run.ids.filter((_, k) => right(k)).length, p = Math.round(correct / N * 100);
    run.ids.forEach(({ i }, k) => weakNote(mkey(QUIZ[i]), right(k)));
    if (!run.weak) {   // a weak-spots drill is a handful of questions: it does not count in the scores
      if (S.mcqBest == null || p > S.mcqBest) S.mcqBest = p;
      S.mcqLast = p; S.mcqDone = (S.mcqDone || 0) + 1;
    }
    run.wrongOnly = false;
    save(); draw(); window.scrollTo(0, 0);
    window.trackEvent && window.trackEvent('macro-mcq', 'Finished: macro-mcq');
    if (!run.weak) window.RH && RH.progress && RH.progress.record({ course: 'macro', mode: 'mcq', score: correct, max: N });   // for the account dashboard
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
    const quit = h('button', { class: 'btn ghost small lg leave', type: 'button', onclick: again }, 'Leave this MCQ');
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
// the marks of a paper: each item's points, and the totals out of 12 (Part 1) and 8 (Part 2)
function scoreOf(run, items) {
  const num = gradeNumeric(items, run.ans), pts = {};
  for (const it of items) pts[it.id] = it.kind === 'num' ? num[it.id] : writtenPts(it, run.ai);
  const p2 = pts.essay || 0, p1 = Object.entries(pts).filter(([id]) => id !== 'essay').reduce((s, [, v]) => s + v, 0);
  return { pts, p1: rnd(p1, 2), p2: rnd(p2, 2), total: rnd(p1 + p2, 2) };
}

VIEWS.exam = function () {
  clearInterval(examClock); examClock = null;
  // /macro.html?preview=marking#exam shows this loading screen and the review box as they look, without a paper or the AI
  if (/[?&]preview=marking\b/.test(location.search)) { if (!(window.RH && RH.review)) addEventListener('load', () => render(), { once: true }); return examMarking({ aiErr: false, preview: true }); }
  const run = S.exam;
  if (!run) return examIntro();
  const P = paperOf(run.seed), items = itemsOf(P, examLang());
  if (run.phase === 'paper') return examPaper(run, P, items);
  if (run.phase === 'done') return window.RH && RH.review && RH.review.pending() ? examMarking(run) : examResults(run, items);   // the result waits for the review box (fb/feedback.js)
  return examMarking(run);
};

function examIntro() {
  let past = S.exams || [];
  const start = () => { S.exam = { seed: Math.floor(Math.random() * 4294967296), start: Date.now(), ans: {}, phase: 'paper' }; save(); render(); };
  const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
  const rule = t => { const [v, l] = t.split(' · '); return h('div', null, h('b', { text: v }), h('small', { text: l || '' })); };
  return h('section', { class: 'exam-intro' },
    h('div', { class: 'mcq-start', id: 'hero' },
      h('div', { class: 'mcq-intro' },
        h('h1', { text: tx('Final exam', 'Examen final') }),
        h('p', { text: tx('New numbers and a new essay topic each time.', 'De nouveaux chiffres et un nouveau sujet à chaque fois.') }),
        h('div', { class: 'facts' }, fact('2 h', tx('no documents', 'sans documents')), fact('20', tx('points', 'points')), fact(String(past.length), tx('exams finished', 'examens terminés')))),
      h('div', { class: 'mcq-set' },
        h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Rules', 'Règles') }),
          h('div', { class: 'mcq-len mcq-rules' }, [tx('12 pts', '12 pts') + ' · ' + tx('Part 1', 'Partie 1'), tx('8 pts', '8 pts') + ' · ' + tx('Part 2', 'Partie 2'), tx('Basic', 'Simple') + ' · ' + tx('calculator', 'calculatrice')].map(rule))),
        h('button', { class: 'btn primary mcq-go', type: 'button', onclick: start }, tx('Start the exam', 'Commencer l\'examen')),
        past.length ? h('details', { class: 'exam-history' }, h('summary', { text: tx('History', 'Historique') }),
          h('ul', { class: 'past' }, past.map(e => h('li', null,
            h('span', { text: examDate(e.date) }), h('b', { class: 'num', text: `${sf(e.total)} / 20` }),
            h('button', { class: 'btn small ghost', type: 'button', onclick: () => { S.exam = Object.assign({}, e, { phase: 'done', review: true }); save(); render(); } }, tx('Open', 'Ouvrir')))))) : null)));
}

function examPaper(run, P, items) {
  const A = run.ans;
  const inp = (id, unit) => h('span', { class: 'exam-field' }, h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'exam-in', 'aria-label': id, value: A[id] ?? '', oninput: e => { A[id] = e.target.value; save(); } }), unit ? h('span', { class: 'unit', text: unit }) : null);
  const area = (id, rows, label) => h('textarea', { class: 'exam-area', rows, maxlength: 2500, 'aria-label': label, oninput: e => { A[id] = e.target.value; save(); words(); } }, A[id] ?? '');
  const wc = h('span', { class: 'exam-words muted', text: '' });
  const words = () => { const n = (A.essay || '').trim().split(/\s+/).filter(Boolean).length; wc.textContent = tx(`${n} words`, `${n} mots`); };
  // the timer sits where Ask AI sits on the other pages (Ask AI is hidden during the exam): bottom left, the same glass pill
  const NS = 'http://www.w3.org/2000/svg', RING_LEN = 2 * Math.PI * 21;
  const clockTxt = h('b', { id: 'examClock' }, h('span', { class: 'hm' }), h('span', { class: 'sec' }), h('span', { class: 'mn' }));   // H:MM:SS on a PC; on a phone only the minutes left
  const clock = h('div', { class: 'exam-timer lg', role: 'timer', 'aria-label': tx('Time left', 'Temps restant') }, ARROW('M12 9v4l2.5 2M9.5 2.5h5'), clockTxt);
  const face = document.createElementNS(NS, 'circle'); face.setAttribute('cx', '12'); face.setAttribute('cy', '13'); face.setAttribute('r', '8');
  clock.firstChild.prepend(face);
  const rsvg = document.createElementNS(NS, 'svg'); rsvg.setAttribute('viewBox', '0 0 48 48'); rsvg.setAttribute('class', 'xt-ring'); rsvg.setAttribute('aria-hidden', 'true');
  const rtrack = document.createElementNS(NS, 'circle'), ring = document.createElementNS(NS, 'circle');
  for (const [c, k] of [[rtrack, 'xt-track'], [ring, 'xt-fill']]) { c.setAttribute('cx', '24'); c.setAttribute('cy', '24'); c.setAttribute('r', '21'); c.setAttribute('class', k); rsvg.append(c); }
  ring.style.strokeDasharray = String(RING_LEN);   // a phone shows the time left as a ring that empties, with the minutes inside
  clock.append(rsvg);
  const setClock = (el, ms) => {
    const t = clockText(ms), [hm, sec, mn] = el.children; hm.textContent = t.slice(0, 5); sec.textContent = t.slice(5); mn.textContent = String(Math.ceil(Math.max(0, ms) / 60000));
    ring.style.strokeDashoffset = String(RING_LEN * (1 - Math.max(0, Math.min(1, ms / EXAM_MS))));
  };
  setClock(clockTxt, run.start + EXAM_MS - Date.now());
  const tick = () => {
    const left = run.start + EXAM_MS - Date.now(), el = $('#examClock');
    if (el) setClock(el, left);
    clock.classList.toggle('low', left < 300000);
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
  return h('section', { class: 'exam' }, clock,
    h('div', { class: 'row exam-top' }, h('h2', { text: tx('Final exam', 'Examen final') }), h('span', { class: 'grow' }),
      h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam('hand-in') }, tx('Hand in the exam', 'Rendre l\'examen'))),
    h('h3', { class: 'exam-part', text: tx('Part 1: exercises (12 points)', 'Partie 1 : exercices (12 points)') }),
    family(P.ex1),
    family(P.ex2),
    h('h3', { class: 'exam-part', text: tx('Part 2: essay (8 points)', 'Partie 2 : dissertation (8 points)') }),
    h('div', { class: 'sheet stack' },
      h('p', { text: essay.text }), hint('', 'essay'),
      h('p', { class: 'muted', text: tx('Your answer should be no longer than about 20 lines.', 'Votre réponse ne doit pas dépasser environ 20 lignes.') }),
      area('essay', 12, 'essay'), wc),
    h('div', { class: 'mq-foot exam-foot' }, h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam('hand-in') }, tx('Hand in the exam', 'Rendre l\'examen'))));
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

// the loading screen; the review box (fb/feedback.js) stands under it, and once the marking is done the result waits for the box
function examMarking(run) {
  const marked = run.phase === 'done';
  const box = window.RH && RH.review ? RH.review.box('macro', { preview: run.preview, onResolve: () => { if (location.hash.slice(1) === 'exam') render(); } }) : null;
  const main = h('section', { class: 'sheet stack', style: 'align-items:center;text-align:center' },
    h('h2', { text: marked ? tx('Your exam is marked', 'Votre examen est corrigé') : tx('Marking your exam', 'Correction de votre examen') }),
    run.aiErr
      ? h('p', { class: 'muted', text: tx('The AI marker did not answer. Your answers are saved: try again.', 'Le correcteur IA n\'a pas répondu. Vos réponses sont enregistrées : réessayez.') })
      : marked ? h('p', { class: 'muted', text: tx('Leave a review below, or click "Not now", to see your result.', 'Laissez un avis ci-dessous, ou cliquez sur « Pas maintenant », pour voir votre résultat.') })
      : h('p', { class: 'muted', text: tx('The figures are checked; the written answers are being marked by the AI.', 'Les chiffres sont vérifiés ; les réponses écrites sont en cours de correction par l\'IA.') }),
    marked ? null : h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: e => { if (run.preview) return; e.currentTarget.disabled = true; run.aiErr = null; save(); markWritten(); render(); } }, tx('Mark the written answers', 'Corriger les réponses écrites'))));
  return box ? h('div', { class: 'stack' }, main, box) : main;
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

/* the background of Macroeconomics: the hall with the orrery and the harbour as a dither (ordered Bayer 4x4) in white and the
   course's yellow, drawn once, with no motion. By day the dark parts (arches, stone, water) take dense amber dots on the pale room;
   at Night the lit parts take dense white dots and the dark ones a bright yellow. The edges of shapes take dots too, so the picture
   reads at a glance. It fades out in an irregular shape, under the header too. The data is in m4_bg.js. Behind the content (z-index -1). */
(function macroDither() {
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.95';
  document.body.prepend(cv);
  document.body.style.position = 'relative';
  document.body.style.zIndex = '0';
  const g = cv.getContext('2d');
  const off = document.createElement('canvas');
  const og = off.getContext('2d');
  const CELL = 2;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const WHITE = [255, 255, 255], INK = [222, 146, 14], INK_NIGHT = [255, 204, 80];   // the yellow of Macroeconomics: a deeper amber on the pale Day room, a bright one at Night
  const NAVY = [30, 52, 140], NAVY_NIGHT = [120, 160, 255];   // the contrast colour: the darkest parts (arches, stone, water) are navy, as Political Science's solid blue
  let cols = 0, rows = 0, img = null, mask = null, tone = null, rt = 0, night = false;
  const smooth = t => t * t * (3 - 2 * t);
  const clamp01 = t => Math.min(1, Math.max(0, t));
  function bytesOf(p) {
    const bin = atob(p.b64), u = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    return u;
  }
  // the picture covers the screen (centred, as object-fit: cover); each cell takes its nearest picture pixel
  function picture() {
    const E = window.MACRO_BG;
    if (!E) return;
    const P = bytesOf(E), n = E.w * E.h;
    const L = new Float32Array(n), G = new Float32Array(n);
    for (let k = 0; k < n; k++) L[k] = (P[3 * k] + P[3 * k + 1] + P[3 * k + 2]) / 765;
    for (let y = 0; y < E.h; y++) {
      for (let x = 0; x < E.w; x++) {
        const xl = Math.max(0, x - 1), xr = Math.min(E.w - 1, x + 1), yu = Math.max(0, y - 1), yd = Math.min(E.h - 1, y + 1);
        G[y * E.w + x] = Math.abs(L[y * E.w + xr] - L[y * E.w + xl]) + Math.abs(L[yd * E.w + x] - L[yu * E.w + x]);
      }
    }
    const W = cols * CELL, H = rows * CELL;
    const s = Math.max(W / E.w, H / E.h), ox = (W - E.w * s) / 2, oy = (H - E.h * s) / 2;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const X = (x + 0.5) * CELL, Y = (y + 0.5) * CELL;
        const ix = Math.min(E.w - 1, Math.max(0, Math.floor((X - ox) / s)));
        const iy = Math.min(E.h - 1, Math.max(0, Math.floor((Y - oy) / s)));
        const k = iy * E.w + ix;
        const lum = L[k], grad = G[k];
        const l = clamp01((lum - 0.08) / 0.7);
        const base = (night ? Math.pow(l, 2) : Math.pow(1 - l, 2.2)) * 0.95;
        const edge = clamp01((grad - 0.04) * 4) * 0.95;
        // the sides and the corners fade in an irregular oval
        const u = (X - W / 2) / (W * 0.56), v = (Y - H / 2) / (H * 0.6);
        const r = Math.hypot(u, v) * (1 + 0.05 * Math.sin(3 * Math.atan2(v, u) + 1.3));
        const fe = 1 - smooth(clamp01((r - 0.98) / 0.5));
        // the top: it comes in below the header over a long, wavy ramp (no straight line)
        const ramp = 200 + 60 * Math.sin(X * 0.011 + 1.1) + 35 * Math.sin(X * 0.029 + 0.4) + 20 * Math.sin(X * 0.067);
        const ft = smooth(clamp01((Y - 60) / ramp));
        const c = y * cols + x;
        mask[c] = Math.max(base, edge) * fe * ft;
        tone[c] = l;
      }
    }
  }
  function draw() {
    const d = img.data, amber = night ? INK_NIGHT : INK, navy = night ? NAVY_NIGHT : NAVY;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = y * cols + x;
        const v = Math.min(1, mask[c]);
        const thr = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        const i = c * 4;
        if (v > thr) {
          const t = tone[c], col = t < 0.2 ? navy : t < 0.5 ? amber : WHITE;   // by day the darkest parts are navy, the middle amber; at Night the order of the light is the other way round
          d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        } else d[i + 3] = 0;
      }
    }
    og.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(off, 0, 0, cols * CELL, rows * CELL);
  }
  function size() {
    night = document.documentElement.getAttribute('data-mood') === 'night';
    cv.width = innerWidth;
    cv.height = innerHeight;
    cols = Math.ceil(innerWidth / CELL);
    rows = Math.ceil(innerHeight / CELL);
    off.width = cols;
    off.height = rows;
    img = og.createImageData(cols, rows);
    mask = new Float32Array(cols * rows);
    tone = new Float32Array(cols * rows).fill(0.5);
    picture();
    draw();
  }
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 150); });
  // Night / Day: draw the picture again the right way round
  new MutationObserver(() => { clearTimeout(rt); rt = setTimeout(size, 30); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mood'] });
  size();
})();
