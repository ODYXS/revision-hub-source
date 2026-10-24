(() => {
  /* Translation: in French, every text of the page (interface and course content) is swapped for its translation from
     the dictionary (i18n/<lang>.json): exact sentences, and patterns with {0} {1}… for text built from numbers and names.
     Text written by visitors (reviews, Ask AI answers, typed answers) is never touched. */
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

  /* the English / French switch is RH.mountLangControl (base/base.js) */
  if (LANG === 'en') return;

  /* ---------- dictionary ---------- */
  root.classList.add('i18n-wait');
  const reveal = () => root.classList.remove('i18n-wait');
  setTimeout(reveal, 1500);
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
  // a value caught by a pattern is itself translated (an account name, a month, a nested sentence)
  function tr(text, depth = 0) {
    const n = norm(text); if (!n || n.length > 1200) return null;
    const hit = EXACT.get(n); if (hit != null) return hit;
    if (!/[A-Za-z]/.test(n) || depth > 3) return null;
    for (const t of TPL) {
      const m = n.match(t.re); if (!m) continue;
      const vals = {}; t.order.forEach((k, i) => { vals[k] = m[i + 1]; });
      return t.tr.replace(/\{(\d)\}/g, (_, k) => vals[k] != null ? (t.plural.has(+k) ? '' : (tr(vals[k], depth + 1) ?? vals[k])) : '');
    }
    // labels joined with " · " (a case's kind and period, a tag line): each piece on its own
    if (n.includes(' · ')) {
      const ps = n.split(' · '), out = ps.map(p => tr(p, depth + 1));
      if (out.some(x => x != null)) return ps.map((p, i) => out[i] ?? p).join(' · ');
    }
    return null;
  }
  /* ---------- applying it to the page ---------- */
  const SKIP = 'script,style,textarea,code,pre,[contenteditable],[data-noi18n],.fb-rev p,.fb-rev-top b';
  const done = new WeakMap();
  const skipEl = el => !el || (el.closest && (el.closest(SKIP) || (el.closest('.ask-msg') && !el.closest('.ask-intro'))));
  function textNode(node) {
    const v = node.nodeValue; if (!v || !/[A-Za-z]/.test(v)) return;
    const prev = done.get(node); if (prev && prev === v) return;
    if (skipEl(node.parentElement)) return;
    const t = tr(v); if (t == null) return;
    const out = v.match(/^\s*/)[0] + t + v.match(/\s*$/)[0];
    done.set(node, out); node.nodeValue = out;
    if (LANG === 'ar' && node.parentElement && !node.parentElement.hasAttribute('dir')) node.parentElement.setAttribute('dir', 'auto');
  }
  const ATTRS = ['placeholder', 'aria-label', 'title', 'label'];
  const doneAttr = new WeakMap();
  /* attributes: textareas and inputs keep their typed text, but their placeholder / label are interface */
  const ASKIP = 'script,style,[data-noi18n],.fb-rev';
  function attrs(el) {
    if (!el.closest || el.closest(ASKIP) || (el.closest('.ask-msg') && !el.closest('.ask-intro'))) return;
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
    const go = () => {
      if (document.title) document.title = tr(document.title) ?? document.title;
      walk(document.body); reveal();
      new MutationObserver(ms => { for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') textNode(m.target);
        else if (m.type === 'attributes') attrs(m.target);
      } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
      dispatchEvent(new Event('i18n:ready'));
    };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }
  const cacheKey = `ui-dict-${LANG}-${VER}`;
  let cached = null; try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch (e) {}
  if (cached) start(cached);
  else fetch(`i18n/${LANG}.json?v=${VER}`).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
    try { Object.keys(localStorage).filter(k => k.startsWith('ui-dict-')).forEach(k => localStorage.removeItem(k)); localStorage.setItem(cacheKey, JSON.stringify(d)); } catch (e) {}
    start(d);
  }).catch(reveal);
})();
