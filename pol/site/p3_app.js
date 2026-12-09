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
const fresh = () => ({ chap: 's1', mcqBest: null, mcqLast: null, mcqDone: 0, mcq: null, pick: null, len: 20, exBest: null, exLast: null, exDone: 0, ex: null, exPick: null, exLen: 5, exDay: { d: '', n: 0 } });
let S = fresh();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ================= shell ================= */
const shell = RH.shell({ course: 'pol', color: '#3d5cff', hero: '#hero' });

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
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = fresh(); save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  const stat = (v, l) => h('span', null, h('b', { text: v }), ' ' + l);
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: 'Political Science' }),
      h('p', { text: 'Young people\'s relationship with politics, what "politics" and "political science" mean, and the fundamental concepts of the field (state, government, nation, power, authority, legitimacy), session by session. Learn each session, then practise with open questions graded by AI and an MCQ.' }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => go('learn') }, 'Start learning'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('mcq') }, 'Test yourself'))),
    h('div', { class: 'progress' },
      stat(S.mcqBest != null ? `${S.mcqBest}%` : '—', 'best MCQ'),
      stat(S.exBest != null ? `${S.exBest}%` : '—', 'best Explain'),
      resetBtn));
};

/* ================= LEARN ================= */
// The sessions slide round without end, the open one always in the middle: the arrows, a drag or swipe, a sideways scroll
// or the arrow keys open the chapter that comes to the middle, and a side card comes to the middle when tapped. The strip is
// a ring of 2R + 1 cards around the open one (the cards past its neighbours are inert); --shift and --drag move it (p_head.html).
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
const KEY_TERMS = ['political science', 'politics', 'policy', 'polity', 'state', 'government', 'nation', 'nationalism',
  'failed state', 'power', 'authority', 'legitimacy', 'democracy', 'political participation', 'political disaffiliation',
  'political socialization', 'abstention', 'unconventional participation', 'substitution thesis', 'political commentary',
  'political science', 'apolitical', 'populism', 'populist', 'hypothetico-deductive', 'questionnaire effect', 'ambiguity',
  'political actors', 'sovereignty', 'polis', 'subdiscipline', 'political socialization', 'socialization', 'generation',
  'vote', 'voting', 'elections', 'turnout', 'ideology', 'political parties', 'party', 'institutions', 'citizenship',
  'domination', 'territory', 'legitimate use of physical force', 'nationality', 'national consciousness', 'mobilization',
  'social movements', 'public opinion', 'Aristotle', 'Weber', 'Arendt', 'Dahl', 'Lukes', 'Gauchet',
  'legitimate power', 'traditional authority', 'charismatic authority', 'legal-rational authority'];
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
  const sec = s => h('article', { class: 'sheet lsec' },
    h('h3', { text: s.t }),
    (s.p || []).map(t => h('p', null, ...emph(t))),
    s.quote ? h('blockquote', { class: 'lquote' }, h('p', { text: s.quote.text }), h('cite', { text: s.quote.by })) : null,
    s.lh ? h('p', { class: 'lh', text: s.lh }) : null,
    s.list ? h('ul', null, s.list.map(t => h('li', null, ...emph(t)))) : null,
    s.table ? h('div', { class: 'tw' }, h('table', { class: 'ltable' }, h('thead', null, h('tr', null, s.table.head.map(t => h('th', { text: t })))),
      h('tbody', null, s.table.rows.map(r => h('tr', null, r.map((t, k) => h('td', { class: k && /^[\d.,%–\s]+%?$/.test(t) ? 'r' : null, text: t }))))))) : null,
    s.key ? h('p', { class: 'key' }, ...emph(s.key)) : null);
  const i = CHAPTERS.indexOf(c);
  return h('section', null, nav,
    h('div', { class: 'stack' }, RH.voice.mount('pol', c.id), h('h2', { text: c.title }), h('p', { class: 'muted', text: c.lead })),
    c.sections.map(sec),
    h('div', { class: 'row center' },
      i < CHAPTERS.length - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { S.chap = CHAPTERS[i + 1].id; save(); render(); } }, 'Next session') : h('button', { class: 'btn primary', type: 'button', onclick: () => go('explain') }, 'Practise with Explain')));
};

