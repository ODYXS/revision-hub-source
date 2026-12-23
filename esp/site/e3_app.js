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
const put = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const xl = () => ((window.UI_LANG || document.documentElement.lang || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en');
const tx = (en, fr) => (xl() === 'fr' ? fr : en);
const lt = x => (Array.isArray(x) ? tx(x[0], x[1]) : x);   // [english, french] by the page's language; a plain string is Spanish (the course's own words) and stays
const cell = x => (x && x.es ? x.es : lt(x));
const isEs = x => typeof x === 'string' || !!(x && x.es);
const gloss = r => tx(r[1], r[2]);
const unitTitle = id => lt(UNIT[id].title);
const sfmt = x => (Math.round(x * 100) / 100).toLocaleString(xl() === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 2 });
const round2 = x => Math.round(x * 100) / 100;
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17L4 12"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const svgOf = d => {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', d); svg.append(path);
  return svg;
};

/* ================= storage ================= */
const KEY = 'spa-lab-v1';
const fresh = () => ({ level: 'intermediate', unit: 'u1', pick: null, len: 20, type: 'mcq', wprompt: 'w1', stats: {}, mcq: null, write: null, exam: null, exams: [], lastText: null, lastPrompt: null, done: {}, pct: 0, weak: {} });
let S = fresh();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const stat = t => (S.stats[t] = S.stats[t] || { best: null, last: null, done: 0 });
// Weak spots: a missed MCQ question is kept (n = 0) and leaves the list after two right answers in a row. Its key is a hash of its text; the numbers are made up each time, so they are not kept.
const hashOf = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); };
const qkey = q => 'm' + hashOf(q.q);
const weakNote = (q, ok) => { if (q.k === 'num') return; const w = S.weak || (S.weak = {}), key = qkey(q); if (!ok) w[key] = { n: 0 }; else if (w[key] && ++w[key].n >= 2) delete w[key]; };
S.level = 'intermediate';   // the only level the material covers

/* ================= shell and router ================= */
const shell = RH.shell({ course: 'spa', color: '#e0552b', hero: '#hero' });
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

/* ================= OVERVIEW: the hero. The level is chosen from the top bar ================= */
const LEVELS = () => [['beginner', tx('Beginner', 'Débutant')], ['intermediate', tx('Intermediate', 'Intermédiaire')], ['advanced', tx('Advanced', 'Avancé')]];
// the level, chosen from the top bar: a pill (as the hub's Services button) that drops a glass menu of the three levels under the bar.
// Only Intermediate is on; the other two are shown locked.
const LEVEL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20v-5M12 20V10M18 20V4"/></svg>';
function mountLevel() {
  const host = document.querySelector('.rh-top .rh-acts'), bar = document.querySelector('.rh-top');
  if (!host || !bar) return;
  const name = () => LEVELS().find(l => l[0] === S.level)[1];
  const label = h('span', { class: 'rh-t', text: name() });
  const ico = h('span', { class: 'rh-lvl-ic', 'aria-hidden': 'true' });
  ico.innerHTML = LEVEL_ICON;
  const btn = h('button', { class: 'pill lg rh-lvl', type: 'button', id: 'lvlBtn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': 'lvlMenu',
    'aria-label': tx('Level: ', 'Niveau : ') + name(), title: tx('Level', 'Niveau') }, ico, label);
  const items = LEVELS().map(([id, nm]) => {
    const off = id !== 'intermediate';
    const it = h('button', { class: 'lvl-item', type: 'button', role: 'menuitemradio', 'aria-checked': String(id === S.level), disabled: off ? true : null,
      title: off ? tx('Not available yet: the course material covers Intermediate only', 'Pas encore disponible : le matériel du cours ne couvre que le niveau intermédiaire') : null,
      onclick: () => { if (!off) { S.level = id; save(); label.textContent = name(); show(false); btn.focus(); } } },
      h('span', { class: 'lvl-nm' }, off ? h('span', { class: 'lvl-lock' }) : null, nm));
    if (off) it.querySelector('.lvl-lock').innerHTML = LOCK;
    return it;
  });
  const menu = h('div', { class: 'lvl-menu lg', id: 'lvlMenu', role: 'menu', 'aria-label': tx('Level', 'Niveau'), hidden: true }, items);
  document.body.append(menu);
  let open = false, anim = null;
  // the menu lies exactly over the tabs (Overview, Learn…), so they are fully covered while it is open; with no tabs it drops under the bar
  const place = () => { const t = document.querySelector('.top .tabs.dock'), r = (t || bar).getBoundingClientRect(); Object.assign(menu.style, { left: r.left + 'px', top: (t ? r.top : r.bottom + 8) + 'px', width: r.width + 'px', height: (t ? r.height : '') && (r.height + 'px') }); };
  function show(on) {
    if (on === open) return; open = on;
    btn.setAttribute('aria-expanded', String(on)); btn.classList.toggle('open', on);
    if (anim) { anim.cancel(); anim = null; }
    if (on) {
      menu.hidden = false; place();
      if (!STILL.matches) anim = menu.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out', fill: 'both' });
      setTimeout(() => (items.find(i => i.getAttribute('aria-checked') === 'true') || items[0]).focus({ preventScroll: true }), 40);
    } else if (STILL.matches) menu.hidden = true;
    else { anim = menu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-in', fill: 'both' }); anim.onfinish = () => { if (!open) menu.hidden = true; }; }
  }
  btn.addEventListener('click', () => show(!open));
  addEventListener('pointerdown', e => { if (open && !menu.contains(e.target) && !btn.contains(e.target)) show(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) { show(false); btn.focus(); } });
  addEventListener('resize', RH.frame(() => { if (open) place(); }), { passive: true });
  host.prepend(btn);
}
VIEWS.home = function () {
  let confirmBox = null;
  const prog = RH.learn.stats(S, UNITS);
  const resetBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('span', { class: 'confirm' }, tx('Erase your progress on this device?', 'Effacer votre progression sur cet appareil ?'),
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = fresh(); save(); render(); } }, tx('Erase', 'Effacer')),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, tx('Cancel', 'Annuler')));
    resetBtn.after(confirmBox);
  } }, tx('Reset progress', 'Réinitialiser la progression'));
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: tx('Spanish', 'Espagnol') }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { if (prog.pct > 0) { S.unit = prog.next ? prog.next.chap : UNITS[0].id; RH.learn.jump(prog.next ? prog.next.at : null); save(); } go('learn'); } },
          prog.pct > 0 ? tx(`Continue learning · ${prog.pct}%`, `Continuer à apprendre · ${prog.pct} %`) : tx('Start learning', 'Commencer à apprendre')),
        h('button', { class: 'btn', type: 'button', onclick: () => go('exercises') }, tx('Exercises', 'Exercices')))),
    h('div', { class: 'progress' }, resetBtn));
};

