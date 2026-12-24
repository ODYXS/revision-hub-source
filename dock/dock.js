(() => {
  /* The study dock (December 2026). Bottom right. On a phone: folded, one round button and Ask AI in the other corner; open, one glass for all, Ask AI
     in it. Ask AI never leaves the bottom left corner; the bar opens and folds from the right one. One panel at a time: Ask AI, search (find.js), Say it All, calculator or Pomodoro; the cookies' settings open from the page's foot.
     The bar is laid out once, at its open width: only transform and opacity change when it folds. When it does so by itself: see "when the bar folds". */
  const root = document.documentElement, FR = root.lang === 'fr', PAGE = document.currentScript.dataset.page, KEY = 'rh-dock-v1';
  const askFab = document.querySelector('.ask-fab'), askPanel = document.querySelector('.ask-panel');
  if (!askFab || !askPanel) return;
  const W = FR ? {
    ask: 'Demander à l\'IA',
    tools: 'Outils', open: 'Ouvrir les outils', off: 'Outils : disponibles dans les autres onglets', shut: 'Replier les outils', say: 'Say it All', sph: 'Explique ce chapitre avec tes mots, comme à quelqu\'un qui ne l\'a pas suivi…', sfor: 'Ce que tu retiens du chapitre', hideC: 'Masquer le cours', showC: 'Afficher le cours', speak: 'Parler', stopS: 'Stop', grade: 'Évaluer', wait: 'Analyse de ta réponse…', cancel: 'Annuler',
    tip: 'À voix haute ou au clavier. Ton navigateur transcrit la voix en ligne.', noSR: 'Saisie écrite uniquement sur ce navigateur.', more: 'Encore {n} caractères', full: 'Longueur maximale', quota: n => `${n} restante${n > 1 ? 's' : ''}`,
    eMic: 'Micro bloqué : autorise-le dans ton navigateur, ou écris.', eNet: 'La dictée ne répond pas ici. Écris ta réponse.', eNoMic: 'Aucun micro trouvé. Écris ta réponse.', left: n => (n === 1 ? 'Encore 1 question aujourd\'hui' : `Encore ${n} questions aujourd'hui`),
    good: 'Bien retenu', miss: 'Oublié', fix: 'À corriger', again: 'Réessayer', add: 'Compléter', noGood: 'Rien de précis pour l\'instant.', noMiss: 'Rien d\'important.', aiN: 'Note donnée par l\'IA : elle peut se tromper.', min: 'min restantes',
    pomo: 'Pomodoro', calc: 'Calculatrice', close: 'Fermer', big: 'Agrandir', small: 'Réduire',
    focus: 'Travail', brk: 'Pause', start: 'Démarrer', pause: 'Suspendre', go: 'Reprendre', reset: 'Annuler', own: 'Autre', length: 'Durée du Pomodoro', fmin: 'Travail (min)', bmin: 'Pause (min)', snd: 'Son à la fin',
    ready: 'Travaille, puis fais une pause.', run: 'Reste sur ton cours.', rest: 'Lâche l\'écran un moment.', held: 'Suspendu.', done: 'Pause terminée. On repart ?',
    expr: 'Calcul', clear: 'Tout effacer', del: 'Effacer le dernier caractère', par: 'Parenthèse', err: 'Erreur',
  } : {
    ask: 'Ask AI', tools: 'Tools', open: 'Open the tools', off: 'Tools: available in the other tabs', shut: 'Fold the tools', say: 'Say it All', sph: 'Explain this chapter in your own words, as if to someone who missed it…', sfor: 'What you remember of the chapter', hideC: 'Hide course', showC: 'Show course', speak: 'Speak', stopS: 'Stop', grade: 'Grade me', wait: 'Grading your recall…', cancel: 'Cancel',
    tip: 'Out loud or typed. Your browser turns speech into text online.', noSR: 'Typing only on this browser.', more: '{n} more characters', full: 'Longest it can be', quota: n => `${n} left`,
    eMic: 'Microphone blocked: allow it in your browser, or type.', eNet: 'Dictation is not answering here. Type instead.', eNoMic: 'No microphone found. Type instead.', left: n => (n === 1 ? '1 question left today' : `${n} questions left today`),
    good: 'Mastered', miss: 'Missed', fix: 'To fix', again: 'Try again', add: 'Add missing points', noGood: 'Nothing precise yet.', noMiss: 'Nothing important.', aiN: 'Marked by AI: it can make mistakes.', min: 'min left',
    pomo: 'Pomodoro', calc: 'Calculator', close: 'Close', big: 'Enlarge', small: 'Make smaller',
    focus: 'Focus', brk: 'Break', start: 'Start', pause: 'Pause', go: 'Resume', reset: 'Cancel', own: 'Custom', length: 'Pomodoro length', fmin: 'Focus (min)', bmin: 'Break (min)', snd: 'Sound at the end',
    ready: 'Work, then take a break.', run: 'Stay on your course.', rest: 'Leave the screen for a while.', held: 'On hold.', done: 'Break over. Another one?',
    expr: 'Calculation', clear: 'Clear all', del: 'Delete the last character', par: 'Bracket', err: 'Error',
  };
  const el = (tag, props, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); }
    n.append(...kids.filter(Boolean)); return n;
  };
  const svg = (d, cls, box) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', box || '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); s.innerHTML = d; return s; };
  const I = {
    // one set: 24 x 24, 18 units of drawing, the stroke set in dock.css
    tools: '<path d="M4.5 8.5h15A1.5 1.5 0 0 1 21 10v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a1.5 1.5 0 0 1 1.5-1.5zM8.5 8.5V6A2 2 0 0 1 10.5 4h3a2 2 0 0 1 2 2v2.500M3 13.500h18M12 12v3"/>',
    fold: '<path d="M5.500 6l6 6-6 6M12.500 6l6 6-6 6"/>',
    say: '<rect x="8.500" y="2.500" width="7" height="12" rx="3.500"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500v3"/>',
    pomo: '<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.500 2.500h5"/>',
    calc: '<rect x="4" y="3" width="16" height="18" rx="2.500"/><path d="M8 7.500h8M8 12.500h.01M12 12.500h.01M16 12.500h.01M8 16.500h.01M12 16.500h.01M16 16.500h.01"/>',
    find: '<circle cx="11" cy="11" r="7"/><path d="M16 16l4.500 4.500"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, token = n => getComputedStyle(root).getPropertyValue(n).trim();
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const st = Object.assign({ f: 25, b: 5, own: false, snd: false, phase: 'focus', end: 0, left: 0, done: false, shut: false }, load());   // shut: folded by hand on a computer
  let at = 0;   // when the bar last changed   // end: when the phase ends (running); left: seconds kept (on hold)
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  /* ---- the bar ---- */
  // the running Pomodoro: the exam timer's circle, the minutes left inside a ring that empties. It is as wide as an icon, so nothing moves when it starts
  const LEN = 2 * Math.PI * 22, rings = [];
  const mini = () => { const s = svg(`<circle class="bg" cx="24" cy="24" r="22"/><circle class="fg" cx="24" cy="24" r="22" stroke-dasharray="${LEN}"/>`, '', '0 0 48 48'), n = el('b'); rings.push({ arc: s.querySelector('.fg'), n }); return el('span', { class: 'dk-ring', 'aria-hidden': 'true' }, s, n); };
  const toggle = el('button', { class: 'dk-t', type: 'button', 'aria-controls': 'dk-in' }, svg(I.tools, 'tools'), svg(I.fold, 'shut'), mini());
  const item = (name, label, extra) => el('button', { type: 'button', 'data-dk': name, 'aria-label': label, title: label, 'aria-expanded': 'false', 'aria-haspopup': 'dialog', onclick: () => show(name) }, el('span', { class: 'dk-i' }, svg(I[name]), extra), el('span', { class: 'dk-l', text: label }));
  const dot = el('i', { class: 'dk-n', 'aria-hidden': 'true' });
  const FIND = window.RHFind, btn = { find: item('find', FIND.name), say: item('say', W.say, dot), calc: item('calc', W.calc), pomo: item('pomo', W.pomo, mini()) };
  const inner = el('div', { class: 'dk-in', id: 'dk-in' }, btn.find, btn.say, btn.calc, btn.pomo);
  // the glass slides right inside a clip that never moves, and what it holds slides back by as much: the pill keeps its round ends and the icons stand still
  const bar = el('nav', { class: 'dk', 'aria-label': W.tools, 'data-noi18n': true }, el('i', { class: 'dk-sh' }), el('i', { class: 'dk-sh one' }),
    el('div', { class: 'dk-clip' }, el('div', { class: 'dk-glass' }, el('div', { class: 'dk-keep' }, inner)), el('i', { class: 'dk-rim' }, el('i')), el('i', { class: 'dk-cap' })), toggle);
  askFab.setAttribute('aria-label', W.ask); askFab.prepend(el('i', { class: 'ask-skin', 'aria-hidden': 'true' }, el('i', { class: 'dk-sh' }), el('i', { class: 'dk-sh one' }), el('i', { class: 'as-clip' }, el('i', { class: 'as-glass' }), el('i', { class: 'as-rim' }, el('i')), el('i', { class: 'as-cap' }))));   // Ask AI's own glass, apart from the button: it fades away when the bar comes under it
  let open = null;
  const phone = matchMedia('(max-width: 767.98px)'), wide = matchMedia('(min-width: 900px)'), askLbl = askFab.querySelector('.ask-lbl');   // wide: where the open bar has words
  // measured when the page or the screen changes, never when the bar folds. A phone: the open bar runs across the screen and leaves Ask AI its place at the left end
  let was = '';
  const pageFoot = document.querySelector('.rh-foot');
  function size() {
    const t = toggle.offsetWidth, f = wide.matches ? t + 8 + askLbl.offsetWidth : t,   // Ask AI with its words, when the bar is open; folded it is the toolbox's circle
      g = parseFloat(getComputedStyle(bar).right) || 16, room = root.clientWidth - 2 * g;
    inner.style.width = phone.matches ? (room - t) * .8 + 'px' : ''; inner.style.marginRight = phone.matches ? t * .4 + room * .1 + 'px' : '';   // a phone: four equal places, so that the six icons stand at the same distance from one another
    const full = phone.matches ? room : t + inner.offsetWidth;
    if (pageFoot) { pageFoot.classList.toggle('dk-up', !phone.matches && g + full > root.clientWidth / 2); }   // the page's foot never moves aside; it stands above an open bar that reaches past the middle of the page (dock.css)
    const key = [f, t, full].join(); if (key === was) return; was = key;
    still(); root.style.setProperty('--dk-w', full + 'px'); root.style.setProperty('--dk-d', full - t + 'px'); root.style.setProperty('--dk-f', f + 'px');
  }
  // a phone: Ask AI lives in the bar, at its left end. Two boxes laid over each other could come apart; one cannot. From 768 px it is a button of its own, in the page
  const seat = () => { if (phone.matches) bar.prepend(askFab); else document.body.append(askFab); };
  let sT = 0, mT = 0;
  const still = () => { root.classList.add('dk-still'); cancelAnimationFrame(sT); sT = requestAnimationFrame(() => { sT = requestAnimationFrame(() => root.classList.remove('dk-still')); }); };
  const home = () => root.dataset.rhv === 'home';   // Overview: the toolbox stays folded (asked), whatever would open it; its button is there, not dimmed (asked)
  const work = () => root.classList.contains('rh-run');   // an exercise under way: the bar starts folded, clear of the answers, and only the student opens it
  function fold(v) {   // v: true = open
    if (home()) v = false;
    if (v === open) return;
    open = v; at = performance.now(); bar.classList.add('dk-mov'); for (const n of [bar, askFab, pageFoot]) if (n) n.classList.toggle('dk-open', v); inner.inert = !v;   // on these, not on the page: a class on <html> made the browser look at every element again. dk-mov: the layers are made ready for the movement only
    clearTimeout(mT); mT = setTimeout(() => bar.classList.remove('dk-mov'), 420);
    toggle.setAttribute('aria-expanded', String(v)); name();
  }
  function name() { const m = root.classList.contains('dk-run') ? ` · ${rings[0].n.textContent} ${W.min}` : ''; toggle.title = home() ? W.off + m : open ? W.shut : W.open + m; toggle.setAttribute('aria-disabled', String(home())); toggle.setAttribute('aria-label', toggle.title); askFab.title = open && wide.matches ? '' : W.ask; btn.pomo.title = W.pomo + m; btn.pomo.setAttribute('aria-label', btn.pomo.title); }

  /* ---- one panel at a time ---- */
  const EASE = 'cubic-bezier(.22,1,.36,1)';   // the one curve of the bar and its panels
  const pops = { find: FIND.el };
  FIND.shut = () => { if (cur === 'find') hide(true); };
  let cur = null;
  const pop = (name, label, ...kids) => {
    const x = el('button', { class: 'dk-x', type: 'button', 'aria-label': W.close, onclick: () => hide(true) }, svg(I.x));
    const p = el('section', { class: 'dk-pop ' + name, role: 'dialog', 'aria-label': label, tabindex: '-1', hidden: true, 'data-noi18n': true }, el('div', { class: 'dk-hd' }, el('b', { text: label }), x), ...kids);
    pops[name] = p; swipe(p, p.firstChild, () => hide(true)); return p;
  };
  const askOpen = () => !askPanel.hidden, cookOpen = () => !!document.querySelector('.cc[data-view="panel"]');
  const mark = () => { root.classList.toggle('dk-pan', !!((cur && cur !== 'find') || askOpen() || cookOpen())); root.classList.toggle('dk-finding', cur === 'find'); for (const k in btn) btn[k].setAttribute('aria-expanded', String(cur === k)); };   // while searching, the course behind stays in reach
  function hide(back) {
    if (!cur) return;
    const p = pops[cur], b = btn[cur]; if (cur === 'say') sayShut(); else if (cur === 'find') FIND.close(); cur = null; mark();
    const end = () => { p.hidden = true; p.getAnimations().forEach(a => a.cancel()); };
    if (calm()) end(); else p.animate([{ opacity: 1, transform: p.style.transform || 'none' }, { opacity: 0, transform: 'translate3d(0,8px,0) scale(.98)' }], { duration: 160, easing: EASE, fill: 'forwards' }).finished.then(end, () => {});
    p.style.transform = '';
    if (back) (open ? b : toggle).focus({ preventScroll: true });
  }
  const closeAsk = () => { if (askOpen()) askPanel.querySelector('.ask-x').click(); };
  const closeCook = () => { if (cookOpen()) document.querySelector('.cc-x').click(); };
  function show(name) {
    if (home()) return;
    if (cur === name) return hide(true);
    hide(); closeAsk(); closeCook(); cur = name; mark(); if (name === 'say') sayDraw();
    const p = pops[name]; p.getAnimations().forEach(a => a.cancel()); p.hidden = false; p.style.transformOrigin = 'right bottom';
    if (!calm()) p.animate([{ opacity: 0, transform: 'translate3d(0,8px,0) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE });
    if (name === 'find') FIND.open(); else p.focus({ preventScroll: true });
  }
  // a swipe down on a panel's header closes it (phones)
  function swipe(p, grip, shut) {
    let y0 = null, dy = 0;
    grip.addEventListener('pointerdown', e => { if (e.target.closest('button') || e.pointerType === 'mouse') return; y0 = e.clientY; dy = 0; grip.setPointerCapture(e.pointerId); });
    grip.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); p.style.transform = dy ? `translateY(${dy}px)` : ''; });
    const up = () => { if (y0 == null) return; y0 = null; if (dy > 60) shut(); p.style.transform = ''; };
    grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  }
  // a press on the course behind closes the panel and does nothing else: this clear sheet takes it, so no box, answer or link under the finger is pressed. The page still scrolls through it
  const sheet = el('div', { class: 'dk-sheet', 'aria-hidden': 'true', onclick: () => { hide(); closeAsk(); closeCook(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { e.stopPropagation(); hide(true); } }, true);
  document.addEventListener('keydown', e => {   // Ctrl or Cmd + K; the browser's own Ctrl + F is left alone, and so are Word's page and the spreadsheet, where Ctrl + K is a link
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k' || !bar.getClientRects().length || document.querySelector('.fb-ov,.rh-pn-ov') || e.target.isContentEditable || (e.target.closest && e.target.closest('.wd,.xl,[data-u-comp]'))) return;
    e.preventDefault(); if (home()) return; if (cur === 'find') { FIND.field.focus(); FIND.field.select(); } else show('find');
  });

  /* ---- Ask AI: the site's own panel, half as high, with a button to enlarge it ---- */
  const big = el('button', { class: 'ask-big', type: 'button', 'aria-label': W.big, title: W.big, 'aria-pressed': 'false', 'data-noi18n': true, onclick: () => { const v = askPanel.classList.toggle('big'); big.setAttribute('aria-pressed', String(v)); big.title = v ? W.small : W.big; big.setAttribute('aria-label', big.title); } },
    svg('<path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"/>', 'more'), svg('<path d="M19 11h-5V6M14 11l6-6M5 13h5v5M10 13l-6 6"/>', 'less'));
  const fresh1 = askPanel.querySelector('.ask-new'); fresh1.prepend(svg('<path d="M12 5v14M5 12h14"/>'));   // New chat as a plus: its words left no room for the title
  askPanel.querySelector('.ask-x').before(big); swipe(askPanel, askPanel.querySelector('.ask-head'), closeAsk);
  // the head keeps one line: the title and the questions left. The note about the answers goes to the foot, in one quiet line
  const ttl = askPanel.querySelector('.ask-ttl'), foot = askPanel.querySelector('.ask-foot'), note1 = ttl.querySelector('span'), left1 = foot.firstElementChild;
  foot.replaceChildren(note1); ttl.append(left1); ttl.querySelector('b').textContent = 'Ask AI';   // the button's own words: they fit in both languages
  new MutationObserver(mark).observe(askPanel, { attributes: true, attributeFilter: ['hidden'] });
  const box = askPanel.querySelector('textarea');
  askFab.addEventListener('click', () => { hide(); closeCook(); });
  addEventListener('click', e => {   // on the window, before the site's own listener: a second press closes the panel
    if (!e.target.closest || !e.target.closest('.ask-fab')) return;
    if (askOpen()) { e.stopPropagation(); closeAsk(); return; }
    if (matchMedia('(hover: none)').matches) { box.disabled = true; setTimeout(() => { box.disabled = false; }, 120); }   // the keyboard waits for a tap in the box: it would hide the course
  }, true);
  const vv = window.visualViewport;   // the phone's keyboard: the panel stands on it
  if (vv) {
    const fit = () => {
      const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop), on = kb > 80 && Math.abs(vv.scale - 1) < .01;
      if (on) { root.style.setProperty('--dk-kb', kb + 'px'); root.style.setProperty('--dk-vv', Math.round(vv.height * .62) + 'px'); } else { root.style.removeProperty('--dk-kb'); root.style.removeProperty('--dk-vv'); }
    };
    let vT = 0; const soon = () => { if (!vT) vT = requestAnimationFrame(() => { vT = 0; fit(); }); };
    vv.addEventListener('resize', soon, { passive: true }); vv.addEventListener('scroll', soon, { passive: true });
  }

  /* ---- Say it All: the student tells the open chapter from memory, out loud or typed, and the AI compares it with that chapter's notes (say.mjs) ---- */
  const MIN = 20, MAX = 4000, TALK = 300;   // characters; the longest dictation, in seconds
  const APP_EL = document.getElementById('app'), mem = { get: k => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) {} } };
  const chap = () => {   // the chapter Learn shows, or shows next
    const L = { spanish: () => UNITS, word: () => LEARN[APP], excel: () => LEARN[APP] }[PAGE], all = L ? L() : CHAPTERS, id = PAGE === 'spanish' ? S.unit : S.chap, c = all.find(x => x.id === id) || all[0];
    return { id: c.id, key: 'rh-say-' + PAGE + ':' + c.id, title: Array.isArray(c.title) ? c.title[FR ? 1 : 0] : (window.uiT || String)(c.title) };
  };
  let ch = null, res = null, wait = null, err = '';   // the chapter on screen, its result, the request on its way, the last failure
  const sTtl = el('span', { class: 'sa-t' }), sHide = el('button', { class: 'sa-hide', type: 'button', text: W.hideC, onclick: () => { sHide.textContent = sHide.classList.toggle('on') ? W.showC : W.hideC; veil(); } });   // its words say what a press does
  const sBox = el('textarea', { maxlength: MAX, placeholder: W.sph, 'aria-label': W.sfor, spellcheck: 'false' });
  const mic = el('button', { class: 'dk-b sa-mic', type: 'button', onclick: () => (rec ? hush() : talk()) }, svg(I.say), el('i', { 'aria-hidden': 'true' }), el('span', { text: W.speak }));
  const sTip = el('p', { class: 'sa-tip', role: 'status' }), sMid = el('span', { class: 'sa-mid', role: 'status' }), sLeft = el('span', { class: 'sa-left' }), sGo = el('button', { class: 'dk-b main', type: 'button', text: W.grade, onclick: gradeMe });
  const vWrite = el('div', { class: 'sa-v' }, sBox, sTip, el('div', { class: 'sa-r' }, mic, sMid, sGo));   // one row: the microphone, the time or what is missing, Grade me. Failures are said above it
  const vWait = el('div', { class: 'sa-v sa-wait', role: 'status' }, el('span', { class: 'sa-spin', 'aria-hidden': 'true' }), el('p', { text: W.wait }), el('button', { class: 'dk-b', type: 'button', text: W.cancel, onclick: () => wait && wait.abort() }));
  const vDone = el('div', { class: 'sa-v sa-done', tabindex: '-1' });
  pop('say', W.say, vWrite, vWait, vDone);
  { const hd = pops.say.querySelector('.dk-hd'); hd.querySelector('b').after(sHide); hd.append(el('div', { class: 'sa-sub' }, sTtl, sLeft)); }   // the chapter and the questions left, on a line of their own
  // the course is blurred only while the student tells it: with the marks on screen, it can be read again
  const cover = el('div', { class: 'dk-cover', 'aria-hidden': 'true' }); document.body.append(cover);   // a layer of frost over the page: only its opacity changes
  const veil = v => { const on = v !== false && cur === 'say' && !res && sHide.classList.contains('on'); APP_EL.classList.toggle('dk-veil', on); cover.classList.toggle('on', on); };
  const put = (n, x) => { if (n.textContent !== x) n.textContent = x; };
  function sayState() {
    const n = sBox.value.trim().length, left = window.RHAsk ? RHAsk.left() : 0;
    vWrite.hidden = !!(res || wait); vWait.hidden = !wait; vDone.hidden = !res || !!wait; sHide.hidden = !!res && !wait; sGo.disabled = n < MIN || !left; put(sLeft, W.quota(left)); sLeft.title = W.left(left);
    if (!rec) put(sMid, sBox.value.length >= MAX ? W.full : n && n < MIN ? W.more.replace('{n}', MIN - n) : '');
    put(sTip, rec ? '' : err || (left ? '' : W.left(0))); sTip.classList.toggle('bad', !!err); veil();
  }
  function sayDraw() { const c = chap(); if (!ch || c.key !== ch.key) { if (wait) wait.abort(); res = null; err = ''; sBox.value = mem.get(c.key); } ch = c; sTtl.textContent = sTtl.title = c.title; if (res) marks(); sayState(); }
  function sayShut() { hush(); veil(false); }   // a marking on its way goes on: the result is there when the panel opens again
  sBox.addEventListener('input', () => { err = ''; mem.set(ch.key, sBox.value); sayState(); });
  addEventListener('i18n:ready', () => { if (cur === 'say') sTtl.textContent = sTtl.title = chap().title; });

  // the voice: the browser's own dictation, written into the box as it comes
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, since = 0, clk = 0, before = '';
  if (!SR) mic.hidden = true;
  sBox.placeholder = W.sph + '\n\n' + (SR ? W.tip : W.noSR);   // gone as soon as something is said or typed
  function talk() {
    err = ''; before = sBox.value.trimEnd(); if (before) before += ' '; since = Date.now(); const r = rec = new SR(); let dead = false, quick = 0, up = 0;
    r.lang = FR ? 'fr-FR' : 'en-US'; r.continuous = true; r.interimResults = true;
    r.onresult = e => {
      if (rec !== r) return;
      const parts = [];   // some phones send the whole sentence again in each result: a result that starts like the one before replaces it
      for (const x of e.results) { const s = x[0].transcript.trim(), k = parts.length - 1; if (!s) continue; if (k >= 0 && s.toLowerCase().startsWith(parts[k].toLowerCase())) parts[k] = s; else parts.push(s); }
      sBox.value = (before + parts.join(' ')).slice(0, MAX); sBox.scrollTop = sBox.scrollHeight; mem.set(ch.key, sBox.value); sayState(); if (sBox.value.length >= MAX) hush();
    };
    r.onerror = e => { if (rec !== r || e.error === 'no-speech' || e.error === 'aborted') return; dead = true; err = /not-allowed/.test(e.error) ? W.eMic : e.error === 'audio-capture' ? W.eNoMic : W.eNet; };
    r.onstart = () => { up = Date.now(); };
    r.onend = () => {   // the browser stops by itself after a silence: it listens again until the student presses Stop
      if (rec !== r) return; quick = Date.now() - up < 400 ? quick + 1 : 0;
      if (dead || quick > 3) { if (!dead) err = W.eNet; return hush(); }
      before = sBox.value.trimEnd(); if (before) before += ' '; try { r.start(); } catch (e) { hush(); }
    };
    try { r.start(); } catch (e) { err = W.eNet; return hush(); }
    clk = setInterval(second, 500); second(); listening(true);
  }
  function second() { const s = Math.floor((Date.now() - since) / 1000); if (s >= TALK) return hush(); put(sMid, mmss(s)); }
  function listening(on) { mic.classList.toggle('on', on); mic.lastChild.textContent = on ? W.stopS : W.speak; dot.hidden = !on; sBox.readOnly = on; sMid.setAttribute('aria-live', on ? 'off' : 'polite'); sayState(); }
  function hush() { if (!rec) return; const r = rec; rec = null; clearInterval(clk); try { r.stop(); } catch (e) {} listening(false); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); addEventListener('pagehide', hush);
  dot.hidden = true;

  // the marking
  async function gradeMe() {
    hush(); if (sGo.disabled || wait) return; const c = ch, ac = wait = new AbortController(); err = ''; sayState(); vWait.lastChild.focus({ preventScroll: true });
    let out = null, why = '';
    try { out = (await RHAsk.send({ mode: 'say_it_all', chapter: c.id, lang: FR ? 'fr' : 'en', answer: sBox.value.trim() }, ac, 25000)).result; } catch (e) { if (!ac.signal.aborted || e.retry !== undefined) why = (window.uiT || String)(RHAsk.whyNot(e)); }
    if (wait === ac) wait = null; if (!ch || ch.key !== c.key) return;
    res = out; err = why; if (res) marks(); sayState(); if (cur === 'say') (res ? vDone : sBox).focus({ preventScroll: true });
  }
  function marks() {   // text only: nothing the AI writes is read as HTML
    const part = (kind, title, items, none) => el('section', { class: 'sa-p ' + kind }, el('h3', { text: title }), items.length ? el('ul', {}, ...items.map(x => el('li', { text: x }))) : el('p', { text: none }));
    const back = keepText => () => { if (!keepText) { sBox.value = ''; mem.set(ch.key, ''); } res = null; sayState(); sBox.focus({ preventScroll: true }); if (keepText) { sBox.value = sBox.value.trimEnd() + '\n'; sBox.setSelectionRange(MAX, MAX); sBox.scrollTop = sBox.scrollHeight; } };
    vDone.replaceChildren(el('div', { class: 'sa-list', tabindex: '0', role: 'group', 'aria-label': W.say }, el('div', { class: 'sa-s' }, el('b', { text: res.score + '/' + res.maxScore }), el('p', { text: res.summary })),
      part('good', W.good, res.mastered, W.noGood), part('miss', W.miss, res.missed, W.noMiss), ...(res.corrections.length ? [part('fix', W.fix, res.corrections)] : []),
      el('p', { class: 'sa-ai', text: W.aiN })), el('div', { class: 'sa-r sa-act' }, el('button', { class: 'dk-b', type: 'button', text: W.again, onclick: back(false) }), res.missed.length ? el('button', { class: 'dk-b main', type: 'button', text: W.add, onclick: back(true) }) : null));
    const list = vDone.firstChild, more = () => list.classList.toggle('more', list.scrollHeight - list.clientHeight - list.scrollTop > 2);   // a fade while something is left below
    list.addEventListener('scroll', more, { passive: true }); new ResizeObserver(more).observe(list);
  }

  /* ---- Pomodoro ---- */
  const C = 2 * Math.PI * 50, SETS = [[25, 5], [45, 15], null];
  const ring = svg(`<circle class="bg" cx="56" cy="56" r="50"/><circle class="fg" cx="56" cy="56" r="50" stroke-dasharray="${C}"/>`, '', '0 0 112 112'), arc = ring.querySelector('.fg');
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; } catch (e) { return null; } };
  let ac = null, tick = 0;
  function chime() {
    const a = audio(); if (!a) return;
    [[660, 0], [880, .18]].forEach(([f, t]) => { const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.12, s + .02); g.gain.exponentialRampToValueAtTime(.001, s + .7); o.connect(g).connect(a.destination); o.start(s); o.stop(s + .75); });
  }
  const stop = () => { st.phase = 'focus'; st.end = 0; st.left = 0; st.done = false; go(); };
  const total = () => (st.phase === 'focus' ? st.f : st.b) * 60, mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const remain = () => (st.end ? Math.max(0, Math.ceil((st.end - Date.now()) / 1000)) : st.left || total());
  function press() {
    if (st.end) { st.left = remain(); st.end = 0; } else { st.end = Date.now() + remain() * 1000; st.left = 0; st.done = false; if (st.snd) audio(); }
    go();
  }
  const clock = el('b', { role: 'timer' }), phase = el('b'), note = el('p'), main = el('button', { class: 'dk-b main', type: 'button', onclick: press }), reset = el('button', { class: 'dk-b', type: 'button', text: W.reset, onclick: stop });
  const chips = SETS.map(s => el('button', { type: 'button', role: 'radio', text: s ? s.join(' / ') : W.own, onclick: () => { st.own = !s; if (s) [st.f, st.b] = s; stop(); } }));
  const pre = el('div', { class: 'pm-pre', role: 'radiogroup', 'aria-label': W.length }, ...chips);
  pre.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], i = chips.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); const n = chips[(i + d + 3) % 3]; n.click(); n.focus(); } });
  const num = (k, label, max) => { const i = el('input', { type: 'number', inputmode: 'numeric', min: 1, max, onchange: () => { st[k] = Math.min(max, Math.max(1, Math.round(+i.value) || 1)); stop(); } }); i.dataset.k = k; return el('label', {}, label, i); };
  const own = el('div', { class: 'pm-own' }, num('f', W.fmin, 180), num('b', W.bmin, 60));
  const sw = el('button', { class: 'cc-sw', type: 'button', role: 'switch', 'aria-labelledby': 'pm-snd', onclick: () => { st.snd = !st.snd; if (st.snd) chime(); go(); } }, el('i', { 'aria-hidden': 'true' }));
  pop('pomo', W.pomo, el('div', { class: 'pm-now' }, el('div', { class: 'pm-ring' }, ring, clock), el('div', { class: 'pm-side' }, phase, note, el('div', { class: 'pm-row' }, main, reset))), pre, own, el('div', { class: 'pm-snd' }, el('span', { id: 'pm-snd', text: W.snd }), sw));
  function go() { save(); clearInterval(tick); tick = st.end ? setInterval(draw, 1000) : 0; draw(); }   // the seconds run only while the timer does
  function draw() {
    if (st.end && Date.now() >= st.end) {   // a phase is over: the break starts by itself, and the round stops after it
      const late = Date.now() - st.end;
      if (st.phase === 'focus' && late < st.b * 6e4) { st.phase = 'brk'; st.end += st.b * 6e4; } else { st.phase = 'focus'; st.end = 0; st.left = 0; st.done = true; }
      if (st.snd && late < 5000) chime();
      return go();
    }
    const left = remain(), on = !!st.end, held = !on && !!st.left, t = mmss(left), run = on || held;
    clock.textContent = t; arc.style.strokeDashoffset = C * (1 - left / total());
    phase.textContent = st.phase === 'focus' ? W.focus : W.brk; note.textContent = on ? (st.phase === 'focus' ? W.run : W.rest) : held ? W.held : st.done ? W.done : W.ready;
    main.textContent = on ? W.pause : held ? W.go : W.start; reset.hidden = !(on || held);
    chips.forEach((c, i) => { const v = st.own ? i === 2 : !!SETS[i] && SETS[i][0] === st.f && SETS[i][1] === st.b; c.setAttribute('aria-checked', String(v)); c.tabIndex = v ? 0 : -1; });
    own.hidden = !st.own; own.querySelectorAll('input').forEach(i => { if (i !== document.activeElement) i.value = st[i.dataset.k]; }); sw.setAttribute('aria-checked', String(!!st.snd));
    root.classList.toggle('dk-run', run); root.classList.toggle('dk-held', held); root.classList.toggle('dk-brk', st.phase === 'brk');
    rings.forEach(r => { r.n.textContent = Math.ceil(left / 60); r.arc.style.strokeDashoffset = LEN * (1 - left / total()); }); name();
  }

  /* ---- calculator (it reads a sum as Accounting's own one does, with the comma in French) ---- */
  function calcEval(src) {
    let s = String(src).replace(/\s+/g, '').replace(/[×xX*]/g, '*').replace(/[÷:\/]/g, '/').replace(/[−–]/g, '-');
    s = FR ? s.replace(/,/g, '.') : s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/,/g, '.');
    if (!s) return null;
    s += ')'.repeat(Math.max(0, (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length));
    let p = 0; const peek = () => s[p];
    const primary = () => { if (peek() === '(') { p++; const v = expr(); if (peek() !== ')') throw 0; p++; return v; } const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(p)); if (!m) throw 0; p += m[0].length; return parseFloat(m[0]); };
    const factor = () => { if (peek() === '-') { p++; return -factor(); } if (peek() === '+') { p++; return factor(); } let v = primary(); while (peek() === '%') { p++; v /= 100; } return v; };
    const term = () => { let v = factor(); while (peek() === '*' || peek() === '/') { const o = s[p++], w = factor(); v = o === '*' ? v * w : v / w; } return v; };
    const expr = () => { let v = term(); while (peek() === '+' || peek() === '-') { const o = s[p++], w = term(); v = o === '+' ? v + w : v - w; } return v; };
    try { const v = expr(); return p === s.length && isFinite(v) ? v : NaN; } catch (e) { return NaN; }
  }
  const fmt = v => (Math.abs(v) >= 1e12 ? v.toExponential(4) : ((Math.round(v * 1e4) / 1e4) || 0).toLocaleString(FR ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 4 }));
  const raw = v => { const t = String(+v.toPrecision(12)); return FR ? t.replace('.', ',') : t; };
  const DOT = FR ? ',' : '.', touch = matchMedia('(hover: none)').matches, FA = PAGE === 'accounting';
  const inp = el('input', { type: 'text', 'aria-label': W.expr, placeholder: '0', autocomplete: 'off', spellcheck: 'false', readonly: touch }), out = el('output', { 'aria-live': 'polite' });
  let fresh = false;
  const sync = () => { const v = calcEval(inp.value); out.textContent = v == null ? '0' : isNaN(v) ? '…' : fmt(v); inp.scrollLeft = 9999; };
  function key(k, kind) {
    if (k === 'C') { inp.value = ''; fresh = false; }
    else if (k === '⌫') { inp.value = fresh ? '' : inp.value.slice(0, -1); fresh = false; }
    else if (k === '=' || kind === 'fx') {
      const v = calcEval(inp.value); if (v == null) return; if (isNaN(v)) { out.textContent = W.err; return; }
      inp.value = raw(k === '=' ? v : calcEval(raw(v) + k)); fresh = true;
    } else {
      if (k === '( )') k = (inp.value.match(/\(/g) || []).length > (inp.value.match(/\)/g) || []).length && /[\d)%]$/.test(inp.value) ? ')' : '(';
      if (fresh && /[\d.,(]/.test(k)) inp.value = '';
      inp.value += k; fresh = false;
    }
    sync();
  }
  inp.addEventListener('input', () => { fresh = false; sync(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); key('='); } });
  const FX = FA ? ['×1' + DOT + '2', '÷1' + DOT + '2', '÷6', '÷12'] : [];   // Accounting's VAT and month keys
  const KEYS = [...FX, ...(FA ? ['%'] : []), '7', '8', '9', '÷', 'C', '4', '5', '6', '×', '⌫', '1', '2', '3', '−', '( )', '0', DOT, FA ? '00' : '%', '+', '='];
  const NAME = { C: W.clear, '⌫': W.del, '( )': W.par }, kindOf = k => (FX.includes(k) ? 'fx' : k === '=' ? 'eq' : /^[\d.,]+$/.test(k) ? null : 'op');
  pop('calc', W.calc, el('div', { class: 'dc-scr' }, inp, out), el('div', { class: 'dc-keys' }, ...KEYS.map(k => el('button', { type: 'button', text: k, 'aria-label': NAME[k], class: kindOf(k), onclick: () => { key(k, kindOf(k)); if (!touch) inp.focus({ preventScroll: true }); } }))));

  /* ---- when the bar folds ---- */
  root.classList.add('dk-on'); if (PAGE === 'macro') root.style.setProperty('--dk-on', '#1a1305');   // dark words on its yellow, as on its own main buttons
  seat(); document.body.append(sheet, bar, pops.find, pops.say, pops.pomo, pops.calc); go(); sync();
  /* On a phone the bar follows the reading, with a will of its own only when the student clearly moves:
     - it folds after 70 px down without a break, and opens after 110 px up without a break or near the top of the page (under 100 px);
     - after any change it waits 400 ms; the bounce at the top and at the end of the page counts for nothing;
     - pressed by hand, it stays as the student put it until 250 px in one direction or another view;
     - it never changes while a panel is open, a field has the focus or the keyboard is up; it does not open over a section's Ask AI field.
     - on Overview it is always folded, on every screen (`home`); an exercise under way starts with it folded, and it opens only by hand (`work`).
     From 768 px only the button folds and opens it, and the choice is kept on this device. */
  const DOWN = 70, UP = 110, TOP = 100, WAIT = 400, FREE = 250;
  let last = scrollY, run = 0, lock = false, tick2 = 0;
  const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
  const busy = () => !!cur || askOpen() || cookOpen() || typing() || root.style.getPropertyValue('--dk-kb') !== '';
  const overField = () => [...document.querySelectorAll('.lask')].some(n => { const r = n.getBoundingClientRect(); return r.height && r.top < innerHeight && r.bottom > innerHeight * 2 / 3; });
  const follow = () => {   // once a frame
    tick2 = 0;
    const y = scrollY, d = y - last, end = y + innerHeight >= root.scrollHeight - 4; last = y;
    if (!d || (end && d < 0) || (y <= 0 && !(d < -TOP))) { run = 0; return; }   // the edges: no bounce is read as a change of direction (a jump to the top or down to the foot still counts)
    if (busy()) { run = 0; return; }
    run = Math.sign(d) === Math.sign(run) ? run + d : d;
    if (lock) { if (Math.abs(run) < FREE) return; lock = false; }
    if (performance.now() - at < WAIT) return;
    if (open && run >= DOWN) { fold(false); run = 0; } else if (!open && !work() && (run <= -UP || (d < 0 && y < TOP)) && !overField()) { fold(true); run = 0; }
  };
  addEventListener('scroll', () => { if (phone.matches && !tick2) tick2 = requestAnimationFrame(follow); }, { passive: true });
  addEventListener('hashchange', () => { lock = false; run = 0; });
  toggle.addEventListener('click', () => { if (home()) return; if (open) { hide(); closeAsk(); closeCook(); } fold(!open); lock = true; run = 0; if (!phone.matches && !work()) { st.shut = !open; save(); } });
  const start = () => fold(!work() && (phone.matches ? scrollY < TOP : !st.shut));
  still(); start(); size();
  let atHome = home(), atWork = work(); name();
  new MutationObserver(() => {   // the tab has changed: folded on Overview, back as it would open on any other
    if (home() === atHome && work() === atWork) return; atHome = home(); atWork = work(); lock = false; run = 0; name();
    if (atHome || atWork) { hide(); fold(false); } else requestAnimationFrame(start);
  }).observe(root, { attributes: true, attributeFilter: ['data-rhv', 'class'] });
  phone.addEventListener('change', () => { still(); seat(); start(); size(); }); wide.addEventListener('change', name);
  const watch = () => { const cc = document.querySelector('.cc'); if (cc) new MutationObserver(() => { if (cookOpen()) { hide(); closeAsk(); } mark(); }).observe(cc, { attributes: true, attributeFilter: ['data-view'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(watch, 0)); else watch();   // the cookie surface is made once the page is read
  addEventListener('rh:cookies', () => setTimeout(() => { const c = document.querySelector('.rh-cook'), r = c && c.getBoundingClientRect(); (r && r.top < innerHeight && r.bottom > 0 ? c : home() ? askFab : toggle).focus({ preventScroll: true }); }, 0));   // its own resting button is hidden here: the foot's Cookies opened it
  let rT = 0; addEventListener('resize', () => { if (!rT) rT = requestAnimationFrame(() => { rT = 0; size(); }); }, { passive: true }); new ResizeObserver(size).observe(askLbl); if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  addEventListener('storage', e => { if (e.key === KEY) { Object.assign(st, load()); clearInterval(tick); tick = st.end ? setInterval(draw, 1000) : 0; draw(); } });   // the same timer in every tab
})();
