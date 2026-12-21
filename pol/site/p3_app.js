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
const KEY = 'pol-lab-v1';
const fresh = () => ({ chap: 's1', mcqBest: null, mcqLast: null, mcqDone: 0, mcq: null, pick: null, len: 20, exBest: null, exLast: null, exDone: 0, ex: null, exPick: null, exLen: 5, exDay: { d: '', n: 0 }, exam: null, exams: [], done: {}, pct: 0, weak: {} });
let S = fresh();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= weak spots: the questions missed, kept on this device until they are answered right twice in a row.
   An MCQ has no id, so its text is its key ('m' + a hash); an Explain question's key is its id. S.weak = { key: { n: right in a row } } ================= */
const hashOf = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); };
const mkey = q => 'm' + hashOf(q[1]);
const weakNote = (key, ok) => { const w = S.weak || (S.weak = {}); if (!ok) w[key] = { n: 0 }; else if (w[key] && ++w[key].n >= 2) delete w[key]; };
const weakMcq = () => QUIZ.map((_, i) => i).filter(i => S.weak && S.weak[mkey(QUIZ[i])]);
const weakEx = () => BANK.filter(q => S.weak && S.weak[q.id]);

/* ================= shell ================= */
const shell = RH.shell({ course: 'pol', color: '#3d5cff', hero: '#hero' });

/* ================= router ================= */
const VIEWS = {};
function go(v) { if (location.hash.slice(1) === v) render(); else location.hash = v; }
function render() {
  let v = location.hash.slice(1); if (v === 'mcq' || v === 'explain') v = 'exercises'; if (!VIEWS[v]) v = 'home'; window.scrollTo(0, 0);   // MCQ and Explain are one screen now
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
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = fresh(); save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: 'Political Science' }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { if (prog.pct > 0) { S.chap = prog.next ? prog.next.chap : CHAPTERS[0].id; jumpTo = prog.next ? prog.next.at : null; save(); } go('learn'); } }, prog.pct > 0 ? `Continue learning · ${prog.pct}%` : 'Start learning'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('exercises') }, 'Exercises'))),
    h('div', { class: 'progress' },
      resetBtn));
};

/* ================= LEARN ================= */
// The sessions slide round without end, the open one always in the middle: the arrows, a drag or swipe, a sideways scroll
// or the arrow keys open the chapter that comes to the middle, and a side card comes to the middle when tapped. The strip is
// a ring of 2R + 1 cards around the open one (the cards past its neighbours are inert); --shift and --drag move it (p_head.html).
// A slide opens the new chapter at once: the view is drawn again and the strip carries on from where the old one stood.
const RING = 3, STILL = matchMedia('(prefers-reduced-motion: reduce)');
let jumpTo = null;   // Overview's Continue: the section to scroll to once Learn is drawn
const VOICED = ['s1', 's2', 's3', 's4', 's5', 's7', 's8', 's9'];   // the sessions with a recording (audio/pol); the others have no Listen bar yet
let chapFrom = null;   // { n, off, focus }: the slide the redrawn strip finishes
const ARROW = d => {   // the hub's chevrons
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', d); svg.append(path);
  return svg;
};
/* the key notions of Learn, in bold the first time each one comes up in a paragraph or list item. In French the text
   is the dictionary's sentence (uiT) and each notion is found by its French name, so the sentence stays whole */
const KEY_TERMS = ['political science', 'politics', 'policy', 'polity', 'state', 'government', 'nation', 'nationalism',
  'failed state', 'power', 'authority', 'legitimacy', 'democracy', 'political participation', 'political disaffiliation',
  'political socialization', 'abstention', 'unconventional participation', 'substitution thesis', 'political commentary',
  'political science', 'apolitical', 'populism', 'populist', 'hypothetico-deductive', 'questionnaire effect', 'ambiguity',
  'political actors', 'sovereignty', 'polis', 'subdiscipline', 'political socialization', 'socialization', 'generation',
  'vote', 'voting', 'elections', 'turnout', 'ideology', 'political parties', 'party', 'institutions', 'citizenship',
  'domination', 'territory', 'legitimate use of physical force', 'nationality', 'national consciousness', 'mobilization',
  'social movements', 'public opinion', 'Aristotle', 'Weber', 'Arendt', 'Dahl', 'Lukes', 'Gauchet',
  'legitimate power', 'traditional authority', 'charismatic authority', 'legal-rational authority',
  'liberalism', 'conservatism', 'essentially contested concept', 'decontest', 'false consciousness', 'social contract', 'constitutionalism',
  'ideology', 'Marx', 'Gramsci', 'Mannheim', 'Oakeshott', 'Burke', 'Locke', 'Mill', 'Berlin', 'Gallie', 'Freeden', 'anomie'];
const emph = t => {
  const fr = (window.UI_LANG || 'en') !== 'en';
  const shown = fr ? window.uiT(t) : t, low = shown.toLowerCase(), taken = [];
  const word = i => /[\p{L}\d]/u.test(low[i] || '');
  for (const k of [...new Set(KEY_TERMS)].sort((a, b) => b.length - a.length)) {   // longest first
    const label = (fr ? window.uiT(k) : k).toLowerCase();
    if (!label) continue;
    let at = low.indexOf(label);
    while (at >= 0 && (word(at - 1) || word(at + label.length))) at = low.indexOf(label, at + 1);
    if (at < 0 || taken.some(([a, b]) => at < b && a < at + label.length)) continue;
    taken.push([at, at + label.length]);
  }
  const out = []; let last = 0;
  for (const [a, b] of taken.sort((x, y) => x[0] - y[0])) { out.push(shown.slice(last, a), h('b', { text: shown.slice(a, b) })); last = b; }
  out.push(shown.slice(last)); return out;
};
// the French page draws its Learn once the dictionary is in (the first draw may have come before it)
window.addEventListener('i18n:ready', () => { if (typeof render === 'function') render(); });

// the cheat sheet of a session (RH.learn.sheet; p1b_sheet.js picks its sections' key sentences), also what tools/sheets/make.py prints as PDFs
const SHEET_OF = { id: 'pol', course: 'Political Science', sub: 'key ideas and key terms', chapters: CHAPTERS, title: c => c.title, lead: c => c.lead, kicker: c => 'Session ' + c.id.slice(1),
  of: c => { const d = SHEET[c.id], [s, a, b, from = 0] = d.table || []; return { pts: d.pts.map(i => c.sections[i].key), look: d.look, label: 'Key terms', head: d.table && [c.sections[s].table.head[a], c.sections[s].table.head[b]], rows: d.table ? c.sections[s].table.rows.slice(from).map(r => [r[a], r[b]]) : [] }; } };
