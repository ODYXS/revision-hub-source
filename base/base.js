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
  // chosen by hand: the page cross-fades from one mood to the other (html.rh-vt-mood, base.css); every colour easing by itself made the browser style the whole page again at each frame
  let moodVT = null;
  const swap = m => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || root.matches('.rh-lang-in,.rh-lang-out,.rh-lang-vt,.rh-lang-swap,.rh-leave,.rh-leaving,.rh-arrive')) return apply(m);
    root.classList.add('rh-vt-mood'); const t = moodVT = document.startViewTransition(() => apply(m));
    t.ready.catch(() => {}); t.finished.catch(() => {}).finally(() => { if (moodVT === t) root.classList.remove('rh-vt-mood'); });
  };
  // a listener that fires many times a frame (scroll, resize) works once, just before the frame is drawn
  const frame = fn => { let t = 0; return () => { if (!t) t = requestAnimationFrame(() => { t = 0; fn(); }); }; };

  const theme = {
    get: read,
    mood,
    set(m) { if (m !== 'night' && m !== 'day') return; write(m); swap(m); },
    // first visit on the new design: carry over a course's old 'dark'/'light' choice, never overwrite a newer one
    seed(legacy) {
      if (read() || (legacy !== 'dark' && legacy !== 'light')) return;
      write(legacy === 'dark' ? 'night' : 'day');
      if (isRh && root.dataset.mood !== mood()) apply(mood());
    },
  };
  // first visit on the new design: a course's old dark/light choice becomes the site-wide one, before the first paint
  // (the course keeps its own S.theme saved as it was)
  if (isRh && !read()) for (const k of ['it4u-ledger-lab-v1']) {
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

  const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.985 12.486C20.8912 14.2221 20.2966 15.894 19.273 17.2994C18.2494 18.7048 16.8406 19.7837 15.217 20.4055C13.5933 21.0274 11.8243 21.1656 10.1237 20.8035C8.42318 20.4414 6.86392 19.5945 5.63442 18.3651C4.40493 17.1358 3.55785 15.5766 3.19558 13.8761C2.83331 12.1756 2.97136 10.4065 3.59304 8.78279C4.21472 7.15906 5.29342 5.75016 6.69874 4.72641C8.10406 3.70265 9.77583 3.10788 11.512 3.01397C11.917 2.99197 12.129 3.47397 11.914 3.81697C11.1949 4.96753 10.8869 6.32784 11.0405 7.67592C11.194 9.024 11.7999 10.2803 12.7593 11.2396C13.7187 12.199 14.9749 12.805 16.323 12.9585C17.6711 13.112 19.0314 12.8041 20.182 12.085C20.526 11.87 21.007 12.081 20.985 12.486Z"/></svg>';
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2V4M12 20V22M4.93005 4.93018L6.34005 6.34018M17.66 17.6602L19.07 19.0702M2 12H4M20 12H22M6.34005 17.6602L4.93005 19.0702M19.07 4.93018L17.66 6.34018M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z"/></svg>';
  function mountThemeControl(host) {
    const seg = document.createElement('div');
    seg.className = 'seg mode'; seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Theme');
    seg.innerHTML = '<span class="thumb" aria-hidden="true"></span>' +
      `<button type="button" role="radio" data-mood="night" aria-label="Night">${MOON}<span class="seg-t">Night</span></button>` +
      `<button type="button" role="radio" data-mood="day" aria-label="Day">${SUN}<span class="seg-t">Day</span></button>`;
    const btns = [...seg.querySelectorAll('button')];
    const sync = () => {
      const m = mood();
      seg.classList.toggle('is-day', m === 'day');
      btns.forEach(b => b.setAttribute('aria-checked', b.dataset.mood === m ? 'true' : 'false'));
    };
    // the thumb can also be slid: a press squeezes it toward the other side (.press), a drag moves it with resistance (RESIST,
    // a rubber band, not 1:1) and the mood follows the thumb as it crosses the middle; on release it springs into place
    const RESIST = reduced ? 1 : 0.45;
    const thumb = seg.querySelector('.thumb');
    let drag = null, slid = false;
    seg.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, half: seg.offsetWidth / 2, from: mood() === 'day' ? 1 : 0, moved: false }; if (!reduced) seg.classList.add('press'); });
    seg.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) { if (Math.abs(dx) < 4) return; drag.moved = true; seg.classList.remove('press'); seg.classList.add('sliding'); try { seg.setPointerCapture(e.pointerId); } catch (_) {} }
      const t = Math.max(0, Math.min(1, drag.from + dx * RESIST / drag.half));
      thumb.style.transform = `translateX(${t * 100}%)`;
      const m = t > 0.5 ? 'day' : 'night'; if (m !== mood()) theme.set(m);
    });
    const end = () => { if (!drag) return; slid = drag.moved; drag = null; seg.classList.remove('press', 'sliding'); thumb.style.transform = ''; };
    seg.addEventListener('pointerup', end); seg.addEventListener('pointercancel', end);
    seg.addEventListener('pointerleave', () => { if (drag && !drag.moved) end(); });   // pressed, then left sideways without sliding
    seg.addEventListener('click', e => {
      if (slid) { slid = false; return; }   // the slide already chose
      const b = e.target.closest('button[data-mood]'); if (b) theme.set(b.dataset.mood);
    });
    seg.addEventListener('keydown', e => {
      const m = e.key === 'ArrowLeft' ? 'night' : e.key === 'ArrowRight' ? 'day' : null;
      if (!m) return;
      e.preventDefault(); theme.set(m); seg.querySelector(`[data-mood=${m}]`).focus();
    });
    addEventListener('rh:theme', sync); sync();
    host.append(seg);
    return seg;
  }

  // Full screen: a glass button in the top bar, left of English / French. It asks the browser for the whole screen (the
  // Fullscreen API) and is not shown where that API is missing (iPhone Safari).
  const FULL_IN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  const FULL_OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  // A new page ends full screen (the browser leaves it on every navigation: a language change, entering or leaving a course). The page
  // you leave notes it (keepFull), and the next one asks for it back: at once where the browser allows it, else on the first click or key.
  const FULL = 'rh-full-v1';
  const keepFull = () => { try { if (document.fullscreenElement) sessionStorage.setItem(FULL, '1'); } catch (e) {} };
  try {
    if (sessionStorage.getItem(FULL)) {
      sessionStorage.removeItem(FULL);
      if (document.fullscreenEnabled) {
        const evs = ['pointerdown', 'pointerup', 'keydown'];
        const again = () => document.documentElement.requestFullscreen();
        const disarm = () => evs.forEach(t => document.removeEventListener(t, ask, true));
        const ask = e => {
          if (e.target.closest && e.target.closest('.rh-full')) { disarm(); return; }   // the button toggles on its own
          if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Tab' || e.key.length > 1 && !/^(Enter|Arrow|Space)/.test(e.key))) return;
          again().then(disarm, () => {});
        };
        again().catch(() => evs.forEach(t => document.addEventListener(t, ask, true)));
      }
    }
  } catch (e) {}
  function mountFullscreenControl(host) {
    if (!document.fullscreenEnabled) return null;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'rh-full';
    const sync = () => {
      const on = !!document.fullscreenElement;
      b.innerHTML = on ? FULL_OUT : FULL_IN;
      b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); b.title = on ? 'Exit full screen' : 'Full screen';
    };
    b.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', sync); sync();
    host.append(b);
    return b;
  }

  // English / French: the same pill as Night / Day. The choice is saved (ui-lang) and the page reloads in that language
  // (i18n/i18n.js translates it). The default is English.
  // Where the browser carries a view transition from one page to the next (Chrome, Edge, Safari 18.2+), the change is a
  // morph: the thumb slides over, the page loads again in the new language (with ?lang=, as a reload cannot carry a
  // transition), and each text box glides from its old shape to its new one while the words cross-fade, over a light
  // blur of the page (base.css). Elsewhere it is a blur with no movement: the page frosts while the dictionary loads and
  // comes back sharp, already in the new language (html.rh-lang-out / .rh-lang-in, base.css).
  const LANG_KEY = 'ui-lang';
  const VT = 'CSSViewTransitionRule' in window && 'onpagereveal' in window;
  let langSwitch = false, softSwitch = false;   // softSwitch: a hub / course change, one soft cross-fade between the two pages (html.rh-vt-soft, base.css)
  // only the language change opts in (the course transitions have their own movement)
  const vtOptIn = () => { const s = document.createElement('style'); s.textContent = '@view-transition{navigation:auto}'; document.head.append(s); return s; };
  // Both pages name each visible text box after its place in the page (the markup is the same in both languages), so
  // the browser pairs them: a box with a background (a pill) stretches to its new shape, plain text keeps its letters
  // and only its box glides (left or centred, as it sits).
  let vtNamed = [];
  // a box that an ancestor clips (the chapter carousel's cards out of view, a folded panel) is left out: named, it would be drawn whole
  // by the transition, outside its clip, showing what the page hides
  function vtClipped(box, r) {
    for (let e = box.parentElement; e && e !== document.body && e !== root; e = e.parentElement) {
      const o = getComputedStyle(e);
      if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
      const c = e.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1) return true;
    }
    return false;
  }
  // a named box that is glass (a backdrop-filter) gets classes for its group: the frost comes back there (base.css) and its corners
  const vtGlass = (el, s) => {
    if (!s.backdropFilter || s.backdropFilter === 'none') return '';
    const r = parseFloat(s.borderTopLeftRadius) || 0, h = el.getBoundingClientRect().height;
    return ' rh-vt-glass rh-vt-r' + (r >= h / 2 - 1 ? 'p' : r >= 24 ? '28' : r >= 17 ? '20' : r >= 12 ? '14' : '10');
  };
  function vtName() {
    const seen = new Set(), it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), area = innerWidth * innerHeight;
    for (let n; (n = it.nextNode()) && vtNamed.length < 140;) {
      if (!/\S/.test(n.nodeValue)) continue;
      let box = n.parentElement;
      while (box && box !== document.body && getComputedStyle(box).display === 'inline') box = box.parentElement;
      if (!box || box === document.body || seen.has(box)) continue;
      seen.add(box);
      if (box.closest('script,style,svg,[data-vt]')) continue;
      const r = box.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || r.width * r.height > area / 2) continue;
      if (box.checkVisibility && !box.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (vtClipped(box, r)) continue;
      const s = getComputedStyle(box), path = [];
      for (let e = box; e !== document.body; e = e.parentElement) path.push([].indexOf.call(e.parentElement.children, e));
      box.style.viewTransitionName = 'rh-t-' + path.reverse().join('-') + '-' + box.tagName.toLowerCase();
      const solid = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none', glass = solid ? vtGlass(box, s) : '';
      box.style.viewTransitionClass = (solid ? 'rh-vt-box' : s.textAlign === 'center' ? 'rh-vt-mid' : 'rh-vt-txt') + glass;
      box.dataset.vt = ''; box.dataset.vtg = glass; vtNamed.push(box);
    }
    // the glass around them (the top bar, the language pill, the tabs dock) changes width with its words: it morphs too,
    // instead of melting into the blurred page
    for (const g of document.querySelectorAll('.lg')) {
      if (vtNamed.length >= 160 || g.dataset.vt != null) continue;
      const r = g.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || r.width * r.height > area / 2) continue;
      if (g.checkVisibility && !g.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (vtClipped(g, r)) continue;
      const path = [];
      for (let e = g; e !== document.body; e = e.parentElement) path.push([].indexOf.call(e.parentElement.children, e));
      g.style.viewTransitionName = 'rh-t-' + path.reverse().join('-') + '-' + g.tagName.toLowerCase();
      const glass = vtGlass(g, getComputedStyle(g));
      g.style.viewTransitionClass = 'rh-vt-box' + glass; g.dataset.vt = ''; g.dataset.vtg = glass; vtNamed.push(g);
    }
  }
  const vtUnname = () => { vtNamed.forEach(b => { b.style.viewTransitionName = b.style.viewTransitionClass = ''; delete b.dataset.vt; delete b.dataset.vtg; }); vtNamed = []; };
  // a box whose words are the same in both languages (the hub's title, the arrows) only softens and sharpens, without a
  // second copy fading through it: the old page leaves its words behind, the new one compares
  const VT_TEXT = 'rh-vt-text';
  const vtWords = () => Object.fromEntries(vtNamed.map(b => [b.style.viewTransitionName, b.textContent.trim()]));
  const vtSame = () => {
    let old = {}; try { old = JSON.parse(sessionStorage.getItem(VT_TEXT)) || {}; sessionStorage.removeItem(VT_TEXT); } catch (e) {}
    vtNamed.forEach(b => { if (old[b.style.viewTransitionName] === b.textContent.trim()) b.style.viewTransitionClass = 'rh-vt-same' + (b.dataset.vtg || ''); });
  };
  // the old page names its boxes as the browser takes its picture; any other way out of the page plays no transition
  addEventListener('pageswap', e => {
    if (!e.viewTransition) return;
    if (softSwitch) return;
    if (!langSwitch) { e.viewTransition.skipTransition(); return; }
    root.classList.add('rh-lang-swap');   // no backdrop-filter in the picture (base.css)
    vtName(); try { sessionStorage.setItem(VT_TEXT, JSON.stringify(vtWords())); } catch (err) {}
  });
  // a load (not a reload) starts at the top: the new page takes back where the old one was scrolled (the window, and
  // any scrolled box with an id, such as the hub's open view)
  const scrolls = () => [['', scrollY], ...[...document.querySelectorAll('[id]')].filter(e => e.scrollTop > 0).map(e => [e.id, e.scrollTop])];
  const rescroll = list => (list || []).forEach(([id, y]) => { if (!id) scrollTo(0, y); else { const e = document.getElementById(id); if (e) e.scrollTop = y; } });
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
      switching = true; keepFull();
      try { localStorage.setItem(LANG_KEY, c); } catch (e) {}
      seg.classList.toggle('is-2', c === 'fr');
      btns.forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === c)));
      const u = new URL(location.href); u.searchParams.delete('lang');
      const reload = () => { if (u.href !== location.href) location.replace(u.href); else location.reload(); };
      if (reduced) { reload(); return; }
      const loaded = window.i18nLoad ? window.i18nLoad(c) : Promise.resolve();
      if (VT) {
        langSwitch = true; vtOptIn(); handoff({ lang: true, vt: true, scroll: scrolls() });
        u.searchParams.set('lang', c);
        // the thumb slides over first, so both pictures show it in place
        Promise.race([Promise.all([new Promise(r => setTimeout(r, 340)), loaded]), new Promise(r => setTimeout(r, 2500))]).then(() => location.replace(u.href));
        return;
      }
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
      el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    };
    const move = now => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      for (let left = dt; left > 0; left -= 1 / 240) { const h = Math.min(left, 1 / 240); v += (K * (tx - x) - C * v) * h; x += v * h; }
      if (Math.abs(tx - x) < 0.05 && Math.abs(v) < 1) { x = tx; v = 0; draw(); el.style.willChange = ''; return; }
      draw(); raf = requestAnimationFrame(move);
    };
    const jump = () => { if (!cur) return; tx = x = centre(cur); v = 0; draw(); };
    new ResizeObserver(jump).observe(track);
    return {
      to(target, color) {
        if (!target) return;
        if (color) { el.style.setProperty('--c1', color); el.style.setProperty('--c2', lighten(color) || color); }
        cur = target; tx = centre(target);
        if (x === null || reduced || !track.offsetWidth) { jump(); return; }
        if (!raf) { el.style.willChange = 'transform'; last = performance.now(); raf = requestAnimationFrame(move); }
      },
    };
  }

  // A row that scrolls sideways (a tabs dock on a phone) fades at the edge that still has more to show.
  function scrollFades(el) {
    const set = () => {
      const l = el.scrollLeft > 2, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      if (l || r) el.dataset.fade = [l && 'l', r && 'r'].filter(Boolean).join(' '); else delete el.dataset.fade;
    };
    el.addEventListener('scroll', frame(set), { passive: true });
    new ResizeObserver(set).observe(el);
    set();
  }

  // ---------- page transitions between the hub and the courses ----------
  // The same movement as the hub's Review & Contact: the page you leave lifts its content away (the hub also melts its
  // room), then the next page rises in a cascade; going back to the hub, its room arrives melted and settles. A
  // sessionStorage handoff (rh-enter-v1: course, where to, time) tells the next page what to play; one older than 5 s is a
  // leftover and plays nothing. Reduced motion: plain navigation.
  const ENTER = 'rh-enter-v1';
  const handoff = o => { try { sessionStorage.setItem(ENTER, JSON.stringify({ course: o.course, to: o.to || 'course', lang: o.lang, vt: o.vt, soft: o.soft, scroll: o.scroll, t: Date.now() })); } catch (e) {} };
  let leavingT = 0;
  function go(href, o = {}) {   // (o is reassigned below to carry the soft cross-fade to the next page)
    if (o.course && RH.cookies.canRemember()) try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: o.course })); } catch (e) {}   // the last course is optional storage: only after the cookie choice allows it
    keepFull();
    if (reduced) { location.href = href; return; }
    if (VT && !o.lang) { softSwitch = true; root.classList.add('rh-vt-soft'); vtOptIn(); o = Object.assign({}, o, { soft: true }); }
    handoff(o);
    if (o.delay == null) root.classList.add('rh-leave');   // a course page: its content lifts away (the hub plays its own melt)
    clearTimeout(leavingT); leavingT = setTimeout(() => { location.href = href; }, o.delay != null ? o.delay : 420);
  }
  let arrival = null;
  try { arrival = JSON.parse(sessionStorage.getItem(ENTER)); sessionStorage.removeItem(ENTER); } catch (e) {}
  if (!arrival || reduced || !isRh || !(Date.now() - (arrival.t || 0) < 5000)) arrival = null;
  // after a change of language without a morph the page only comes back sharp: the frost holds until the new page is drawn
  // (its styles, fonts and first frame, at most 1.5 s), then clears
  const frostIn = () => {
    root.classList.add('rh-lang-in');
    const drawn = [new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))];
    if (document.fonts) drawn.push(document.fonts.ready);
    Promise.race([Promise.all(drawn), new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.add('rh-lang-go'); setTimeout(() => root.classList.remove('rh-lang-in', 'rh-lang-go'), 1200);
    })));
  };
  if (arrival) {
    // classes set while the head is parsed, so the first paint already starts the movement
    if (arrival.lang && arrival.vt && VT) {
      // the morph: the browser holds the first paint until the whole page is read (#rh-end, the last element of the body,
      // after every script), so the new picture has all its text, translated; then both pages name their boxes
      root.classList.add('rh-lang-vt');
      const optIn = vtOptIn(), hold = document.createElement('link');
      hold.rel = 'expect'; hold.href = '#rh-end'; hold.setAttribute('blocking', 'render'); document.head.append(hold);
      // ?lang= only carried the change: the address goes back to what it was, but only once the morph is over (a history change during a
      // cross-document transition can cancel it, which happened when the page was fast to load, English)
      const clean = () => { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.href); } };
      const done = () => { vtUnname(); optIn.remove(); hold.remove(); root.classList.remove('rh-lang-vt'); clean(); dispatchEvent(new Event('rh:fit')); };   // the next way out is a plain one
      addEventListener('pagereveal', e => {
        rescroll(arrival.scroll);
        dispatchEvent(new Event('rh:fit-now'));   // pages that fit parts of themselves to their words (the hub's top bar) do it before the picture is taken
        if (!e.viewTransition) { done(); frostIn(); return; }   // the browser dropped it (too slow): the frost instead
        vtName(); vtSame();
        e.viewTransition.finished.finally(done);
      }, { once: true });
    } else if (arrival.lang) frostIn();
    else {
      root.classList.add(arrival.to === 'hub' ? 'rh-returning' : 'rh-arrive');
      if (arrival.soft && VT) {
        // the old page's picture cross-fades into this one (base.css); both pages opt in, and the opt-in goes when it is over
        root.classList.add('rh-vt-soft');
        const optIn = vtOptIn(), end = () => { optIn.remove(); root.classList.remove('rh-vt-soft'); };
        addEventListener('pagereveal', e => { if (e.viewTransition) e.viewTransition.finished.finally(end); else end(); }, { once: true });
      }
      if (arrival.to !== 'hub') setTimeout(() => root.classList.remove('rh-arrive'), 1700);   // the hub settles from .rh-returning itself
    }
  }
  // A first load stays under a veil of the room's colour (html.rh-veil, base.css) until the fonts are in, so nothing shifts
  // when they arrive; then it fades out once (rhUnveil: course pages call it from RH.shell, the hub from hub.js once its
  // geometry and first frame are ready). Never more than 1.2 s; none with reduced motion, nor when a page transition or a
  // language change has its own arrival.
  if (isRh && !reduced && !/rh-(returning|lang|arrive)/.test(root.className)) {
    root.classList.add('rh-veil');
    window.rhUnveil = () => { if (!root.classList.contains('rh-veil')) return; root.classList.add('rh-unveil'); root.classList.remove('rh-veil'); setTimeout(() => root.classList.remove('rh-unveil'), 600); };
    setTimeout(window.rhUnveil, Math.max(0, 1200 - performance.now()));   // 1.2 s from the start of the navigation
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
  // It also adds the page's foot under #app: the copyright, Updates, Legal information (the hub's #legal view) and Cookies.
  // show() marks the active tab, keeps it clear of the edge fades, and lets a new view rise in when the tab changes.
  // hub: the hub card this page belongs to when it is not the course itself (Word and Excel: Business Software); All
  // courses goes to the link's own address (Word and Excel: the hub's Word / Excel view).
  function shell({ course, hub, color, legacyTheme, hero }) {
    theme.seed(legacyTheme);
    const tabs = document.getElementById('tabs'), host = document.getElementById('themeHost'), app = document.getElementById('app');
    if (host) { mountFullscreenControl(host); mountLangControl(host); mountThemeControl(host); }
    const jelly = tabs && bubble(tabs);
    if (tabs) scrollFades(tabs);
    // an exercise or exam under way (the start page has #hero, a run has not): the picture goes softer and duller, as in Learn (base.css, html.rh-run)
    const RUNS = ['exercises', 'exam', 'mcq'];
    const run = () => root.classList.toggle('rh-run', RUNS.includes(root.dataset.rhv) && !!app && !app.querySelector('#hero'));
    if (app) new MutationObserver(run).observe(app, { childList: true, subtree: true });
    if (window.rhUnveil && document.fonts) Promise.all(['400 16px "Geist"', '600 16px "Geist"', '700 16px "Geist"'].map(f => document.fonts.load(f))).catch(() => {})
      .then(() => document.fonts.ready).then(() => requestAnimationFrame(() => requestAnimationFrame(window.rhUnveil)));
    if (RH.cookies.canRemember()) try { localStorage.setItem('rh-hub-v1', JSON.stringify({ last: hub || course })); } catch (e) {}
    if (app && !document.querySelector('.rh-foot')) {
      const foot = document.createElement('footer');
      foot.className = 'rh-foot';
      foot.innerHTML = '<div class="rh-foot-txt rh-copy lg"><p>© ' + new Date().getFullYear() + ' Zadig Colin. All rights reserved.</p><p class="ft-s" data-noi18n>© ' + new Date().getFullYear() + ' Zadig Colin. Droits réservés.</p></div>'
        + '<div class="rh-foot-links"><a class="pill lg rh-updates" href="./#patches"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg><span>Updates</span></a>'
        + '<a class="pill lg rh-legal" href="./#legal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6C5.46957 2 4.96086 2.21072 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8M14 2C14.3166 1.99949 14.6301 2.06161 14.9225 2.18277C15.215 2.30394 15.4806 2.48176 15.704 2.706L19.292 6.294C19.5168 6.51751 19.6952 6.78335 19.8167 7.07616C19.9382 7.36898 20.0005 7.68297 20 8M14 2V7C14 7.26522 14.1054 7.51957 14.2929 7.70711C14.4804 7.89464 14.7348 8 15 8L20 8M10 9H8M16 13H8M16 17H8"/></svg><span>Legal information</span><span class="ft-s" data-noi18n>Infos légales</span></a><button class="pill lg rh-cook" type="button" aria-haspopup="dialog" aria-label="Cookie preferences"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-5-5Z"/><path d="M9 10h.01M14 15h.01M8.500 15h.01"/></svg><span>Cookies</span></button></div>';
      app.after(foot);
      foot.querySelector('.rh-cook').addEventListener('click', e => { e.currentTarget.focus({ preventScroll: true }); RH.cookies.open(); });   // the dock keeps its places for studying: the choice is changed from here
    }
    // All courses and Legal information leave with the page transition
    document.querySelectorAll('.rh-back').forEach(a => a.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab or window: a plain link
      e.preventDefault(); go(a.getAttribute('href') || './', { course: hub || course, to: 'hub' });
    }));
    // Updates and Legal information open in a dialog over the course (patches.html, legal-embed.html: the same cards as the hub's): the visitor stays where they are
    const docDialog = (opener, src, label) => opener && opener.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab or window: the plain link, to the hub
      e.preventDefault();
      if (document.querySelector('.rh-pn-ov')) return;
      const ov = document.createElement('div'); ov.className = 'rh-pn-ov';
      ov.innerHTML = '<div class="rh-pn-box lg" tabindex="-1" role="dialog" aria-modal="true" aria-label="' + label + '"><button class="rh-pn-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><iframe title="' + label + '" src="' + src + '"></iframe></div>';
      document.body.append(ov);
      const x = ov.querySelector('.rh-pn-x');
      const close = () => { document.removeEventListener('keydown', key, true); ov.classList.remove('on'); setTimeout(() => ov.remove(), reduced ? 0 : 260); opener.focus(); };
      const key = k => { if (k.key === 'Escape') { k.preventDefault(); close(); } };
      document.addEventListener('keydown', key, true);
      ov.addEventListener('pointerdown', k => { if (k.target === ov) close(); });
      x.addEventListener('click', close);
      requestAnimationFrame(() => { ov.classList.add('on'); ov.firstChild.focus({ preventScroll: true }); });
    });
    docDialog(document.querySelector('.rh-updates'), 'patches.html', 'Patch notes');
    docDialog(document.querySelector('.rh-legal'), 'legal-embed.html', 'Legal information');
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
        shown = view; root.dataset.rhv = view; run();
      },
    };
  }

  // The glass's lens, about a third of the effect (base.css's frost is the rest): a faint wave that bends the backdrop. Only
  // Chromium applies an SVG filter to the live backdrop; elsewhere the glass is frost and rim alone. The filter is one hidden <svg>.
  if (isRh && navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chromium/.test(b.brand))) {
    const lens = () => {
      document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="lgf" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">'
        + '<feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="3" result="n"/><feGaussianBlur in="n" stdDeviation="3" result="nb"/>'
        + '<feDisplacementMap in="SourceGraphic" in2="nb" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');
      root.classList.add('refract');
    };
    document.body ? lens() : document.addEventListener('DOMContentLoaded', lens);
  }

  // presence: an open, visible page says so once a minute (/api/presence; the admin's card in the dashboard counts it). Nothing is stored
  // on the device; the server keeps only a salted daily hash of the visitor. Local previews send it too (the dev server answers 503).
  const beat = () => { if (document.visibilityState === 'visible') fetch('/api/presence', { method: 'POST', keepalive: true }).catch(() => {}); };
  beat(); setInterval(beat, 60000); document.addEventListener('visibilitychange', beat);

  // Page scrollbar (asked 10 December 2026): a glass thumb drawn over the page, so it can grow smoothly under the pointer (a
  // native bar cannot animate its size). Mouse and pen only: touch keeps the system bar. The native bar of the page is hidden
  // (html.rh-sb, base.css); scrolling panels keep theirs. Dragging the thumb or clicking the track scrolls.
  if (isRh && matchMedia('(pointer: fine)').matches) {
    const mount = () => {
      const track = document.createElement('div'), thumb = document.createElement('div');
      track.className = 'rh-sb-track'; thumb.className = 'rh-sb-thumb'; track.setAttribute('aria-hidden', 'true');
      track.append(thumb); document.body.append(track);
      root.classList.add('rh-sb');
      let h = 0, top = 0, raf = 0, drag = null;
      const room = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const paint = () => {
        raf = 0;
        const m = room();
        track.hidden = m <= 1;
        if (track.hidden) return;
        h = Math.max(44, innerHeight * innerHeight / document.documentElement.scrollHeight);
        top = (scrollY / m) * (innerHeight - h);
        thumb.style.height = h + 'px'; thumb.style.transform = `translateY(${top}px)`;
      };
      const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
      // when the page itself changes (a view or a section, the window resized, the content grows or shrinks) the thumb glides
      // to its new size and place instead of jumping; while the user scrolls it follows at once
      let gt = 0, lastRoom = room();
      const glide = () => { track.classList.add('rh-sb-glide'); clearTimeout(gt); gt = setTimeout(() => track.classList.remove('rh-sb-glide'), 900); };
      addEventListener('hashchange', glide);
      addEventListener('resize', glide, { passive: true });
      new ResizeObserver(() => { if (Math.abs(room() - lastRoom) > 2) glide(); lastRoom = room(); queue(); }).observe(document.body);
      addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue, { passive: true });
      thumb.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault(); thumb.setPointerCapture(e.pointerId); thumb.classList.add('rh-sb-drag');
        drag = { y: e.clientY, s: scrollY, top, h };
      });
      thumb.addEventListener('pointermove', e => {
        if (!drag) return;
        const span = innerHeight - drag.h;
        if (span > 0) scrollTo(0, drag.s + (e.clientY - drag.y) * (room() / span));
      });
      const endDrag = () => { drag = null; thumb.classList.remove('rh-sb-drag'); };
      thumb.addEventListener('pointerup', endDrag); thumb.addEventListener('pointercancel', endDrag);
      track.addEventListener('pointerdown', e => {   // a press on the track, off the thumb, pages towards it
        if (e.button || e.target === thumb) return;
        const y = e.clientY, back = y < top;
        scrollBy({ top: back ? -innerHeight * 0.9 : innerHeight * 0.9, behavior: reduced ? 'auto' : 'smooth' });
      });
      paint();
    };
    if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  }

  window.RH = { frame, theme, mountThemeControl, mountLangControl, mountFullscreenControl, bubble, scrollFades, go, arrival, shell, pick, reduced };
})();
