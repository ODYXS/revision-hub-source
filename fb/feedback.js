(() => {
  /* Reviews (public, shown straight away) + anonymous price survey after quizzes. */
  const me = document.currentScript; if (!me || !/^https?:$/.test(location.protocol)) return;
  const MODE = me.dataset.mode || 'site', COURSE = me.dataset.course || 'all';
  const NAMES = { ccs: 'Composition & Communication Skills', sgc: 'Societal and Global Challenges', fa: 'Financial Accounting', all: 'the revision hub' };
  const SHORT = { ccs: 'CCS', sgc: 'SGC', fa: 'Accounting', all: 'Hub' };
  const FIN = { 'ccs-mock-mcq': 'Mock MCQ', 'ccs-practice-quiz': 'Practice quiz', 'sgc-practice-quiz': 'Practice quiz', 'sgc-mixed-test': 'Mixed test', 'fa-mcq': 'MCQ', 'fa-mini-case': 'Mini-case', 'fa-full-case': 'Full case' };
  const PRICES = [['€0', 'only if free'], ['€1–2', 'per month'], ['€3–5', 'per month'], ['€6–10', 'per month'], ['More than €10', 'per month']];
  const KEY = 'fb-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const track = (p, t) => { try { orig && orig(p, t); } catch (e) {} };
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } kids.flat().forEach(c => c != null && c !== false && e.append(c)); return e; };
  const put = (n, ...k) => n.replaceChildren(...k.flat().filter(x => x != null && x !== false));
  const starsView = v => el('span', { class: 'fb-stars', role: 'img', 'aria-label': v == null ? 'No rating yet' : `${v} out of 5 stars` }, '★★★★★', el('i', { style: `width:${v == null ? 0 : v / 5 * 100}%`, 'aria-hidden': 'true' }, '★★★★★'));
  const when = t => { const d = (Date.now() - t) / 864e5; return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 30 ? `${Math.floor(d)} days ago` : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

  /* ---------- data ---------- */
  let DATA = null; const subs = [];
  async function fetchReviews() {
    try { const r = await fetch('/api/reviews'); if (!r.ok) throw 0; DATA = await r.json(); } catch (e) { DATA = { error: true, reviews: [], stats: null }; }
    subs.forEach(f => f());
  }
  function addLocal(rev) {
    if (!DATA || DATA.error) DATA = { reviews: [], stats: null };
    DATA.reviews.unshift(rev);
    const mk = () => ({ n: 0, avg: null, dist: [0, 0, 0, 0, 0] }), s = DATA.stats || { all: mk(), ccs: mk(), sgc: mk(), fa: mk() };
    for (const k of ['all', rev.course]) { const x = s[k]; if (!x) continue; const sum = (x.avg || 0) * x.n + rev.stars; x.n++; x.dist[rev.stars - 1]++; x.avg = Math.round(10 * sum / x.n) / 10; }
    DATA.stats = s; subs.forEach(f => f());
  }

  /* ---------- review form ---------- */
  function reviewForm(course, onDone, compact) {
    let stars = 0;
    const LABELS = ['', 'Poor', 'Could be better', 'Good', 'Very good', 'Excellent'];
    const txt = el('span', { class: 'fb-star-txt', text: 'Tap a star' });
    const btns = [1, 2, 3, 4, 5].map(n => el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', 'aria-label': `${n} star${n > 1 ? 's' : ''}`, text: '★',
      onclick: () => setStars(n), onmouseenter: () => paint(n), onmouseleave: () => paint(stars) }));
    const paint = n => btns.forEach((b, i) => b.classList.toggle('on', i < n));
    function setStars(n) { stars = n; paint(n); btns.forEach((b, i) => b.setAttribute('aria-checked', String(i + 1 === n))); txt.textContent = LABELS[n]; send.disabled = false; err.textContent = ''; }
    const group = el('div', { class: 'fb-star-in', role: 'radiogroup', 'aria-label': 'Your rating' }, btns);
    group.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setStars(Math.min(5, stars + 1)); btns[stars - 1].focus(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setStars(Math.max(1, stars - 1)); btns[stars - 1].focus(); } });
    const ta = el('textarea', { maxlength: '400', placeholder: 'What do you like? What could be better?', dir: 'auto' });
    const count = el('span', { class: 'fb-count', text: '0 / 400' }); ta.addEventListener('input', () => { count.textContent = `${ta.value.length} / 400`; });
    const nm = el('input', { type: 'text', maxlength: '30', placeholder: 'e.g. Léa (or leave empty)', autocomplete: 'given-name' });
    const sel = course === 'all' && MODE === 'hub' ? el('select', null, ['all', 'ccs', 'sgc', 'fa'].map(k => el('option', { value: k, text: k === 'all' ? 'The whole hub' : NAMES[k] }))) : null;
    const hp = el('input', { type: 'text', name: 'website', class: 'fb-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    const err = el('p', { class: 'fb-err', role: 'alert' });
    const send = el('button', { class: 'fb-btn main', type: 'submit', text: 'Post review', disabled: true });
    const form = el('form', { class: 'fb-form' },
      el('div', { class: 'fb-lab' }, el('span', { text: 'Your rating' }), el('div', { class: 'fb-row' }, group, txt)),
      sel ? el('label', { class: 'fb-lab' }, el('span', { text: 'Which site?' }), sel) : null,
      el('label', { class: 'fb-lab' }, el('span', { text: 'Comment (optional)' }), ta), count,
      el('label', { class: 'fb-lab' }, el('span', { text: 'First name (optional, shown publicly)' }), nm), hp,
      el('p', { class: 'fb-small', text: 'Your review is shown publicly on the site straight away. Don\'t include personal information. Reviews are only removed if they are spam or insults.' }),
      err, el('div', { class: 'fb-row' }, compact ? compact : null, el('span', { class: 'grow' }), send));
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (!stars) return;
      send.disabled = true; send.textContent = 'Posting…'; err.textContent = '';
      const c = sel ? sel.value : course;
      try {
        const r = await fetch('/api/reviews', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ stars, text: ta.value, name: nm.value, course: c, website: hp.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 429 ? 'Too many requests. Wait a minute and try again.' : d.message || 'Could not post your review. Try again.');
        const s = load(); s.reviewed = s.reviewed || {}; s.reviewed[c] = true; save(s);
        if (d.review) addLocal(d.review);
        track('review-posted', 'Review posted'); onDone(d.review);
      } catch (x) { err.textContent = x.message && !/fetch/i.test(x.message) ? x.message : 'No connection. Try again.'; send.disabled = false; send.textContent = 'Post review'; }
    });
    setTimeout(() => btns[0].focus(), 30);
    return form;
  }

  /* ---------- dialog ---------- */
  function dialog(course) {
    const back = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc, true); removeEventListener('hashchange', close); back && back.focus && back.focus(); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const body = el('div');
    const ov = el('div', { class: 'fb-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Leave a review' },
      el('div', { class: 'fb-dlg' }, el('div', { class: 'fb-dlg-head' }, el('b', { text: `Rate ${NAMES[course]}` }), el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => close() })), body));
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
      const s = DATA && DATA.stats && DATA.stats[COURSE], done = (load().reviewed || {})[COURSE];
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
    let filter = 'all', shown = 12, all = false;   // all: every review in a still list instead of the drifting row
    const sec = el('section', { class: 'fb-hub', id: 'reviews', 'aria-labelledby': 'fbTitle' });
    if (slot) slot.append(sec); else if (anchor.classList.contains('notes')) anchor.parentNode.insertBefore(sec, anchor); else anchor.append(sec);
    const card = (r, cls) => el('article', { class: cls, 'aria-hidden': cls === 'fb-rev-copy' ? 'true' : null },
      el('div', { class: 'fb-rev-top' }, starsView(r.stars), el('b', { text: r.name || 'Anonymous' }), el('span', { class: 'fb-tag', text: SHORT[r.course] || 'Hub' }), el('span', { text: when(r.t) })),
      r.text ? el('p', { text: r.text, dir: 'auto' }) : null);
    const draw = () => {
      const st = DATA && DATA.stats, s = st && st[filter];
      const list = DATA ? DATA.reviews.filter(r => filter === 'all' || r.course === filter) : [];
      const max = s ? Math.max(1, ...s.dist) : 1;
      const done = (load().reviewed || {}).all;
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
        el('div', { class: 'fb-chips' }, [['all', 'All'], ['ccs', 'CCS'], ['sgc', 'SGC'], ['fa', 'Accounting']].map(([k, l]) => el('button', { class: 'fb-chip', type: 'button', 'aria-pressed': String(filter === k), text: l + (st && st[k] ? ` (${st[k].n})` : ''), onclick: () => { filter = k; shown = 12; draw(); } }))),
        DATA && !DATA.error && !list.length ? el('p', { class: 'fb-empty', text: filter === 'all' ? 'No reviews yet. Be the first!' : 'No reviews for this site yet.' }) : null,
        slot ? el('div', { class: 'fb-lane' + (drift ? ' fb-drifting' : '') }, rows) : rows,
        drift && list.length > moving.length ? el('div', null, el('button', { class: 'fb-btn pill lg', type: 'button', text: `Show all ${list.length} reviews`, onclick: () => { all = true; draw(); keepFocus(); } })) : null,
        !drift && list.length > shown ? el('div', null, el('button', { class: 'fb-btn' + (slot ? ' pill lg' : ''), type: 'button', text: 'Show more reviews', onclick: () => { shown += 12; draw(); keepFocus(); } })) : null,
        el('p', { class: 'fb-small', text: 'Reviews are posted by visitors and shown as they were written. They are only removed if they are spam or insults.' }));
    };
    // the section is redrawn: keyboard focus goes on to "Show more" (or the list itself) instead of falling back to the page
    const keepFocus = () => { const more = [...sec.querySelectorAll('button')].find(b => b.textContent === 'Show more reviews'); (more || sec.querySelector('.fb-list')).focus({ preventScroll: true }); };
    subs.push(draw); draw();
    if (!slot && location.hash === '#reviews') { let once = false; subs.push(() => { if (!once) { once = true; sec.scrollIntoView({ block: 'start' }); } }); }
  }

  /* ---------- price survey after a finished quiz ---------- */
  let cardOpen = false;
  function onFinish(test) {
    const s = load(); if (s.survey === 'done' || cardOpen) return;
    s.finished = (s.finished || 0) + 1; save(s);
    if (s.snooze && s.finished < s.snooze) return;
    setTimeout(() => showCard(test), 900);
  }
  function showCard(test) {
    if (cardOpen || load().survey === 'done') return; cardOpen = true;
    const card = el('section', { class: 'fb-card', role: 'dialog', 'aria-label': 'Quick question' });
    const close = () => { card.remove(); cardOpen = false; document.removeEventListener('keydown', esc, true); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); later(); } };
    const later = () => { const s = load(); if (s.survey !== 'done') { s.snooze = (s.finished || 0) + 3; save(s); } close(); };
    let price = null;
    const opts = PRICES.map(([p, sub]) => el('button', { class: 'fb-opt', type: 'button', 'aria-pressed': 'false', onclick: e => { price = p; opts.forEach(o => o.setAttribute('aria-pressed', String(o === e.currentTarget))); send.disabled = false; } }, p, el('small', { text: sub })));
    const why = el('textarea', { maxlength: '300', placeholder: 'What would make it worth paying for? (optional)', dir: 'auto' });
    const err = el('p', { class: 'fb-err', role: 'alert' });
    const send = el('button', { class: 'fb-btn main', type: 'button', text: 'Send', disabled: true });
    send.addEventListener('click', async () => {
      send.disabled = true; send.textContent = 'Sending…'; err.textContent = '';
      const score = (document.querySelector('#app .score, #app .res-score, #app .fx-sbig b') || {}).textContent || '';
      const body = new URLSearchParams({ 'form-name': 'willingness-to-pay', price, why: why.value.slice(0, 300), course: SHORT[COURSE], test, score: score.trim().slice(0, 30), page: location.pathname + location.hash, 'bot-field': '' });
      try {
        const r = await fetch('/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: body.toString() });
        if (!r.ok) throw 0;
        const s = load(); s.survey = 'done'; save(s); track('survey-answered', 'Survey answered');
        step2();
      } catch (e) { err.textContent = 'Could not send. Check your connection and try again.'; send.disabled = false; send.textContent = 'Send'; }
    });
    function step2() {
      if ((load().reviewed || {})[COURSE]) { put(card, el('p', { class: 'fb-ok', text: 'Thank you for answering!' })); setTimeout(close, 2000); return; }
      put(card, el('span', { class: 'fb-kick', text: 'Thank you!' }), el('h3', { text: `Would you also rate ${NAMES[COURSE]}?` }),
        reviewForm(COURSE, () => { put(card, el('p', { class: 'fb-ok', text: 'Thank you! Your review is now on the site.' })); setTimeout(close, 1800); },
          el('button', { class: 'fb-btn link', type: 'button', text: 'No thanks', onclick: close })));
    }
    card.append(el('span', { class: 'fb-kick', text: 'Quick question · anonymous' }), el('h3', { text: 'How much would you pay per month for a revision site like this?' }),
      el('div', { class: 'fb-opts', role: 'group', 'aria-label': 'Price per month' }, opts), why, err,
      el('div', { class: 'fb-row' }, el('button', { class: 'fb-btn link', type: 'button', text: 'Not now', onclick: later }), el('span', { class: 'grow' }), send));
    document.addEventListener('keydown', esc, true);
    document.body.append(card);
  }

  /* hook the quiz-finish events the sites already send */
  const orig = window.trackEvent;
  window.trackEvent = function (p, t) { try { if (MODE === 'site' && FIN[p]) onFinish(FIN[p]); } catch (e) {} if (orig) return orig.apply(this, arguments); };

  if (MODE === 'hub') hub(); else strip();
  fetchReviews();
})();
