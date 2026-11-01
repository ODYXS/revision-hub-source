// Revision Hub shared base: one Night/Day preference for the whole site, the Night/Day control and the dock bubble.
// Inlined into <head> of every page by build_site.py; pages with <html class="rh"> get their mood applied at once.
(() => {
  const KEY = 'rh-theme-v1', root = document.documentElement, isRh = root.classList.contains('rh');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const read = () => { try { const v = localStorage.getItem(KEY); return v === 'night' || v === 'day' ? v : null; } catch (e) { return null; } };
  const write = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const mood = () => read() || (dark.matches ? 'night' : 'day');
  const apply = m => { root.dataset.mood = m; dispatchEvent(new CustomEvent('rh:theme', { detail: { mood: m } })); };

  const theme = {
    get: read,
    mood,
    set(m) { if (m !== 'night' && m !== 'day') return; write(m); apply(m); },
    // first visit on the new design: carry over a course's old 'dark'/'light' choice, never overwrite a newer one
    seed(legacy) {
      if (read() || (legacy !== 'dark' && legacy !== 'light')) return;
      write(legacy === 'dark' ? 'night' : 'day');
      if (isRh && root.dataset.mood !== mood()) apply(mood());
    },
  };
  // first visit on the new design: a course's old dark/light choice becomes the site-wide one, before the first paint
  // (the course keeps its own S.theme saved as it was)
  if (isRh && !read()) for (const k of ['it4u-ledger-lab-v1', 'ccs-revision-desk-v1', 'sgc-loop-lab-v1']) {
    let t = null;
    try { t = (JSON.parse(localStorage.getItem(k)) || {}).theme; } catch (e) {}
    if (t === 'dark' || t === 'light') { write(t === 'dark' ? 'night' : 'day'); break; }
  }
  if (isRh) {
    root.dataset.mood = mood();
    dark.addEventListener('change', () => { if (!read()) apply(mood()); });
    // coming back through the browser history: the visitor may have switched mood on another page
    addEventListener('pageshow', e => { if (e.persisted && root.dataset.mood !== mood()) apply(mood()); });
  }

  const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function mountThemeControl(host) {
    const seg = document.createElement('div');
    seg.className = 'seg'; seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Theme');
    seg.innerHTML = '<span class="thumb" aria-hidden="true"></span>' +
      `<button type="button" role="radio" data-mood="night" aria-label="Night">${MOON}<span class="seg-t">Night</span></button>` +
      `<button type="button" role="radio" data-mood="day" aria-label="Day">${SUN}<span class="seg-t">Day</span></button>`;
    const btns = [...seg.querySelectorAll('button')];
    const sync = () => {
      const m = mood();
      seg.classList.toggle('is-day', m === 'day');
      btns.forEach(b => b.setAttribute('aria-checked', b.dataset.mood === m ? 'true' : 'false'));
    };
    seg.addEventListener('click', e => { const b = e.target.closest('button[data-mood]'); if (b) theme.set(b.dataset.mood); });
    seg.addEventListener('keydown', e => {
      const m = e.key === 'ArrowLeft' ? 'night' : e.key === 'ArrowRight' ? 'day' : null;
      if (!m) return;
      e.preventDefault(); theme.set(m); seg.querySelector(`[data-mood=${m}]`).focus();
    });
    addEventListener('rh:theme', sync); sync();
    host.append(seg);
    return seg;
  }

  // English / French: the same pill as Night / Day. The choice is saved (ui-lang) and the page reloads in that language
  // (i18n/i18n.js translates it). The default is English.
  // The change is a blur, with no movement: the thumb slides over, the page blurs while the dictionary loads, and the
  // page comes back sharp, already in the new language (html.rh-lang-out / .rh-lang-in, base.css).
  const LANG_KEY = 'ui-lang';
  const lang = () => {
    if (window.UI_LANG === 'fr' || window.UI_LANG === 'en') return window.UI_LANG;
    try { return localStorage.getItem(LANG_KEY) === 'fr' ? 'fr' : 'en'; } catch (e) { return 'en'; }
  };
  function mountLangControl(host) {
    const seg = document.createElement('div'), cur = lang();
    seg.className = 'seg lang' + (cur === 'fr' ? ' is-2' : ''); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Language');
    seg.innerHTML = '<span class="thumb" aria-hidden="true"></span>' +
      '<button type="button" role="radio" data-lang="en" aria-label="English"><span class="ln-l">English</span><span class="ln-s" aria-hidden="true">EN</span></button>' +
      '<button type="button" role="radio" data-lang="fr" aria-label="French"><span class="ln-l">French</span><span class="ln-s" aria-hidden="true">FR</span></button>';
    const btns = [...seg.querySelectorAll('button')];
    btns.forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === cur)));
    let switching = false;
    const choose = c => {
      if (c === cur || switching) return;
      switching = true;
      try { localStorage.setItem(LANG_KEY, c); } catch (e) {}
      seg.classList.toggle('is-2', c === 'fr');
      btns.forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === c)));
      const u = new URL(location.href); u.searchParams.delete('lang');
      const reload = () => { if (u.href !== location.href) location.replace(u.href); else location.reload(); };
      if (reduced) { reload(); return; }
      const loaded = window.i18nLoad ? window.i18nLoad(c) : Promise.resolve();
      setTimeout(() => {
        root.classList.add('rh-lang-out'); handoff({ lang: true });
        // a dictionary that is slow to come does not hold the page: it then loads after the reload
        Promise.race([Promise.all([new Promise(r => setTimeout(r, 660)), loaded]), new Promise(r => setTimeout(r, 2500))]).then(reload);
      }, 120);
    };
    seg.addEventListener('click', e => { const b = e.target.closest('button[data-lang]'); if (b) choose(b.dataset.lang); });
    seg.addEventListener('keydown', e => {
      const c = e.key === 'ArrowLeft' ? 'en' : e.key === 'ArrowRight' ? 'fr' : null;
      if (c) { e.preventDefault(); choose(c); }
    });
    host.append(seg);
    return seg;
  }

  // The course bubble: a jelly of the course colour that springs under the active item,
  // stretches while it travels and wobbles when it lands.
  const lighten = c => {
    const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return null;
    const v = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
    return `rgb(${v.map(x => Math.round(x + (255 - x) * 0.45)).join(',')})`;
  };
  function bubble(track) {
    const el = document.createElement('span');
    el.className = 'dock-bubble'; el.setAttribute('aria-hidden', 'true');
    if (getComputedStyle(track).position === 'static') track.style.position = 'relative';
    track.prepend(el);
    const K = 420, C = 2 * Math.sqrt(K) * 0.6;
    let x = null, v = 0, tx = 0, cur = null, raf = 0, last = 0;
    const centre = t => { const a = t.getBoundingClientRect(), b = track.getBoundingClientRect(); return a.left - b.left + track.scrollLeft + a.width / 2; };
    const draw = () => {
      const sp = Math.abs(v), sx = 1 + Math.min(sp / 380, 0.9), sy = 1 - Math.min(sp / 2600, 0.22);
      el.style.transform = `translateX(${x.toFixed(2)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    };
    const frame = now => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      for (let left = dt; left > 0; left -= 1 / 240) { const h = Math.min(left, 1 / 240); v += (K * (tx - x) - C * v) * h; x += v * h; }
      if (Math.abs(tx - x) < 0.05 && Math.abs(v) < 1) { x = tx; v = 0; draw(); return; }
      draw(); raf = requestAnimationFrame(frame);
    };
    const jump = () => { if (!cur) return; tx = x = centre(cur); v = 0; draw(); };
    new ResizeObserver(jump).observe(track);
    return {
      to(target, color) {
        if (!target) return;
        if (color) { el.style.setProperty('--c1', color); el.style.setProperty('--c2', lighten(color) || color); }
        cur = target; tx = centre(target);
        if (x === null || reduced || !track.offsetWidth) { jump(); return; }
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      },
    };
  }

  // A row that scrolls sideways (a tabs dock on a phone) fades at the edge that still has more to show.
  function scrollFades(el) {
    const set = () => {
      const l = el.scrollLeft > 2, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      if (l || r) el.dataset.fade = [l && 'l', r && 'r'].filter(Boolean).join(' '); else delete el.dataset.fade;
    };
    el.addEventListener('scroll', set, { passive: true });
    new ResizeObserver(set).observe(el);
    set();
  }

  // ---------- page transitions between the hub and the courses ----------
  // The same movement as the hub's Review & Contact: the page you leave lifts its content away (the hub also melts its
  // room), then the next page rises in a cascade; going back to the hub, its room arrives melted and settles. A
  // sessionStorage handoff (rh-enter-v1: course, where to, time) tells the next page what to play; one older than 5 s is a
  // leftover and plays nothing. Reduced motion: plain navigation.
  const ENTER = 'rh-enter-v1';
  const handoff = o => { try { sessionStorage.setItem(ENTER, JSON.stringify({ course: o.course, to: o.to || 'course', lang: o.lang, t: Date.now() })); } catch (e) {} };
  let leavingT = 0;
  function go(href, o = {}) {
    if (o.course) try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: o.course })); } catch (e) {}
    if (reduced) { location.href = href; return; }
    handoff(o);
    if (o.delay == null) root.classList.add('rh-leave');   // a course page: its content lifts away (the hub plays its own melt)
    clearTimeout(leavingT); leavingT = setTimeout(() => { location.href = href; }, o.delay != null ? o.delay : 420);
  }
  let arrival = null;
  try { arrival = JSON.parse(sessionStorage.getItem(ENTER)); sessionStorage.removeItem(ENTER); } catch (e) {}
  if (!arrival || reduced || !isRh || !(Date.now() - (arrival.t || 0) < 5000)) arrival = null;
  if (arrival) {
    // classes set while the head is parsed, so the first paint already starts the movement
    if (arrival.lang) {
      // after a change of language the page only comes back sharp: the blur holds until the new page is drawn (its styles,
      // fonts and first frame, at most 1.5 s), then clears
      root.classList.add('rh-lang-in');
      const drawn = [new Promise(r => addEventListener('load', r, { once: true }))];
      if (document.fonts) drawn.push(document.fonts.ready);
      Promise.race([Promise.all(drawn), new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
        root.classList.add('rh-lang-go'); setTimeout(() => root.classList.remove('rh-lang-in', 'rh-lang-go'), 1200);
      })));
    } else {
      root.classList.add(arrival.to === 'hub' ? 'rh-returning' : 'rh-arrive');
      if (arrival.to !== 'hub') setTimeout(() => root.classList.remove('rh-arrive'), 1700);   // the hub settles from .rh-returning itself
    }
  }
  // back to this page through the history: undo what leaving did
  addEventListener('pageshow', e => { if (!e.persisted) return; clearTimeout(leavingT); root.classList.remove('rh-leave', 'rh-lang-out'); });

  // A select as a glass pill: the native list still opens, the chevron sits in a small bubble of the course colour.
  function pick(select) {
    const w = document.createElement('span'), chev = document.createElement('span');
    w.className = 'rh-pick'; chev.className = 'rh-chev'; chev.setAttribute('aria-hidden', 'true');
    chev.innerHTML = '<svg viewBox="0 0 12 12"><path d="M3 4.5l3 3 3-3"/></svg>';
    w.append(select, chev);
    return w;
  }

  // ---------- course shell ----------
  // One call wires a course page's header: the shared Night/Day control (seeded once from the site's old choice),
  // English / French, the tabs dock with its bubble and edge fades, the hub's memory of this course and All courses.
  // It also adds the page's foot under #app: the disclaimer, the copyright and Legal information (the hub's #legal view).
  // show() marks the active tab, keeps it clear of the edge fades, and lets a new view rise in when the tab changes.
  // hub: the hub card this page belongs to when it is not the course itself (Word and Excel: Business Software); All
  // courses goes to the link's own address (Word and Excel: the hub's Word / Excel view).
  function shell({ course, hub, color, legacyTheme, hero }) {
    theme.seed(legacyTheme);
    const tabs = document.getElementById('tabs'), host = document.getElementById('themeHost'), app = document.getElementById('app');
    if (host) { mountLangControl(host); mountThemeControl(host); }
    const jelly = tabs && bubble(tabs);
    if (tabs) scrollFades(tabs);
    try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: hub || course })); } catch (e) {}
    if (app && !document.querySelector('.rh-foot')) {
      const foot = document.createElement('footer');
      foot.className = 'rh-foot';
      foot.innerHTML = '<p>A student project to help with revision. Not an official EDHEC website.</p>'
        + '<p>© ' + new Date().getFullYear() + ' Zadig Colin. All rights reserved.</p>'
        + '<a class="pill lg rh-legal" href="./#legal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg><span>Legal information</span></a>';
      app.after(foot);
    }
    // All courses and Legal information leave with the page transition
    document.querySelectorAll('.rh-back, .rh-legal').forEach(a => a.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab or window: a plain link
      e.preventDefault(); go(a.getAttribute('href') || './', { course: hub || course, to: 'hub' });
    }));
    let shown = null, cur = null;
    const reveal = () => {   // the active tab in full, past the 36 px fade on a dock that scrolls
      if (!cur || !tabs) return;
      const a = tabs.getBoundingClientRect(), r = cur.getBoundingClientRect(), pad = 40;
      if (r.left < a.left + pad) tabs.scrollLeft -= a.left + pad - r.left;
      else if (r.right > a.right - pad) tabs.scrollLeft += r.right - (a.right - pad);
    };
    if (document.fonts) document.fonts.ready.then(reveal);   // the web fonts widen the tabs once they arrive
    return {
      show(view, node) {
        cur = null;
        document.querySelectorAll('.tab[data-view]').forEach(t => { const on = t.dataset.view === view; t.setAttribute('aria-selected', String(on)); if (on) cur = t; });
        if (cur) { reveal(); jelly.to(cur); }
        if (node && shown !== null && view !== shown) node.classList.add('rh-view-in');
        shown = view;
      },
    };
  }

  window.RH = { theme, mountThemeControl, mountLangControl, bubble, scrollFades, go, arrival, shell, pick, reduced };
})();
