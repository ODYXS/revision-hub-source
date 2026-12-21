/* ================= helpers ================= */
const APP = '{{APP}}', A = APPS[APP];   // 'word' or 'excel', set by the build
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

/* ================= storage (per-viewer convenience) ================= */
const KEY = `bs-${APP}-v1`;
let S = { examBest: null, mcqBest: null, cases: {}, runs: {}, last: {}, hist: [], chap: null, exOpt: null };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= shell: the hub remembers Business Software, All courses goes back to Word / Excel ================= */
const shell = RH.shell({ course: APP, hub: 'bs', color: APP === 'word' ? '#2b5fc4' : '#107c41', hero: '#hero' });

/* ================= router ================= */
const VIEWS = {};
let cleanup = [];   // what a view leaves running (the exam clock, the emulated software)
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  cleanup.forEach(f => f()); cleanup = [];
  let v = location.hash.slice(1); if (v === 'mcq') v = 'exercises'; if (v === 'cases') v = 'learn';   // the old addresses: the MCQ is the Exercises tab, the Cases tab became Learn
  if (!VIEWS[v]) v = 'home'; window.scrollTo(0, 0);
  const app = $('#app'); app.replaceChildren();
  document.documentElement.classList.toggle('needs-pc', v === 'exercises' || v === 'exam');   // on a phone these two show a note (b_head.html)
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  shell.show(v, node);
}
$('#pbLearn').addEventListener('click', () => go('learn'));
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));
addEventListener('hashchange', render);

/* ================= OVERVIEW ================= */
const fresh = () => ({ examBest: null, mcqBest: null, cases: {}, runs: {}, last: {}, hist: [], chap: null, exOpt: null, done: {}, pct: 0, weak: {} });
VIEWS.home = function () {
  const stat = (v, l) => h('span', null, h('b', { text: v }), ' ' + l);
  const prog = RH.learn.stats(S, LEARN[APP]);
  let box = null;
  const reset = h('button', { class: 'btn small ghost', type: 'button', onclick: () => {
    if (box) return;
    box = h('span', { class: 'confirm' }, 'Erase your progress on this page?',
      h('button', { class: 'btn small', type: 'button', onclick: () => { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, fresh()); save(); render(); } }, 'Erase it'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { box.remove(); box = null; } }, 'Cancel'));
    reset.after(box);
  } }, 'Reset progress');
  // as the other courses: the title card and two buttons, the counters that have a value, Reset progress
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: A.name }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { if (prog.pct > 0) { S.chap = prog.next ? prog.next.chap : LEARN[APP][0].id; RH.learn.jump(prog.next ? prog.next.at : null); save(); } go('learn'); } },
          prog.pct > 0 ? `Continue learning · ${prog.pct}%` : 'Start learning'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('exercises') }, 'Exercises'))),
    h('div', { class: 'progress' },
      S.examBest != null ? stat(`${S.examBest} / 1000`, `best exam (${ADAPT.levelOf(S.examBest)})`) : null,
      S.mcqBest != null ? stat(`${S.mcqBest} / 1000`, 'best exercises') : null, reset));
};

/* ================= LEARN: one chapter per exam domain, the chapters slide round without end (as the other courses) ================= */
const ARROW = d => {   // the hub's chevrons
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', d); svg.append(path);
  return svg;
};
const RING = 3, STILL = matchMedia('(prefers-reduced-motion: reduce)');
let chapFrom = null;   // { n, off, focus }: the slide the redrawn strip finishes
const FR_KEYS = [[/Ctrl/g, 'Ctrl'], [/Shift/g, 'Maj'], [/ or /g, ' ou '], [/arrow/g, 'flèche'], [/Home/g, 'Début'], [/End/g, 'Fin'], [/Enter/g, 'Entrée'], [/Space/g, 'Espace']];
const isFr = () => document.documentElement.lang === 'fr', pickL = p => Array.isArray(p) ? p[isFr() ? 1 : 0] : p;
const keyText = k => isFr() ? FR_KEYS.reduce((t, [a, b]) => t.replace(a, b), k) : k;
// the cheat sheet of a domain (RH.learn.sheet; b7_sheet.js, with the shortcuts of b6_learn.js), also what tools/sheets/make.py prints as PDFs
const SHEET_OF = { id: APP, raw: true, course: A.name, sub: APP === 'word' ? 'key ideas and shortcuts' : 'key ideas, functions and shortcuts', chapters: LEARN[APP], title: c => pickL(c.title), lead: c => pickL(c.key), kicker: c => 'Domain ' + (LEARN[APP].indexOf(c) + 1),
  of: c => { const d = SHEET[APP][c.id], own = !!d.rows; return { pts: d.pts.map(pickL), look: d.look, label: own ? pickL(d.label) : 'Shortcuts', head: own ? d.head.map(pickL) : ['Keys', 'What they do'],
    rows: own ? d.rows.map(r => r.map(pickL)) : c.sections.flatMap(s => s.b).filter(b => b[0] === 'keys').flatMap(b => b[1]).map(k => [keyText(k[0]), k[isFr() ? 2 : 1]]) }; } };
