(() => {
  /* Reviews: public, shown straight away. */
  const me = document.currentScript; if (!me || !/^https?:$/.test(location.protocol)) return;
  const MODE = me.dataset.mode || 'site';
  const SHORT = { ccs: 'CCS', sgc: 'SGC', fa: 'Accounting', all: 'Hub' };
  const KEY = 'fb-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  // the two rules of the review card, each under its own key: a review was published from this device (never ask again), and when the card last showed or closed (14 days of peace)
  const SENT = 'rh_review_submitted', SHUT = 'rh_review_dismissed_at', PEACE = 14 * 864e5;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const reviewed = () => !!get(SENT) || Object.values(load().reviewed || {}).some(Boolean);   // fb-v1's own flag: reviews left before December 2026
  const FR = document.documentElement.lang === 'fr', num = v => v.toFixed(1).replace('.', FR ? ',' : '.');
  const track = (p, t) => { try { window.trackEvent && window.trackEvent(p, t); } catch (e) {} };
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } kids.flat().forEach(c => c != null && c !== false && e.append(c)); return e; };
  const put = (n, ...k) => n.replaceChildren(...k.flat().filter(x => x != null && x !== false));
  const starsView = v => el('span', { class: 'fb-stars', role: 'img', 'aria-label': v == null ? 'No rating yet' : `${v} out of 5 stars` }, '★★★★★', el('i', { style: `width:${v == null ? 0 : v / 5 * 100}%`, 'aria-hidden': 'true' }, '★★★★★'));
  // the checkmark of a review posted from an account
  const tick = r => r.verified ? (() => { const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'fb-tick'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Posted on a verified account'); p.setAttribute('d', 'M5 12.5l4.5 4.5L19 7.5'); svg.append(p); const t = document.createElementNS(ns, 'title'); t.textContent = 'Posted on a verified account'; svg.prepend(t); return svg; })() : null;
  const when = t => { const d = (Date.now() - t) / 864e5; return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 30 ? `${Math.floor(d)} days ago` : new Date(t).toLocaleDateString(document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

  /* ---------- data ---------- */
  let DATA = null; const subs = [];
  const tok = async () => { try { return window.RH && RH.auth ? await RH.auth.token() : null; } catch (e) { return null; } };   // the login token, when there is one
  async function fetchReviews() {
    try { const t = await tok(), r = await fetch('/api/reviews', t ? { headers: { authorization: 'Bearer ' + t } } : undefined); if (!r.ok) throw 0; DATA = await r.json(); } catch (e) { DATA = { error: true, reviews: [], stats: null }; }
    subs.forEach(f => f());
  }
  function addLocal(rev) {
    if (!DATA || DATA.error) DATA = { reviews: [], stats: null };
    DATA.reviews.unshift(rev);
    const mk = () => ({ n: 0, avg: null, dist: [0, 0, 0, 0, 0] }), s = DATA.stats || { all: mk(), fa: mk() };
    for (const k of new Set(['all', rev.course])) { const x = s[k]; if (!x) continue; const sum = (x.avg || 0) * x.n + rev.stars; x.n++; x.dist[rev.stars - 1]++; x.avg = Math.round(10 * sum / x.n) / 10; }
    DATA.stats = s; subs.forEach(f => f());
  }

  /* ---------- the review in two steps: the stars, then an optional comment ---------- */
  // Nothing is posted by a star alone or by closing: only by "Send" or "Just the rating" (reviews are public at once).
  function rateForm(onDone) {
    let stars = 0, busy = false;
    const LABELS = ['', 'Poor', 'Could be better', 'Good', 'Very good', 'Excellent'];
    const txt = el('span', { class: 'fb-star-txt', 'aria-live': 'polite' });
    const btns = [1, 2, 3, 4, 5].map(n => el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: n === 1 ? '0' : '-1', 'aria-label': `${n} star${n > 1 ? 's' : ''}`, text: '★',
      onclick: () => setStars(n), onmouseenter: () => paint(n), onmouseleave: () => paint(stars) }));
    const paint = n => btns.forEach((b, i) => b.classList.toggle('on', i < n));
    function setStars(n) {
      stars = n; paint(n); txt.textContent = LABELS[n]; err.textContent = '';
      btns.forEach((b, i) => { b.setAttribute('aria-checked', String(i + 1 === n)); b.tabIndex = i + 1 === n ? 0 : -1; b.classList.remove('pop'); if (i < n) { b.style.setProperty('--i', i); void b.offsetWidth; b.classList.add('pop'); } });   // the lift wave (feedback.css), on a change only
      step.classList.add('open'); step.inert = false;
    }
    const group = el('div', { class: 'fb-star-in', role: 'radiogroup', 'aria-label': 'Your rating' }, btns);
    group.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (d) { e.preventDefault(); setStars(Math.max(1, Math.min(5, stars + d))); btns[stars - 1].focus(); } });
    const ta = el('textarea', { rows: '2', maxlength: '400', placeholder: 'What helped you most? (optional)', dir: 'auto', 'aria-label': 'What helped you most? (optional)' });
    // the name only ever comes from the account: logged out, the review is anonymous; logged in, one click makes it so
    const me = window.RH && RH.auth && RH.auth.user && RH.auth.user(), name = me && me.name;
    const anon = el('input', { type: 'checkbox', checked: !name, disabled: !name });
    const as = el('span', { class: 'fb-as' }, name ? [el('span', { text: 'Posted as' }), ' ', el('b', { 'data-noi18n': '', text: name })] : el('span', { text: 'Log in to post with your name.' }));
    anon.addEventListener('change', () => { as.hidden = anon.checked; });
    const hp = el('input', { type: 'text', name: 'website', class: 'fb-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    const err = el('p', { class: 'fb-err', role: 'alert' });
    const just = el('button', { class: 'fb-btn', type: 'button', text: 'Just the rating', onclick: () => post('') });
    const send = el('button', { class: 'fb-btn main', type: 'submit', text: 'Send' });
    const step = el('div', { class: 'fb-step' }, el('div', { class: 'fb-step-in' }, ta,
      el('div', { class: 'fb-who' }, el('label', {}, anon, el('span', { text: 'Anonymous' })), as), hp, err,
      el('div', { class: 'fb-row' }, just, send), el('p', { class: 'fb-small', text: 'Your review is public as soon as you send it.' })));
    step.inert = true;
    const form = el('form', { class: 'fb-form fb-rate' }, el('div', { class: 'fb-stars-row' }, group, txt), step);
    async function post(text) {
      if (!stars || busy) return;
      busy = true; send.disabled = just.disabled = true; err.textContent = '';
      try {
        const tk = await tok(), r = await fetch('/api/reviews', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, tk ? { authorization: 'Bearer ' + tk } : {}),
          body: JSON.stringify({ stars, text, course: 'all', anon: anon.checked, website: hp.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error === 'daily' ? d.message || 'Too many reviews today. Try again tomorrow.' : r.status === 429 ? 'Too many requests. Wait a minute and try again.' : d.message || 'Could not post your review. Try again.');
        set(SENT, '1');
        if (tk && RH.auth.markReviewed) RH.auth.markReviewed().catch(() => {});   // the account remembers it, for its other devices
        if (d.review) addLocal(d.review); else subs.forEach(f => f());
        track('review-posted', 'Review posted'); onDone();
      } catch (x) { err.textContent = x.message && !/fetch/i.test(x.message) ? x.message : 'No connection. Try again.'; busy = false; send.disabled = just.disabled = false; }
    }
    form.addEventListener('submit', e => { e.preventDefault(); post(ta.value); });
    return form;
  }
  const TITLE = 'Did Revision Hub help you?';
  const thanks = () => el('p', { class: 'fb-ok', role: 'status', text: 'Thank you! Your review is now on the site.' });

  /* ---------- dialog: opened by the visitor, from a button or the link to share (#review) ---------- */
  function dialog() {
    if (document.querySelector('.fb-ov')) return;
    const back = document.activeElement;
    document.querySelector('.fb-ask')?.remove();
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); removeEventListener('hashchange', close); back && back.focus && back.focus(); };
    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key !== 'Tab') return;   // Tab stays inside
      const f = [...ov.querySelectorAll('button,input,textarea')].filter(x => !x.disabled && x.tabIndex >= 0 && !x.closest('[inert]')), a = f.indexOf(document.activeElement);
      if (f.length && (a < 0 || a === (e.shiftKey ? 0 : f.length - 1))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    };
    const body = el('div', {}, reviewed() ? el('p', { class: 'fb-ok', text: 'Thanks for your review ✓' }) : rateForm(() => { put(body, thanks()); setTimeout(close, 1800); }));
    const x = el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => close() });
    const ov = el('div', { class: 'fb-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Leave a review' },
      el('div', { class: 'fb-dlg' }, el('div', { class: 'fb-dlg-head' }, el('b', { text: TITLE }), x), body));
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    document.addEventListener('keydown', key, true);
    addEventListener('hashchange', close);   // the browser's Back (out of the hub's reviews view) closes it too
    document.body.append(ov);
    (ov.querySelector('.fb-star-in button') || x).focus({ preventScroll: true });
  }

  /* ---------- hub section ---------- */
  function hub() {
    // the redesigned hub keeps a slot for the reviews in its Review & Contact view
    const slot = document.querySelector('[data-reviews-slot]');
    const anchor = slot || document.querySelector('.notes') || document.querySelector('main'); if (!anchor) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shown = 12, all = false;   // all: every review in a still list instead of the drifting row
    const sec = el('section', { class: 'fb-hub', id: 'reviews', 'aria-labelledby': 'fbTitle' });
    if (slot) slot.append(sec); else if (anchor.classList.contains('notes')) anchor.parentNode.insertBefore(sec, anchor); else anchor.append(sec);
    const adminCall = async (r, method, body) => { const t = await tok(); const res = await fetch('/api/reviews?id=' + encodeURIComponent(r.id), { method, headers: Object.assign({ authorization: 'Bearer ' + t }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }); if (!res.ok) throw new Error('admin'); await fetchReviews(); };
    // the admin account only: hide a review from the site (or show it again), or delete it (a second press confirms)
    const adminBar = r => {
      let ask = 0; const fail = b => { b.textContent = 'Failed'; };
      const hide = el('button', { class: 'fb-btn', type: 'button', text: r.hidden ? 'Show' : 'Hide', onclick: () => adminCall(r, 'PATCH', { hidden: !r.hidden }).catch(() => fail(hide)) });
      const del = el('button', { class: 'fb-btn fb-adm-del', type: 'button', text: 'Delete', onclick: () => { if (!ask) { ask = setTimeout(() => { ask = 0; del.textContent = 'Delete'; }, 3500); del.textContent = 'Sure? Delete'; return; } clearTimeout(ask); adminCall(r, 'DELETE').catch(() => fail(del)); } });
      return el('div', { class: 'fb-adm' }, hide, del);
    };
    const bare = () => el('p', { class: 'fb-bare', text: 'Rating only, no comment.' });   // "Just the rating": the card says so instead of looking empty
    const card = (r, cls) => el('article', { class: cls + (r.hidden ? ' is-hidden' : ''), 'aria-hidden': cls === 'fb-rev-copy' ? 'true' : null },
      el('div', { class: 'fb-rev-top' }, starsView(r.stars), el('b', { class: r.name ? null : 'fb-anon', text: r.name || 'Anonymous' }), tick(r), el('span', { class: 'fb-tag', text: SHORT[r.course] || 'Hub' }), r.hidden ? el('span', { class: 'fb-tag fb-hid', text: 'Hidden' }) : null, el('span', { text: when(r.t) })),
      r.text ? el('p', { text: r.text, dir: 'auto' }) : bare());
    // the admin's section on the dashboard (#dashRevs): every review in an endless carousel, the open one always in the middle
    // (the same movement as the Macroeconomics chapters: arrows, drag or swipe, a sideways scroll, the arrow keys). Three in
    // view, one on phones with its neighbours peeking in. A ring of 2R + 1 cards is drawn around the open one and drawn again
    // after each slide; fewer than three reviews sit in a plain list.
    const RING = 3; let revAt = 0;
    const revCard = r => el('article', { class: 'dash-rev' + (r.hidden ? ' is-hidden' : '') },
      el('div', { class: 'fb-rev-top' }, starsView(r.stars), el('b', { class: r.name ? null : 'fb-anon', text: r.name || 'Anonymous' }), tick(r), el('span', { class: 'fb-tag', text: SHORT[r.course] || 'Hub' }), r.hidden ? el('span', { class: 'fb-tag fb-hid', text: 'Hidden' }) : null, el('span', { text: when(r.t) })),
      r.text ? el('p', { text: r.text, dir: 'auto' }) : bare(), adminBar(r));
    function carousel(list) {
      const n = list.length; revAt = ((revAt % n) + n) % n;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const track = el('div', { class: 'rv-track' }, Array.from({ length: 2 * RING + 1 }, (_, k) => {
        const c = revCard(list[((revAt + k - RING) % n + n) % n]);
        if (Math.abs(k - RING) > 1) c.setAttribute('inert', '');
        c.classList.toggle('rv-mid', k === RING);
        c.addEventListener('click', e => { if (k !== RING && !e.target.closest('button')) slide(k - RING); });
        return c;
      }));
      const view = el('div', { class: 'rv-view', role: 'group', 'aria-label': 'Reviews', tabindex: '0' }, track);
      const step = () => track.children[RING].offsetWidth + 12;
      function slide(d) {
        d = Math.max(1 - RING, Math.min(RING - 1, d));
        if (!d) { track.classList.add('rv-slide'); track.style.setProperty('--drag', '0px'); return; }
        const done = () => { revAt = ((revAt + d) % n + n) % n; adminList(); };
        if (calm) { done(); return; }
        track.classList.add('rv-slide'); track.style.setProperty('--drag', (-d * step()) + 'px');
        let fin = false; const once = () => { if (fin) return; fin = true; done(); };
        track.addEventListener('transitionend', e => { if (e.target === track) once(); }); setTimeout(once, 600);
      }
      let drag = null, dragged = false, wheelLast = 0, armed = true;
      view.addEventListener('pointerdown', e => { if (e.button === 0 && !e.target.closest('button')) drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, v: 0, lx: e.clientX, lt: performance.now() }; });
      view.addEventListener('pointermove', e => {
        if (!drag) return; const dx = e.clientX - drag.x;
        if (!drag.moved) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return; drag.moved = true; view.setPointerCapture(drag.id); view.classList.add('rv-dragging'); track.classList.remove('rv-slide'); }
        const now = performance.now(); drag.v = (e.clientX - drag.lx) / Math.max(now - drag.lt, 1); drag.lx = e.clientX; drag.lt = now;
        const lim = (RING - 1) * step(); track.style.setProperty('--drag', Math.max(-lim, Math.min(lim, dx)) + 'px');
      });
      const end = () => {
        const d = drag; drag = null; if (!d || !d.moved) return;
        dragged = true; setTimeout(() => { dragged = false; }, 0); view.classList.remove('rv-dragging');
        const v = performance.now() - d.lt > 90 ? 0 : d.v;
        slide(-Math.round((parseFloat(track.style.getPropertyValue('--drag')) || 0) / step() + Math.max(-1, Math.min(1, v * 0.35))));
      };
      view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
      view.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
      view.addEventListener('wheel', e => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault();
        const now = performance.now(); if (now - wheelLast > 220) armed = true; wheelLast = now;
        if (armed && Math.abs(e.deltaX) > 6) { armed = false; slide(Math.sign(e.deltaX)); }
      }, { passive: false });
      view.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && !e.target.closest('button')) { e.preventDefault(); slide(d); } });
      const arrow = (d, label, path) => el('button', { class: 'rv-arrow', type: 'button', 'aria-label': label, onclick: () => slide(d) },
        (() => { const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); p.setAttribute('d', path); svg.append(p); return svg; })());
      return el('div', { class: 'rv-wrap' }, view, el('div', { class: 'rv-dock' }, arrow(-1, 'Previous review', 'M15 5l-7 7 7 7'), el('span', { class: 'rv-count', text: (revAt + 1) + ' / ' + n }), arrow(1, 'Next review', 'M9 5l7 7-7 7')));
    }
    const adminList = () => {
      const box = document.getElementById('dashRevs'); if (!box) return;
      const on = !!(DATA && DATA.admin); box.hidden = !on; if (!on) return;
      const list = DATA.reviews, hid = list.filter(r => r.hidden).length, host = box.querySelector('.dash-revs-list');
      put(host, !list.length ? el('div', { class: 'rv-none' }, starsView(null), el('b', { text: 'No reviews yet' }), el('span', { text: 'They show here as soon as someone leaves one.' })) : list.length < 3 ? el('div', { class: 'rv-plain' }, list.map(revCard)) : carousel(list));
      box.querySelector('.dash-revs-n').textContent = list.length + ' ' + (list.length === 1 ? 'review' : 'reviews') + (hid ? ' · ' + hid + ' hidden' : '');
    };
    const draw = () => {
      adminList();
      const s = DATA && DATA.stats && DATA.stats.all;
      const list = DATA ? DATA.reviews : [];
      const max = s ? Math.max(1, ...s.dist) : 1;
      const done = reviewed();
      // In the hub's slot, four reviews or more drift by on their own. A second, hidden copy (not .fb-rev)
      // follows the first so the loop has no seam. Fewer reviews, or reduced motion, sit still.
      // Only 12 drift, those with a comment first, the most recent before; with more, "Show all" turns the row into the still list.
      const drift = !!slot && !still && !all && list.length >= 4;
      const moving = drift ? [...list].sort((a, b) => !!b.text - !!a.text || b.t - a.t).slice(0, 12) : [];
      const rows = el('div', { class: 'fb-list' + (drift ? ' fb-drift' : ''), tabindex: '-1', style: drift ? `--fb-dur:${Math.max(26, moving.length * 6.5)}s` : null },
        (drift ? moving : list.slice(0, shown)).map(r => card(r, 'fb-rev')), drift ? moving.map(r => card(r, 'fb-rev-copy')) : null);
      put(sec,
        el('div', { class: 'fb-row' }, el('h2', { id: 'fbTitle', text: 'What students say' }), done ? el('span', { class: 'fb-small', text: 'Thanks for your review ✓' }) : el('button', { class: 'fb-btn main' + (slot ? ' pill lg' : ''), type: 'button', text: 'Leave a review', onclick: dialog })),
        !DATA ? el('p', { class: 'fb-empty', text: 'Loading reviews…' }) : DATA.error ? el('p', { class: 'fb-empty', text: 'Reviews are unavailable right now. Try again later.' }) : null,
        DATA && !DATA.error ? el('div', { class: 'fb-sum' },
          el('div', { class: 'fb-avg' }, el('b', { text: s && s.n ? num(s.avg) : '–' }), starsView(s && s.n ? s.avg : null), el('span', { text: s && s.n ? `${s.n} review${s.n > 1 ? 's' : ''}` : 'No reviews yet' })),
          el('div', { class: 'fb-bars' }, [5, 4, 3, 2, 1].map(k => { const n = s ? s.dist[k - 1] : 0; return el('div', { class: 'fb-bar' }, el('span', { text: `${k} ★` }), el('div', { class: 'fb-track' }, el('i', { style: `width:${n / max * 100}%` })), el('span', { text: String(n) })); }))) : null,
        DATA && !DATA.error && !list.length ? el('p', { class: 'fb-empty', text: 'No reviews yet. Be the first!' }) : null,
        slot ? el('div', { class: 'fb-lane' + (drift ? ' fb-drifting' : '') }, rows) : rows,
        drift && list.length > moving.length ? el('div', null, el('button', { class: 'fb-btn pill lg', type: 'button', text: `Show all ${list.length} reviews`, onclick: () => { all = true; draw(); keepFocus(); } })) : null,
        !drift && list.length > shown ? el('div', null, el('button', { class: 'fb-btn fb-more' + (slot ? ' pill lg' : ''), type: 'button', text: 'Show more reviews', onclick: () => { shown += 12; draw(); keepFocus(); } })) : null,
        DATA && list.some(r => r.named) ? el('p', { class: 'fb-small', text: 'Log in to see the names of the reviewers.' }) : null,
        el('p', { class: 'fb-small', text: 'Reviews are posted by visitors and shown as they were written. They are only hidden or removed if they are spam or insults.' }));
    };
    // the section is redrawn: keyboard focus goes on to "Show more" (or the list itself) instead of falling back to the page
    const keepFocus = () => { const more = sec.querySelector('.fb-more'); (more || sec.querySelector('.fb-list')).focus({ preventScroll: true }); };
    subs.push(draw); draw();
    if (!slot && location.hash === '#reviews') { let once = false; subs.push(() => { if (!once) { once = true; sec.scrollIntoView({ block: 'start' }); } }); }
  }

  /* ---------- the card that asks, on the course pages, only after something went well ---------- */
  // Three moments, no other: an exam or exercise passed at 70 % or more; a cheat sheet downloaded after at least 2 minutes on the site; a chapter finished
  // (its last section ticked) from the second visit on. At most once in 14 days, never again after a review, and never over something else that is open.
  // "Not now" (the card's ×) adds one to the owner's count (acct/stats.mjs): `first` once per device, so people and clicks are told apart
  const declined = () => {
    const s = load(), first = !s.no; s.no = true; save(s);
    fetch('/api/presence?notnow=' + (first ? 'first' : 'again'), { method: 'POST', keepalive: true }).catch(() => {});
  };
  // visits: a new one starts after 30 minutes away. fb-v1 keeps their number, the start of this one and when the site was last on screen
  const visit = (() => {
    const s = load(), now = Date.now();
    if (!s.seen || now - s.seen > 18e5) {
      if (s.visits == null) { let old = false; try { const d = new Date(), t = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); old = Object.keys(JSON.parse(localStorage.getItem('rh-history-v1')).time).some(k => k !== t); } catch (e) {} s.visits = old ? 1 : 0; }   // someone who already came on another day
      s.visits++; s.since = now;
    }
    const seen = () => { const v = load(); v.seen = Date.now(); save(v); };
    s.seen = now; save(s); addEventListener('pagehide', seen); document.addEventListener('visibilitychange', seen);
    return { n: s.visits, since: s.since };
  })();
  const rested = () => !reviewed() && !(Date.now() - Number(get(SHUT) || 0) < PEACE);
  const calm = () => document.visibilityState === 'visible' && !document.querySelector('.fb-ask, .fb-ov, .push-ask, .rh-pn-ov, .exam-timer, .rh-timer, .mq-foot, .ask-panel:not([hidden]), .dk-pop:not([hidden])')
    && ((document.querySelector('.cc') || { dataset: { view: 'dot' } }).dataset.view === 'dot');
  let due = 0;
  function ask() {
    if (due || !rested()) return;
    let tries = 0;
    const go = () => { due = 0; if (!rested()) return; if (calm()) return card(); if (++tries < 30) due = setTimeout(go, 3000); };   // the moment has passed after a minute and a half
    due = setTimeout(go, 1500);   // the result, or the tick, is seen first
  }
  function card() {
    set(SHUT, Date.now());   // it showed: that counts, even if the page is left without an answer
    const close = () => { box.remove(); };
    const no = () => { set(SHUT, Date.now()); declined(); close(); };
    const body = el('div', {}, rateForm(() => { put(box, thanks()); setTimeout(close, 1800); }));
    const box = el('div', { class: 'fb-ask lg', role: 'region', 'aria-label': 'Leave a review' },
      el('div', { class: 'fb-dlg-head' }, el('b', { text: TITLE }), el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Not now', text: '×', onclick: no })), body);
    box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); no(); } });
    document.body.append(box);   // focus stays where it was: the page goes on under it
  }
  function moments() {
    document.addEventListener('rh:finished', e => { const d = e.detail || {}; if (d.max >= 5 && d.score / d.max >= 0.7) ask(); });   // five points at least: one right answer out of one is no result
    document.addEventListener('rh:sheet', () => { if (Date.now() - visit.since >= 12e4) ask(); });
    document.addEventListener('rh:chapter', () => { if (visit.n >= 2) ask(); });
  }
  // a visitor logged in on another device: the account says it left a review (and an account that has none yet learns of this device's review)
  async function checkAccount() {
    if (!window.RH || !RH.auth || !RH.auth.user || !RH.auth.user()) return;
    if (await RH.auth.reviewed()) { set(SENT, '1'); document.querySelector('.fb-ask')?.remove(); subs.forEach(f => f()); }
    else if (reviewed() && RH.auth.markReviewed) RH.auth.markReviewed().catch(() => {});
  }

  /* ---------- the hub: the line over Review & Contact, and the link to share ---------- */
  const SHOW_COUNT = 5;
  function home() {
    const row = document.getElementById('homeRev'); if (!row) return;
    const draw = () => {
      const s = DATA && DATA.stats && DATA.stats.all, n = s ? s.n : 0;
      // one thin pill, one button: the review dialog, or the list once this visitor has left one. The number of reviews shows from five on
      const bits = [n ? el('span', { class: 'hr-n' }, el('span', { class: 'hr-s', 'aria-hidden': 'true', text: '★' }), el('b', { 'data-noi18n': '', text: num(s.avg) + '/5' })) : null,
        n >= SHOW_COUNT ? el('span', { text: `${n} reviews` }) : null, reviewed() ? null : el('span', { class: 'hr-go', text: 'Leave a review (10 s)' })].filter(Boolean);
      const dot = () => el('i', { 'aria-hidden': 'true', text: '·' });
      put(row, bits.length ? el('button', { type: 'button', onclick: () => (reviewed() ? document.getElementById('down').click() : dialog()) }, ...bits.flatMap((b, i) => (i ? [dot(), b] : [b]))) : null);
      row.hidden = !DATA || !row.children.length;
    };
    subs.push(draw);
    // revision-hub.fr/#review or /?review=1 opens the dialog straight away; the address is put back, so a reload does not open it again
    const link = () => {
      const q = new URLSearchParams(location.search), on = location.hash === '#review' || q.get('review') === '1'; if (!on) return;
      q.delete('review'); const rest = q.toString();
      history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + (location.hash === '#review' ? '' : location.hash)); dialog();
    };
    addEventListener('hashchange', () => setTimeout(link, 0)); link();
  }

  if (MODE === 'hub') { hub(); home(); } else moments();
  addEventListener('rh:auth', () => { fetchReviews(); checkAccount(); });   // logging in or out changes what the list shows
  fetchReviews();
  checkAccount();
})();