VIEWS.learn = function () {
  const c = CH[S.chap] || CHAPTERS[0], N = CHAPTERS.length, at = CHAPTERS.indexOf(c);
  const track = h('div', { class: 'chapnav' }, Array.from({ length: 2 * RING + 1 }, (_, k) => {
    const x = CHAPTERS[((at + k - RING) % N + N) % N];
    return h('button', { class: 'chapbtn', type: 'button', 'data-ch': x.id, 'aria-pressed': String(k === RING), inert: Math.abs(k - RING) > 1,
      onclick: () => slide(k - RING, k === RING ? null : 'mid') }, h('b', { text: x.title }));
  }));
  const view = h('div', { class: 'chapview', role: 'group', 'aria-label': 'Sessions' }, track);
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
      h('button', { class: 'chaparrow chapprev', type: 'button', 'aria-label': 'Previous session', onclick: () => slide(-1, '.chapprev') }, ARROW('M15 5l-7 7 7 7')),
      h('button', { class: 'chaparrow chapnext', type: 'button', 'aria-label': 'Next session', onclick: () => slide(1, '.chapnext') }, ARROW('M9 5l7 7-7 7'))));
  const secText = s => [...(s.p || []), s.quote && s.quote.text, s.lh, ...(s.list || []), s.table && s.table.rows.map(r => r.join(' ')).join('. '), s.key].filter(Boolean).join(' ');
  const sec = (s, k) => h('article', { class: 'sheet lsec' },
    RH.learn.tick(S, save, CHAPTERS, c, k),
    h('h3', { text: s.t }),
    (s.p || []).map(t => h('p', null, ...emph(t))),
    s.quote ? h('blockquote', { class: 'lquote' }, h('p', { text: s.quote.text }), h('cite', { text: s.quote.by })) : null,
    s.lh ? h('p', { class: 'lh', text: s.lh }) : null,
    s.list ? h('ul', null, s.list.map(t => h('li', null, ...emph(t)))) : null,
    s.table ? h('div', { class: 'tw' }, h('table', { class: 'ltable' }, h('thead', null, h('tr', null, s.table.head.map(t => h('th', { text: t })))),
      h('tbody', null, s.table.rows.map(r => h('tr', null, r.map((t, k) => h('td', { class: k && /^[\d.,%–\s]+%?$/.test(t) ? 'r' : null, text: t }))))))) : null,
    s.key ? h('p', { class: 'key' }, ...emph(s.key)) : null,
    RH.learn.ask(s.t, () => secText(s)));
  const i = CHAPTERS.indexOf(c);
  const page = h('section', null, nav,
    VOICED.includes(c.id) ? RH.voice.mount('pol', c.id) : null,   // outside the card: a glass bar inside a blurred card made the card's text vanish
    h('div', { class: 'sheet stack lhead' }, h('h2', { text: c.title }), h('p', { class: 'muted', text: c.lead }), RH.learn.sheet(SHEET_OF, c)),
    c.sections.map(sec),
    h('div', { class: 'row center lnav' },
      h('button', { class: 'btn' + (i < CHAPTERS.length - 1 ? '' : ' primary'), type: 'button', onclick: () => {   // Exercises, with only this session ticked (a finished run is cleared so the start screen shows; one in progress stays)
        S.pick = [c.id]; S.exPick = [c.id];
        if (S.mcq && S.mcq.done) S.mcq = null;
        if (S.ex && S.ex.done) S.ex = null;
        save(); go('exercises'); } }, 'Exercise this session'),
      i < CHAPTERS.length - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { S.chap = CHAPTERS[i + 1].id; save(); render(); } }, 'Next session') : null));
  if (jumpTo != null) { const k = jumpTo; jumpTo = null; setTimeout(() => { const n = page.querySelectorAll('.lsec')[k]; if (n) n.scrollIntoView({ behavior: STILL.matches ? 'auto' : 'smooth', block: 'start' }); }, 500); }
  return page;
};

