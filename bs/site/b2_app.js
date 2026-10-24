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
const levelOf = score => (LEVELS.find(([, lo, hi]) => score >= lo && score <= hi) || LEVELS[0])[0];

/* ================= storage (per-viewer convenience) ================= */
const KEY = `bs-${APP}-v1`;
let S = { examBest: null, mcqBest: null, cases: {} };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= shell: the hub remembers Business Software, All courses goes back to Word / Excel ================= */
const shell = RH.shell({ course: APP, hub: 'bs', color: APP === 'word' ? '#2b5fc4' : '#107c41', hero: '#hero' });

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
      stat(S.examBest != null ? `${S.examBest} / 1000` : '—', S.examBest != null ? `best exam (${levelOf(S.examBest)})` : 'best exam'),
      stat(S.mcqBest != null ? `${S.mcqBest} / 1000` : '—', 'best MCQ'),
      stat(`${Object.keys(S.cases).length}`, 'cases done')),
    h('div', { class: 'sheet stack' },
      h('h2', { text: 'Your score, your level' }),
      h('p', { class: 'muted', text: 'The TOSA gives a score from 1 to 1000. The score places you on one of five levels, the one written on your certificate.' }),
      h('ol', { class: 'levels' }, LEVELS.map(([name, lo, hi]) => h('li', null, h('b', { text: name }), h('span', { class: 'num', text: `${lo}–${hi}` }))))),
    h('div', { class: 'stack' },
      h('h2', { text: 'What the exam covers' }),
      h('div', { class: 'kgrid' }, A.domains.map(([t, d]) => h('div', { class: 'kcard' }, h('h3', { text: t }), h('p', { class: 'muted', text: d }))))),
    h('div', { class: 'stack' },
      h('h2', { text: 'How the training works' }),
      h('div', { class: 'kgrid three' },
        h('div', { class: 'kcard' }, h('h3', { text: 'Cases' }), h('p', { class: 'muted', text: `Real tasks in ${A.name}, step by step.` })),
        h('div', { class: 'kcard' }, h('h3', { text: 'MCQ' }), h('p', { class: 'muted', text: 'The exam format without a timer: 35 questions, some of them tasks in the software.' })),
        h('div', { class: 'kcard' }, h('h3', { text: 'Exam' }), h('p', { class: 'muted', text: 'The full mock exam: 35 questions in 1 hour, then your score out of 1000 and your level.' })))),
    h('p', { class: 'official', text: 'TOSA is a certification by Isograd. This is independent practice, not an official TOSA test.' }));
};

/* ================= CASES, MCQ, EXAM: on the way ================= */
const soon = (title, text) => h('section', null, h('div', { class: 'sheet stack soon' }, h('h2', { text: title }), h('p', { class: 'muted', text })));
VIEWS.cases = () => soon('Cases are on the way', `Real tasks in ${A.name}, step by step. They arrive soon.`);
VIEWS.mcq = () => soon('The MCQ is on the way', `35 questions in the TOSA format, without a timer, some of them tasks in ${A.name}. It arrives in the next update.`);
VIEWS.exam = () => soon('The exam is on the way', `The full mock exam: 35 questions in 1 hour, some of them tasks in ${A.name}, then your score out of 1000. It arrives in the next update.`);

render();
