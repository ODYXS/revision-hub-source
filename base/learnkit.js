/* Learn kit (Political Science and Macroeconomics): a tick on each Learn section, the progress the ticks give, and an Ask AI
   strip at the foot of each section. The course keeps its ticks in its own saved object (S.done = { "<chapter>:<section>": 1 })
   and the percentage in S.pct, which the hub reads to draw the course card's bar. The Ask AI strip uses the panel's client
   (RHAsk, ask/ask_client.js): same endpoint, same daily count, plus the section's title and text as context. */
(() => {
  if (!window.RH) return;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k]; if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v; else if (typeof v === 'function') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  };
  const svg = (d, cls) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); return s; };
  const key = (c, k) => c.id + ':' + k;

  // the ticks, counted over the sections that exist; next = the first section not ticked
  function stats(S, chapters) {
    const done = S.done || {}; let n = 0, t = 0, next = null;
    for (const c of chapters) for (let k = 0; k < c.sections.length; k++) { t++; if (done[key(c, k)]) n++; else if (!next) next = { chap: c.id, at: k }; }
    return { n, t, pct: t ? Math.round(n / t * 100) : 0, next };
  }
  // the round tick in a section's top right corner
  function tick(S, save, chapters, c, k) {
    const on = () => !!(S.done && S.done[key(c, k)]);
    const b = el('button', { class: 'ltick', type: 'button', 'aria-pressed': String(on()), 'aria-label': 'Mark this section as read' }, svg('M5 12.5l4.5 4.5L19 7.5'));
    b.addEventListener('click', () => {
      S.done = S.done || {};
      if (on()) delete S.done[key(c, k)]; else S.done[key(c, k)] = 1;
      S.pct = stats(S, chapters).pct; save();
      b.setAttribute('aria-pressed', String(on()));
      if (on()) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); if (c.sections.every((_, i) => S.done[key(c, i)])) document.dispatchEvent(new Event('rh:chapter')); }   // a chapter finished: the review card (fb/feedback.js) listens; the pop plays on a tick only, not on an untick or at rest
    });
    b.addEventListener('animationend', e => { if (e.target === b.firstChild) b.classList.remove('pop'); });   // the check's pop is the last to end
    return b;
  }
  /* ---- Ask AI inside a section ---- */
  function ask(title, text) {
    const out = el('div', { class: 'lask-out', 'aria-live': 'polite' });
    const left = el('span', { class: 'lask-left' });
    const input = el('input', { class: 'lask-in', type: 'text', maxlength: '300', placeholder: 'Ask about this section', 'aria-label': 'Ask about this section', dir: 'auto', autocomplete: 'off' });
    const send = el('button', { class: 'btn small primary lask-send', type: 'submit', text: 'Send' });
    let hist = [], busy = false;
    const A = () => window.RHAsk;
    // the Ask AI client loads after the course page's script, so the count is filled in once it is there (and again after each question)
    const showLeft = () => { const a = A(); if (!a) { left.textContent = ''; return; } const n = a.left(); left.textContent = `${n} question${n === 1 ? '' : 's'} left today`; };
    if (document.readyState !== 'complete') addEventListener('load', showLeft, { once: true });
    const lock = on => { busy = on; send.disabled = on; };
    async function run(q, shown) {
      if (busy) return;
      const a = A();
      out.append(el('p', { class: 'lask-q', text: shown }));
      const box = el('div', { class: 'lask-a' }); out.append(box);
      if (!a) { box.classList.add('err'); box.textContent = 'The assistant is not available on this copy of the site. Open the website version to use it.'; return; }
      box.innerHTML = '<span class="ask-dots" aria-label="Thinking"><i></i><i></i><i></i></span>';
      lock(true);
      try {
        const ans = await a.call(q, hist, { t: title, x: text().slice(0, 1400) });
        box.innerHTML = a.md(ans);
        hist.push({ role: 'user', content: q }, { role: 'assistant', content: ans }); hist = hist.slice(-6);
      } catch (e) { box.classList.add('err'); box.textContent = a.whyNot(e); }
      finally { lock(false); showLeft(); }
    }
    const strip = el('form', { class: 'lask' },
      el('div', { class: 'lask-h' }, svg('M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z'), el('span', { text: 'Ask AI about this section' }), left),
      out,
      el('div', { class: 'lask-form' }, input, send));
    strip.addEventListener('submit', e => { e.preventDefault(); const q = input.value.trim(); if (q.length < 2 || busy) return; input.value = ''; run(q, q); });
    showLeft();
    return strip;
  }
  // one call for a course whose sections are built as one <article>: the tick first, the Ask AI strip last (the strip reads the card's own text)
  function decorate(art, S, save, chapters, c, k, title) {
    art.prepend(tick(S, save, chapters, c, k));
    art.append(ask(title, () => [...art.children].filter(n => !n.classList.contains('ltick') && !n.classList.contains('lask')).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim()));
    return art;
  }
  // Overview's Continue: remember the section, scroll to it once the Learn page is in place
  let pending = null;
  const jump = at => { pending = at; };
  function land(page) {
    if (pending == null) return page;
    const k = pending; pending = null;
    setTimeout(() => { const n = page.querySelectorAll('.lsec')[k]; if (n) n.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }, 500);
    return page;
  }
  /* ---- the cheat sheet: in each chapter's title card, its download button always in view, the points and the table unfolding in place ----
     The file, the whole course, is made ahead by tools/sheets/make.py: sheets/<id>-<en or fr>.pdf. o is the course's SHEET_OF: { id, course (its name), sub (the
     cover's second line), chapters, title(c), lead(c), kicker(c), raw (its text is already in the page's language: kept away from the translator, which would rewrite 1.001 as 1,001), of(c), eq(text) => node, or none,
     published: false while the course is not whole yet: the button waits, off, and make.py makes no file }; of(c) = { pts: [text], look, label, head, rows: [[name, text]] } */
  const DOWN = 'M12 4v11M7 10.5l5 5 5-5M5 20h14', DOC = 'M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12.5h5M10 16.5h5';
  const eqRows = (o, eqs) => el('dl', { 'data-noi18n': o.raw ? '' : null, class: 'cs-eqs' + (eqs.length < 6 ? ' few' : '') }, eqs.map(([name, eq]) => [el('dt', { text: name }), el('dd', {}, o.eq ? o.eq(eq) : eq)]).flat());
  function sheet(o, c) {
    const d = o.of(c), n = (d.rows || []).length, id = 'cs-' + c.id;
    const lang = window.UI_LANG === 'fr' ? 'fr' : 'en', say = t => (window.uiT ? window.uiT(t) : t);
    const get = () => {   // a link, so a phone saves the file too; it is named when it is clicked, once the dictionary is there
      if (o.published === false) return el('button', { class: 'cs-go', type: 'button', disabled: true }, el('span', { text: 'Still Waiting for the Whole Course' }));
      const a = el('a', { class: 'cs-go', href: 'sheets/' + o.id + '-' + lang + '.pdf', download: '', type: 'application/pdf' }, svg(DOWN), el('span', { text: 'Download the whole course' }));
      a.addEventListener('click', () => {
        a.download = say(o.course) + ' - ' + say('Cheat sheet') + '.pdf';
        fetch('/api/presence?download=' + o.id, { method: 'POST', keepalive: true }).catch(() => {});   // one more on the owner's count (acct/stats.mjs), nothing about the student
        document.dispatchEvent(new Event('rh:sheet'));   // the review card (fb/feedback.js) listens
      });
      return a;
    };
    const body = el('div', { class: 'cs-in', id }, el('div', { class: 'cs-pad' },
      el('div', {}, el('h3', { text: 'To know' }), el('ul', { 'data-noi18n': o.raw ? '' : null }, d.pts.map(t => el('li', { text: t })))), n ? el('div', {}, el('h3', { text: d.label }), eqRows(o, d.rows)) : null));
    body.inert = true;
    const more = el('button', { class: 'cs-more', type: 'button', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => {
      const on = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded', String(on)); box.classList.toggle('open', on); body.inert = !on;
    } }, el('span', { class: 'cs-ic', 'aria-hidden': 'true' }, svg(DOC)), el('b', { text: 'Cheat sheet' }), svg('M6 9l6 6 6-6', 'cs-ch'));
    const box = el('div', { class: 'cs' + (n ? '' : ' no-eq') }, el('div', { class: 'cs-bar' }, more, get()), body);
    return box;
  }
  RH.learn = { stats, tick, ask, decorate, jump, land, sheet };
})();