/* ================= EXPLAIN: open questions answered in your own words, graded by AI on the key ideas (self-graded if the AI is away) ================= */
const BANK = typeof EXPLAIN === 'undefined' ? [] : EXPLAIN, EX = Object.fromEntries(BANK.map(q => [q.id, q]));
const EX_CAP = 40, EX_MAX = 1200, today = () => new Date().toLocaleDateString('en-CA');
const IDEA = { 1: ['✓', 'Covered'], 0.5: ['½', 'Partly'], 0: ['✗', 'Missing'] }, level = sc => sc >= 7 ? 'ok' : sc >= 4 ? 'mid' : 'err';
// the grader's answer, or null if it is not whole (then the student grades themselves)
async function aiGrade(items) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
  try {
    const headers = { 'content-type': 'application/json' };
    try { const tok = window.RH && RH.auth && await RH.auth.token(); if (tok) headers.authorization = 'Bearer ' + tok; } catch (e) {}
    const r = await fetch('/api/grade', { method: 'POST', headers, signal: ctl.signal,
      body: JSON.stringify({ course: 'pol', lang: document.documentElement.lang.startsWith('fr') ? 'fr' : 'en', items }) });
    if (!r.ok) return null;
    const out = {}, list = (await r.json()).results;
    for (const x of list) {
      const q = EX[x.id];
      if (!q || !Array.isArray(x.ideas) || x.ideas.length !== q.ideas.length || !x.ideas.every(v => v === 0 || v === 0.5 || v === 1) || !Number.isFinite(x.score)) return null;
      out[x.id] = { score: Math.round(Math.max(0, Math.min(10, x.score))), ideas: x.ideas, comment: typeof x.comment === 'string' ? x.comment : '' };
    }
    return items.every(i => out[i.id]) ? out : null;
  } catch (e) { return null; } finally { clearTimeout(t); }
}
VIEWS.explain = function () {
  if (S.ex && S.ex.ids.some(id => !EX[id])) S.ex = null;   // a test saved before the bank changed
  const run = S.ex, wrap = h('section', null);
  if (!run) {   // the start page
    const pick = new Set(S.exPick && S.exPick.length ? S.exPick : CHAPTERS.map(c => c.id));
    const bankOf = id => BANK.filter(q => q.ch === id).length;
    const paint = () => {   // the selected state changes in place: no redraw, so it glides
      const n = Math.min(S.exLen, CHAPTERS.filter(c => pick.has(c.id)).reduce((s, c) => s + bankOf(c.id), 0));
      wrap.querySelectorAll('.mcq-ch').forEach((b, k) => b.setAttribute('aria-pressed', String(pick.has(CHAPTERS[k].id))));
      wrap.querySelectorAll('.mcq-len button').forEach((b, k) => b.setAttribute('aria-checked', String([3, 5, 10][k] === S.exLen)));
      const go = wrap.querySelector('.mcq-go'); if (go) { go.disabled = !n; go.textContent = `Start: ${n} questions`; }
    };
    const draw = () => {
      const pool = CHAPTERS.filter(c => pick.has(c.id)).reduce((s, c) => s + bankOf(c.id), 0), n = Math.min(S.exLen, pool);
      const toggle = c => { const b = h('button', { class: 'mcq-ch', type: 'button', 'aria-pressed': String(pick.has(c.id)),
        onclick: () => { if (pick.has(c.id) && pick.size > 1) pick.delete(c.id); else pick.add(c.id); S.exPick = [...pick]; save(); paint(); } },
        h('span', { class: 'tick', 'aria-hidden': 'true' }), h('b', { text: c.title }));
        b.querySelector('.tick').innerHTML = CHECK; return b; };
      put(wrap,
        h('div', { class: 'mcq-start', id: 'hero' },
          h('div', { class: 'mcq-intro' }, h('h1', { text: 'Explain' }),
            h('p', { text: 'One question at a time. Answer in your own words: an AI grades the key ideas out of 10 and tells you what was right or missing.' })),
          h('div', { class: 'mcq-set' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Sessions' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Sessions' }, CHAPTERS.map(toggle))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Length' }),
              h('div', { class: 'mcq-len', role: 'radiogroup', 'aria-label': 'Length' }, [3, 5, 10].map(x => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.exLen === x), onclick: () => { S.exLen = x; save(); paint(); } },
                h('b', { text: String(x) }), h('small', { text: 'questions' }))))),
            h('button', { class: 'btn primary mcq-go', type: 'button', disabled: n ? null : true, onclick: () => {
              const ids = BANK.filter(q => pick.has(q.ch)).map(q => q.id);
              S.ex = { ids: shuffle(ids).slice(0, Math.min(S.exLen, ids.length)), ans: {}, done: false, res: {}, cur: 0, self: null }; save(); render(); } }, `Start: ${n} questions`))),
        h('div', { class: 'facts' },
          h('div', { class: 'fact' }, h('b', { text: S.exBest != null ? `${S.exBest}%` : '—' }), h('span', { text: 'your best score' })),
          h('div', { class: 'fact' }, h('b', { text: S.exLast != null ? `${S.exLast}%` : '—' }), h('span', { text: 'your last score' })),
          h('div', { class: 'fact' }, h('b', { text: String(S.exDone || 0) }), h('span', { text: 'tests graded' }))));
      wrap.querySelector('#hero .mcq-intro').append(wrap.querySelector('.facts'));   // the stats sit under the title, so the starter fits the screen
    };
    draw(); return wrap;
  }
  // a test saved before the questions came one at a time: it starts from its first question, with the answers already typed
  if (!run.done) { if (!run.res) run.res = {}; if (!Number.isInteger(run.cur) || run.cur < 0 || run.cur >= run.ids.length) run.cur = 0; if (run.self && !run.self.id) run.self = null; }
  const N = run.ids.length, text = id => run.ans[id] || '', marked = () => run.ids.filter(id => run.res[id]).length;
  let busy = false;
  const again = () => { S.ex = null; save(); render(); };
  const top = () => { if (wrap.isConnected) window.scrollTo(0, 0); };
  function finish() {   // every question is marked: the results
    run.done = true; run.wrongOnly = false; run.self = null;
    const total = run.ids.reduce((s, id) => s + run.res[id].score, 0), p = Math.round(total / (10 * N) * 100);
    run.ids.forEach(id => weakNote(id, run.res[id].score >= 7));
    if (!run.weak) { if (S.exBest == null || p > S.exBest) S.exBest = p; S.exLast = p; S.exDone = (S.exDone || 0) + 1; }
    save(); draw(); top();
    window.trackEvent && window.trackEvent('pol-explain', 'Finished: pol-explain');
    if (!run.weak) window.RH && RH.progress && RH.progress.record({ course: 'pol', mode: 'explain', score: total, max: 10 * N });   // for the account dashboard
  }
  const next = () => { if (run.cur < N - 1) { run.cur++; save(); draw(); top(); } else finish(); };
  // the AI grades the answer on screen (one request per question); when it is away or the daily limit is reached, the student grades themselves
  async function check() {
    const id = run.ids[run.cur];
    if (busy || !text(id).trim()) return;
    if (S.exDay.d === today() && S.exDay.n >= EX_CAP) { run.self = { id, why: 'cap', ticks: [] }; save(); return draw(); }
    busy = true; draw();
    const out = await aiGrade([{ id, answer: text(id).slice(0, EX_MAX) }]);
    busy = false;
    if (S.ex !== run) return;   // the student left the test while it was grading
    if (!out) { run.self = { id, why: 'off', ticks: [] }; save(); return draw(); }
    S.exDay = { d: today(), n: (S.exDay.d === today() ? S.exDay.n : 0) + 1 };
    run.res[id] = out[id]; save(); draw();
  }
  function skip() {   // no answer, no points: the key ideas and the model answer are still shown
    const id = run.ids[run.cur];
    run.res[id] = { score: 0, ideas: EX[id].ideas.map(() => 0), comment: '' }; save(); draw();
  }
  function seeGrade() {   // the student's own grade of the answer on screen
    const id = run.self.id, t = run.self.ticks, k = t.filter(Boolean).length;
    run.res[id] = { score: Math.round(10 * k / EX[id].ideas.length), ideas: EX[id].ideas.map((_, j) => t[j] ? 1 : 0), comment: '', self: true };
    run.self = null; save(); draw();
  }
  const head = (id, k) => h('div', { class: 'mq-top' }, h('span', { class: 'mq-n', text: String(k + 1) }), h('span', { class: 'mq-ch', text: chapTitle(EX[id].ch) }));
  const mine = id => text(id).trim() ? h('blockquote', { class: 'ex-mine', text: text(id) }) : h('p', { class: 'ex-note', text: 'No answer' });
  const model = (id, open) => h('details', { class: 'ex-model', open: open ? true : null }, h('summary', { text: 'Model answer' }), h('p', { text: EX[id].model }));
  const verdict = sc => (sc >= 7 ? 'Good answer' : sc >= 4 ? 'Partly there' : 'Missing key ideas');
  const ideasList = (id, r) => h('ul', { class: 'ex-ideas' }, EX[id].ideas.map((t, j) => h('li', { class: r.ideas[j] === 1 ? 'y' : r.ideas[j] ? 'h' : 'n' },
    h('b', { 'aria-hidden': 'true', text: IDEA[r.ideas[j]][0] }), h('span', null, h('span', { class: 'vh', text: IDEA[r.ideas[j]][1] + ': ' }), t))));
  // the bar under the question: where the student is, and the one button that moves on
  const foot = (button) => h('div', { class: 'mq-foot' }, h('div', { class: 'count' }, h('span', { text: `Question ${run.cur + 1} of ${N}` }),
    h('div', { class: 'mq-bar' }, h('i', { style: `width:${marked() / N * 100}%` }))), button);
  function draw() {
    if (run.done) {   // the results
      const total = run.ids.reduce((s, id) => s + run.res[id].score, 0), pct = Math.round(total / (10 * N) * 100), weak = run.ids.filter(id => run.res[id].score < 7).length;
      const qs = run.ids.map((id, k) => {
        const r = run.res[id], q = EX[id];
        if (run.wrongOnly && r.score >= 7) return null;
        return h('article', { class: 'mq' + (r.score >= 7 ? ' ok' : r.score <= 3 ? ' no' : ''), 'data-q': id },
          head(id, k), h('p', { class: 'mq-q', text: q.q }),
          h('div', null, h('span', { class: 'pill ' + level(r.score), text: `${r.score} / 10` })),
          mine(id), ideasList(id, r),
          r.comment ? h('p', { class: 'why', 'data-noi18n': '', text: r.comment }) : null,
          model(id, false));
      });
      put(wrap,
        h('div', { class: 'rh-hero wide stack score', id: 'hero' },
          h('div', { class: 'ring', style: `--p:${pct}`, role: 'img', 'aria-label': `${pct}%` }, h('b', { class: 'num', text: `${pct}%` })),
          h('h1', { class: 'num', text: `${total} / ${10 * N}` }),
          h('p', { text: pct >= 80 ? 'Very good. Read the model answers to lock it in.' : pct >= 50 ? 'Good start. Check the ideas you missed.' : 'Keep going: read the model answers, then go back to Learn.' }),
          run.ids.some(id => run.res[id].self) ? h('p', { class: 'ex-note', text: 'Self-graded' }) : null,
          h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'New test'),
            weak ? h('button', { class: 'btn', type: 'button', 'aria-pressed': String(!!run.wrongOnly), onclick: () => { run.wrongOnly = !run.wrongOnly; save(); draw(); } }, run.wrongOnly ? 'Show every question' : 'Show only my weak answers') : null)),
        qs, h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'New test')));
      return;
    }
    const k = run.cur, id = run.ids[k], r = run.res[id];
    const quit = h('button', { class: 'btn ghost small lg leave', type: 'button', onclick: again }, 'Leave this test');
    const bar = h('div', { class: 'row' }, h('h2', { text: 'Explain' }), h('span', { class: 'grow' }), busy ? null : quit);
    if (r) {   // the feedback on this answer, then the next question
      put(wrap, bar,
        h('article', { class: 'mq' + (r.score >= 7 ? ' ok' : r.score <= 3 ? ' no' : ''), 'data-q': id },
          head(id, k), h('p', { class: 'mq-q', text: EX[id].q }),
          h('div', null, h('span', { class: 'pill ' + level(r.score), text: `${r.score} / 10` }), ' ', h('b', { text: verdict(r.score) })),
          mine(id), ideasList(id, r),
          r.comment ? h('p', { class: 'why', 'data-noi18n': '', text: r.comment }) : null,
          r.self ? h('p', { class: 'ex-note', text: 'Self-graded' }) : null,
          model(id, true)),
        foot(h('button', { class: 'btn primary', type: 'button', onclick: next }, k < N - 1 ? 'Next question' : 'See results')));
      return;
    }
    if (run.self) {   // grade yourself: tick the ideas your answer covers
      const t = run.self.ticks;
      put(wrap, bar,
        h('p', { class: 'ex-note', text: run.self.why === 'cap' ? 'The daily AI limit is reached, so grade yourself: tick the key ideas your answer covers.' : 'The AI grader is not available right now, so grade yourself: tick the key ideas your answer covers.' }),
        h('article', { class: 'mq', 'data-q': id },
          head(id, k), h('p', { class: 'mq-q', text: EX[id].q }), mine(id), model(id, true),
          h('ul', { class: 'ex-ideas' }, EX[id].ideas.map((x, j) => h('li', null, h('label', null,
            h('input', { type: 'checkbox', checked: t[j] ? true : null, onchange: e => { t[j] = e.target.checked; save(); } }), h('span', { text: x })))))),
        h('div', { class: 'row center' },
          run.self.why === 'off' ? h('button', { class: 'btn', type: 'button', onclick: () => { run.self = null; save(); check(); } }, 'Try the AI again') : null,
          h('button', { class: 'btn primary', type: 'button', onclick: seeGrade }, 'See my grade')));
      return;
    }
    // the question: one at a time, answered in the student's own words
    const n = h('span', { class: 'ex-cnt', text: `${text(id).length} / ${EX_MAX}` });
    const ta = h('textarea', { class: 'ex-ans', rows: 7, maxlength: EX_MAX, 'aria-label': EX[id].q, readonly: busy ? true : null }); ta.value = text(id);
    const go = h('button', { class: 'btn primary', type: 'button', disabled: busy || !text(id).trim() ? true : null, onclick: check }, busy ? 'Grading…' : 'Check answer');
    ta.addEventListener('input', () => { run.ans[id] = ta.value; save(); n.textContent = `${ta.value.length} / ${EX_MAX}`; go.disabled = !ta.value.trim(); });
    put(wrap, bar,
      h('article', { class: 'mq' + (text(id).trim() ? ' done' : ''), 'data-q': id }, head(id, k), h('p', { class: 'mq-q', text: EX[id].q }), ta, n,
        busy ? null : h('div', { class: 'row' }, h('span', { class: 'grow' }), h('button', { class: 'btn ghost small', type: 'button', onclick: skip }, 'Skip this question'))),
      foot(go));
    if (!busy && !text(id).trim() && wrap.isConnected) ta.focus({ preventScroll: true });
  }
  draw(); return wrap;
};