/* ================= LEARN: the units slide round without end (as Political Science's sessions) ================= */
const RING = 3, STILL = matchMedia('(prefers-reduced-motion: reduce)');
let chapFrom = null;
const passage = t => h('div', { class: 'passage', lang: 'es' }, t.paras.map(p => h('p', { text: p })),
  h('cite', { text: [t.tema, t.src].filter(Boolean).join(' · ') }));
const vocabTable = v => {
  const ex = v.rows.some(r => r[3]);
  return h('div', { class: 'tw' }, h('table', { class: 'ltable' },
    h('thead', null, h('tr', null, h('th', { text: 'Español' }), h('th', { text: tx('English', 'Français') }), ex ? h('th', { text: tx('Example', 'Exemple') }) : null)),
    h('tbody', null, v.rows.map(r => h('tr', null, h('td', { lang: 'es', text: r[0] }), h('td', { text: gloss(r) }),
      ex ? h('td', null, r[3] ? [h('span', { lang: 'es', text: r[3] }), r[4] ? h('small', { text: tx(r[4], r[5]) }) : null] : null) : null)))));
};
const lTable = t => h('div', { class: 'tw' }, h('table', { class: 'ltable' },
  h('thead', null, h('tr', null, t.head.map(x => h('th', { text: lt(x) })))),
  h('tbody', null, t.rows.map(r => h('tr', null, r.map(c => h('td', { lang: isEs(c) ? 'es' : null, text: cell(c) })))))));
const learnSection = (s, k, c) => RH.learn.decorate(h('article', { class: 'sheet lsec' },
  h('h3', { text: lt(s.t) }),
  s.quote ? h('blockquote', { class: 'lquote', lang: 'es' }, h('p', { text: s.quote })) : null,
  (s.p || []).map(t => h('p', { text: lt(t) })),
  s.text ? passage(TEXTS[s.text]) : null,
  s.vocab ? vocabTable(VOCAB[s.vocab]) : null,
  s.list ? h('ul', null, s.list.map(t => h('li', { lang: isEs(t) ? 'es' : null, text: cell(t) }))) : null,
  s.table ? lTable(s.table) : null,
  s.key ? h('p', { class: 'key', lang: isEs(s.key) ? 'es' : null, text: cell(s.key) }) : null), S, save, UNITS, c, k, lt(s.t));

// the cheat sheet of a unit (RH.learn.sheet; e1f_sheet.js), also what tools/sheets/make.py prints as PDFs
const SHEET_OF = { id: 'spa', raw: true, course: 'Spanish', sub: 'key ideas and vocabulary', chapters: UNITS, title: c => unitTitle(c.id), lead: () => '', kicker: c => 'Unit ' + c.id.slice(1),
  of: c => { const d = SHEET[c.id]; return { pts: d.pts.map(lt), look: d.look, label: d.vocab ? 'Vocabulary' : lt(d.label), head: d.vocab ? ['Spanish', tx('English', 'Français')] : d.head.map(lt), rows: d.vocab ? VOCAB[d.vocab].rows.map(r => [r[0], gloss(r)]) : d.rows.map(r => r.map(lt)) }; } };
VIEWS.learn = function () {
  const c = UNIT[S.unit] || UNITS[0], N = UNITS.length, at = UNITS.indexOf(c);
  const track = h('div', { class: 'chapnav' }, Array.from({ length: 2 * RING + 1 }, (_, k) => {
    const x = UNITS[((at + k - RING) % N + N) % N];
    return h('button', { class: 'chapbtn', type: 'button', 'data-ch': x.id, 'aria-pressed': String(k === RING), inert: Math.abs(k - RING) > 1,
      onclick: () => slide(k - RING, k === RING ? null : 'mid') }, h('b', { text: unitTitle(x.id) }), h('small', { text: x.es }));
  }));
  const view = h('div', { class: 'chapview', role: 'group', 'aria-label': tx('Units', 'Unités') }, track);
  const mid = () => track.children[RING], step = () => mid().offsetWidth + 10;
  function slide(n, focus) {
    n = Math.max(1 - RING, Math.min(RING - 1, n));
    if (!n) { track.classList.add('sliding'); track.style.setProperty('--drag', '0px'); return; }
    const r = mid().getBoundingClientRect(), v = view.getBoundingClientRect();
    chapFrom = { n, off: r.left - v.left - (v.width - r.width) / 2, focus };
    S.unit = UNITS[((at + n) % N + N) % N].id; save(); render();
  }
  track.style.setProperty('--shift', RING);
  if (chapFrom) {
    const f = chapFrom; chapFrom = null;
    if (!STILL.matches) {
      track.style.setProperty('--shift', RING - f.n); track.style.setProperty('--drag', f.off + 'px');
      queueMicrotask(() => { void track.offsetWidth; track.classList.add('sliding'); track.style.setProperty('--shift', RING); track.style.setProperty('--drag', '0px'); });
    }
    if (f.focus) queueMicrotask(() => (f.focus === 'mid' ? mid() : nav.querySelector(f.focus)).focus({ preventScroll: true }));
  }
  track.addEventListener('transitionend', e => { if (e.target === track) track.classList.remove('sliding'); });
  let drag = null, dragged = false, wheelLast = 0, armed = true;
  view.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, v: 0, lx: e.clientX, lt: performance.now() }; });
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
    const v = performance.now() - d.lt > 90 ? 0 : d.v;
    slide(-Math.round((parseFloat(track.style.getPropertyValue('--drag')) || 0) / step() + Math.max(-1, Math.min(1, v * 0.35))));
  };
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  view.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  view.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now(); if (now - wheelLast > 220) armed = true; wheelLast = now;
    if (armed && Math.abs(e.deltaX) > 6) { armed = false; slide(Math.sign(e.deltaX)); }
  }, { passive: false });
  view.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); slide(d, 'mid'); } });
  const nav = h('div', { class: 'chapslide' }, view,
    h('div', { class: 'dock lg chapdock' },
      h('button', { class: 'chaparrow chapprev', type: 'button', 'aria-label': tx('Previous unit', 'Unité précédente'), onclick: () => slide(-1, '.chapprev') }, svgOf('M15 5l-7 7 7 7')),
      h('button', { class: 'chaparrow chapnext', type: 'button', 'aria-label': tx('Next unit', 'Unité suivante'), onclick: () => slide(1, '.chapnext') }, svgOf('M9 5l7 7-7 7'))));
  const i = UNITS.indexOf(c), last = i === UNITS.length - 1;
  return RH.learn.land(h('section', null, nav,
    h('div', { class: 'sheet lhead' }, h('h2', { text: unitTitle(c.id) }), RH.learn.sheet(SHEET_OF, c)),
    c.sections.map((s, k) => learnSection(s, k, c)),
    h('div', { class: 'row center lnav' },
      h('button', { class: 'btn' + (last ? ' primary' : ''), type: 'button', onclick: () => { S.pick = [c.id]; S.type = 'mcq'; if (S.mcq && S.mcq.done) S.mcq = null; save(); go('exercises'); } }, tx('Exercise this unit', 'S\'exercer sur cette unité')),
      last ? null : h('button', { class: 'btn primary', type: 'button', onclick: () => { S.unit = UNITS[i + 1].id; save(); render(); } }, tx('Next unit', 'Unité suivante')))));
};

