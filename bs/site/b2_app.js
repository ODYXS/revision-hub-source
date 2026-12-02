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
let S = { examBest: null, mcqBest: null, cases: {}, runs: {}, last: {} };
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
  let v = location.hash.slice(1); if (!VIEWS[v]) v = 'home'; window.scrollTo(0, 0);
  const app = $('#app'); app.replaceChildren();
  const node = VIEWS[v](); node.classList.add('view'); app.append(node);
  shell.show(v, node);
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));
addEventListener('hashchange', render);

/* ================= OVERVIEW ================= */
VIEWS.home = function () {
  const stat = (v, l) => h('span', null, h('b', { text: v }), ' ' + l);
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: A.title }),
      h('p', { text: A.lead }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => go('exam') }, 'Take the exam'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('mcq') }, 'Practise without a timer'))),
    h('div', { class: 'progress' },
      stat(S.examBest != null ? `${S.examBest} / 1000` : '—', S.examBest != null ? `best exam (${ADAPT.levelOf(S.examBest)})` : 'best exam'),
      stat(S.mcqBest != null ? `${S.mcqBest} / 1000` : '—', 'best MCQ'),
      stat(`${Object.keys(S.cases).length}`, 'cases done')),
    h('div', { class: 'sheet stack' },
      h('h2', { text: 'Your score, your level' }),
      h('p', { class: 'muted', text: 'The TOSA gives a score from 1 to 1000, which places you on one of five levels. From 351, the certification is earned.' }),
      h('ol', { class: 'levels' }, ADAPT.LEVELS.map(([name, lo, hi]) => h('li', null, h('b', { text: name }), h('span', { class: 'num', text: `${lo}–${hi}` }))))),
    h('div', { class: 'stack' },
      h('h2', { text: 'What the exam covers' }),
      h('div', { class: 'kgrid' }, A.domains.map(([t, d]) => h('div', { class: 'kcard' }, h('h3', { text: t }), h('p', { class: 'muted', text: d }))))),
    h('div', { class: 'stack' },
      h('h2', { text: 'How the training works' }),
      h('div', { class: 'kgrid three' },
        h('div', { class: 'kcard' }, h('h3', { text: 'Cases' }), h('p', { class: 'muted', text: `Real tasks in ${A.name}, step by step.` })),
        h('div', { class: 'kcard' }, h('h3', { text: 'MCQ' }), h('p', { class: 'muted', text: 'Open practice in the exam format: questions keep coming, the answer shows after each one, and you finish whenever you want.' })),
        h('div', { class: 'kcard' }, h('h3', { text: 'Exam' }), h('p', { class: 'muted', text: 'The full mock exam: 35 questions in 1 hour, then your score out of 1000 and your level.' })))),
    h('p', { class: 'emu-note center', text: A.emulated.intro }),
    h('p', { class: 'official', text: 'TOSA is a certification by Isograd. This is independent practice, not an official TOSA test.' }));
};

/* ================= CASES: on the way ================= */
const soon = (title, text) => h('section', null, h('div', { class: 'sheet stack soon' }, h('h2', { text: title }), h('p', { class: 'muted', text })));
VIEWS.cases = () => soon('Cases are on the way', `Real tasks in ${A.name}, step by step. They arrive soon.`);

/* ================= MCQ and EXAM: the full TOSA format, untimed or in 1 hour (b4_test.js) ================= */
const ctx = { h, S, save, A, onLeave: f => cleanup.push(f) };
const ready = typeof TEST !== 'undefined';   // a page without its emulator yet keeps the "on the way" screens
VIEWS.mcq = () => ready ? TEST.view('mcq', ctx) : soon('The MCQ is on the way', `Open practice in the TOSA format, some of the questions tasks in ${A.name}. It arrives in the next update.`);
VIEWS.exam = () => ready ? TEST.view('exam', ctx) : soon('The exam is on the way', `The full mock exam: 35 questions in 1 hour, some of them tasks in ${A.name}, then your score out of 1000. It arrives in the next update.`);

render();