/* ================= MCQ: pick the chapters and the length, then every question on one page ================= */
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17L4 12"/></svg>';
VIEWS.mcq = function () {
  const run = S.mcq, wrap = h('section', null);
  let barPct = null;   // the last width of the progress fill, so the next one glides from it
  if (!run) {   // the start page
    const pick = new Set(S.pick && S.pick.length ? S.pick : CHAPTERS.map(c => c.id));
    const bankOf = id => QUIZ.filter(q => q[0] === id).length;
    const paint = () => {   // the selected state changes in place: no redraw, so it glides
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
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Sessions' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Sessions' }, CHAPTERS.map(toggle))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Length' }),
              h('div', { class: 'mcq-len', role: 'radiogroup', 'aria-label': 'Length' }, [10, 20, 30].map(x => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.len === x), onclick: () => { S.len = x; save(); paint(); } },
                h('b', { text: String(x) }), h('small', { text: `about ${Math.round(x * 0.6)} min` }))))),
            h('button', { class: 'btn primary mcq-go', type: 'button', onclick: () => {
              const ids = QUIZ.map((_, i) => i).filter(i => pick.has(QUIZ[i][0]));
              S.mcq = { ids: shuffle(ids).slice(0, Math.min(S.len, ids.length)).map(i => ({ i, order: shuffle([0, 1, 2, 3]) })), ans: {}, done: false }; save(); render(); } }, `Start: ${n} questions`))),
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
    window.trackEvent && window.trackEvent('pol-mcq', 'Finished: pol-mcq');
    if (!run.weak) window.RH && RH.progress && RH.progress.record({ course: 'pol', mode: 'mcq', score: correct, max: N });   // for the account dashboard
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