/* ================= the questions ================= */
// a question: { u: unit, k: kind, q, opts, a: index of the right option, why }
const mk = (u, k, q, right, wrongs, why) => {
  const ws = [...new Set(wrongs)].filter(w => w !== right).slice(0, 3), opts = shuffle([right, ...ws]);
  return { u, k, q, opts, a: opts.indexOf(right), why };
};
const knowQs = ids => QUIZ.filter(x => ids.includes(x[0])).map(x => mk(x[0], 'know', x[2], x[3], [x[4], x[5], x[6]], x[7]));
const verbQs = ids => VERBS.filter(x => ids.includes(x[0])).map(x => mk(x[0], 'verb', tx('Choose the right form: ', 'Choisissez la bonne forme : ') + x[1], x[2], [x[3], x[4], x[5]], x[6]));
function vocabQs(ids, rowsOf) {
  const out = [];
  for (const v of Object.values(VOCAB)) {
    if (!ids.includes(v.unit)) continue;
    for (const r of v.rows) {
      const others = shuffle(v.rows.filter(x => x !== r));
      out.push(mk(v.unit, 'vocab', tx(`What does “${r[0]}” mean?`, `Que signifie « ${r[0]} » ?`), gloss(r), others.map(gloss), `${r[0]} = ${gloss(r)}`));
      out.push(mk(v.unit, 'vocab', tx(`How do you say “${gloss(r)}” in Spanish?`, `Comment dit-on « ${gloss(r)} » en espagnol ?`), r[0], others.map(x => x[0]), `${gloss(r)} = ${r[0]}`));
    }
  }
  return out;
}
const numWhy = q => `${q.text} = ${q.right}. ` + (q.n % 10 === 1 ? tx('Uno becomes un (masculine) or una (feminine) before a noun.', 'Uno devient un (masculin) ou una (féminin) devant un nom.')
  : q.fem && q.n >= 200 ? tx('The hundreds agree with a feminine noun: -as.', 'Les centaines s\'accordent avec un nom féminin : -as.') : tx('Check the hundreds, the tens and the y.', 'Vérifiez les centaines, les dizaines et le y.'));
const numQs = n => Array.from({ length: n }, (_, i) => { const q = NUM.make(i % 5); return mk('u8', 'num', tx(`How do you write “${q.text}” in words?`, `Comment écrit-on « ${q.text} » en lettres ?`), q.right, NUM.wrongs(q), numWhy(q)); });
// the pool of a kind of exercise over some units: the language kind is words, verbs and numbers; the MCQ also holds what the course says (vocabulary is kept to a share of it)
function poolOf(ids, type, all) {
  const verbs = verbQs(ids), nums = ids.includes('u8') ? numQs(type === 'lang' ? 20 : 12) : [], vocab = shuffle(vocabQs(ids));
  if (type === 'lang') return [...vocab, ...verbs, ...nums];
  const base = [...knowQs(ids), ...verbs, ...nums];
  return [...base, ...(all ? vocab : vocab.slice(0, Math.max(10, Math.ceil(base.length * .5))))];
}