VIEWS.learn = function () {
  const CHAPTERS = LEARN[APP], fr = isFr(), L = p => p[fr ? 1 : 0];
  function block(b) {
    const [t, a] = b;
    if (t === 'p') return h('p', { class: 'lp', text: L(a) });
    if (t === 'list') return h('ul', { class: 'll' }, a.map(x => h('li', { text: L(x) })));
    if (t === 'tip') return h('div', { class: 'ltip' }, h('b', { text: (fr ? 'Bon à savoir' : 'Good to know') + ' · ' }), L(a));
    if (t === 'keys') return h('ul', { class: 'lkeys' }, a.map(([k, en, f]) => h('li', null, h('kbd', { 'data-noi18n': '', text: keyText(k) }), h('span', { text: fr ? f : en }))));
    return null;
  }
  const N = CHAPTERS.length, c = CHAPTERS.find(x => x.id === S.chap) || CHAPTERS[0], at = CHAPTERS.indexOf(c);
  const track = h('div', { class: 'chapnav' }, Array.from({ length: 2 * RING + 1 }, (_, k) => {
    const x = CHAPTERS[((at + k - RING) % N + N) % N];
    return h('button', { class: 'chapbtn', type: 'button', 'data-ch': x.id, 'aria-pressed': String(k === RING), inert: Math.abs(k - RING) > 1,
      onclick: () => slide(k - RING, k === RING ? null : 'mid') }, h('b', { 'data-noi18n': '', text: L(x.title) }));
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
  const sec = (s, k) => RH.learn.decorate(h('article', { class: 'sheet lsec' }, h('h3', { 'data-noi18n': '', text: L(s.t) }), s.b.map(block)), S, save, CHAPTERS, c, k, L(s.t));
  return RH.learn.land(h('section', null,
    nav,
    h('div', { class: 'sheet stack lhead' }, h('h2', { 'data-noi18n': '', text: L(c.title) }), h('p', { class: 'muted', 'data-noi18n': '', text: L(c.key) }), RH.learn.sheet(SHEET_OF, c)),
    c.sections.map(sec),
    h('div', { class: 'row center lnav' },
      h('button', { class: 'btn' + (at < N - 1 ? '' : ' primary'), type: 'button', onclick: () => go('exercises') }, 'Exercises'),
      at < N - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { S.chap = CHAPTERS[at + 1].id; save(); render(); } }, 'Next chapter') : null)));
};

/* ================= EXERCISES and EXAM: the full TOSA format, open practice or in 1 hour (b4_test.js) ================= */
const soon = (title, text) => h('section', null, h('div', { class: 'sheet stack soon' }, h('h2', { text: title }), h('p', { class: 'muted', text })));
const ctx = { h, S, save, A, onLeave: f => cleanup.push(f) };
const ready = typeof TEST !== 'undefined';   // a page without its emulator yet keeps the "on the way" screens
VIEWS.exercises = () => ready ? TEST.view('mcq', ctx) : soon('The exercises are on the way', `Open practice in the TOSA format, some of the questions tasks in ${A.name}. It arrives in the next update.`);
VIEWS.exam = () => ready ? TEST.view('exam', ctx) : soon('The exam is on the way', `The full mock exam: 35 questions in 1 hour, some of them tasks in ${A.name}, then your score out of 1000. It arrives in the next update.`);

render();