/* ================= EXERCISES: one start screen for the MCQ and Explain (open questions answered in your own words): the sessions, the number
   of questions, Start, and a way to the exam. A run in progress keeps its own view (the MCQ page, or the Explain page). ================= */
VIEWS.exercises = function () {
  if (S.ex && !S.ex.ids.every(id => EX[id])) S.ex = null;   // a test saved before the bank changed
  if (S.mcq) return VIEWS.mcq();
  if (S.ex) return VIEWS.explain();
  const wrap = h('section', null);
  const weakN = () => weakMcq().length + weakEx().length;
  const weakKind = () => (weakMcq().length ? 'mcq' : 'explain');   // the drill takes the missed MCQs first, then the missed Explain questions
  const kind = () => (S.exType === 'explain' ? 'explain' : S.exType === 'weak' && weakN() ? 'weak' : 'mcq');
  const cfg = () => kind() === 'explain'
    ? { pickKey: 'exPick', lenKey: 'exLen', lens: [3, 5, 10], bank: id => BANK.filter(q => q.ch === id).length, sub: () => 'questions', best: S.exBest, last: S.exLast, done: S.exDone || 0, doneText: 'tests graded' }
    : { pickKey: 'pick', lenKey: 'len', lens: [10, 20, 30], bank: kind() === 'weak' ? (weakKind() === 'mcq' ? id => weakMcq().filter(i => QUIZ[i][0] === id).length : id => weakEx().filter(q => q.ch === id).length) : id => QUIZ.filter(q => q[0] === id).length,
      sub: x => `about ${Math.round(x * 0.6)} min`, best: S.mcqBest, last: S.mcqLast, done: S.mcqDone || 0, doneText: 'MCQs finished' };
  const picked = c => new Set(S[c.pickKey] && S[c.pickKey].length ? S[c.pickKey] : CHAPTERS.map(x => x.id));
  const count = c => { const p = picked(c); return Math.min(S[c.lenKey], CHAPTERS.filter(x => p.has(x.id)).reduce((t, x) => t + c.bank(x.id), 0)); };
  const paint = () => {   // the selected state changes in place: no redraw, so it glides
    const c = cfg(), p = picked(c), n = count(c);
    wrap.querySelectorAll('.mcq-ch').forEach((b, k) => b.setAttribute('aria-pressed', String(p.has(CHAPTERS[k].id))));
    wrap.querySelectorAll('.mcq-lens button').forEach((b, k) => { b.setAttribute('aria-checked', String(c.lens[k] === S[c.lenKey])); b.firstChild.textContent = String(c.lens[k]); b.lastChild.textContent = c.sub(c.lens[k]); });
    wrap.querySelectorAll('.mcq-type button').forEach((b, k) => b.setAttribute('aria-checked', String(kind() === ['mcq', 'explain', 'weak'][k])));
    const fs = wrap.querySelectorAll('.facts .fact');
    [[c.best != null ? `${c.best}%` : '—', 'your best score'], [c.last != null ? `${c.last}%` : '—', 'your last score'], [String(c.done), c.doneText]].forEach(([v, l], k) => { if (fs[k]) { fs[k].firstChild.textContent = v; fs[k].lastChild.textContent = l; } });
    const go = wrap.querySelector('.mcq-go'); if (go) { go.disabled = !n; go.textContent = `Start: ${n} questions`; }
  };
  const start = () => {
    const c = cfg(), p = picked(c), weak = kind() === 'weak';
    if (kind() === 'mcq' || (weak && weakKind() === 'mcq')) {
      const ids = (weak ? weakMcq() : QUIZ.map((_, i) => i)).filter(i => p.has(QUIZ[i][0]));
      S.mcq = { ids: shuffle(ids).slice(0, Math.min(S.len, ids.length)).map(i => ({ i, order: shuffle([0, 1, 2, 3]) })), ans: {}, done: false, weak: weak || undefined };
    } else if (weak) {
      const ids = weakEx().filter(q => p.has(q.ch)).map(q => q.id);
      S.ex = { ids: shuffle(ids).slice(0, Math.min(S.len, ids.length)), ans: {}, done: false, res: {}, cur: 0, self: null, weak: true };
    } else {
      const ids = BANK.filter(q => p.has(q.ch)).map(q => q.id);
      S.ex = { ids: shuffle(ids).slice(0, Math.min(S.exLen, ids.length)), ans: {}, done: false, res: {}, cur: 0, self: null };
    }
    save(); render();
  };
  const draw = () => {
    const c = cfg(), p = picked(c), n = count(c);
    const toggle = ch => { const b = h('button', { class: 'mcq-ch', type: 'button', 'aria-pressed': String(p.has(ch.id)),
      onclick: () => { const q = picked(cfg()); if (q.has(ch.id) && q.size > 1) q.delete(ch.id); else q.add(ch.id); S[cfg().pickKey] = [...q]; save(); paint(); } },
      h('span', { class: 'tick', 'aria-hidden': 'true' }), h('b', { text: ch.title }));
      b.querySelector('.tick').innerHTML = CHECK; return b; };
    const kinds = [['mcq', 'MCQ', 'multiple choice'], ['explain', 'Explain', 'in your own words'], ['weak', 'Weak spots', weakN() ? `${weakN()} to review` : 'none yet']];
    put(wrap,
      h('div', { class: 'mcq-start', id: 'hero' },
        h('div', { class: 'mcq-intro' }, h('h1', { text: 'Exercises' }),
          h('p', { text: 'Practise by session: multiple choice, or questions answered in your own words.' })),
        h('div', { class: 'mcq-set' },
          h('div', { class: 'mcq-row' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Type' }),
              h('div', { class: 'mcq-len mcq-type', role: 'radiogroup', 'aria-label': 'Type' }, kinds.map(([k, l, sm]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(kind() === k), disabled: k === 'weak' && !weakN() ? true : null,
                onclick: () => { S.exType = k; save(); paint(); } }, h('b', { text: l }), h('small', { text: sm }))))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Length' }),
              h('div', { class: 'mcq-len mcq-lens', role: 'radiogroup', 'aria-label': 'Length' }, c.lens.map((x, k) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S[c.lenKey] === x),
                onclick: () => { const cc = cfg(); S[cc.lenKey] = cc.lens[k]; save(); paint(); } }, h('b', { text: String(x) }), h('small', { text: c.sub(x) })))))),
          h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Sessions' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Sessions' }, CHAPTERS.map(toggle))),
          h('button', { class: 'btn primary mcq-go', type: 'button', disabled: n ? null : true, onclick: start }, `Start: ${n} questions`))),
      h('div', { class: 'facts' },
        h('div', { class: 'fact' }, h('b', { text: c.best != null ? `${c.best}%` : '—' }), h('span', { text: 'your best score' })),
        h('div', { class: 'fact' }, h('b', { text: c.last != null ? `${c.last}%` : '—' }), h('span', { text: 'your last score' })),
        h('div', { class: 'fact' }, h('b', { text: String(c.done) }), h('span', { text: c.doneText }))));
    wrap.querySelector('#hero .mcq-intro').append(wrap.querySelector('.facts'));   // the stats sit under the title, so the starter fits the screen
  };
  draw(); return wrap;
};