/* ================= a run of questions: the MCQ and the language drill share one page ================= */
function quizView(key) {   // key: 'mcq' (the language drill is an MCQ run of type 'lang')
  const run = S[key], wrap = h('section', null), N = run.qs.length;
  let barPct = null;
  const answered = () => Object.keys(run.ans).length, right = k => run.ans[k] === run.qs[k].a;
  const again = () => { S[key] = null; save(); render(); };
  const label = q => (q.k === 'vocab' ? tx('Vocabulary', 'Vocabulaire') : q.k === 'verb' ? tx('Verbs', 'Verbes') : q.k === 'num' ? tx('Numbers', 'Nombres') : unitTitle(q.u));
  function submit() {
    run.done = true; run.wrongOnly = false;
    const correct = run.qs.filter((_, k) => right(k)).length, p = Math.round(correct / N * 100), st = stat(run.type);
    run.qs.forEach((q, k) => { if (run.ans[k] != null) weakNote(q, right(k)); });
    if (run.weak) { save(); draw(); window.scrollTo(0, 0); return; }   // a weak-spots run does not count in the scores or the dashboard
    if (st.best == null || p > st.best) st.best = p;
    st.last = p; st.done = (st.done || 0) + 1;
    save(); draw(); window.scrollTo(0, 0);
    window.trackEvent && window.trackEvent('spa-' + run.type, 'Finished: spa-' + run.type);
    window.RH && RH.progress && RH.progress.record({ course: 'spa', mode: 'mcq', score: correct, max: N });
  }
  function draw() {
    const correct = run.qs.filter((_, k) => right(k)).length, pct = Math.round(correct / N * 100);
    const qs = run.qs.map((q, k) => {
      if (run.done && run.wrongOnly && right(k)) return null;
      const tf = q.opts.length === 2 && q.opts[0] === 'Verdadero';
      return h('article', { class: 'mq' + (run.done ? (right(k) ? ' ok' : ' no') : run.ans[k] != null ? ' done' : ''), 'data-q': k },
        h('div', { class: 'mq-top' }, h('span', { class: 'mq-n', text: String(k + 1) }), h('span', { class: 'mq-ch', text: label(q) })),
        h('p', { class: 'mq-q', lang: q.k === 'know' ? 'es' : null, text: q.q }),
        h('div', { class: 'opts' + (tf ? ' tf' : '') }, q.opts.map((o, j) => h('button', { class: 'opt' + (run.done ? (j === q.a ? ' right' : run.ans[k] === j ? ' wrong' : '') : ''), type: 'button', disabled: run.done ? true : null,
          'aria-pressed': String(run.ans[k] === j), onclick: () => { run.ans[k] = j; save(); draw(); } }, h('span', { class: 'key2', text: 'ABCD'[j] }), h('span', { text: o })))),
        run.done ? h('p', { class: 'why' }, h('span', { class: 'pill ' + (right(k) ? 'ok' : 'err'), text: right(k) ? tx('Right', 'Juste') : run.ans[k] == null ? tx('Not answered', 'Sans réponse') : tx('Wrong', 'Faux') }), ' ', q.why) : null);
    });
    if (run.done) {
      const per = UNITS.map(u => { const ks = run.qs.map((q, k) => [q, k]).filter(([q]) => q.u === u.id); return [u, ks.filter(([, k]) => right(k)).length, ks.length]; }).filter(([, , n]) => n);
      put(wrap,
        h('div', { class: 'rh-hero wide stack score', id: 'hero' },
          h('div', { class: 'ring', style: `--p:${pct}`, role: 'img', 'aria-label': `${pct}%` }, h('b', { class: 'num', text: `${pct}%` })),
          h('h1', { class: 'num', text: `${correct} / ${N}` }),
          h('p', { text: pct >= 80 ? tx('Very good. Read the reasons to lock it in.', 'Très bien. Lisez les explications pour bien retenir.') : pct >= 50 ? tx('Good start. Read the reasons under the questions you missed.', 'Bon début. Lisez les explications sous les questions manquées.') : tx('Keep going: read the reasons, then go back to Learn.', 'Continuez : lisez les explications, puis retournez dans Learn.') }),
          per.length > 1 ? h('div', { class: 'doms' }, per.map(([u, r, n]) => h('div', { class: 'dom' }, h('span', { text: unitTitle(u.id) }), h('div', { class: 'bar' }, h('i', { style: `--v:${r / n * 100}%` })), h('b', { class: 'num', text: `${r} / ${n}` })))) : null,
          h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, tx('New exercise', 'Nouvel exercice')),
            N - correct ? h('button', { class: 'btn', type: 'button', 'aria-pressed': String(!!run.wrongOnly), onclick: () => { run.wrongOnly = !run.wrongOnly; save(); draw(); } }, run.wrongOnly ? tx('Show every question', 'Afficher toutes les questions') : tx('Show only my mistakes', 'Afficher seulement mes erreurs')) : null)),
        qs, h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, tx('New exercise', 'Nouvel exercice'))));
      return;
    }
    let ask = null;
    const pctNow = answered() / N * 100, fill = h('i', { style: `--v:${barPct == null ? pctNow : barPct}%` }), bar = h('div', { class: 'mq-bar' }, fill);
    const sub = h('button', { class: 'btn primary', type: 'button', onclick: () => {
      if (answered() === N) return submit();
      if (ask) return;
      ask = h('span', { class: 'confirm' }, tx('Some questions have no answer. Submit anyway?', 'Certaines questions n\'ont pas de réponse. Valider quand même ?'),
        h('button', { class: 'btn small', type: 'button', onclick: submit }, tx('Submit', 'Valider')), h('button', { class: 'btn small ghost', type: 'button', onclick: () => { ask.remove(); ask = null; } }, tx('Keep answering', 'Continuer')));
      foot.before(ask); } }, tx('Submit', 'Valider'));
    const quit = h('button', { class: 'btn ghost small lg leave', type: 'button', onclick: again }, tx('Leave this exercise', 'Quitter cet exercice'));
    const foot = h('div', { class: 'mq-foot' }, h('div', { class: 'count' }, h('span', { text: `${answered()} / ${N} ${tx('answered', 'répondues')}` }), bar), sub);
    put(wrap, h('div', { class: 'row' }, h('h2', { text: run.type === 'lang' ? tx('Language', 'Langue') : tx('MCQ', 'QCM') }), h('span', { class: 'grow' }), quit), qs, foot);
    if (barPct != null && barPct !== pctNow) { void fill.offsetWidth; fill.style.setProperty('--v', pctNow + '%'); }
    barPct = pctNow;
  }
  draw(); return wrap;
}

