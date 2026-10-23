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
  // Where the browser supports cross-document view transitions, the element passed as `from` (the hub card, or a
  // course's hero) is named course-card and morphs into the element the next page names in RH.arrive().
  // Elsewhere, or when forced, a cover in the course colour grows from that element, the next page starts covered
  // in the same colour (sessionStorage handoff) and dissolves. Navigation is never held back more than 0.45 s.
  const ENTER = 'rh-enter-v1', MORPH = 'rh-morph-v1';
  let named = null, skipSwap = false;
  const canMorph = () => 'onpagereveal' in window && window.CSS && CSS.supports('view-transition-name: a') && !window.RH_FORCE_FALLBACK;
  function go(href, o = {}) {
    if (o.course) try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: o.course })); } catch (e) {}
    if (reduced) { location.href = href; return; }
    const from = o.from || null;
    if (canMorph()) {
      if (from) { from.style.viewTransitionName = 'course-card'; named = from; }
      try { sessionStorage.setItem(MORPH, '1'); } catch (e) {}
      location.href = href; return;
    }
    try { sessionStorage.setItem(ENTER, JSON.stringify({ course: o.course, color: o.color, t: Date.now() })); } catch (e) {}
    skipSwap = true;
    const r = from ? from.getBoundingClientRect() : { left: innerWidth / 2 - 40, top: innerHeight / 2 - 40, width: 80, height: 80 };
    const c = document.createElement('div');
    c.className = 'rh-cover'; c.style.setProperty('--rh-cover', o.color || '#0f9d6b');
    document.body.append(c);
    const clip = `inset(${r.top}px ${innerWidth - r.left - r.width}px ${innerHeight - r.top - r.height}px ${r.left}px round 30px)`;
    c.animate([{ clipPath: clip, opacity: 0.6 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }],
      { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    setTimeout(() => { location.href = href; }, 430);
  }
  // the page swapped out with the cover: the browser's own cross-fade would only repeat it
  addEventListener('pageswap', e => { if (skipSwap && e.viewTransition) e.viewTransition.skipTransition(); });
  // onMorph(el, transition) runs when a morph lands on el: the page can draw what el should show before the first frame
  function arrive(selector, onMorph) {
    addEventListener('pagereveal', e => {
      const el = e.viewTransition && document.querySelector(selector); if (!el) return;
      el.style.viewTransitionName = 'course-card';
      if (onMorph) onMorph(el, e.viewTransition);
      e.viewTransition.finished.finally(() => { el.style.viewTransitionName = ''; });
    });
  }
  // arriving by the morph: the first paint waits until the page marks its first view as drawn (#rh-end after the site
  // script), so the hero is there to morph into. Any other visit paints as early as it can.
  let morphing = false;
  try { morphing = !!sessionStorage.getItem(MORPH); sessionStorage.removeItem(MORPH); } catch (e) {}
  if (morphing && isRh && document.readyState === 'loading') document.write('<link rel="expect" href="#rh-end" blocking="render">');
  // arriving under a cover: start covered in the course colour, dissolve after the first frames.
  // A handoff older than 5 s is a leftover (the navigation never happened, or it was undone): ignored.
  let handoff = null;
  try { handoff = JSON.parse(sessionStorage.getItem(ENTER)); sessionStorage.removeItem(ENTER); } catch (e) {}
  if (handoff && handoff.color && !reduced && Date.now() - (handoff.t || 0) < 5000) {
    root.classList.add('rh-covering'); root.style.setProperty('--rh-cover', handoff.color);
    const uncover = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.add('rh-uncover');
      setTimeout(() => root.classList.remove('rh-covering', 'rh-uncover'), 500);
    }));
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', uncover, { once: true }); else uncover();
  }
  // back to this page through the history: undo what leaving did
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    if (named) { named.style.viewTransitionName = ''; named = null; }
    skipSwap = false;
    document.querySelectorAll('.rh-cover').forEach(c => c.remove());
  });

  // ---------- course shell ----------
  // One call wires a course page's header: the shared Night/Day control (seeded once from the site's old choice),
  // the tabs dock with its bubble and edge fades, the hub's memory of this course, the morph target and All courses.
  // show() marks the active tab, keeps it clear of the edge fades, and lets a new view rise in when the tab changes.
  function shell({ course, color, legacyTheme, hero }) {
    theme.seed(legacyTheme);
    const tabs = document.getElementById('tabs'), host = document.getElementById('themeHost');
    if (host) mountThemeControl(host);
    const jelly = tabs && bubble(tabs);
    if (tabs) scrollFades(tabs);
    try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: course })); } catch (e) {}
    arrive(hero);
    const back = document.querySelector('.rh-back');
    if (back) back.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab or window: a plain link
      e.preventDefault(); go('./', { course, color, from: document.querySelector(hero) });
    });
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

  window.RH = { theme, mountThemeControl, bubble, scrollFades, go, arrive, shell, reduced };
})();