/* ================= EXAM: the individual exam in the format of the mock exam (p2_exam.js). Part 1 (8 points): two questions.
   Part 2 (12 points): one topic, an essay or a case study. A written paper: the AI marks each answer against its key ideas
   on the server (ask/exam_pol_rubric.mjs), and the page turns the marks into points. Past exams are kept on this device. ================= */
const EXAM_MS = POL_EXAM.minutes * 60000;
let examClock = null;
const xl = () => ((window.UI_LANG || document.documentElement.lang || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en');
const tx = (en, fr) => (xl() === 'fr' ? fr : en);
const ptsOf = x => Math.round(x * 100) / 100;
const sfmt = x => ptsOf(x).toLocaleString(xl() === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 2 });
const clockText = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60);
  return [Math.floor(m / 60), m % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
};
const wordsOf = s => (s || '').trim().split(/\s+/).filter(Boolean).length;
const wordsText = s => tx(`${wordsOf(s)} words`, `${wordsOf(s)} mots`);
const examDate = t => new Date(t).toLocaleDateString(xl() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
// the paper (subject) of a run: runs and past exams saved before the other subjects existed have none, and are subject 1
const paperOf = run => POL_EXAM.subjects.find(x => x.id === (run && run.subject)) || POL_EXAM.subjects[0];
// the questions of a paper: Part 1 always; Part 2 is the essay or the five questions of the case study
function itemsOf(run) {
  const L = xl(), P = paperOf(run);
  const p1 = P.part1.map(q => ({ id: q.id, pts: q.pts, part: 1, text: q.text[L] }));
  const p2 = run.topic === 'case'
    ? P.case.map(q => ({ id: q.id, pts: q.pts, part: 2, text: q.text[L] }))
    : [{ id: P.essay.id, pts: P.essay.pts, part: 2, text: P.essay.text[L] }];
  return [...p1, ...p2];
}
// each question's points: its share of the key ideas the AI found (1 each, 0.5 partly, 0 missing), out of its points
function scoreOf(run, items) {
  const pts = {};
  for (const it of items) {
    const g = (run.ai || []).find(x => x.id === it.id);
    pts[it.id] = g && g.ideas.length ? ptsOf(it.pts * g.ideas.reduce((s, v) => s + v, 0) / g.ideas.length) : 0;
  }
  const p1 = ptsOf(items.filter(it => it.part === 1).reduce((s, it) => s + pts[it.id], 0));
  const p2 = ptsOf(items.filter(it => it.part === 2).reduce((s, it) => s + pts[it.id], 0));
  return { pts, p1, p2, total: ptsOf(p1 + p2) };
}

VIEWS.exam = function () {
  clearInterval(examClock); examClock = null;
  // /polsci.html?preview=marking#exam shows this loading screen and the review box as they look, without a paper or the AI
  if (/[?&]preview=marking\b/.test(location.search)) { if (!(window.RH && RH.review)) addEventListener('load', () => render(), { once: true }); return examMarking({ aiErr: false, preview: true }); }
  const run = S.exam;
  if (!run) return examIntro();
  if (run.phase === 'paper') return examPaper(run);
  if (run.phase === 'done') return window.RH && RH.review && RH.review.pending() ? examMarking(run) : examResults(run);   // the result waits for the review box (fb/feedback.js)
  return examMarking(run);
};

function examIntro() {
  let past = S.exams || [];
  // a random subject each time, never the one just done (S.examSubject = the last one drawn)
  const start = () => {
    const pool = POL_EXAM.subjects.filter(x => x.id !== S.examSubject), pick = pool[Math.floor(Math.random() * pool.length)];
    S.examSubject = pick.id; S.exam = { start: Date.now(), ans: {}, phase: 'paper', topic: 'essay', subject: pick.id }; save(); render();
  };
  const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
  const rule = (v, l) => h('div', null, h('b', { text: v }), h('small', { text: l }));
  return h('section', { class: 'exam-intro' },
    h('div', { class: 'mcq-start', id: 'hero' },
      h('div', { class: 'mcq-intro' },
        h('h1', { text: tx('Final exam', 'Examen final') }),
        h('p', { text: tx('The course exam. A different subject is drawn at random each time.', 'L\'examen du cours. Un sujet différent est tiré au sort à chaque fois.') }),
        h('div', { class: 'facts' }, fact(`${Math.floor(POL_EXAM.minutes / 60)}h${String(POL_EXAM.minutes % 60).padStart(2, '0')}`, tx('no documents', 'sans documents')), fact('20', tx('points', 'points')), fact(String(past.length), tx('exams finished', 'examens terminés')))),
      h('div', { class: 'mcq-set' },
        h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: tx('Rules', 'Règles') }),
          h('div', { class: 'mcq-len mcq-rules' }, rule(tx('8 pts', '8 pts'), tx('Part 1', 'Partie 1')), rule(tx('12 pts', '12 pts'), tx('Part 2', 'Partie 2')), rule(tx('AI', 'IA'), tx('marked', 'corrigé')))),
        h('button', { class: 'btn primary mcq-go', type: 'button', onclick: start }, tx('Start the exam', 'Commencer l\'examen')),
        past.length ? h('details', { class: 'exam-history' }, h('summary', { text: tx('History', 'Historique') }),
          h('ul', { class: 'past' }, past.map(e => h('li', null,
            h('span', { text: examDate(e.date) }), h('span', { class: 'muted', text: `${tx('Subject', 'Sujet')} ${paperOf(e).id.slice(1)}` }), h('b', { class: 'num', text: `${sfmt(e.total)} / 20` }),
            h('button', { class: 'btn small ghost', type: 'button', onclick: () => { S.exam = Object.assign({}, e, { phase: 'done', review: true }); save(); render(); } }, tx('Open', 'Ouvrir')))))) : null)));
}

