/* The cheat sheets' pages, drawn inside the built course page by make.py: SHEETS.draw() puts them in the page, SHEETS.html() gives the HTML that sheet.css styles.
   The look is that of the course summary the user gave as the model (Composition and Communication Skills): a yellow title band, the key ideas,
   blue and green boxes, yellow tiles, striped tables. The words are the site's: a point is only laid out here, never reworded. A page gives its course as SHEET_OF (the same the Learn view shows). */
window.SHEETS = (() => {
  const E = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.flat().filter(x => x != null)); return e; };
  const say = t => (window.uiT ? window.uiT(t) : t);
  const cut = t => t.split(/(?<=\.)\s+(?=(?:«\s?)?\p{Lu}[^.:]{2,45}:\s)/u);                       // "A: x. B: y." → two parts
  const nameOf = t => { const m = /^([^.:]{2,45}?)\s?:\s+(.*)$/s.exec(t); return m ? [m[1].replace(/[«»]\s?|\s?»/g, '').trim(), m[2][0].toUpperCase() + m[2].slice(1)] : ['', t]; };
  const bold = t => (typeof emph === 'function' ? emph(t) : [t]);
  const idea = t => { const m = /^([^.:]{2,45}?\s?:)(\s+.*)$/s.exec(t); return m ? [E('b', '', m[1]), ...bold(m[2])] : bold(t); };
  const box = (t, k) => { const [n, x] = nameOf(t); return E('div', 'box ' + (k % 2 ? 'green' : 'blue'), E('h4', '', n), E('p', '', bold(x))); };
  const fr = () => window.UI_LANG === 'fr';
  function chapter(o, c) {
    const told = o.raw ? t => t : say, d = o.of(c), kick = o.kicker(c), no = kick.replace(/\D/g, ''), rows = d.look || [], pts = d.pts.map(told);   // raw: already in the page's language
    const used = new Set(rows.flatMap(r => [r.tiles, ...(r.boxes || []), ...(r.split || [])])); let k = 0;
    const head = t => { const e = E('h3', '', no + '.' + ++k + ' ' + say(t)); e.dataset.noi18n = ''; return e; };   // already said in French; the translator would write 4.1 as 4,1
    const lead = o.lead(c), ideas = pts.filter((_, i) => !used.has(i));
    const page = E('section', 'chap', E('header', 'band', E('small', '', say(kick)), E('h2', '', told(o.title(c)))),
      E('div', 'ideas', E('small', '', '✔ ' + say('Key ideas to remember')), E('ul', '', ideas.map(t => E('li', '', idea(t))))),
      lead ? E('p', 'outline', E('b', '', say('In this ' + kick.split(' ')[0].toLowerCase()) + (fr() ? ' : ' : ': ')), told(lead)) : null,
      rows.map(r => E('div', 'part', head(r.h),
        r.tiles != null ? E('div', 'tiles', cut(pts[r.tiles]).map(t => { const [n, x] = nameOf(t); return E('div', '', E('b', '', n), E('span', '', x.replace(/\.$/, ''))); }))
          : E('div', 'boxes', (r.boxes ? r.boxes.map(i => pts[i]) : r.split.flatMap(i => cut(pts[i]))).map(box)))));
    if (d.rows && d.rows.length) page.append(E('div', 'part', head(d.label), E('table', o.eq ? 'eqs' : '', E('thead', '', E('tr', '', d.head.map(t => E('th', '', say(t))))),
      E('tbody', '', d.rows.map(([n, q]) => E('tr', '', E('td', '', told(n)), E('td', '', o.eq ? o.eq(q) : told(q))))))));
    return page;
  }
  const cover = (o, list) => E('section', 'cover', E('i', 'shape a'), E('i', 'shape b'),
    E('small', '', 'BBA 1 · ' + say('Cheat sheet')), E('h1', '', say(o.course)), E('p', '', say('The whole course in short:'), E('br'), say(o.sub)), E('hr'),
    E('ul', '', list.map(c => E('li', '', '✔ ' + say(o.title(c))))), E('footer', '', 'revision-hub.fr'));
  // the small indices written with their own characters (C₀, GDPₙ₊₁) or an underscore (Y_R) become real indices: Inter draws the characters too small to read
  const SMALL = { 'ₙ': 'n', '₊': '+', '₋': '−' };
  function indices(root) {
    const w = document.createTreeWalker(root, 4), found = []; while (w.nextNode()) if (/[₀-₉ₙ₊₋]|_[A-Z]/.test(w.currentNode.data)) found.push(w.currentNode);
    for (const n of found) n.replaceWith(...n.data.split(/([₀-₉ₙ₊₋]+|_[A-Z])/).map((x, i) => i % 2 ? E('sub', '', x[0] === '_' ? x.slice(1) : [...x].map(c => SMALL[c] || String(c.charCodeAt(0) - 0x2080)).join('')) : x));
  }
  return {
    html() {   // once the translator has gone over it; in French a colon or a semicolon stays on its word's line
      const p = document.querySelector('.cs-print'); indices(p);
      return window.UI_LANG === 'fr' ? p.outerHTML.replace(/ ([:;!?])(?=[\s<])/g, '\u00a0$1') : p.outerHTML;
    },
    // a cover, then the chapters. The pages are put in the page a moment, for the translator to go over the equations
    draw() {
      const o = SHEET_OF, list = o.chapters;
      document.querySelector('.cs-print')?.remove();       const host = E('div', 'cs-print', cover(o, list), list.map(c => chapter(o, c)));
      if (!o.eq) host.dataset.noi18n = '';   // every word is said by now; only the equations still wait for the translator
      document.body.append(host);
      return { title: say(o.course) + ' - ' + say('Cheat sheet'), foot: say(o.course) + ' · ' + say('Cheat sheet') };
    },
  };
})();