/* ================= WRITING: the checks shared by the exercise and the exam ================= */
const flat = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const wordsOf = s => (s || '').trim().split(/\s+/).filter(Boolean).length;
const rxEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// each word or phrase of the course vocabulary, as a pattern on the text without accents (approximate: it also takes the plural and the other forms of a verb)
const VOCAB_RX = Object.values(VOCAB).flatMap(v => v.rows.map(r => {
  const base = flat(r[0].split('(')[0]).replace(/^(el|la|los|las|un|una)\s+/, '').trim();
  let rx;
  if (base.includes(' ')) rx = rxEsc(base) + '(s|es)?';
  else { const w = base.replace(/se$/, ''), stem = w.length >= 6 ? w.replace(/(ar|er|ir)$/, '') : w; rx = stem.length <= 4 ? rxEsc(stem) + '(s|es)?\\b' : rxEsc(stem); }
  return { es: r[0], rx: new RegExp('\\b' + rx, 'i') };
}));
const vocabUsed = text => { const t = flat(text); return VOCAB_RX.filter(v => v.rx.test(t)); };
const autoChecks = text => {
  const w = wordsOf(text), used = vocabUsed(text), sents = (text.match(/[^.!?]+[.!?]+/g) || []).filter(s => wordsOf(s) >= 3).length + (/[^.!?\s]\s*$/.test(text.trim()) && text.trim() ? 1 : 0);
  return [
    { ok: w >= ESP_EXAM.essayMin && w <= ESP_EXAM.essayMax, text: tx(`Length: ${ESP_EXAM.essayMin} to ${ESP_EXAM.essayMax} words (you wrote ${w})`, `Longueur : ${ESP_EXAM.essayMin} à ${ESP_EXAM.essayMax} mots (vous en avez écrit ${w})`) },
    { ok: used.length >= 5, text: tx(`At least 5 words of the course vocabulary (found ${used.length})`, `Au moins 5 mots du vocabulaire du cours (trouvés : ${used.length})`) },
    { ok: sents >= 3, text: tx(`At least 3 sentences (found ${sents})`, `Au moins 3 phrases (trouvées : ${sents})`) },
  ].map(c => Object.assign(c, { used }));
};
const SELF = () => [tx('My text answers the question.', 'Mon texte répond à la question.'), tx('Each idea is justified, with a concrete example.', 'Chaque idée est justifiée, avec un exemple concret.'), tx('I checked spelling and agreement (gender and number).', 'J\'ai vérifié l\'orthographe et les accords (genre et nombre).')];
// the panel under an essay: the automatic checks, the words found, and the ticks the student gives themselves
function essayPanel(text, self, onTick) {
  const auto = autoChecks(text), used = auto[0].used;
  const score = auto.filter(c => c.ok).length + self.filter(Boolean).length;
  return { score, node: h('div', { class: 'sheet stack' },
    h('h3', { text: tx('Check', 'Vérification') }),
    h('ul', { class: 'exam-checks' }, auto.map(c => h('li', { class: c.ok ? 'y' : 'n' }, h('span', { class: 'st', 'aria-hidden': 'true', text: c.ok ? '✓' : '✗' }), h('span', null, h('span', { class: 'vh', text: c.ok ? tx('Done: ', 'Fait : ') : tx('Missing: ', 'Manquant : ') }), c.text)))),
    used.length ? h('div', { class: 'chips', lang: 'es' }, used.slice(0, 14).map(v => h('span', { text: v.es }))) : null,
    h('p', { class: 'muted', text: tx('The words are found approximately. Now tick what is true of your text:', 'Les mots sont repérés de façon approximative. Cochez maintenant ce qui est vrai pour votre texte :') }),
    h('ul', { class: 'exam-checks' }, SELF().map((t, k) => h('li', null, h('label', null, h('input', { type: 'checkbox', checked: self[k] ? true : null, onchange: e => onTick(k, e.target.checked) }), h('span', { text: t })))))) };
}
function writeView() {
  const run = S.write, P = WRITE.find(x => x.id === run.prompt) || WRITE[0], wrap = h('section', null);
  if (!run.self) run.self = [false, false, false];
  const rows = Object.values(VOCAB).filter(v => v.unit === P.unit).flatMap(v => v.rows);
  const n = h('span', { class: 'exam-words muted', text: '' });
  const ta = h('textarea', { class: 'exam-area', rows: 11, maxlength: 2500, lang: 'es', 'aria-label': P.q[0] }); ta.value = run.text || '';
  const panel = h('div', null), help = h('div', { class: 'chips', lang: 'es' });
  const paintHelp = () => { const used = new Set(vocabUsed(ta.value).map(v => v.es)); put(help, rows.map(r => h('span', { class: used.has(r[0]) ? null : 'off', text: r[0] }))); };
  const paintPanel = () => { if (!run.checked) return put(panel); const p = essayPanel(ta.value, run.self, (k, v) => { run.self[k] = v; save(); paintPanel(); }); put(panel, p.node, h('p', { class: 'muted', text: tx(`${p.score} of 6 checks`, `${p.score} contrôles sur 6`) })); };
  ta.addEventListener('input', () => { run.text = ta.value; save(); n.textContent = tx(`${wordsOf(ta.value)} words`, `${wordsOf(ta.value)} mots`); paintHelp(); if (run.checked) paintPanel(); });
  n.textContent = tx(`${wordsOf(ta.value)} words`, `${wordsOf(ta.value)} mots`); paintHelp(); paintPanel();
  const leave = () => { S.write = null; save(); render(); };
  put(wrap, h('div', { class: 'row' }, h('h2', { text: tx('Writing', 'Rédaction') }), h('span', { class: 'grow' }), h('button', { class: 'btn ghost small lg leave', type: 'button', onclick: leave }, tx('Leave', 'Quitter'))),
    h('article', { class: 'mq' }, h('div', { class: 'mq-top' }, h('span', { class: 'mq-ch', text: P.q[1] })), h('p', { class: 'mq-q', lang: 'es', text: P.q[0] }),
      h('p', { class: 'wr-meta', text: tx(`A short essay: ${ESP_EXAM.essayMin} to ${ESP_EXAM.essayMax} words.`, `Une courte rédaction : ${ESP_EXAM.essayMin} à ${ESP_EXAM.essayMax} mots.`) }),
      ta, n,
      h('details', { class: 'wr-help' }, h('summary', { text: tx('Words of this unit (the ones you use light up)', 'Mots de cette unité (ceux que vous utilisez s\'allument)') }), help)),
    panel,
    h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', disabled: null, onclick: () => { run.checked = true; save(); paintPanel(); } }, tx('Check my essay', 'Vérifier ma rédaction')),
      h('button', { class: 'btn', type: 'button', onclick: () => { const st = stat('write'); st.done = (st.done || 0) + 1; save(); leave(); } }, tx('Finish', 'Terminer'))));
  return wrap;
}

/* ================= EXERCISES: one start page for the three kinds ================= */
const weakPool = () => (S.weak && Object.keys(S.weak).length ? poolOf(UNITS.map(u => u.id), 'mcq', true).filter(q => q.k !== 'num' && S.weak[qkey(q)]) : []);
const KINDS = () => { const wn = weakPool().length; return [['mcq', tx('MCQ', 'QCM'), tx('all topics', 'tous les thèmes')], ['lang', tx('Language', 'Langue'), tx('words, verbs, numbers', 'mots, verbes, nombres')], ['write', tx('Writing', 'Rédaction'), tx('a short essay', 'une courte rédaction')], ['weak', tx('Weak spots', 'Points faibles'), wn ? tx(`${wn} to review`, `${wn} à revoir`) : tx('none yet', 'aucun pour l\'instant'), !wn]]; };
const readQs = id => READQ[id].map(x => x[0] === 'mc'
  ? mk(id, 'read', x[1], x[2], [x[3], x[4], x[5]], x[6])
  : { u: id, k: 'read', q: x[1], opts: ['Verdadero', 'Falso'], a: x[2] ? 0 : 1, why: x[3] });