function examPaper(run) {
  const A = run.ans, L = xl(), P = paperOf(run);
  // the timer sits where Ask AI sits on the other pages (Ask AI is hidden during the exam): bottom left, same glass pill
  const clockTxt = h('b', { id: 'examClock' }, h('span', { class: 'hm' }), h('span', { class: 'sec' }), h('span', { class: 'mn' }));   // H:MM:SS on a PC; on a phone only the minutes left
  const setClock = (el, ms) => { const t = clockText(ms), [hm, sec, mn] = el.children; hm.textContent = t.slice(0, 5); sec.textContent = t.slice(5); mn.textContent = String(Math.ceil(Math.max(0, ms) / 60000)); ring.style.strokeDashoffset = String(RING_LEN * (1 - Math.max(0, Math.min(1, ms / EXAM_MS)))); };
  const clock = h('div', { class: 'exam-timer lg', role: 'timer', 'aria-label': tx('Time left', 'Temps restant') },
    ARROW('M12 9v4l2.5 2M9.5 2.5h5'), clockTxt);
  const face = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); face.setAttribute('cx', '12'); face.setAttribute('cy', '13'); face.setAttribute('r', '8');
  clock.firstChild.prepend(face);
  const NS = 'http://www.w3.org/2000/svg', RING_LEN = 2 * Math.PI * 21;
  const rsvg = document.createElementNS(NS, 'svg'); rsvg.setAttribute('viewBox', '0 0 48 48'); rsvg.setAttribute('class', 'xt-ring'); rsvg.setAttribute('aria-hidden', 'true');
  const rtrack = document.createElementNS(NS, 'circle'), ring = document.createElementNS(NS, 'circle');
  for (const [c, k] of [[rtrack, 'xt-track'], [ring, 'xt-fill']]) { c.setAttribute('cx', '24'); c.setAttribute('cy', '24'); c.setAttribute('r', '21'); c.setAttribute('class', k); rsvg.append(c); }
  ring.style.strokeDasharray = String(RING_LEN);   // a phone shows the time left as a ring that empties, with the minutes inside
  clock.append(rsvg);
  setClock(clockTxt, run.start + EXAM_MS - Date.now());   // the clock face; the hands and the crown are the path
  const tick = () => {
    const left = run.start + EXAM_MS - Date.now(), el = $('#examClock');
    if (el) setClock(el, left);
    clock.classList.toggle('low', left < 300000);
    if (left <= 0) submitExam('time');
  };
  examClock = setInterval(tick, 1000);
  tick();
  // an answer box with its word count
  const area = (id, rows, label) => {
    const count = h('span', { class: 'exam-words muted', text: wordsText(A[id]) });
    const ta = h('textarea', { class: 'exam-area', rows, maxlength: 2500, 'aria-label': label, oninput: e => { A[id] = e.target.value; save(); count.textContent = wordsText(A[id]); } }, A[id] ?? '');
    return h('div', { class: 'exam-q' }, ta, count);
  };
  const q = (it, n) => h('div', { class: 'sheet stack' }, h('p', { class: 'cq-q', text: it.text }), area(it.id, n, it.text));
  const topicBtn = (t, label) => h('button', { class: 'btn' + (run.topic === t ? ' primary' : ''), type: 'button', role: 'radio', 'aria-checked': String(run.topic === t),
    onclick: () => { const y = window.scrollY; run.topic = t; save(); render(); window.scrollTo(0, y); } }, label);
  const part2 = run.topic === 'case'
    ? h('div', { class: 'sheet stack' }, h('h4', { text: tx('Topic 2: case study', 'Sujet 2 : étude de cas') }),
      P.caseIntro[L].map(t => h('p', { text: t })),
      P.case.map(it => q({ id: it.id, text: it.text[L] }, 6)))   // the text is {en, fr}: pass the chosen language, as Part 1 does
    : h('div', { class: 'sheet stack' }, h('h4', { text: tx('Topic 1: essay', 'Sujet 1 : dissertation') }),
      h('p', { text: P.essay.text[L] }), area(P.essay.id, 14, tx('Essay', 'Dissertation')));
  return h('section', { class: 'exam' }, clock,
    h('div', { class: 'row exam-top' }, h('h2', { text: tx('Final exam', 'Examen final') }), h('span', { class: 'grow' }),
      h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam('hand-in') }, tx('Hand in the exam', 'Rendre l\'examen'))),
    h('h3', { class: 'exam-part', text: tx('Part 1: knowledge (8 points)', 'Partie 1 : connaissances (8 points)') }),
    P.part1.map(it => q({ id: it.id, text: it.text[L] }, 4)),
    h('h3', { class: 'exam-part', text: tx('Part 2: topic (12 points)', 'Partie 2 : sujet (12 points)') }),
    h('div', { class: 'row', role: 'radiogroup', 'aria-label': tx('Topic', 'Sujet') },
      topicBtn('essay', tx('Topic 1: essay', 'Sujet 1 : dissertation')), topicBtn('case', tx('Topic 2: case study', 'Sujet 2 : étude de cas'))),
    part2,
    h('div', { class: 'mq-foot exam-foot' }, h('button', { class: 'btn primary', type: 'button', onclick: () => submitExam('hand-in') }, tx('Hand in the exam', 'Rendre l\'examen'))));
}

