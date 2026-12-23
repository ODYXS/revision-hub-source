(() => {
  /* Translation: in French, every text of the page (interface and course content) is swapped for its translation from
     the dictionary (i18n/<lang>.json): exact sentences, and patterns with {0} {1}… for text built from numbers and names.
     Text written by visitors or by the AI (reviews, Ask AI answers, typed answers) is never touched; Ask AI's own messages are. */
  const LANGS = [['en', 'English'], ['fr', 'Français']];
  const VER = document.currentScript && document.currentScript.dataset.ver || '1';
  const KEY = 'ui-lang', root = document.documentElement;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const codes = LANGS.map(l => l[0]).concat(location.search.includes('i18ntest') ? ['xx'] : []);
  function pick() {
    const q = (location.search.match(/[?&]lang=([a-z]{2})/) || [])[1]; if (q && codes.includes(q)) { set(KEY, q); return q; }
    const s = get(KEY); if (s && codes.includes(s)) return s;
    return 'en';   // English unless the visitor chose French
  }
  const LANG = pick();
  window.UI_LANG = LANG;
  root.lang = LANG === 'xx' ? 'en' : LANG;
  /* for text the page draws itself (the hub's cards are painted in WebGL): uiT(english) gives the shown text */
  window.uiT = s => s;

  /* the dictionary, in parts (core + this page's course, i18n/<lang>-<part>.json), each kept in localStorage for this build */
  const PARTS = (document.currentScript && document.currentScript.dataset.parts || 'core').split(',');
  const dictKey = (l, p) => `ui-dict-${l}-${p}-${VER}`;
  const cachedPart = (l, p) => { try { return JSON.parse(localStorage.getItem(dictKey(l, p))); } catch (e) { return null; } };
  const cachedDict = l => { const ds = PARTS.map(p => cachedPart(l, p)); return ds.every(Boolean) ? Object.assign({}, ...ds) : null; };
  const fetchPart = (l, p) => fetch(`i18n/${l}-${p}.json?v=${VER}`).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
    try { Object.keys(localStorage).filter(k => k.startsWith('ui-dict-') && !k.endsWith('-' + VER)).forEach(k => localStorage.removeItem(k)); localStorage.setItem(dictKey(l, p), JSON.stringify(d)); } catch (e) {}
    return d;
  });
  const fetchDict = l => Promise.all(PARTS.map(p => cachedPart(l, p) || fetchPart(l, p))).then(ds => Object.assign({}, ...ds));
  /* the English / French switch (RH.mountLangControl, base/base.js) fetches the dictionary while the page lifts away,
     so the page comes back already translated */
  window.i18nLoad = l => l === 'en' || cachedDict(l) ? Promise.resolve() : fetchDict(l).catch(() => {});
  if (LANG === 'en') return;

  /* ---------- dictionary ---------- */
  const reveal = () => root.classList.remove('i18n-wait');
  let EXACT = null, TPL = [];
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function compile(dict) {
    EXACT = new Map(); TPL = [];
    for (const [en, tr] of Object.entries(dict)) {
      if (!tr) continue;
      if (!/\{\d\}/.test(en)) { EXACT.set(norm(en), tr); continue; }
      const parts = en.split(/(\{\d\})/); let re = '', plural = new Set(), order = [];
      parts.forEach((p, i) => { const m = p.match(/^\{(\d)\}$/); if (m) { const glued = i > 0 && /[A-Za-z]$/.test(parts[i - 1]); if (glued) plural.add(+m[1]); re += glued ? '([a-z ]*)' : '(.+?)'; order.push(+m[1]); } else re += escRe(norm(p) === '' && p ? ' ' : p.replace(/\s+/g, ' ')); });
      TPL.push({ re: new RegExp('^' + re.trim() + '$'), order, plural, tr, len: en.replace(/\{\d\}/g, '').length });
    }
    /* runner counters such as "Mock MCQ · 3 / 50": only the activity name is looked up */
    TPL.push({ re: /^(.+?) · (\d+ \/ \d+)$/, order: [0, 1], plural: new Set(), tr: '{0} · {1}', len: 0 });
    TPL.sort((a, b) => b.len - a.len);
  }
  // pieces joined by sep, one by one: all = every piece with words must be known; otherwise at least one
  function pieces(n, sep, depth, all) {
    if (!n.includes(sep)) return null;
    const ps = n.split(sep), out = ps.map(p => tr(p, depth + 1));
    const ok = all ? ps.every((p, i) => out[i] != null || !/[A-Za-z]/.test(p)) : out.some(x => x != null);
    return ok ? ps.map((p, i) => out[i] ?? p).join(sep) : null;
  }
  // a value caught by a pattern is itself translated (an account name, a month, a nested sentence)
  function tr(text, depth = 0) {
    const n = norm(text); if (!n || n.length > 1200) return null;
    const hit = EXACT.get(n); if (hit != null) return hit;
    if (!/[A-Za-z]/.test(n) || depth > 6) return null;
    // the lines of an entry ("Dr Cash €100 / Cr Revenue €100") one by one, before a pattern swallows them whole;
    // labels joined with " · " (a case's kind and period, a score line) piece by piece when every piece is known
    if (/^(Dr|Cr) /.test(n)) { const l = pieces(n, ' / ', depth, false); if (l != null) return l; }
    const lab = pieces(n, ' · ', depth, true); if (lab != null) return lab;
    for (const t of TPL) {
      const m = n.match(t.re); if (!m) continue;
      const vals = {}; t.order.forEach((k, i) => { vals[k] = m[i + 1]; });
      return t.tr.replace(/\{(\d)\}/g, (_, k) => vals[k] != null ? (t.plural.has(+k) ? '' : (tr(vals[k], depth + 1) ?? vals[k])) : '');
    }
    return pieces(n, ' · ', depth, false);
  }
  /* ---------- applying it to the page ---------- */
  const SKIP = 'script,style,textarea,code,pre,[contenteditable],[data-noi18n],.pn-v,:is(.fb-rev,.fb-rev-copy,.dash-rev) p:not(.fb-bare),.fb-rev-top b:not(.fb-anon)';
  const done = new WeakMap();
  const skipEl = el => !el || (el.closest && (el.closest(SKIP) || (el.closest('.ask-msg') && !el.closest('.ask-intro,.ask-msg.err'))));
  /* French amounts: 1,234.50 → 1 234,50 · €80 and 80€ → 80 € · 25% → 25 % (thin no-break spaces). The answer boxes accept both forms. */
  const NB = ' ';
  const num = s => s.replace(/,/g, NB).replace(/\.(\d)/, ',$1');
  const frNum = s => s.replace(/€\s?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)/g, (_, n) => num(n) + NB + '€')
    .replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+/g, num).replace(/(\d)([%€])/g, '$1' + NB + '$2');
  function textNode(node) {
    const v = node.nodeValue; if (!v || !/[A-Za-z\d]/.test(v)) return;
    const prev = done.get(node); if (prev && prev === v) return;
    if (skipEl(node.parentElement)) return;
    let out = v;
    if (/[A-Za-z]/.test(v)) { const t = tr(v); if (t != null) out = v.match(/^\s*/)[0] + t + v.match(/\s*$/)[0]; }
    if (LANG === 'fr') out = frNum(out);
    if (out === v) return;
    done.set(node, out); node.nodeValue = out;
    if (LANG === 'ar' && node.parentElement && !node.parentElement.hasAttribute('dir')) node.parentElement.setAttribute('dir', 'auto');
  }
  const ATTRS = ['placeholder', 'aria-label', 'title', 'label'];
  const doneAttr = new WeakMap();
  /* attributes: textareas and inputs keep their typed text, but their placeholder / label are interface */
  const ASKIP = 'script,style,[data-noi18n],.fb-rev';
  function attrs(el) {
    if (!el.closest || el.closest(ASKIP) || (el.closest('.ask-msg') && !el.closest('.ask-intro,.ask-msg.err'))) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a); if (!v) continue;
      const rec = doneAttr.get(el) || {}; if (rec[a] === v) continue;
      const t = tr(v); if (t == null) continue;
      rec[a] = t; doneAttr.set(el, rec); el.setAttribute(a, t);
    }
  }
  function walk(rootNode) {
    if (rootNode.nodeType === 3) return textNode(rootNode);
    if (rootNode.nodeType !== 1 || (rootNode.matches && rootNode.matches('script,style'))) return;
    attrs(rootNode);
    const it = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = it.nextNode())) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }
  function start(dict) {
    compile(dict);
    window.uiT = s => tr(s) ?? s;
    window.i18nWalk = walk;   // a chapter drawn off the page (the dock's search)
    // every node is translated as it arrives: the page's own markup as the parser reads it (with the dictionary at hand,
    // a French page is French from its first paint, which the English / French morph needs) and whatever scripts draw later
    new MutationObserver(ms => { for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') textNode(m.target);
      else if (m.type === 'attributes') attrs(m.target);
    } }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    const go = () => {
      if (document.title) document.title = tr(document.title) ?? document.title;
      walk(document.body); reveal();
      dispatchEvent(new Event('i18n:ready'));
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
  const cached = cachedDict(LANG);
  if (cached) start(cached);
  else {   // the dictionary must come over the network first: the page stays hidden until then (1.5 s at most)
    root.classList.add('i18n-wait'); setTimeout(reveal, 1500);
    fetchDict(LANG).then(start).catch(reveal);
  }
})();
