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

  window.RH = { theme, mountThemeControl, bubble, scrollFades, reduced };
})();