VIEWS.exercises = function () {
  if (S.mcq) return quizView('mcq');
  if (S.write) return writeView();
  const wrap = h('section', null);
  const draw = () => {
    const type0 = KINDS().find(k => k[0] === S.type && !k[3]) ? S.type : 'mcq', weak = type0 === 'weak', type = weak ? 'mcq' : type0, st = stat(type), lens = [10, 20, 30];
    const wpool = weak ? weakPool() : [];
    const picked = new Set(S.pick && S.pick.length ? S.pick : UNITS.map(u => u.id));
    const counts = Object.fromEntries(UNITS.map(u => [u.id, type === 'mcq' || type === 'lang' ? poolOf([u.id], type, false).length : 0]));
    const ids = UNITS.map(u => u.id).filter(u => picked.has(u));
    const pool = weak ? wpool.length : type === 'mcq' || type === 'lang' ? poolOf(ids, type, false).length : 0;
    const tile = (label, small, on, click, radio, en) => { const b = h('button', { class: 'mcq-ch' + (radio ? ' wide' : ''), type: 'button', role: radio ? 'radio' : null, [radio ? 'aria-checked' : 'aria-pressed']: String(on), disabled: en === false ? true : null, onclick: click },
      h('span', { class: 'tick', 'aria-hidden': 'true' }), h('b', { text: label }), small ? h('small', { text: small }) : null); b.querySelector('.tick').innerHTML = CHECK; return b; };
    let n = 0, startLabel, onStart, field;
    if (type === 'mcq' || type === 'lang') {
      n = Math.min(S.len, pool);
      field = weak ? [] : [h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Units', 'Unités') }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': tx('Units', 'Unités') },
        UNITS.map(u => tile(unitTitle(u.id), counts[u.id] ? `${counts[u.id]} ${tx('questions', 'questions')}` : tx('none here', 'aucune ici'), picked.has(u.id),
          () => { const q = new Set(S.pick && S.pick.length ? S.pick : UNITS.map(x => x.id)); if (q.has(u.id) && q.size > 1) q.delete(u.id); else q.add(u.id); S.pick = [...q]; save(); draw(); }))))];
      startLabel = tx(`Start: ${n} questions`, `Commencer : ${n} questions`);
      onStart = () => { const qs = shuffle(weak ? wpool : poolOf(ids, type, false)).slice(0, Math.min(S.len, pool)); S.mcq = { type, qs, ans: {}, done: false, weak: weak || undefined }; save(); render(); };
    } else {
      const P = WRITE.find(x => x.id === S.wprompt) || WRITE[0];
      field = [h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Subject', 'Sujet') }), h('div', { class: 'mcq-list', role: 'radiogroup', 'aria-label': tx('Subject', 'Sujet') },
        WRITE.map(x => tile(x.q[0].length > 70 ? x.q[0].slice(0, 68).replace(/\s\S*$/, '') + '…' : x.q[0], unitTitle(x.unit), x.id === P.id, () => { S.wprompt = x.id; save(); draw(); }, true))))];
      n = 1; startLabel = tx('Start writing', 'Commencer à écrire');
      onStart = () => { S.write = { prompt: P.id, text: '', checked: false, self: [false, false, false] }; save(); render(); };
    }
    const lenBlock = type === 'mcq' || type === 'lang' ? h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Length', 'Longueur') }),
      h('div', { class: 'mcq-len', role: 'radiogroup', 'aria-label': tx('Length', 'Longueur') }, lens.map(x => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.len === x), onclick: () => { S.len = x; save(); draw(); } },
        h('b', { text: String(x) }), h('small', { text: tx(`about ${Math.round(x * .6)} min`, `environ ${Math.round(x * .6)} min`) })))) ) : null;
    const typeBlock = h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Type', 'Type') }),
      h('div', { class: 'mcq-len four mcq-type', role: 'radiogroup', 'aria-label': tx('Type', 'Type') }, KINDS().map(([k, l, sm, off]) => h('button', { type: 'button', role: 'radio', disabled: off ? true : null, 'aria-checked': String(type0 === k), onclick: () => { S.type = k; save(); draw(); } }, h('b', { text: l }), h('small', { text: sm })))));
    const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
    put(wrap, h('div', { class: 'mcq-start', id: 'hero' },
      h('div', { class: 'mcq-intro' }, h('h1', { text: tx('Exercises', 'Exercices') }),
        h('p', { text: tx('Practise by unit: questions on the course, words, verbs and numbers, or a short essay.', 'Entraînez-vous par unité : questions sur le cours, mots, verbes et nombres, ou une courte rédaction.') }),
        h('div', { class: 'facts' }, type === 'write' ? fact(String(st.done || 0), tx('essays finished', 'rédactions terminées'))
          : [fact(st.best != null ? `${st.best}%` : '—', tx('your best score', 'votre meilleur score')), fact(st.last != null ? `${st.last}%` : '—', tx('your last score', 'votre dernier score')), fact(String(st.done || 0), tx('exercises finished', 'exercices terminés'))])),
      h('div', { class: 'mcq-set' }, h('div', { class: type === 'mcq' || type === 'lang' ? 'mcq-row' : null }, typeBlock, lenBlock), field,
        h('button', { class: 'btn primary mcq-go', type: 'button', disabled: n ? null : true, onclick: onStart }, startLabel))));
  };
  draw(); return wrap;
};

