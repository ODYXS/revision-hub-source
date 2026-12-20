/* ================= Accounts and progress (every page) =================
   RH.auth: accounts through Supabase Auth, talking to its API (<project>/auth/v1) directly (no library): register
   (Supabase e-mails a link to confirm the address), log in, Continue with Google (Supabase's redirect flow with PKCE), keep
   the session fresh, reset a forgotten password, log out. The session's tokens are kept in localStorage 'rh-auth-v1'.
   RH.progress: what the account dashboard shows. Every MCQ, exam and case finished is recorded (RH.progress.record), and the
   time on the site is counted while a page is visible and in use. Both stay on this device in 'rh-history-v1' (logged in
   or not); when the student is logged in they are also merged into the account (/api/progress, D1), so the dashboard adds
   up every device. */
(() => {
  // the Supabase project: build_site.py writes SUPABASE_URL and SUPABASE_KEY (the publishable key, public by design) here.
  // On localhost the dev server answers at /auth/v1 (its stand-in, or its relay to the real project).
  const SUPABASE = { url: '', key: '' };
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = !/^https?:$/.test(location.protocol) ? '' : LOCAL ? location.origin + '/auth/v1' : SUPABASE.url && SUPABASE.url + '/auth/v1';
  const REST = API && API.replace(/\/auth\/v1$/, '/rest/v1');   // the project's database API: Delete my account
  const KEY = SUPABASE.key || 'sb_publishable_dev';
  const HOME = location.origin + '/';   // where the e-mails and Google bring people back: the hub, which opens Account
  const AUTH = 'rh-auth-v1', HIST = 'rh-history-v1', PKCE = 'rh-pkce-v1';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const drop = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  /* ---------- auth ---------- */
  class AuthError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
  // Supabase's error codes become codes the page says in its own words
  const CODES = {
    invalid_credentials: 'wrong', email_not_confirmed: 'unconfirmed', user_already_exists: 'exists', email_exists: 'exists',
    weak_password: 'weak', same_password: 'same', email_address_invalid: 'email',
    otp_expired: 'expired', bad_jwt: 'expired', session_not_found: 'expired', session_expired: 'expired', refresh_token_not_found: 'expired', refresh_token_already_used: 'expired',
    flow_state_not_found: 'google', flow_state_expired: 'google', bad_code_verifier: 'google', bad_oauth_callback: 'google', bad_oauth_state: 'google',
    over_email_send_rate_limit: 'busy', over_request_rate_limit: 'busy',
    signup_disabled: 'off', email_provider_disabled: 'off', provider_disabled: 'off', email_address_not_authorized: 'off' };
  const codeOf = (status, b) => {
    const known = CODES[b.error_code || (typeof b.code === 'string' ? b.code : '')];
    if (known) return known;
    if (status === 429) return 'busy';
    const m = String(b.msg || b.message || b.error_description || b.error || '').toLowerCase();
    if (m.includes('not confirmed')) return 'unconfirmed';
    if (m.includes('already') && (m.includes('registered') || m.includes('exists'))) return 'exists';
    if (m.includes('password') && (m.includes('short') || m.includes('weak') || m.includes('length') || m.includes('characters'))) return 'weak';
    if (m.includes('invalid') || m.includes('no user')) return status === 401 || m.includes('token') ? 'expired' : 'wrong';
    if (m.includes('expired') || m.includes('not found')) return 'expired';
    return 'error';
  };
  async function call(path, opts = {}) {
    if (!API) throw new AuthError('off', 'No login service here.');
    opts.headers = Object.assign({ apikey: KEY }, opts.headers);
    let r; try { r = await fetch(API + path, opts); } catch (e) { throw new AuthError('network', 'No connection.'); }
    // the service is down or paused: a 5xx, or an answer that is not JSON
    const json = /json/.test(r.headers.get('content-type') || '');
    if (r.status >= 500 || (r.status !== 204 && !json)) throw new AuthError('off', 'The login service is not available.');
    const body = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) throw new AuthError(codeOf(r.status, body), body.msg || body.message || body.error_description || 'Error');
    return body;
  }
  const send = (method, o, tok) => ({ method, headers: Object.assign({ 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: o ? JSON.stringify(o) : undefined });
  const back = '?redirect_to=' + encodeURIComponent(HOME);
  const session = () => load(AUTH, null);
  const user = () => { const s = session(); return s && s.at ? { id: s.id, email: s.email, name: s.name } : null; };
  const changed = () => dispatchEvent(new CustomEvent('rh:auth', { detail: { user: user() } }));
  function store(t, u) {
    const was = session() || {}, meta = (u && u.user_metadata) || {};
    const s = { at: t.access_token, rt: t.refresh_token, exp: Date.now() + (t.expires_in || 3600) * 1000, id: u ? u.id : was.id, email: u ? u.email : was.email, name: u ? meta.full_name || meta.name || '' : was.name };
    keep(AUTH, s); return s;
  }
  // a session from Supabase (password, e-mailed link, Google): its reply carries the user
  async function signIn(t) { const u = t.user || await call('/user', { headers: { authorization: 'Bearer ' + t.access_token } }); store(t, u); changed(); sync(true); return user(); }
  let refreshing = null;
  function token() {   // a fresh access token, or null when logged out
    const s = session(); if (!s || !s.at) return Promise.resolve(null);
    if (s.exp - Date.now() > 60000) return Promise.resolve(s.at);
    if (!refreshing) refreshing = call('/token?grant_type=refresh_token', send('POST', { refresh_token: s.rt }))
      .then(t => store(t, t.user).at)
      .catch(e => {
        // each refresh token is used once: another tab may have just used it and kept the new session
        const now = session(); if (now && now.at && now.rt !== s.rt) return now.at;
        if (e.code !== 'network' && e.code !== 'off') { drop(AUTH); changed(); } return null;
      })
      .finally(() => { refreshing = null; });
    return refreshing;
  }
  const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const auth = {
    user, token, AuthError,
    // registering: Supabase e-mails a link to confirm the address. A reply with no identities is an address that already
    // has a confirmed account (Supabase does not say so openly). terms: the date of the terms of use the person ticked,
    // kept in the account's metadata as rh_terms (this site's own key: the partner site keeps its own)
    async signup(name, email, password, terms) {
      const b = await call('/signup' + back, send('POST', { email, password, data: Object.assign({ full_name: name }, terms ? { rh_terms: terms } : {}) }));
      if (b.access_token) { await signIn(b); return { confirm: false }; }
      const u = b.user || b;
      if (Array.isArray(u.identities) && !u.identities.length) throw new AuthError('exists', 'Already registered.');
      return { confirm: true };
    },
    async login(email, password) { return signIn(await call('/token?grant_type=password', send('POST', { email, password }))); },
    // the links in Supabase's e-mails: #token_hash=…&type=email (a new account), …&type=recovery (a forgotten password)
    async verify(type, hash) { return signIn(await call('/verify', send('POST', { type, token_hash: hash }))); },
    async recover(email) { await call('/recover' + back, send('POST', { email })); },
    async setPassword(password) { const t = await token(); if (!t) throw new AuthError('expired', 'Logged out.'); await call('/user', send('PUT', { password }, t)); },
    // the account remembers that a review was left (metadata rh_reviewed, this site's own key), so another device does not ask again
    async reviewed() { const t = await token(); if (!t) return false; try { const u = await call('/user', { headers: { authorization: 'Bearer ' + t } }); return !!((u.user_metadata || {}).rh_reviewed); } catch (e) { return false; } },
    // the day the review reminder last showed to this account (metadata rh_nudged), with whether a review was left: one call
    async reviewState() { const t = await token(); if (!t) return null; try { const u = await call('/user', { headers: { authorization: 'Bearer ' + t } }), m = u.user_metadata || {}; return { reviewed: !!m.rh_reviewed, nudged: m.rh_nudged || '' }; } catch (e) { return null; } },
    async markNudged(day) { const t = await token(); if (t) await call('/user', send('PUT', { data: { rh_nudged: day } }, t)); },
    async markReviewed() { const t = await token(); if (t) await call('/user', send('PUT', { data: { rh_reviewed: new Date().toISOString().slice(0, 10) } }, t)); },
    // this session only (scope=local): a session on the partner site stays
    async logout() { const s = session(); drop(AUTH); changed(); if (s && s.at && API) fetch(API + '/logout?scope=local', { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + s.at } }).catch(() => {}); },
    // Continue with Google: the code verifier waits in localStorage (rh-pkce-v1) while Supabase and Google do their part;
    // Google's answer comes back to the hub as ?code=…, which exchange() trades for a session
    // terms: the date of the terms of use accepted before leaving, saved on an account that holds none yet
    async google(terms) {
      if (!API) throw new AuthError('off', 'No login service here.');
      const v = b64url(crypto.getRandomValues(new Uint8Array(32)));
      let c; try { c = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))); } catch (e) { throw new AuthError('google', 'No WebCrypto here.'); }
      keep(PKCE, { v, t: Date.now(), terms });
      location.assign(API + '/authorize?' + new URLSearchParams({ provider: 'google', redirect_to: HOME, code_challenge: c, code_challenge_method: 's256' }));
    },
    async exchange(code) {   // the verifier is used once, whatever the answer
      const p = load(PKCE, null); drop(PKCE);
      if (!code || !p || !p.v) throw new AuthError('google', 'Google sign-in did not finish.');
      const t = await call('/token?grant_type=pkce', send('POST', { auth_code: code, code_verifier: p.v }));
      const meta = (t.user && t.user.user_metadata) || {};   // Supabase merges the new key into the metadata
      if (p.terms && !meta.rh_terms) call('/user', send('PUT', { data: { rh_terms: p.terms } }, t.access_token)).catch(() => {});
      return signIn(t);
    },
    // Delete my account: this site's saved progress first (deleting it needs the account, to prove who asks), then the
    // account itself through the project's SQL function delete_my_account (docs/supabase/delete-account.sql), which can
    // only delete the caller: no secret key. Shared with the partner site, the account closes there too.
    async deleteAccount() {
      const t = await token(); if (!t) throw new AuthError('expired', 'Logged out.');
      if (!await forget()) throw new AuthError('error', 'The saved progress could not be deleted.');
      const o = send('POST', {}, t); o.headers.apikey = KEY;
      let r; try { r = await fetch(REST + '/rpc/delete_my_account', o); } catch (e) { throw new AuthError('network', 'No connection.'); }
      if (!r.ok) throw new AuthError(r.status >= 500 ? 'off' : 'error', 'The account could not be deleted.');
      drop(AUTH); changed();
    },
  };

  /* ---------- progress: results and time ---------- */
  const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  const COURSE = { index: 'hub', accounting: 'fa', word: 'word', excel: 'excel', macro: 'macro', polsci: 'pol', spanish: 'spa' }[PAGE] || 'hub';
  const hist = () => { const h = load(HIST, null) || {}; h.dev = h.dev || rid(); h.att = h.att || []; h.time = h.time || {}; return h; };
  const day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // one finished MCQ, exam or case: { course, mode, score, max, level?, dur? (ms) }
  function record(o) {
    if (!o || !o.course || !o.mode || !(o.max > 0) || !isFinite(o.score)) return;
    const h = hist();
    h.att.push(Object.assign({ id: rid(), c: o.course, m: o.mode, s: Math.round(o.score * 10) / 10, x: o.max, t: Date.now() }, o.level ? { lv: String(o.level).slice(0, 20) } : null, o.dur ? { d: Math.round(o.dur / 1000) } : null));
    h.att = h.att.slice(-1000); keep(HIST, h); sync(true);
    document.dispatchEvent(new CustomEvent('rh:finished', { detail: { course: o.course, mode: o.mode } }));   // the review prompt (fb/feedback.js) listens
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
