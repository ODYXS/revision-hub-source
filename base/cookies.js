/* Cookie consent (RH.cookies), a vanilla port of the ODYXS surface: ONE glass surface at the bottom right that morphs between a consent bar (first
   visit), a preferences panel and a small round reopen dot (once a choice exists). It grows with a slightly bouncy spring and shrinks flat; the new face
   rises from a short blur. Both dialogs are non-modal. Styles: base/cookies.css. Reduced motion: no morph, the new face only fades.
   The choice is rh-cookies-v1 = { v: 1, preferences: bool, at: ISO date }; anything else reads as undecided. The one optional item is the last course
   opened (rh-hub-v1): it is written only after "preferences" was accepted, and removed when the choice is declined or revoked. Storage is always in try/catch. */
(() => {
  const KEY = 'rh-cookies-v1', LAST = 'rh-hub-v1';
  const NOTE = 'No analytics, advertising or tracking cookies are used.';

  // a stored value is trusted only when it has the exact shape we wrote
  const parse = raw => {
    if (!raw) return null;
    try {
      const o = JSON.parse(raw);
      if (typeof o !== 'object' || o === null || o.v !== 1 || typeof o.preferences !== 'boolean' || typeof o.at !== 'string' || !Number.isFinite(Date.parse(o.at))) return null;
      return { v: 1, preferences: o.preferences, at: o.at };
    } catch (e) { return null; }
  };
  const read = () => { try { return parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  let consent = read();   // read at once, so a visitor who already chose sees no flash
  // optional storage needs a recorded yes; undecided means no. The analytics code (build_site.py analytics()) asks the same gate.
  const cookies = window.RH.cookies = { canRemember: () => consent !== null && consent.preferences === true, analytics: () => consent !== null && consent.preferences === true };

  const el = (tag, props, ...kids) => { const n = document.createElement(tag); if (props) for (const [k, v] of Object.entries(props)) { if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); } n.append(...kids); return n; };
  const token = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const ms = name => parseFloat(token(name)) * 1000;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const measure = n => { const b = n.getBoundingClientRect(); return { w: b.width, h: b.height, r: getComputedStyle(n).borderTopLeftRadius }; };
  const reserve = h => document.documentElement.style.setProperty('--cc-room', `${h + 16}px`);   // the page foot keeps this much room under its last row

  const mount = () => {
    const surface = el('div', { class: 'cc lg' });
    let panel = false, opener = null, view = null, shown = null, shape = null, intent = null, dot = null, customise = null, heading = null, prefs = false;
    const viewNow = () => (panel ? 'panel' : consent ? 'dot' : 'bar');

    const save = preferences => {
      consent = { v: 1, preferences, at: new Date().toISOString() };
      try { localStorage.setItem(KEY, JSON.stringify(consent)); if (!preferences) localStorage.removeItem(LAST); } catch (e) { /* storage blocked: the choice holds for this visit only */ }
      intent = 'save'; panel = false; window.dispatchEvent(new Event('rh:cookies')); render();
    };
    const openPanel = () => { opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; panel = true; render(); };
    const cancel = () => { intent = 'cancel'; panel = false; render(); };

    // "What is stored": Legal information at its data section, with the page transition (the hub's own link on the hub, the foot's link on a course)
    const details = el('a', { href: './#legal', text: 'What is stored' });
    details.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const hub = document.getElementById('legalLink'), foot = document.querySelector('.rh-legal'), link = hub || foot;
      if (!link) return;
      e.preventDefault();
      try { sessionStorage.setItem('rh-legal-to', 'lgData'); } catch (err) {}
      link.click();
      if (hub) setTimeout(() => { const s = document.getElementById('lgData'); if (s) s.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); try { sessionStorage.removeItem('rh-legal-to'); } catch (err) {} }, calm() ? 0 : 700);
    });

    const btn = (text, cls, fn) => el('button', { type: 'button', class: 'cc-b ' + cls, text, onclick: fn });
    const faces = {
      bar: () => {
        customise = btn('Customise', 'ghost', openPanel);
        return el('div', { class: 'cc-face cc-bar', role: 'dialog', 'aria-modal': 'false', 'aria-label': 'Cookie choices' },
          el('p', { class: 'cc-msg' }, el('span', { text: NOTE }), ' ', el('span', { text: 'Remembering your last course is optional.' }), ' ', details),
          el('div', { class: 'cc-actions' }, customise, btn('Reject all', '', () => save(false)), btn('Accept all', '', () => save(true))));
      },
      panel: () => {
        prefs = consent ? consent.preferences : false;
        heading = el('h2', { id: 'cc-h', tabindex: '-1', text: 'Cookie preferences' });
        const x = el('button', { type: 'button', class: 'cc-x', 'aria-label': 'Close without saving', onclick: cancel }); x.innerHTML = '&times;';
        const sw = el('button', { type: 'button', class: 'cc-sw', role: 'switch', 'aria-checked': String(prefs), 'aria-labelledby': 'cc-pref' }, el('i', { 'aria-hidden': 'true' }));
        sw.addEventListener('click', () => { prefs = !prefs; sw.setAttribute('aria-checked', String(prefs)); });
        return el('div', { class: 'cc-face cc-panel', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'cc-h' },
          el('div', { class: 'cc-head' }, heading, x),
          el('p', { class: 'cc-msg' }, el('span', { text: NOTE }), ' ', details),
          el('div', { class: 'cc-row' }, el('div', null, el('b', { text: 'Strictly necessary' }), el('span', { text: 'Your sign-in session, your Night or Day choice, your language, your progress on this device and this choice.' })), el('em', { text: 'Always on' })),
          el('div', { class: 'cc-row' }, el('div', null, el('b', { id: 'cc-pref', text: 'Preferences' }), el('span', { text: 'Remember the last course I opened on this device.' })), sw),
          el('div', { class: 'cc-actions' }, btn('Reject all', '', () => save(false)), btn('Accept all', '', () => save(true)), btn('Save choices', 'primary cc-save', () => save(prefs))));
      },
      dot: () => {
        dot = el('button', { type: 'button', class: 'cc-face cc-dot', 'aria-label': 'Cookie preferences', 'aria-haspopup': 'dialog', onclick: openPanel });
        dot.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-5-5Z"/><circle cx="9" cy="10" r="1"/><circle cx="14" cy="15" r="1"/><circle cx="8.5" cy="15" r=".8"/></svg><span class="cc-lbl">Cookies</span>';
        return dot;
      },
    };

    const onKey = e => { if (e.key === 'Escape') cancel(); };
    const ro = new ResizeObserver(() => { shape = measure(surface); if (!surface.getAnimations().length) reserve(shape.h); });   // not mid-morph: the morph sets the end size

    function render() {
      view = viewNow();
      if (view === 'panel') document.addEventListener('keydown', onKey); else document.removeEventListener('keydown', onKey);
      surface.dataset.view = view; surface.replaceChildren(faces[view]());
      const face = surface.firstElementChild, initial = shown === null, same = shown === view;
      shown = view;
      if (!same) {   // the morph: size from the old shape to the new one on the one surface, then the new face rises
        const running = surface.getAnimations().filter(a => !(a instanceof CSSTransition));   // the dot's own colour transition is not a morph: counting it measured the new size as the old one, so closing jumped
        const from = running.length ? measure(surface) : shape;   // an interrupted morph continues from where it is
        running.forEach(a => a.cancel());
        const to = measure(surface); shape = to; reserve(to.h);
        if (!(initial && view === 'dot')) {   // a visitor who already chose sees no flash
          if (calm()) face.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms('--dur-1'), easing: 'linear' });
          else {
            const grow = !!from && to.w * to.h > from.w * from.h;
            if (from) {
              face.style.width = `${to.w}px`;   // the new face keeps its final width while the surface is still narrower: clipped, not reflowed
              const a = surface.animate([{ width: `${from.w}px`, height: `${from.h}px`, borderRadius: from.r }, { width: `${to.w}px`, height: `${to.h}px`, borderRadius: to.r }],
                { duration: ms(grow ? '--dur-3' : '--dur-2'), easing: token(grow ? '--spring' : '--glide') });
              a.onfinish = a.oncancel = () => { face.style.width = ''; };
            }
            face.animate([{ opacity: 0, transform: 'translateY(10px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
              { duration: ms('--dur-2'), delay: from ? 120 : 0, easing: token('--ease'), fill: 'backwards' });
          }
        }
      }
      // focus: opening the panel focuses its heading; saving focuses the dot; closing without saving goes back to where it was opened
      const go = intent; intent = null;
      if (go === 'save') dot && dot.focus();
      else if (go === 'cancel') { const back = opener && opener.isConnected ? opener : view === 'dot' ? dot : customise; if (back) back.focus(); }
      else if (view === 'panel') heading.focus({ preventScroll: true });
    }
    document.body.append(surface);
    render(); shape = measure(surface); reserve(shape.h); ro.observe(surface);
    cookies.open = openPanel;
  };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