/* ================= EXPLAIN: open questions answered in your own words, graded by AI on the key ideas (self-graded if the AI is away) ================= */
const BANK = typeof EXPLAIN === 'undefined' ? [] : EXPLAIN, EX = Object.fromEntries(BANK.map(q => [q.id, q]));
const EX_CAP = 15, EX_MAX = 1200, today = () => new Date().toLocaleDateString('en-CA');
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
    const draw = () => {
      const pool = CHAPTERS.filter(c => pick.has(c.id)).reduce((s, c) => s + bankOf(c.id), 0), n = Math.min(S.exLen, pool);
      const toggle = c => { const b = h('button', { class: 'mcq-ch', type: 'button', 'aria-pressed': String(pick.has(c.id)),
        onclick: () => { if (pick.has(c.id) && pick.size > 1) pick.delete(c.id); else pick.add(c.id); S.exPick = [...pick]; save(); draw(); } },
        h('span', { class: 'tick', 'aria-hidden': 'true' }), h('b', { text: c.title }), h('small', { text: `${bankOf(c.id)} questions` }));
        b.querySelector('.tick').innerHTML = CHECK; return b; };
      put(wrap,
        h('div', { class: 'mcq-start', id: 'hero' },
          h('div', { class: 'mcq-intro' }, h('h1', { text: 'Explain' }),
            h('p', { text: 'Answer in your own words. An AI checks the key ideas of the course, not the exact words, and grades each answer out of 10.' })),
          h('div', { class: 'mcq-set' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Sessions' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Sessions' }, CHAPTERS.map(toggle))),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Length' }),
              h('div', { class: 'mcq-len', role: 'radiogroup', 'aria-label': 'Length' }, [3, 5, 10].map(x => h('button', { type: 'button', role: 'radio', 'aria-checked': String(S.exLen === x), onclick: () => { S.exLen = x; save(); draw(); } },
                h('b', { text: String(x) }), h('small', { text: 'questions' }))))),
            h('button', { class: 'btn primary mcq-go', type: 'button', disabled: n ? null : true, onclick: () => {
              const ids = BANK.filter(q => pick.has(q.ch)).map(q => q.id);
              S.ex = { ids: shuffle(ids).slice(0, n), ans: {}, done: false, res: null, self: null }; save(); render(); } }, `Start: ${n} questions`))),
        h('div', { class: 'facts' },
          h('div', { class: 'fact' }, h('b', { text: S.exBest != null ? `${S.exBest}%` : '—' }), h('span', { text: 'your best score' })),
          h('div', { class: 'fact' }, h('b', { text: S.exLast != null ? `${S.exLast}%` : '—' }), h('span', { text: 'your last score' })),
          h('div', { class: 'fact' }, h('b', { text: String(S.exDone || 0) }), h('span', { text: 'tests graded' }))));
    };
    draw(); return wrap;
  }
  const N = run.ids.length, text = id => run.ans[id] || '', filled = () => run.ids.filter(id => text(id).trim()).length;
  let busy = false;
  const again = () => { S.ex = null; save(); render(); };
  function finish(res) {
    run.res = res; run.done = true; run.wrongOnly = false;
    const total = run.ids.reduce((s, id) => s + res[id].score, 0), p = Math.round(total / (10 * N) * 100);
    if (S.exBest == null || p > S.exBest) S.exBest = p;
    S.exLast = p; S.exDone = (S.exDone || 0) + 1;
    save(); draw(); if (wrap.isConnected) window.scrollTo(0, 0);
    window.trackEvent && window.trackEvent('pol-explain', 'Finished: pol-explain');
    window.RH && RH.progress && RH.progress.record({ course: 'pol', mode: 'explain', score: total, max: 10 * N });   // for the account dashboard
  }
  async function grade() {
    if (S.exDay.d === today() && S.exDay.n >= EX_CAP) { run.self = { why: 'cap', ticks: {} }; save(); return draw(); }
    busy = true; draw();
    const items = run.ids.filter(id => text(id).trim()).map(id => ({ id, answer: text(id).slice(0, EX_MAX) }));
    const res = items.length ? await aiGrade(items) : {};
    busy = false;
    if (!res) { run.self = { why: 'off', ticks: {} }; save(); return draw(); }
    if (items.length) S.exDay = { d: today(), n: (S.exDay.d === today() ? S.exDay.n : 0) + 1 };
    for (const id of run.ids) if (!res[id]) res[id] = { score: 0, ideas: EX[id].ideas.map(() => 0), comment: '' };   // no answer, no points
    finish(res);
  }
  function seeGrade() {
    finish(Object.fromEntries(run.ids.map(id => {
      const t = run.self.ticks[id] || [], k = t.filter(Boolean).length;
      return [id, { score: Math.round(10 * k / EX[id].ideas.length), ideas: EX[id].ideas.map((_, j) => t[j] ? 1 : 0), comment: '' }];
    })));
  }
  const head = (id, k) => h('div', { class: 'mq-top' }, h('span', { class: 'mq-n', text: String(k + 1) }), h('span', { class: 'mq-ch', text: chapTitle(EX[id].ch) }));
  const mine = id => text(id).trim() ? h('blockquote', { class: 'ex-mine', text: text(id) }) : h('p', { class: 'ex-note', text: 'No answer' });
  const model = (id, open) => h('details', { class: 'ex-model', open: open ? true : null }, h('summary', { text: 'Model answer' }), h('p', { text: EX[id].model }));
  function draw() {
    if (run.done) {   // the results
      const total = run.ids.reduce((s, id) => s + run.res[id].score, 0), pct = Math.round(total / (10 * N) * 100), weak = run.ids.filter(id => run.res[id].score < 7).length;
      const qs = run.ids.map((id, k) => {
        const r = run.res[id], q = EX[id];
        if (run.wrongOnly && r.score >= 7) return null;
        return h('article', { class: 'mq' + (r.score >= 7 ? ' ok' : r.score <= 3 ? ' no' : ''), 'data-q': id },
          head(id, k), h('p', { class: 'mq-q', text: q.q }),
          h('div', null, h('span', { class: 'pill ' + level(r.score), text: `${r.score} / 10` })),
          mine(id),
          h('ul', { class: 'ex-ideas' }, q.ideas.map((t, j) => h('li', { class: r.ideas[j] === 1 ? 'y' : r.ideas[j] ? 'h' : 'n' },
            h('b', { 'aria-hidden': 'true', text: IDEA[r.ideas[j]][0] }), h('span', null, h('span', { class: 'vh', text: IDEA[r.ideas[j]][1] + ': ' }), t)))),
          r.comment ? h('p', { class: 'why', 'data-noi18n': '', text: r.comment }) : null,
          model(id, false));
      });
      put(wrap,
        h('div', { class: 'rh-hero wide stack score', id: 'hero' },
          h('div', { class: 'ring', style: `--p:${pct}`, role: 'img', 'aria-label': `${pct}%` }, h('b', { class: 'num', text: `${pct}%` })),
          h('h1', { class: 'num', text: `${total} / ${10 * N}` }),
          h('p', { text: pct >= 80 ? 'Very good. Read the model answers to lock it in.' : pct >= 50 ? 'Good start. Check the ideas you missed.' : 'Keep going: read the model answers, then go back to Learn.' }),
          run.self ? h('p', { class: 'ex-note', text: 'Self-graded' }) : null,
          h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'New test'),
            weak ? h('button', { class: 'btn', type: 'button', 'aria-pressed': String(!!run.wrongOnly), onclick: () => { run.wrongOnly = !run.wrongOnly; save(); draw(); } }, run.wrongOnly ? 'Show every question' : 'Show only my weak answers') : null)),
        qs, h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'New test')));
      return;
    }
    const quit = h('button', { class: 'btn ghost small', type: 'button', onclick: again }, 'Leave this test');
    if (run.self) {   // grade yourself: tick the ideas your answer covers
      const t = id => run.self.ticks[id] || (run.self.ticks[id] = []);
      put(wrap, h('div', { class: 'row' }, h('h2', { text: 'Explain' }), h('span', { class: 'grow' }), quit),
        h('p', { class: 'ex-note', text: run.self.why === 'cap' ? 'The daily AI limit is reached, so grade yourself: tick the key ideas your answer covers.' : 'The AI grader is not available right now, so grade yourself: tick the key ideas your answer covers.' }),
        run.ids.map((id, k) => h('article', { class: 'mq', 'data-q': id },
          head(id, k), h('p', { class: 'mq-q', text: EX[id].q }), mine(id), model(id, true),
          h('ul', { class: 'ex-ideas' }, EX[id].ideas.map((x, j) => h('li', null, h('label', null,
            h('input', { type: 'checkbox', checked: t(id)[j] ? true : null, onchange: e => { t(id)[j] = e.target.checked; save(); } }), h('span', { text: x }))))))),
        h('div', { class: 'row center' }, h('button', { class: 'btn primary', type: 'button', onclick: seeGrade }, 'See my grade')));
      return;
    }
    let ask = null;   // the answers
    const bar = h('i', { style: `width:${filled() / N * 100}%` }), cnt = h('span', { text: `${filled()} / ${N} answered` });
    const sub = h('button', { class: 'btn primary', type: 'button', disabled: busy ? true : null, onclick: () => {
      if (filled() === N) return grade();
      if (ask) return;
      ask = h('span', { class: 'confirm' }, 'Some questions have no answer. Submit anyway?', h('button', { class: 'btn small', type: 'button', onclick: grade }, 'Submit'), h('button', { class: 'btn small ghost', type: 'button', onclick: () => { ask.remove(); ask = null; } }, 'Keep answering'));
      foot.before(ask); } }, busy ? 'Grading…' : 'Submit');
    const foot = h('div', { class: 'mq-foot' }, h('div', { class: 'count' }, cnt, h('div', { class: 'mq-bar' }, bar)), sub);
    put(wrap, h('div', { class: 'row' }, h('h2', { text: 'Explain' }), h('span', { class: 'grow' }), busy ? null : quit),
      run.ids.map((id, k) => {
        const n = h('span', { class: 'ex-cnt', text: `${text(id).length} / ${EX_MAX}` });
        const ta = h('textarea', { class: 'ex-ans', rows: 5, maxlength: EX_MAX, 'aria-label': EX[id].q, readonly: busy ? true : null }); ta.value = text(id);
        ta.addEventListener('input', () => {
          run.ans[id] = ta.value; save(); n.textContent = `${ta.value.length} / ${EX_MAX}`;
          cnt.textContent = `${filled()} / ${N} answered`; bar.style.width = filled() / N * 100 + '%';
        });
        return h('article', { class: 'mq' + (text(id).trim() ? ' done' : ''), 'data-q': id }, head(id, k), h('p', { class: 'mq-q', text: EX[id].q }), ta, n);
      }), foot);
  }
  draw(); return wrap;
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
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Sessions' }), h('div', { class: 'mcq-chs', role: 'group', 'aria-label': 'Sessions' }, CHAPTERS.map(toggle))),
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
    window.trackEvent && window.trackEvent('pol-mcq', 'Finished: pol-mcq');
    window.RH && RH.progress && RH.progress.record({ course: 'pol', mode: 'mcq', score: correct, max: N });   // for the account dashboard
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

render();
