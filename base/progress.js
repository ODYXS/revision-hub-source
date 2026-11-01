/* ================= Accounts and progress (every page) =================
   RH.auth: accounts through Netlify Identity, talking to its API at /.netlify/identity directly (no library): register
   (Netlify e-mails a confirmation link), log in, keep the session fresh, reset a forgotten password, log out. The session's
   tokens are kept in localStorage 'rh-auth-v1'.
   RH.progress: what the account dashboard shows. Every MCQ, exam and case finished is recorded (RH.progress.record), and the
   time on the site is counted while a page is visible and in use. Both stay on this device in 'rh-history-v1' (logged in
   or not); when the student is logged in they are also merged into the account (/api/progress, Netlify Blobs), so the
   dashboard adds up every device. */
(() => {
  const ID = '/.netlify/identity', AUTH = 'rh-auth-v1', HIST = 'rh-history-v1';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const drop = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  /* ---------- auth ---------- */
  class AuthError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
  // GoTrue's messages become codes the page says in its own words
  const codeOf = (status, b) => {
    const m = String(b.error_description || b.msg || b.message || b.error || '').toLowerCase();
    if (m.includes('not confirmed')) return 'unconfirmed';
    if (m.includes('already') && (m.includes('registered') || m.includes('exists'))) return 'exists';
    if (m.includes('password') && (m.includes('short') || m.includes('weak') || m.includes('length') || m.includes('characters'))) return 'weak';
    if (m.includes('invalid') || m.includes('no user')) return status === 401 || m.includes('token') ? 'expired' : 'wrong';
    if (m.includes('expired') || m.includes('not found')) return 'expired';
    if (status === 429) return 'busy';
    return 'error';
  };
  async function call(path, opts = {}) {
    let r; try { r = await fetch(ID + path, opts); } catch (e) { throw new AuthError('network', 'No connection.'); }
    // no login service here: a 404, or a host that answers with something other than JSON (Cloudflare has no /.netlify)
    const json = /json/.test(r.headers.get('content-type') || '');
    if ((r.status === 404 && /^\/(signup|token|recover|settings)/.test(path)) || (r.status !== 204 && !json)) throw new AuthError('off', 'Identity is not switched on.');
    const body = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) throw new AuthError(codeOf(r.status, body), body.error_description || body.msg || 'Error');
    return body;
  }
  const form = o => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() });
  const send = (method, o, tok) => ({ method, headers: Object.assign({ 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: o ? JSON.stringify(o) : undefined });
  const session = () => load(AUTH, null);
  const user = () => { const s = session(); return s && s.at ? { id: s.id, email: s.email, name: s.name } : null; };
  const changed = () => dispatchEvent(new CustomEvent('rh:auth', { detail: { user: user() } }));
  function store(t, u) {
    const was = session() || {};
    const s = { at: t.access_token, rt: t.refresh_token, exp: Date.now() + (t.expires_in || 3600) * 1000, id: u ? u.id : was.id, email: u ? u.email : was.email, name: u ? ((u.user_metadata || {}).full_name || '') : was.name };
    keep(AUTH, s); return s;
  }
  async function signIn(t) { const u = await call('/user', { headers: { authorization: 'Bearer ' + t.access_token } }); store(t, u); changed(); sync(true); return user(); }
  let refreshing = null;
  function token() {   // a fresh access token, or null when logged out
    const s = session(); if (!s || !s.at) return Promise.resolve(null);
    if (s.exp - Date.now() > 60000) return Promise.resolve(s.at);
    if (!refreshing) refreshing = call('/token', form({ grant_type: 'refresh_token', refresh_token: s.rt }))
      .then(t => store(t).at)
      .catch(e => { if (e.code !== 'network') { drop(AUTH); changed(); } return null; })
      .finally(() => { refreshing = null; });
    return refreshing;
  }
  const auth = {
    user, token, AuthError,
    // registering: Netlify e-mails a link to confirm the address (unless the site confirms by itself: then the student is in)
    async signup(name, email, password) {
      const u = await call('/signup', send('POST', { email, password, data: { full_name: name } }));
      if (u.confirmed_at) { await auth.login(email, password); return { confirm: false }; }
      return { confirm: true };
    },
    async login(email, password) { return signIn(await call('/token', form({ grant_type: 'password', username: email, password }))); },
    // the links in Netlify's e-mails: #confirmation_token=… (a new account), #recovery_token=… (a forgotten password)
    async verify(type, tok) { return signIn(await call('/verify', send('POST', { token: tok, type }))); },
    async recover(email) { await call('/recover', send('POST', { email })); },
    async setPassword(password) { const t = await token(); if (!t) throw new AuthError('expired', 'Logged out.'); await call('/user', send('PUT', { password }, t)); },
    async logout() { const s = session(); drop(AUTH); changed(); if (s && s.at) fetch(ID + '/logout', { method: 'POST', headers: { authorization: 'Bearer ' + s.at } }).catch(() => {}); },
  };

  /* ---------- progress: results and time ---------- */
  const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  const COURSE = { index: 'hub', accounting: 'fa', word: 'word', excel: 'excel', ccs: 'ccs', sgc: 'sgc', macro: 'macro' }[PAGE] || 'hub';
  const hist = () => { const h = load(HIST, null) || {}; h.dev = h.dev || rid(); h.att = h.att || []; h.time = h.time || {}; return h; };
  const day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // one finished MCQ, exam or case: { course, mode, score, max, level?, dur? (ms) }
  function record(o) {
    if (!o || !o.course || !o.mode || !(o.max > 0) || !isFinite(o.score)) return;
    const h = hist();
    h.att.push(Object.assign({ id: rid(), c: o.course, m: o.mode, s: Math.round(o.score * 10) / 10, x: o.max, t: Date.now() }, o.level ? { lv: String(o.level).slice(0, 20) } : null, o.dur ? { d: Math.round(o.dur / 1000) } : null));
    h.att = h.att.slice(-1000); keep(HIST, h); sync(true);
  }
  // time on the site: counted in steps of at most 30 s while the page is visible and was used in the last 2 minutes
  let used = Date.now(), tick = Date.now();
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => { used = Date.now(); }, { passive: true, capture: true }));
  function count(leaving) {
    const now = Date.now(), dt = Math.min(now - tick, 30000); tick = now;
    if ((!leaving && document.visibilityState !== 'visible') || now - used > 120000 || dt < 1000) return;
    const h = hist(), d = h.time[day()] || (h.time[day()] = {});
    d[COURSE] = (d[COURSE] || 0) + Math.round(dt / 1000);
    for (const k of Object.keys(h.time)) if (Date.now() - new Date(k).getTime() > 400 * 864e5) delete h.time[k];
    keep(HIST, h);
  }
  setInterval(count, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { count(true); sync(true, true); } else tick = Date.now(); });

  /* ---------- the account's copy: /api/progress merges this device's history into it ---------- */
  let lastSync = 0, pending = null;
  function sync(now, leaving) {
    if (!user() || (!now && Date.now() - lastSync < 60000)) return Promise.resolve(null);
    if (pending && !leaving) return pending;
    lastSync = Date.now();
    pending = (async () => {
      const t = await token(); if (!t) return null;
      const h = hist(), recent = Object.fromEntries(Object.entries(h.time).filter(([k]) => !leaving || Date.now() - new Date(k).getTime() < 60 * 864e5));
      try {
        const r = await fetch('/api/progress', { method: 'POST', keepalive: !!leaving, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t },
          body: JSON.stringify({ dev: h.dev, time: recent, att: leaving ? h.att.slice(-200) : h.att }) });
        return r.ok ? await r.json() : null;
      } catch (e) { return null; }
    })().finally(() => { pending = null; });
    return pending;
  }
  setInterval(() => sync(), 5 * 60000);
  // what the dashboard draws: { att: [...], time: { 'YYYY-MM-DD': { course: seconds } } }, this device's or the account's
  const local = () => { count(); const h = hist(); return { att: h.att.slice(), time: h.time }; };
  async function view() { count(); const v = user() ? await sync(true) : null; return v && v.att ? Object.assign(v, { synced: true }) : local(); }
  async function forget() {   // deletes the account's copy and this device's history
    const t = await token(); drop(HIST);
    if (t) { const r = await fetch('/api/progress', { method: 'DELETE', headers: { authorization: 'Bearer ' + t } }).catch(() => null); return !!(r && r.ok); }
    return true;
  }
  Object.assign(window.RH, { auth, progress: { record, sync, view, local, forget, course: COURSE } });
})();
