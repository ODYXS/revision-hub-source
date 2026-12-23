(() => {
  /* Find in the course (December 2026), as macOS's Find bar: the dock opens it (dock.js), it searches the open course only. What is on screen is searched in
     the page itself; the other chapters of Learn are drawn off the page, once, for their count. Past the last match, the next chapter that has one opens.
     The words are painted by the CSS Custom Highlight API, which never touches the page; a browser without it gets <mark>s, taken out again in full. */
  const root = document.documentElement, FR = root.lang === 'fr', PAGE = document.currentScript.dataset.page, APP_EL = document.getElementById('app');
  if (!APP_EL) return;
  const UNIT = { polsci: ['session', 'séance'], spanish: ['unit', 'unité'] }[PAGE] || ['chapter', 'chapitre'], many = n => (n === 1 ? UNIT[+FR] : UNIT[+FR] + 's');
  const W = FR ? {
    name: 'Rechercher', field: 'Chercher dans ce cours…', prev: 'Occurrence précédente', next: 'Occurrence suivante', close: 'Fermer la recherche',
    here: `Tout est dans ${UNIT[0] === 'chapter' ? 'ce' : 'cette'} ${UNIT[1]}`, none: 'Rien dans ce cours', more: (n, c) => `${n} de plus dans ${c} ${c === 1 ? 'autre' : 'autres'} ${many(c)}`, there: (n, c) => `${n} dans ${c} ${many(c)}`, of: (i, n) => `${i} sur ${n}`,
  } : {
    name: 'Search', field: 'Find in course…', prev: 'Previous match', next: 'Next match', close: 'Close the search',
    here: `All in this ${UNIT[0]}`, none: 'Nothing in this course', more: (n, c) => `${n} more in ${c} other ${many(c)}`, there: (n, c) => `${n} in ${c} ${many(c)}`, of: (i, n) => `${i} of ${n}`,
  };
  /* ---- reading the course ---- */
  const KEY = PAGE === 'spanish' ? 'unit' : 'chap', all = () => (PAGE === 'spanish' ? UNITS : PAGE === 'word' || PAGE === 'excel' ? LEARN[APP] : CHAPTERS);
  const openId = () => (all().find(c => c.id === S[KEY]) || all()[0]).id, inLearn = () => root.dataset.rhv === 'learn';
  // what is not the course: buttons, fields, the chapter strip (its cards repeat the titles), Listen, each section's Ask AI, and what the student writes in
  const SKIP = 'script,style,svg,button,select,input,textarea,[contenteditable],[aria-hidden="true"],.sr,.chapslide,.voice,.lask,.cs-go,.lnav', INLINE = /^(B|I|EM|STRONG|A|SUP|SUB|MARK|U|CODE|Q|ABBR|CITE)$/;
  const near = new Map();
  const plain = c => {   // no case, no accents; C₀ is found by C0, a curly apostrophe by a straight one
    let f = near.get(c); if (f !== undefined) return f;
    f = c === '’' || c === '‘' ? "'" : c === '−' || c === '–' ? '-' : c === 'œ' || c === 'Œ' ? 'oe' : c === 'æ' || c === 'Æ' ? 'ae' : c === '\u00ad' ? '' : c.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
    near.set(c, f = /^\s+$/.test(f) ? ' ' : f); return f;
  };
  const fold = s => { let t = ''; const from = [], to = []; let k = 0; for (const c of s) { const f = plain(c); for (let i = 0; i < f.length; i++) { from.push(k); to.push(k + c.length); } t += f; k += c.length; } return { t, from, to }; };
  // the text in runs: a word half in bold is one word, two paragraphs are never read as one
  function runs(top) {
    const out = []; let run = null, home = null;
    const it = document.createTreeWalker(top, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => (n.nodeType === 3 ? NodeFilter.FILTER_ACCEPT : n.matches(SKIP) ? NodeFilter.FILTER_REJECT : n.tagName === 'BR' ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    for (let n; (n = it.nextNode());) {
      if (n.nodeType !== 3) { run = null; continue; }
      if (!n.data) continue;
      let b = n.parentElement; while (b !== top && INLINE.test(b.tagName)) b = b.parentElement;
      if (!run || b !== home) { home = b; out.push(run = { box: b, parts: [], s: '' }); }
      run.parts.push([n, run.s.length]); run.s += n.data;
    }
    return out.map(r => Object.assign(r, fold(r.s)));
  }
  const each = (t, q, f) => { if (q) for (let k = t.indexOf(q); k >= 0; k = t.indexOf(q, k + q.length)) f(k); };
  const off = new Map();   // id: the texts of a chapter that is not on screen
  function read(id) {
    let v = off.get(id); if (v) return v;
    const was = S[KEY], voice = RH.voice && RH.voice.mount;
    try {
      S[KEY] = id; if (voice) RH.voice.mount = () => null;   // Listen's own mount() stops the chapter being listened to
      const n = VIEWS.learn(); if (window.i18nWalk) i18nWalk(n);
      v = runs(n).map(r => r.t);
    } catch (e) { v = []; } finally { S[KEY] = was; if (voice) RH.voice.mount = voice; }
    off.set(id, v); return v;
  }
  const count = id => { let n = 0; for (const t of read(id)) each(t, q, () => n++); return n; };
  const others = () => all().map(c => c.id).filter(id => !(inLearn() && id === openId()));

  /* ---- the bar ---- */
  const el = (tag, props, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'text') n.textContent = v; else n.setAttribute(k, v === true ? '' : v); n.append(...kids); return n; };
  const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  const field = el('input', { type: 'text', class: 'fi-in', placeholder: W.field, 'aria-label': W.field, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'search', maxlength: '80' });
  const num = el('span', { class: 'fi-n', 'aria-hidden': 'true' }), say = el('span', { class: 'fi-sr', role: 'status' }), note = el('p', { class: 'fi-note' });
  const key = (label, d, f, cls) => el('button', { type: 'button', class: 'fi-b ' + (cls || ''), 'aria-label': label, title: label, onclick: f, onpointerdown: e => { if (document.activeElement === field) e.preventDefault(); } }, icon(d));   // the field keeps the keyboard
  const prev = key(W.prev, '<path d="M6 14.500l6-6 6 6"/>', () => step(-1)), next = key(W.next, '<path d="M6 9.500l6 6 6-6"/>', () => step(1));
  const x = key(W.close, '<path d="M6 6l12 12M18 6L6 18"/>', () => find.shut && find.shut(), 'fi-x');
  const bar = el('section', { class: 'dk-pop dk-find', role: 'search', 'aria-label': W.name, hidden: true, 'data-noi18n': true }, el('div', { class: 'fi-row' }, icon('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'), field, num, prev, next, x), note, say);

  /* ---- the matches on screen ---- */
  let q = '', hits = [], at = -1, on = false, land = 0, tT = 0, sT = 0, idle = 0, marks = [];
  const HL = window.CSS && CSS.highlights && window.Highlight ? { all: new Highlight(), one: new Highlight() } : null;
  if (HL) HL.one.priority = 1;
  function wipe() {   // the page as it was: the split texts are joined again in their first node
    if (HL) { CSS.highlights.delete('rh-find'); CSS.highlights.delete('rh-find-on'); HL.all.clear(); HL.one.clear(); }
    for (const [node, text, made] of marks) { for (const m of made) m.remove(); if (node.data !== text) node.data = text; }
    marks = [];
  }
  function markAll() {   // without the Highlight API: each text node with a match is split, its pieces wrapped, the first node kept for wipe()
    const by = new Map();
    hits.forEach((h, i) => { h.marks = []; for (const [n, a, b] of h.bits) { if (!by.has(n)) by.set(n, []); by.get(n).push([a, b, i]); } });
    for (const [n, list] of by) {
      const text = n.data, made = []; let k = list[0][0], after = n;
      const put = m => { after.after(m); after = m; made.push(m); };
      for (const [a, b, i] of list) { if (a > k) put(document.createTextNode(text.slice(k, a))); const m = el('mark', { class: 'rh-fm', 'data-noi18n': true, text: text.slice(a, b) }); put(m); hits[i].marks.push(m); k = b; }
      if (k < text.length) put(document.createTextNode(text.slice(k)));
      marks.push([n, text, made]); n.data = text.slice(0, list[0][0]);
    }
  }
  const rect = h => (h.marks ? h.marks[0] : h.range).getBoundingClientRect();
  function scan(keep) {   // keep: the page was redrawn under the same words
    clearTimeout(sT); if (!on) return;
    if (!bar.getClientRects().length) { find.shut && find.shut(); return; }   // an exam has begun: no search in it
    const old = at; wipe(); hits = []; at = -1;
    if (q.length > 1) for (const r of runs(APP_EL)) {
      let seen = null;
      each(r.t, q, k => {
        if (seen === null) seen = r.box.getClientRects().length > 0; if (!seen) return;
        const a = r.from[k], b = r.to[k + q.length - 1], bits = [];
        for (const [n, s] of r.parts) { const e = s + n.data.length; if (e > a && s < b) bits.push([n, Math.max(a, s) - s, Math.min(b, e) - s]); }
        hits.push({ bits, box: r.box });
      });
    }
    if (HL) { for (const h of hits) { const z = h.bits[h.bits.length - 1]; h.range = new Range(); h.range.setStart(h.bits[0][0], h.bits[0][1]); h.range.setEnd(z[0], z[2]); HL.all.add(h.range); } if (hits.length) { CSS.highlights.set('rh-find', HL.all); CSS.highlights.set('rh-find-on', HL.one); } }
    else { markAll(); look.takeRecords(); }
    if (hits.length) {
      if (land) { set(land > 0 ? 0 : hits.length - 1, true); land = 0; }
      else if (keep && old >= 0) set(Math.min(old, hits.length - 1));
      else { const [top, low] = room(); const shut = h => h.box.closest('.cs-in') && h.box.closest('.cs:not(.open)'); let i = hits.findIndex(h => !shut(h) && rect(h).bottom > top); if (i < 0) i = hits.findIndex(h => !shut(h)); if (i < 0) i = 0; const r = rect(hits[i]); set(i, !!shut(hits[i]) || r.top < top || r.bottom > low); }   // from where the student is reading
    } else show();
    clearTimeout(idle); if (q.length > 1) more();
  }
  function set(i, go) {
    const was = hits[at], h = hits[at = i];
    if (HL) { HL.one.clear(); HL.one.add(h.range); } else { if (was && was.marks) was.marks.forEach(m => m.classList.remove('on')); h.marks.forEach(m => m.classList.add('on')); }
    show(); if (go) reveal(h);
  }
  const room = () => { const t = document.querySelector('.top'), b = t && getComputedStyle(t).position !== 'static' ? Math.max(0, t.getBoundingClientRect().bottom) : 0; return [b, bar.getBoundingClientRect().top]; };   // what the header and the bar leave of the screen
  function reveal(h) {
    const shut = h.box.closest('.cs:not(.open)'); if (shut && h.box.closest('.cs-in')) shut.querySelector('.cs-more').click();   // a match in a folded cheat sheet unfolds it
    for (let p = h.box; p && p !== APP_EL; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(p).overflowX)) { const a = p.getBoundingClientRect(), r = rect(h); if (r.left < a.left || r.right > a.right) p.scrollLeft += r.left - a.left - (a.width - r.width) / 2; }
    const r = rect(h), [top, low] = room();
    scrollTo({ top: scrollY + r.top - (top + low - r.height) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });   // the middle of what is left, not of the screen: a phone's keyboard hides half of it
  }
  function show() {
    const some = q.length > 1, ready = others().filter(id => off.has(id)), left = some ? ready.map(count) : [], n = left.reduce((a, b) => a + b, 0), c = left.filter(Boolean).length;
    bar.classList.toggle('on', some); num.textContent = some ? (hits.length ? `${at + 1} / ${hits.length}` : '0') : ''; num.classList.toggle('no', !hits.length);
    prev.disabled = next.disabled = !(hits.length || n);
    const done = ready.length === others().length, t = !some ? '' : n ? (hits.length ? W.more(n, c) : W.there(n, c)) : !done ? '' : hits.length ? W.here : W.none;
    if (note.textContent !== t && (done || !some || n)) note.textContent = t;
    clearTimeout(sayT); sayT = setTimeout(() => { const v = some ? (hits.length ? W.of(at + 1, hits.length) + '. ' : '') + note.textContent : ''; if (say.textContent !== v) say.textContent = v; }, 400);
  }
  let sayT = 0;
  function more() {   // the other chapters, one at a time, between two frames
    const id = others().find(i => !off.has(i)); if (!id || !on) return;
    const go = () => { if (!on) return; read(id); show(); more(); };
    idle = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 300 }) : go()), 16);
  }
  function step(d) {
    if (q.length < 2) return;
    if (at >= 0 && hits[at + d]) return set(at + d, true);
    const ids = all().map(c => c.id), here = inLearn() ? ids.indexOf(openId()) : -1, N = ids.length;
    for (let k = 1; k <= N; k++) {
      const i = here < 0 ? (d > 0 ? k - 1 : N - k) : ((here + d * k) % N + N) % N; if (i === here || !count(ids[i])) continue;
      S[KEY] = ids[i]; save(); land = d; if (inLearn()) render(); else location.hash = 'learn'; later(40); return;
    }
    if (hits.length) set(d > 0 ? 0 : hits.length - 1, true);
  }
  const later = t => { clearTimeout(sT); sT = setTimeout(scan, t, true); };
  const look = new MutationObserver(() => later(land ? 40 : 100));
  const type = () => { const v = fold(field.value).t.replace(/ +/g, ' ').trim(); if (v === q) return; q = v; scan(); };
  field.addEventListener('input', () => { clearTimeout(tT); tT = setTimeout(type, 100); });
  field.addEventListener('keydown', e => {
    const d = e.key === 'Enter' ? (e.shiftKey ? -1 : 1) : e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (d && !e.isComposing) { e.preventDefault(); clearTimeout(tT); const was = q; type(); if (q === was) step(d); }
  });
  addEventListener('i18n:ready', () => { off.clear(); if (on) later(40); });
  const find = window.RHFind = {
    el: bar, name: W.name, field, shut: null,
    open() { on = true; look.observe(APP_EL, { childList: true, subtree: true, characterData: true }); q = ''; type(); field.focus({ preventScroll: true }); field.select(); },
    close() { on = false; look.disconnect(); clearTimeout(tT); clearTimeout(sT); clearTimeout(idle); land = 0; wipe(); hits = []; at = -1; },
  };
  show();
})();