// the paper is handed in: the written answers go to the AI marker, which checks each one against its key ideas
function submitExam(why) {
  const run = S.exam;
  if (!run || run.phase !== 'paper') return;
  clearInterval(examClock); examClock = null;
  run.phase = 'marking'; run.why = why; run.aiErr = false; save(); render();
  markPaper();
}
async function markPaper() {
  const run = S.exam, items = itemsOf(run), L = xl();
  const headers = { 'content-type': 'application/json' };
  try { const tok = window.RH && RH.auth && await RH.auth.token(); if (tok) headers.authorization = 'Bearer ' + tok; } catch (e) {}
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch('/api/exam', { method: 'POST', headers, signal: ctl.signal,
      body: JSON.stringify({ lang: L, items: items.map(it => ({ key: 'pol', id: it.id, answer: (run.ans[it.id] || '').slice(0, 2500) })) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(j.results)) throw new Error('marking');
    run.ai = j.results; run.phase = 'done'; run.date = Date.now();
    const sc = scoreOf(run, items);
    S.exams = [{ date: run.date, topic: run.topic, subject: run.subject || 's1', total: sc.total, p1: sc.p1, p2: sc.p2, ans: run.ans, ai: run.ai }].concat(S.exams || []).slice(0, 30);
    save();
    window.RH && RH.progress && RH.progress.record({ course: 'pol', mode: 'exam', score: sc.total, max: 20 });   // for the account dashboard
  } catch (e) {
    run.aiErr = true; save();
  } finally { clearTimeout(timer); }
  if (location.hash.slice(1) === 'exam') render();
}

// the loading screen; the review box (fb/feedback.js) stands under it, and once the marking is done the result waits for the box
function examMarking(run) {
  const marked = run.phase === 'done';
  const box = window.RH && RH.review ? RH.review.box('pol', { preview: run.preview, onResolve: () => { if (location.hash.slice(1) === 'exam') render(); } }) : null;
  const main = h('section', { class: 'sheet stack', style: 'align-items:center;text-align:center' },
    h('h2', { text: marked ? tx('Your exam is marked', 'Votre examen est corrigé') : tx('Marking your exam', 'Correction de votre examen') }),
    run.aiErr
      ? h('p', { class: 'muted', text: tx('The AI marker did not answer. Your answers are saved: try again.', 'Le correcteur IA n\'a pas répondu. Vos réponses sont enregistrées : réessayez.') })
      : marked ? h('p', { class: 'muted', text: tx('Leave a review below, or click "Not now", to see your result.', 'Laissez un avis ci-dessous, ou cliquez sur « Pas maintenant », pour voir votre résultat.') })
      : h('p', { class: 'muted', text: tx('The written answers are being marked by the AI.', 'Les réponses sont en cours de correction par l\'IA.') }),
    run.aiErr ? h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { run.aiErr = false; save(); render(); markPaper(); } }, tx('Mark my answers', 'Corriger mes réponses'))) : null);
  return box ? h('div', { class: 'stack' }, main, box) : main;
}

function examResults(run) {
  const items = itemsOf(run), sc = scoreOf(run, items), L = xl();
  const mark = { 1: tx('present', 'présente'), 0.5: tx('partly', 'en partie'), 0: tx('missing', 'absente') };
  const row = it => {
    const pts = sc.pts[it.id], g = (run.ai || []).find(x => x.id === it.id) || { ideas: [], comment: '' };
    const full = pts >= it.pts - 1e-9;
    return h('div', { class: 'cq ' + (full ? 'ok' : 'no') }, h('p', { class: 'cq-q', text: it.text }),
      h('div', { class: 'cq-res' }, h('span', { class: 'pill ' + (full ? 'ok' : pts > 0 ? 'mid' : 'err'), text: full ? tx('Right', 'Juste') : pts > 0 ? tx('Partly', 'En partie') : tx('Not quite', 'Pas tout à fait') }),
        h('span', { class: 'muted', text: `${sfmt(pts)} / ${sfmt(it.pts)}` })),
      g.ideas.length ? h('ul', { class: 'exam-ideas' }, g.ideas.map((v, k) => h('li', null,
        h('span', { class: 'pill ' + (v === 1 ? 'ok' : v === 0.5 ? 'mid' : 'err'), text: `${tx('Key idea', 'Idée clé')} ${k + 1}: ${mark[v] ?? mark[0]}` })))) : null,
      g.comment ? h('p', { class: 'why', 'data-noi18n': '', text: g.comment }) : null,
      h('details', null, h('summary', { text: tx('Your answer', 'Votre réponse') }), h('p', { class: 'exam-text', text: run.ans[it.id] || '—' })));
  };
  const close = () => { S.exam = null; save(); render(); };
  return h('section', { class: 'stack' },
    h('div', { class: 'sheet stack', style: 'align-items:center;text-align:center' },
      h('h2', { class: 'num', text: `${sfmt(sc.total)} / 20` }),
      h('p', { class: 'muted', text: `${tx('Part 1', 'Partie 1')} : ${sfmt(sc.p1)} / 8 · ${tx('Part 2', 'Partie 2')} : ${sfmt(sc.p2)} / 12` }),
      h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: close }, run.review ? tx('Close', 'Fermer') : tx('Back to the exam page', 'Retour à l\'examen')))),
    h('h3', { class: 'exam-part', text: tx('Part 1: knowledge', 'Partie 1 : connaissances') }),
    items.filter(it => it.part === 1).map(row),
    h('h3', { class: 'exam-part', text: tx('Part 2: topic', 'Partie 2 : sujet') }),
    items.filter(it => it.part === 2).map(row));
}

render();