/* ================= EXAM: a timed paper, 60 minutes: reading (8), language (6), a short essay (6) ================= */
const EXAM_MS = ESP_EXAM.minutes * 60000;
let examClock = null;
const clockText = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return [Math.floor(m / 60), m % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':'); };
const examDate = t => new Date(t).toLocaleDateString(xl() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const pcs = (x, y) => `${sfmt(x)} / ${sfmt(y)}`;
// the language part: four vocabulary questions, four verbs, four numbers to write in words
function langItems() {
  const vq = shuffle(vocabQs(UNITS.map(u => u.id))).slice(0, 4).map(q => Object.assign(q, { t: 'mc' }));
  const verbs = shuffle(verbQs(UNITS.map(u => u.id))).slice(0, 4).map(q => Object.assign(q, { t: 'mc' }));
  const nums = [1, 2, 3, 4].map(l => { const q = NUM.make(l); return { t: 'num', u: 'u8', k: 'num', q: tx(`Write in words: ${q.text}`, `Écrivez en lettres : ${q.text}`), right: q.right, noun: q.noun, why: numWhy(q) }; });
  return [...vq, ...verbs, ...nums];
}
const langOk = (it, v) => (it.t === 'mc' ? v === it.a : v != null && (NUM.same(v, it.right) || NUM.same(v + ' ' + it.noun, it.right)));
function examScore(run) {
  const rq = run.rq, r = rq.filter((q, k) => run.ans.r[k] === q.a).length, p1 = round2(ESP_EXAM.readPts * r / rq.length);
  const p2 = round2(run.lq.filter((it, k) => langOk(it, run.ans.l[k])).length * ESP_EXAM.langPts / run.lq.length);
  const auto = autoChecks(run.ans.essay || '').filter(c => c.ok).length, self = (run.self || []).filter(Boolean).length;
  const p3 = round2(Math.min(ESP_EXAM.essayPts, auto + self));
  return { p1, p2, p3, r, total: round2(p1 + p2 + p3) };
}
VIEWS.exam = function () {
  clearInterval(examClock); examClock = null;
  const run = S.exam;
  if (!run) return examIntro();
  if (run.phase === 'paper') return examPaper(run);
  if (run.phase === 'self') return examSelf(run);
  return examResults(run);
};
function examIntro() {
  const past = S.exams || [];
  const start = () => {
    const tid = pickOne(Object.keys(TEXTS).filter(x => x !== S.lastText)), pid = pickOne(WRITE.filter(x => x.id !== S.lastPrompt)).id;
    S.lastText = tid; S.lastPrompt = pid;
    S.exam = { start: Date.now(), phase: 'paper', text: tid, prompt: pid, rq: shuffle(readQs(tid)).slice(0, 8), lq: langItems(), ans: { r: {}, l: {}, essay: '' }, self: [false, false, false] };
    save(); render();
  };
  const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
  const rule = (v, l) => h('div', null, h('b', { text: v }), h('small', { text: l }));
  return h('section', { class: 'exam-intro' },
    h('div', { class: 'mcq-start', id: 'hero' },
      h('div', { class: 'mcq-intro' }, h('h1', { text: tx('Final exam', 'Examen final') }),
        h('p', { text: tx('A written paper: a reading text, language questions, a short essay. The split of the points is this site\'s own plan.', 'Une épreuve écrite : un texte à lire, des questions de langue, une courte rédaction. La répartition des points est celle du site.') }),
        h('div', { class: 'facts' }, fact(`${ESP_EXAM.minutes / 60} h`, tx('timed', 'chronométré')), fact('20', tx('points', 'points')), fact(String(past.length), tx('exams finished', 'examens terminés')))),
      h('div', { class: 'mcq-set' },
        h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Parts', 'Parties') }),
          h('div', { class: 'exam-rules' }, rule(tx('8 pts', '8 pts'), tx('Reading', 'Lecture')), rule(tx('6 pts', '6 pts'), tx('Language', 'Langue')), rule(tx('6 pts', '6 pts'), tx('Essay', 'Rédaction')))),
        h('button', { class: 'btn primary mcq-go', type: 'button', onclick: start }, tx('Start the exam', 'Commencer l\'examen')),
        past.length ? h('details', { class: 'exam-history' }, h('summary', { text: tx('History', 'Historique') }),
          h('ul', { class: 'past' }, past.map(e => h('li', null, h('span', { text: examDate(e.date) }), h('span', { class: 'muted', text: TEXTS[e.run.text].title }), h('b', { class: 'num', text: `${sfmt(e.total)} / 20` }),
            h('button', { class: 'btn small ghost', type: 'button', onclick: () => { S.exam = Object.assign({}, e.run, { phase: 'done', review: true }); save(); render(); } }, tx('Open', 'Ouvrir')))))) : null)));
}
function examPaper(run) {
  const A = run.ans;
  const clockTxt = h('b', { id: 'examClock' }, h('span', { class: 'hm' }), h('span', { class: 'sec' }), h('span', { class: 'mn' }));
  const NS = 'http://www.w3.org/2000/svg', RING_LEN = 2 * Math.PI * 21;
  const rsvg = document.createElementNS(NS, 'svg'); rsvg.setAttribute('viewBox', '0 0 48 48'); rsvg.setAttribute('class', 'xt-ring'); rsvg.setAttribute('aria-hidden', 'true');
  const rtrack = document.createElementNS(NS, 'circle'), ring = document.createElementNS(NS, 'circle');
  for (const [c, k] of [[rtrack, 'xt-track'], [ring, 'xt-fill']]) { c.setAttribute('cx', '24'); c.setAttribute('cy', '24'); c.setAttribute('r', '21'); c.setAttribute('class', k); rsvg.append(c); }
  ring.style.strokeDasharray = String(RING_LEN);
  const setClock = (el, ms) => { const t = clockText(ms), [hm, sec, mn] = el.children; hm.textContent = t.slice(0, 5); sec.textContent = t.slice(5); mn.textContent = String(Math.ceil(Math.max(0, ms) / 60000)); ring.style.strokeDashoffset = String(RING_LEN * (1 - Math.max(0, Math.min(1, ms / EXAM_MS)))); };
  const clock = h('div', { class: 'exam-timer lg', role: 'timer', 'aria-label': tx('Time left', 'Temps restant') }, svgOf('M12 9v4l2.5 2M9.5 2.5h5'), clockTxt);
  const face = document.createElementNS(NS, 'circle'); face.setAttribute('cx', '12'); face.setAttribute('cy', '13'); face.setAttribute('r', '8'); clock.firstChild.prepend(face);
  clock.append(rsvg);
  setClock(clockTxt, run.start + EXAM_MS - Date.now());
  const tick = () => { const left = run.start + EXAM_MS - Date.now(), el = $('#examClock'); if (el) setClock(el, left); clock.classList.toggle('low', left < 300000); if (left <= 0) submitExam(); };
  examClock = setInterval(tick, 1000); tick();
  const options = (it, store, k, tf) => h('div', { class: 'opts' + (tf ? ' tf' : '') }, it.opts.map((o, j) => h('button', { class: 'opt', type: 'button', 'aria-pressed': String(store[k] === j),
    onclick: e => { store[k] = j; save(); e.currentTarget.parentNode.querySelectorAll('.opt').forEach((b, x) => b.setAttribute('aria-pressed', String(x === j))); } }, h('span', { class: 'key2', text: 'ABCD'[j] }), h('span', { text: o }))));
  const rcard = (q, k) => h('div', { class: 'sheet stack' }, h('p', { class: 'cq-q', lang: 'es', text: `${k + 1}. ${q.q}` }), options(q, A.r, k, q.opts.length === 2 && (q.opts[0] === 'Verdadero')));
  const lcard = (it, k) => h('div', { class: 'sheet stack' }, h('p', { class: 'cq-q', lang: it.k === 'know' ? 'es' : null, text: `${k + 1}. ${it.q}` }),
    it.t === 'mc' ? options(it, A.l, k, false) : h('input', { class: 'exam-in', type: 'text', lang: 'es', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': it.q, value: A.l[k] || '', oninput: e => { A.l[k] = e.target.value; save(); } }));
  const P = WRITE.find(x => x.id === run.prompt);
  const count = h('span', { class: 'exam-words muted', text: tx(`${wordsOf(A.essay)} words`, `${wordsOf(A.essay)} mots`) });
  const ta = h('textarea', { class: 'exam-area', rows: 11, maxlength: 2500, lang: 'es', 'aria-label': P.q[0], oninput: e => { A.essay = e.target.value; save(); count.textContent = tx(`${wordsOf(A.essay)} words`, `${wordsOf(A.essay)} mots`); } }); ta.value = A.essay || '';
  const T = TEXTS[run.text], hand = () => h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam() }, tx('Hand in the exam', 'Rendre l\'examen'));
  return h('section', { class: 'exam' }, clock,
    h('div', { class: 'row exam-top' }, h('h2', { text: tx('Final exam', 'Examen final') }), h('span', { class: 'grow' }), hand()),
    h('h3', { class: 'exam-part', text: tx('Part 1: reading (8 points)', 'Partie 1 : lecture (8 points)') }),
    h('div', { class: 'sheet stack' }, h('h3', { text: T.title }), h('div', { class: 'passage', lang: 'es' }, T.paras.map(p => h('p', { text: p })), h('cite', { text: [T.tema, T.src].filter(Boolean).join(' · ') }))),
    run.rq.map(rcard),
    h('h3', { class: 'exam-part', text: tx('Part 2: language (6 points)', 'Partie 2 : langue (6 points)') }),
    run.lq.map(lcard),
    h('h3', { class: 'exam-part', text: tx('Part 3: essay (6 points)', 'Partie 3 : rédaction (6 points)') }),
    h('div', { class: 'sheet stack' }, h('p', { class: 'cq-q', lang: 'es', text: P.q[0] }), h('p', { class: 'wr-meta', text: tx(`${ESP_EXAM.essayMin} to ${ESP_EXAM.essayMax} words.`, `${ESP_EXAM.essayMin} à ${ESP_EXAM.essayMax} mots.`) }), ta, count),
    h('div', { class: 'mq-foot exam-foot' }, hand()));
}
function submitExam() {
  const run = S.exam;
  if (!run || run.phase !== 'paper') return;
  clearInterval(examClock); examClock = null;
  run.phase = wordsOf(run.ans.essay) ? 'self' : 'done';
  if (run.phase === 'done') return finishExam(run);
  save(); render();
}
function finishExam(run) {
  run.phase = 'done'; run.date = Date.now();
  const sc = examScore(run);
  S.exams = [{ date: run.date, total: sc.total, run: JSON.parse(JSON.stringify(run)) }].concat(S.exams || []).slice(0, 30);
  save(); render();
  window.RH && RH.progress && RH.progress.record({ course: 'spa', mode: 'exam', score: sc.total, max: 20 });
}
// the essay is marked in part by the site and in part by the student: the ticks come before the result
function examSelf(run) {
  const P = WRITE.find(x => x.id === run.prompt), box = h('div', null), total = h('p', { class: 'muted' });
  const paint = () => { const p = essayPanel(run.ans.essay, run.self, (k, v) => { run.self[k] = v; save(); paint(); }); put(box, p.node); total.textContent = tx(`${p.score} of 6 points for the essay`, `${p.score} points sur 6 pour la rédaction`); };
  paint();
  return h('section', { class: 'stack' }, h('div', { class: 'sheet stack' }, h('h2', { text: tx('Mark your essay', 'Notez votre rédaction') }), h('p', { class: 'muted', text: tx('The site checks the length, the vocabulary and the sentences. You tick the rest, honestly: it is your practice.', 'Le site vérifie la longueur, le vocabulaire et les phrases. Vous cochez le reste, honnêtement : c\'est votre entraînement.') }),
    h('p', { class: 'cq-q', lang: 'es', text: P.q[0] }), h('p', { class: 'exam-text', lang: 'es', text: run.ans.essay })),
    box, total, h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: () => finishExam(run) }, tx('See my result', 'Voir mon résultat'))));
}
function examResults(run) {
  const sc = examScore(run), P = WRITE.find(x => x.id === run.prompt), T = TEXTS[run.text];
  const row = (q, k, mine, ok, ans) => h('div', { class: 'cq ' + (ok ? 'ok' : 'no') }, h('p', { class: 'cq-q', text: `${k + 1}. ${q.q}` }),
    h('div', { class: 'cq-res' }, h('span', { class: 'pill ' + (ok ? 'ok' : 'err'), text: ok ? tx('Right', 'Juste') : tx('Not quite', 'Pas tout à fait') }), h('span', { class: 'muted', text: `${tx('Your answer', 'Votre réponse')}: ${mine || '—'}` }),
      ok ? null : h('span', { class: 'muted', text: `${tx('Right answer', 'Bonne réponse')}: ${ans}` })), q.why ? h('p', { class: 'why', text: q.why }) : null);
  const close = () => { S.exam = null; save(); render(); };
  const ess = essayPanel(run.ans.essay || '', run.self || [false, false, false], () => {});
  ess.node.querySelectorAll('input').forEach(i => { i.disabled = true; });
  return h('section', { class: 'stack' },
    h('div', { class: 'sheet stack', style: 'align-items:center;text-align:center' },
      h('h2', { class: 'num', text: `${sfmt(sc.total)} / 20` }),
      h('p', { class: 'muted', text: `${tx('Reading', 'Lecture')}: ${pcs(sc.p1, ESP_EXAM.readPts)} · ${tx('Language', 'Langue')}: ${pcs(sc.p2, ESP_EXAM.langPts)} · ${tx('Essay', 'Rédaction')}: ${pcs(sc.p3, ESP_EXAM.essayPts)}` }),
      h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: close }, run.review ? tx('Close', 'Fermer') : tx('Back to the exam page', 'Retour à l\'examen')))),
    h('h3', { class: 'exam-part', text: `${tx('Part 1: reading', 'Partie 1 : lecture')} · ${T.title}` }),
    run.rq.map((q, k) => row(q, k, q.opts[run.ans.r[k]], run.ans.r[k] === q.a, q.opts[q.a])),
    h('h3', { class: 'exam-part', text: tx('Part 2: language', 'Partie 2 : langue') }),
    run.lq.map((it, k) => row(it, k, it.t === 'mc' ? it.opts[run.ans.l[k]] : run.ans.l[k], langOk(it, run.ans.l[k]), it.t === 'mc' ? it.opts[it.a] : it.right)),
    h('h3', { class: 'exam-part', text: tx('Part 3: essay', 'Partie 3 : rédaction') }),
    h('div', { class: 'sheet stack' }, h('p', { class: 'cq-q', lang: 'es', text: P.q[0] }), h('p', { class: 'exam-text', lang: 'es', text: run.ans.essay || '—' })),
    ess.node);
}

mountLevel();
render();
