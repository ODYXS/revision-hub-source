(() => {
  /* Reviews: public, shown straight away. */
  const me = document.currentScript; if (!me || !/^https?:$/.test(location.protocol)) return;
  const MODE = me.dataset.mode || 'site', COURSE = me.dataset.course || 'all';
  const NAMES = { fa: 'Financial Accounting', all: 'the revision hub' };
  const SHORT = { ccs: 'CCS', sgc: 'SGC', fa: 'Accounting', all: 'Hub' };
  const KEY = 'fb-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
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

  /* ---------- review form ---------- */
  function reviewForm(course, onDone, compact, dry, lean) {   // dry: the preview page, nothing is posted or saved; lean: the short card (no labels, count or long notes)
    let stars = 0;
    const LABELS = ['', 'Poor', 'Could be better', 'Good', 'Very good', 'Excellent'];
    const txt = el('span', { class: 'fb-star-txt', text: lean ? '' : 'Tap a star' });
    const btns = [1, 2, 3, 4, 5].map(n => el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', 'aria-label': `${n} star${n > 1 ? 's' : ''}`, text: '★',
      onclick: () => setStars(n), onmouseenter: () => paint(n), onmouseleave: () => paint(stars) }));
    const paint = n => btns.forEach((b, i) => b.classList.toggle('on', i < n));
    function setStars(n) { stars = n; paint(n); btns.forEach((b, i) => b.setAttribute('aria-checked', String(i + 1 === n))); txt.textContent = LABELS[n]; send.disabled = false; err.textContent = '';
      btns.forEach((b, i) => { b.classList.remove('pop'); if (i < n) { b.style.setProperty('--i', i); void b.offsetWidth; b.classList.add('pop'); } });   // the lift wave (feedback.css), on a change only
    }
    const group = el('div', { class: 'fb-star-in', role: 'radiogroup', 'aria-label': 'Your rating' }, btns);
    group.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setStars(Math.min(5, stars + 1)); btns[stars - 1].focus(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setStars(Math.max(1, stars - 1)); btns[stars - 1].focus(); } });
    const ta = el('textarea', { maxlength: '400', placeholder: 'What do you like? What could be better?', dir: 'auto', 'aria-label': lean ? 'Comment (optional)' : null });
    const count = el('span', { class: 'fb-count', text: '0 / 400' }); ta.addEventListener('input', () => { count.textContent = `${ta.value.length} / 400`; });
    const who = el('p', { class: 'fb-small', text: 'Posting without an account: your review shows without a name. Log in to post with your name and a checkmark.' });
    tok().then(t => { if (t) who.textContent = 'Posted with your account name and a checkmark.'; });
    const sel = null;   // no site choice: a review is for the whole hub ('all'), from the hub and from every course page
    const hp = el('input', { type: 'text', name: 'website', class: 'fb-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    const err = el('p', { class: 'fb-err', role: 'alert' });
    const send = el('button', { class: 'fb-btn main', type: 'submit', text: 'Post review', disabled: true });
    const form = el('form', { class: 'fb-form' },
      el('div', { class: 'fb-lab' }, lean ? null : el('span', { text: 'Your rating' }), el('div', { class: 'fb-row' }, group, txt)),
      sel ? el('label', { class: 'fb-lab' }, el('span', { text: 'Which site?' }), sel) : null,
      el('label', { class: 'fb-lab' }, lean ? null : el('span', { text: 'Comment (optional)' }), ta), lean ? null : count,
      lean ? null : who, hp,
      lean ? null : el('p', { class: 'fb-small', text: 'Your review is shown on the site straight away; an account name only to logged-in visitors. Don\'t include personal information. Reviews are only hidden or removed if they are spam or insults.' }),
      err, el('div', { class: 'fb-row' }, compact ? compact : null, el('span', { class: 'grow' }), send));
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (!stars) return;
      send.disabled = true; send.textContent = 'Posting…'; err.textContent = '';
      if (dry) { setTimeout(() => onDone(null), 400); return; }
      const c = sel ? sel.value : course;
      try {
        const tk = await tok(), r = await fetch('/api/reviews', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, tk ? { authorization: 'Bearer ' + tk } : {}), body: JSON.stringify({ stars, text: ta.value, course: c, website: hp.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error === 'daily' ? (d.message || 'Too many reviews today. Try again tomorrow.') : r.status === 429 ? 'Too many requests. Wait a minute and try again.' : d.message || 'Could not post your review. Try again.');
        const s = load(); s.reviewed = s.reviewed || {}; s.reviewed[c] = true; save(s);
        if (tk && window.RH && RH.auth && RH.auth.markReviewed) RH.auth.markReviewed().catch(() => {});   // the account remembers it, for its other devices
        if (d.review) addLocal(d.review);
        track('review-posted', 'Review posted'); onDone(d.review);
      } catch (x) { err.textContent = x.message && !/fetch/i.test(x.message) ? x.message : 'No connection. Try again.'; send.disabled = false; send.textContent = 'Post review'; }
    });
    setTimeout(() => btns[0].focus(), 30);
    return form;
  }

  /* ---------- dialog ---------- */
  function dialog(course, name) {
    const back = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc, true); removeEventListener('hashchange', close); back && back.focus && back.focus(); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const body = el('div');
    const ov = el('div', { class: 'fb-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Leave a review' },
      el('div', { class: 'fb-dlg fb-inline' }, el('div', { class: 'fb-dlg-head' }, el('b', { text: `Rate ${name || NAMES[course]}` }), el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => close() })), body));
    body.append(reviewForm(course, () => { put(body, el('p', { class: 'fb-ok', text: 'Thank you! Your review is now on the site.' })); setTimeout(close, 1600); }));
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    document.addEventListener('keydown', esc, true);
    addEventListener('hashchange', close);   // the browser's Back (out of the hub's reviews view, to another course tab) closes it too
    document.body.append(ov);
  }

  /* ---------- footer strip (course pages) ---------- */
  function strip() {
    const host = document.querySelector('.site-foot .foot-who'); if (!host) return;
    const box = el('div', { class: 'fb-strip', 'aria-live': 'polite' }, el('span', { text: 'Reviews: loading…' }));
    host.append(box);
    const draw = () => {
      const s = DATA && DATA.stats && DATA.stats[COURSE], done = (load().reviewed || {})[COURSE] || reviewedAny(load());
      const btn = done ? el('span', { text: 'Thanks for your review ✓' }) : el('button', { class: 'fb-btn', type: 'button', text: 'Leave a review', onclick: () => dialog(COURSE) });
      put(box, ...(s && s.n ? [starsView(s.avg), el('b', { text: s.avg.toFixed(1) }), el('span', { text: `· ${s.n} review${s.n > 1 ? 's' : ''}` })] : [el('span', { text: DATA && DATA.error ? 'Reviews unavailable right now' : 'No reviews yet' })]),
        btn, el('a', { href: './#reviews', text: 'See all reviews' }));
    };
    subs.push(draw); draw();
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
    const card = (r, cls) => el('article', { class: cls + (r.hidden ? ' is-hidden' : ''), 'aria-hidden': cls === 'fb-rev-copy' ? 'true' : null },
      el('div', { class: 'fb-rev-top' }, starsView(r.stars), el('b', { text: r.name || 'Anonymous' }), tick(r), el('span', { class: 'fb-tag', text: SHORT[r.course] || 'Hub' }), r.hidden ? el('span', { class: 'fb-tag fb-hid', text: 'Hidden' }) : null, el('span', { text: when(r.t) })),
      r.text ? el('p', { text: r.text, dir: 'auto' }) : null,
      null);
    // the admin's section on the dashboard (#dashRevs): every review in an endless carousel, the open one always in the middle
    // (the same movement as the Macroeconomics chapters: arrows, drag or swipe, a sideways scroll, the arrow keys). Three in
    // view, one on phones with its neighbours peeking in. A ring of 2R + 1 cards is drawn around the open one and drawn again
    // after each slide; fewer than three reviews sit in a plain list.
    const RING = 3; let revAt = 0;
    const revCard = r => el('article', { class: 'dash-rev' + (r.hidden ? ' is-hidden' : '') },
      el('div', { class: 'fb-rev-top' }, starsView(r.stars), el('b', { text: r.name || 'Anonymous' }), tick(r), el('span', { class: 'fb-tag', text: SHORT[r.course] || 'Hub' }), r.hidden ? el('span', { class: 'fb-tag fb-hid', text: 'Hidden' }) : null, el('span', { text: when(r.t) })),
      r.text ? el('p', { text: r.text, dir: 'auto' }) : null, adminBar(r));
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
      put(host, !list.length ? el('p', { class: 'dash-sub', text: 'No reviews yet.' }) : list.length < 3 ? el('div', { class: 'rv-plain' }, list.map(revCard)) : carousel(list));
      box.querySelector('.dash-revs-n').textContent = list.length + ' ' + (list.length === 1 ? 'review' : 'reviews') + (hid ? ' · ' + hid + ' hidden' : '');
    };
    const draw = () => {
      adminList();
      const s = DATA && DATA.stats && DATA.stats.all;
      const list = DATA ? DATA.reviews : [];
      const max = s ? Math.max(1, ...s.dist) : 1;
      const done = reviewedAny(load());
      // In the hub's slot, four reviews or more drift by on their own. A second, hidden copy (not .fb-rev)
      // follows the first so the loop has no seam. Fewer reviews, or reduced motion, sit still.
      // Only the 12 most recent drift; with more, "Show all" turns the row into the still list.
      const drift = !!slot && !still && !all && list.length >= 4;
      const moving = drift ? [...list].sort((a, b) => b.t - a.t).slice(0, 12) : [];
      const rows = el('div', { class: 'fb-list' + (drift ? ' fb-drift' : ''), tabindex: '-1', style: drift ? `--fb-dur:${Math.max(26, moving.length * 6.5)}s` : null },
        (drift ? moving : list.slice(0, shown)).map(r => card(r, 'fb-rev')), drift ? moving.map(r => card(r, 'fb-rev-copy')) : null);
      put(sec,
        el('div', { class: 'fb-row' }, el('h2', { id: 'fbTitle', text: 'What students say' }), done ? el('span', { class: 'fb-small', text: 'Thanks for your review ✓' }) : el('button', { class: 'fb-btn main' + (slot ? ' pill lg' : ''), type: 'button', text: 'Leave a review', onclick: () => dialog('all') })),
        !DATA ? el('p', { class: 'fb-empty', text: 'Loading reviews…' }) : DATA.error ? el('p', { class: 'fb-empty', text: 'Reviews are unavailable right now. Try again later.' }) : null,
        DATA && !DATA.error ? el('div', { class: 'fb-sum' },
          el('div', { class: 'fb-avg' }, el('b', { text: s && s.n ? s.avg.toFixed(1) : '–' }), starsView(s && s.n ? s.avg : null), el('span', { text: s && s.n ? `${s.n} review${s.n > 1 ? 's' : ''}` : 'No reviews yet' })),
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

  /* ---------- asked once, after any finished exercise or exam: on this device only (the flag is kept in fb-v1) ---------- */
  // Reviews from the course pages are posted for the whole hub ('all'); the dialog names the course the student just finished.
  // "Not now" on any review prompt adds one to the owner's count (acct/stats.mjs): `first` once per device, so people and clicks are told apart
  const declined = () => {
    const s = load(), first = !s.no; s.no = true; save(s);
    fetch('/api/presence?notnow=' + (first ? 'first' : 'again'), { method: 'POST', keepalive: true }).catch(() => {});
  };
  const ASK_NAME = { fa: 'Financial Accounting', macro: 'Macroeconomics', pol: 'Political Science', word: 'Word', excel: 'Excel' };
  function askOnce() {
    document.addEventListener('rh:finished', e => {
      const d = e.detail || {};
      if (!['mcq', 'exam', 'case', 'quiz', 'test', 'explain'].includes(d.mode)) return;   // every kind of exercise and exam (the modes of RH.progress.record)
      if (gate.open) return;   // the exam's marking screen holds its own review box, and the result waits for it
      const s = load(); if (s.asked || reviewedAny(s)) return;   // asked once on this device, whatever the answer
      setTimeout(() => prompt(d.course), 1500);   // after the result has been drawn
    });
  }
  function prompt(course) {
    if (document.querySelector('.fb-ask')) return;
    const mark = () => { const s = load(); s.asked = true; s.nudge = dayKey(); save(s); };   // this also counts as today's ask
    const box = el('div', { class: 'fb-ask lg', role: 'region', 'aria-label': 'Leave a review' },
      el('div', { class: 'fb-row' },
        el('button', { class: 'fb-btn main', type: 'button', text: 'Leave a review', onclick: () => { mark(); box.remove(); dialog('all', ASK_NAME[course]); } }),
        el('p', { text: 'Enjoying the revision hub? Leave a review.' }),
        el('button', { class: 'fb-btn', type: 'button', text: 'Not now', onclick: () => { mark(); declined(); box.remove(); } })));
    document.body.append(box);
    box.querySelector('.fb-btn.main').focus({ preventScroll: true });
  }

  /* ---------- the review box under "Marking your exam" (RH.review) ---------- */
  // A card below the marking section, with the whole review form and a "Not now" button. The exam's result stays hidden (pending()) until the
  // visitor posts a review or clicks "Not now". Asked once per device, the same flags as the bar above (asked, reviewed.all). The card is built once,
  // so what was typed survives the page redrawing when the marking ends. preview (the ?preview=marking page): shown whatever was answered, nothing is posted or saved.
  const gate = { started: false, open: false, node: null, preview: false, onResolve: null };
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };   // the visitor's calendar day
  const reviewedAny = s => Object.values(s.reviewed || {}).some(Boolean);   // a review left from this device, whichever page it was for
  // A visitor logged in on another device: the account says it left a review (and an account that has none yet learns of this device's review)
  async function checkAccount() {
    if (!window.RH || !RH.auth || !RH.auth.user || !RH.auth.user()) return;
    const s = load();
    if (await RH.auth.reviewed()) {
      s.reviewed = s.reviewed || {}; s.reviewed.all = true; save(s);
      document.querySelector('.fb-ask')?.remove();
      if (gate.open && !gate.preview) { gate.open = false; gate.node = null; if (gate.onResolve) gate.onResolve(); }   // the marking screen stops waiting for it
    } else if (reviewedAny(s) && RH.auth.markReviewed) RH.auth.markReviewed().catch(() => {});
  }
  function inlineBox(course, opts) {
    opts = opts || {};
    if (!gate.started) { gate.started = true; const s = load(); gate.open = !!opts.preview || !(s.asked || reviewedAny(s)); gate.preview = !!opts.preview; gate.onResolve = opts.onResolve; }
    if (!gate.open) return null;
    if (gate.node) return gate.node;
    const dry = !!opts.preview;
    const done = () => { gate.open = false; gate.node = null; if (opts.onResolve) opts.onResolve(); };
    const notNow = el('button', { class: 'fb-btn', type: 'button', text: 'Not now', onclick: () => { if (!dry) { const s = load(); s.asked = true; save(s); declined(); } done(); } });
    const body = el('div');
    const hint = el('p', { class: 'fb-hint', text: 'Just want your answer? Click "Not now".' });
    body.append(reviewForm('all', () => { hint.remove(); put(body, el('p', { class: 'fb-ok', text: 'Thank you! Your review is now on the site.' })); setTimeout(done, 1200); }, notNow, dry, true));
    gate.node = el('section', { class: 'sheet stack fb-inline', 'aria-label': 'Leave a review' },
      el('h3', { text: 'Enjoying the revision hub? Leave a review.' }),
      body, hint);
    return gate.node;
  }
  /* ---------- a reminder at most once a calendar day, for someone who has not published a review ---------- */
  // Eligible: no review from this device and, logged in, none from the account (metadata rh_reviewed). The day it last showed is kept in fb-v1 (nudge) and,
  // logged in, in the account (rh_nudged), so a second device does not ask again the same day. Closing it (Not now, Escape) only ends today's: it comes back
  // tomorrow until a review is published. It waits until nothing else is asking or running (cookie choice made, no dialog, no quiz or exam on screen).
  // On the hub the card sits over the Review & Contact button, the button it asks about: centred on it with its bottom edge on the button's bottom edge, exactly as wide as the
  // button, so Updates and Cookies stay uncovered. It moves up or sideways only as far as needed to stay off the other controls (Enter course, the carousel,
  // Updates, Cookies, the top bars) while still covering part of the button. With no such spot it stays on the button. Elsewhere (the course pages) the CSS places it.
  function fit(box) {
    box.classList.remove('fit', 'span'); ['left', 'top', 'width', 'height'].forEach(p => box.style.removeProperty(p));
    const vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const down = document.getElementById('down'); if (!vis(down)) return;
    const others = ['enterBtn', 'notifyBubble', 'backMain'].map(i => document.getElementById(i)).concat([...document.querySelectorAll('.stage>.dock, .cc, .topdock, .hubbar')]).filter(vis);
    const d = down.getBoundingClientRect(), W = innerWidth, H = innerHeight, g = 16, M = 4;
    const w = d.width;   // exactly as wide as the button
    box.style.width = w + 'px';
    // PC: the carousel's dock sits right above the button, as wide and with the same edges: the card covers both, from the dock's top to the button's bottom
    const dock = document.querySelector('.stage>.dock'), k = vis(dock) && dock.getBoundingClientRect();
    if (W > 700 && k && Math.abs(k.left - d.left) < 2 && Math.abs(k.right - d.right) < 2 && k.bottom <= d.top && d.top - k.bottom <= 120) {   // not on a tall tablet, where the two are far apart
      box.classList.add('fit', 'span'); box.style.left = d.left + 'px'; box.style.top = k.top + 'px'; box.style.height = (d.bottom - k.top) + 'px'; return;
    }
    const h = box.getBoundingClientRect().height, rs = others.map(e => e.getBoundingClientRect());
    const hit = r => rs.some(o => r.left < o.right + M && r.right > o.left - M && r.top < o.bottom + M && r.bottom > o.top - M);
    const put = (x, bottom) => { box.classList.add('fit'); box.style.left = x + 'px'; box.style.top = Math.round(bottom - h) + 'px'; };
    const centre = d.left, bottom0 = Math.min(d.bottom, H - 8);
    for (const x of [centre, W - g - w, g]) {
      if (x + w < d.left + 24 || x > d.right - 24) continue;   // it must still cover the button
      for (let bottom = bottom0; bottom >= d.top + 8; bottom -= 4) if (!hit({ left: x, right: x + w, top: bottom - h, bottom })) return put(x, bottom);
    }
    put(centre, bottom0);
  }
  function nudge() {
    if (/[?&]preview/.test(location.search)) return;
    let tries = 0;
    const calm = () => !document.querySelector('.fb-ask, .fb-ov, .push-ask, .exam-timer, .rh-timer, .mq-foot') && !gate.open && document.visibilityState === 'visible'
      && (document.querySelector('.cc') || {}).dataset?.view === 'dot' && (MODE !== 'hub' || document.documentElement.dataset.view === 'hub');
    const later = () => { if (++tries < 40) setTimeout(attempt, 15000); };
    async function attempt() {
      if (!calm()) return later();
      const today = dayKey(); let s = load();
      if (reviewedAny(s) || s.nudge === today) return;
      if (window.RH && RH.auth && RH.auth.user && RH.auth.user()) {
        const a = await RH.auth.reviewState();
        s = load();
        if (a && a.reviewed) { s.reviewed = s.reviewed || {}; s.reviewed.all = true; save(s); return; }
        if (a && a.nudged === today) { s.nudge = today; save(s); return; }
        if (!calm() || s.nudge === today) return later();
      }
      s.nudge = today; save(s);
      if (window.RH && RH.auth && RH.auth.user && RH.auth.user() && RH.auth.markNudged) RH.auth.markNudged(today).catch(() => {});
      const close = () => { if (box.isConnected) box.remove(); };
      // not a modal: nothing is dimmed or blocked, focus stays where it was, and it only closes by its own buttons (or Escape while it holds focus)
      const box = el('div', { class: 'fb-ask fb-nudge lg', role: 'region', 'aria-label': "Haven't published a review yet?" },
        el('p', { text: "Haven't published a review yet?" }),
        el('div', { class: 'fb-row' },
          el('button', { class: 'fb-btn main', type: 'button', text: 'Leave a review', onclick: () => { close(); dialog('all'); } }),
          el('button', { class: 'fb-btn', type: 'button', text: 'Not now', onclick: () => { declined(); close(); } })));
      box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
      document.body.append(box);
      if (MODE === 'hub') {   // the hub lays its buttons out on resize, and moves them in: follow the button's real box
        const again = () => { if (box.isConnected) fit(box); else { ro.disconnect(); removeEventListener('resize', later); } };
        const later = () => { again(); setTimeout(again, 400); };
        const ro = new ResizeObserver(again), down = document.getElementById('down');
        fit(box); addEventListener('resize', later); if (down) ro.observe(down);
      }
    }
    setTimeout(attempt, 12000);
  }
  if (window.RH) window.RH.review = { box: inlineBox, pending: () => gate.open };

  if (MODE === 'hub') hub(); else strip();
  if (MODE !== 'hub') askOnce();
  addEventListener('rh:auth', () => { fetchReviews(); checkAccount(); });   // logging in or out changes what the list shows
  fetchReviews();
  checkAccount();
  nudge();
})();
