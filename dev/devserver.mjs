// Local stand-in for the host, for testing only.
//   node dev/devserver.mjs [siteFolder] [port]      (defaults: website/revision-hub 8766)
// Serves public/ and runs the site's real Cloudflare Pages Functions, with D1 stood in by a SQLite file
// (node:sqlite, Node 22.13+), so their SQL and the per-IP limits run as written.
// The AI (Gemini, then Groq) is FAKE (no API key, no cost). Each start gets an empty store of its own (one per port, so servers side by
// side never empty each other's), and it stands in for Supabase Auth at /auth/v1: the accounts, Google sign-in (a local
// page plays Google), and the login service the progress function asks (the e-mailed links are read at /auth/v1/__mail).
// Survey posts are recorded at /__forms.
// One check against the real Supabase project, before a deploy: start it with RH_AUTH_URL (the project's
// https://<ref>.supabase.co/auth/v1) and RH_AUTH_KEY (its publishable key) in the environment. /auth/v1/* is then relayed
// to the project (Google included), and the progress function asks it. E-mails are really sent, and
// http://localhost:<port>/** must be in the project's Redirect URLs.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), PROJECT = path.join(HERE, '..');
const ROOT = path.resolve(process.argv[2] || path.join(PROJECT, 'website', 'revision-hub')), PORT = +process.argv[3] || 8766;
const imp = f => import(pathToFileURL(f).href);
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'gemini_test';
process.env.GROQ_API_KEY = process.env.GROQ_API_KEY || 'gsk_test';
// both providers answer alike; GEMINIDOWN makes Gemini fail (500) so Groq answers, FALLBACK makes Gemini and Groq's first
// model busy so the second answers, BADKEY makes both refuse the key
const realFetch = globalThis.fetch; globalThis.CALLS = [];
globalThis.fetch = async (url, opt) => {
  const gemini = String(url).includes('generativelanguage.googleapis.com');
  if (!gemini && !String(url).includes('api.groq.com')) return realFetch(url, opt);
  const b = JSON.parse(opt.body); const q = b.messages[b.messages.length - 1].content;
  CALLS.push({ url: String(url), model: b.model, q, sys: b.messages[0].content, n: b.messages.length, params: Object.keys(b) });
  if (gemini && q.includes('GEMINIDOWN')) return new Response('{"error":{"message":"internal"}}', { status: 500 });
  if (b.messages[0].content.includes('RH-GRADE v1') || b.messages[0].content.includes('RH-EXAM v1')) return fakeGrade(q);
  if (b.messages[0].content.includes('RH-SAY v1')) return fakeSay(b.messages[0].content, q);
  if (q.includes('BUSY')) return new Response('{"error":{"message":"rate"}}', { status: 429 });
  if (q.includes('FALLBACK') && (gemini || b.model === 'openai/gpt-oss-120b')) return new Response('{"error":{"message":"rate"}}', { status: 429 });
  if (q.includes('LATEX')) return new Response(JSON.stringify({ choices: [{ message: { content: 'Cost of the asset **excluding recoverable VAT** minus any residual value.\n\n- **Step 2 – Annual depreciation**\n\n\\[\n\\text{Annual Depreciation}= \\frac{\\text{Cost – Residual Value}}{\\text{Useful life (years)}}\n\\]\n\n- **Step 3 – Monthly depreciation**\n\n\\[\n\\text{Monthly Depreciation}= \\frac{\\text{Annual Depreciation}}{12}\n\\]\n\nInline: \\( 12{,}000 \\times 20\\% = 2{,}400 \\) and $$\\frac{12\\,000}{3} = 4\\,000$$ cost $5 only.' } }] }), { status: 200 });
  if (q.includes('BADKEY')) return new Response('{}', { status: 401 });
  const notes = (b.messages[0].content.split('COURSE NOTES:')[1] || '').trim().split('\n').slice(0, 2).map(l => '- ' + l.slice(0, 80)).join('\n');
  const table = b.messages[0].content.includes('IT-4U Ledger Lab') ? '\n\n| Account | Debit | Credit |\n|---|---|---|\n| Accounts Receivable | 12,000.00 | |\n| Revenue | | 10,000.00 |\n| Output VAT | | 2,000.00 |\n' : '';
  return new Response(JSON.stringify({ choices: [{ message: { content: `*Local preview: no AI key here, so this is a fixed test answer (the real site asks the AI).*

**Answer** (${b.model}) to: ${q}\n\nKey notes used:\n${notes}${table}\n\nAI can make <b>mistakes</b> & check.` } }] }), { status: 200 });
};
// Explain's grading (the system prompt starts RH-GRADE v1): an idea counts 1 when the answer has one of its words of 6
// letters or more (any case, any accents), else 0. GRADEBUSY in an answer: a 429 (503 busy); GRADEBAD: no JSON (502).
function fakeGrade(q) {
  if (q.includes('GRADEBUSY')) return new Response('{"error":{"message":"rate"}}', { status: 429 });
  const say = content => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  if (q.includes('GRADEBAD')) return say('Sorry, I cannot grade these answers.');
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const results = q.split('\n\nQUESTION ').map(b => {   // the blocks of ask/grade.mjs: QUESTION id: …, KEY IDEAS, MODEL ANSWER, <<<ANSWER id … ANSWER>>>
    const id = b.replace(/^QUESTION /, '').split(':')[0], answer = plain((b.match(/<<<ANSWER \S+\n([\s\S]*)\nANSWER>>>/) || [])[1] || '');
    const ideas = [...(b.split('KEY IDEAS:\n')[1] || '').split('\nMODEL ANSWER:')[0].matchAll(/^\d+\. (.*)$/gm)]
      .map(m => plain(m[1]).split(/[^a-z]+/).filter(w => w.length >= 6).some(w => answer.includes(w)) ? 1 : 0);
    return { id, ideas, comment: 'Local preview: no AI key here, so this is a fixed test grading (the real site asks the AI).' };
  });
  return say('Here is the grading:\n' + JSON.stringify({ results }));
}
// Say it All (the system prompt starts RH-SAY v1): a section of the chapter counts as explained when the text has one long word of its title or two
// of its notes. A pretend mark, not the real one. SAYBUSY, SAYBAD and SAYSLOW in the text try the failures and the wait.
async function fakeSay(sys, q) {
  const rep = c => new Response(JSON.stringify({ choices: [{ message: { content: c } }] }), { status: 200 });
  if (q.includes('SAYBUSY')) return new Response('{}', { status: 429 });
  if (q.includes('SAYBAD')) return rep('I cannot do that.');
  await new Promise(r => setTimeout(r, q.includes('SAYSLOW') ? 6000 : 1300));
  const low = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), long = s => [...new Set(low(s).split(/[^a-z]+/).filter(w => w.length >= 6))];
  const fr = sys.includes('Write in French'), x = low(q), dir = path.join(ROOT, 'public', 'i18n');
  const D = fr ? Object.assign({}, ...fs.readdirSync(dir).filter(f => /^fr-.*json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))) : {}, tr = s => D[s] || s;
  const secs = sys.split('CHAPTER NOTES:')[1].split(/\n?## /).slice(1).map(s => { const i = s.indexOf('\n'); return { t: s.slice(0, i), x: s.slice(i) }; }).filter(s => s.t !== 'Overview');
  const hit = secs.filter(s => long(s.t).some(w => x.includes(w)) || long(s.x).filter(w => x.includes(w)).length >= 2), miss = secs.filter(s => !hit.includes(s));
  const wrong = /adds? up (all )?(the )?intermediate|additionne (tous )?les biens intermediaires/.test(x) ? [fr ? 'Le PIB compte les biens finaux, pas les biens intermédiaires.' : 'GDP counts final goods only, not intermediate goods.'] : [];
  return rep(JSON.stringify({ score: Math.round(10 * hit.length / Math.max(1, secs.length)), summary: fr ? 'Aperçu local : note fictive, faite en comptant des mots. Le vrai site demande à l\'IA.' : 'Local preview: a pretend mark, made by counting words. The real site asks the AI.',
    mastered: hit.slice(0, 4).map(s => tr(s.t)), missed: miss.slice(0, 4).map(s => tr(s.t)), corrections: wrong }));
}
process.env.REVIEWS_ADMIN_KEY = 'admin-key-123456';
// the login service the functions ask: the real project when RH_AUTH_URL is set, else the stand-in below
const REAL = (process.env.RH_AUTH_URL || '').replace(/\/$/, '');
if (REAL && !process.env.RH_AUTH_KEY) console.warn('RH_AUTH_URL is set without RH_AUTH_KEY: the real project will refuse the calls');
process.env.RH_AUTH_URL = REAL || 'http://localhost:' + PORT + '/auth/v1';
process.env.RH_AUTH_KEY = REAL ? process.env.RH_AUTH_KEY || '' : 'sb_publishable_dev';
if (!fs.existsSync(path.join(ROOT, 'functions', 'api'))) {
  console.error('No Pages Functions in ' + ROOT + '. Run python build_site.py first.'); process.exit(1);
}
// D1's API as the functions use it (prepare → bind → first / all / run, and batch), on a SQLite file
function d1(db) {
  const statement = (sql, args = []) => ({ sql, args,
    bind: (...a) => statement(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ success: true, results: db.prepare(sql).all(...args), meta: {} }),
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, results: [], meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; } });
  return { prepare: sql => statement(sql),
    async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => ({ success: true, results: db.prepare(s.sql).all(...s.args), meta: {} })); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
// Cloudflare: each /api/<name> is functions/api/<name>.mjs, called as Pages calls it, with the env the dashboard would give
async function cloudflare() {
  const DATA = path.join(HERE, '.d1-data'), file = path.join(DATA, PORT + '.sqlite'); fs.mkdirSync(DATA, { recursive: true });
  for (const f of [file, file + '-wal', file + '-shm', file + '-journal']) fs.rmSync(f, { force: true });
  const warn = process.emitWarning; process.emitWarning = (w, ...a) => String(w).includes('SQLite') ? undefined : warn.call(process, w, ...a);
  const { DatabaseSync } = await import('node:sqlite');
  const DEV_VAPID = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });   // a throwaway key: pushes here go to a fake local push service
  const env = { GEMINI_API_KEY: process.env.GEMINI_API_KEY, GROQ_API_KEY: process.env.GROQ_API_KEY, REVIEWS_ADMIN_KEY: process.env.REVIEWS_ADMIN_KEY, STATS_SALT: process.env.STATS_SALT || 'dev-salt', PUSH_ALLOW_LOCAL: '1', VAPID_PRIVATE: process.env.VAPID_PRIVATE || JSON.stringify(DEV_VAPID), STATS_ADMIN_EMAIL: process.env.STATS_ADMIN_EMAIL || 'admin@revision-hub.test', RH_AUTH_URL: process.env.RH_AUTH_URL, RH_AUTH_KEY: process.env.RH_AUTH_KEY, DB: d1(new DatabaseSync(file)) };
  const fn = async name => {
    const m = await imp(path.join(ROOT, 'functions', 'api', name + '.mjs'));
    return request => (m['onRequest' + request.method[0] + request.method.slice(1).toLowerCase()] || m.onRequest)({ request, env, params: {}, data: {}, waitUntil() {}, next: () => new Response('nf', { status: 404 }) });
  };
  return { ask: await fn('ask'), grade: await fn('grade'), exam: await fn('exam'), reviews: await fn('reviews'), progress: await fn('progress'), presence: await fn('presence'), push: await fn('push'), stats: await fn('stats') };
}
const API = await cloudflare();
// Supabase Auth (GoTrue) at /auth/v1, as the site uses it: signup (a confirmation e-mail), token (password, refresh_token
// or pkce), user, verify (by token_hash), recover, logout (?scope=), and Google: /authorize serves a page standing in for
// Google's, whose Continue comes back to <redirect_to>?code=… and whose Cancel comes back with ?error=…#error=…, as Supabase
// sends people back. Supabase's formats: JSON bodies, error_code on errors, an apikey header on every call (but /authorize,
// which the browser opens itself). No e-mail is sent: /auth/v1/__mail?email=… gives the last link, /auth/v1/__log what was
// asked (each signup's and recover's redirect_to, each logout's scope, each authorize's parameters). An e-mail containing
// 'ratelimit' gets "too many e-mails", one containing 'outage' a 503 (a paused project).
const USERS = new Map(), TOKENS = new Map(), MAIL = new Map(), FLOWS = new Map(), LOG = [];
const SITE = 'http://localhost:' + PORT + '/', rnd = () => crypto.randomBytes(18).toString('base64url');
const back = to => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(to || '') ? to : SITE;   // the Redirect URLs: this server; anything else gets the Site URL
const iso = t => t ? new Date(t).toISOString() : null;
const pub = u => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: iso(u.confirmed), confirmed_at: iso(u.confirmed), created_at: iso(u.created),
  app_metadata: { provider: u.providers[0], providers: u.providers }, user_metadata: u.meta, identities: u.providers.map(p => ({ provider: p, user_id: u.id, identity_id: u.id + '-' + p })) });
const issue = u => { const at = 'dev.' + rnd(), rt = rnd(); TOKENS.set(at, { id: u.id, exp: Date.now() + 3600e3, rt }); TOKENS.set('r.' + rt, { id: u.id }); return { access_token: at, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: rt, user: pub(u) }; };
const byId = id => [...USERS.values()].find(u => u.id === id);
const userOf = req => { const t = TOKENS.get((req.headers.authorization || '').replace(/^Bearer /, '')); return t && t.exp > Date.now() ? byId(t.id) : null; };
const newUser = (email, meta, provider) => { const u = { id: crypto.randomUUID(), email, password: null, meta, providers: [provider], confirmed: null, created: Date.now() }; USERS.set(email, u); return u; };
function standIn(req, res, body) {
  const url = new URL(req.url, SITE), p = url.pathname.replace('/auth/v1', ''), q = url.searchParams;
  const send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  const fail = (s, error_code, msg) => send(s, { code: s, error_code, msg });
  const go = to => { res.writeHead(302, { location: to }); res.end(); };
  const down = () => { res.writeHead(503, { 'content-type': 'text/html' }); res.end('<h1>Service unavailable</h1>'); };
  const j = () => { try { return JSON.parse(body || '{}'); } catch (e) { return {}; } };
  if (p === '/__mail') return send(200, MAIL.get(String(q.get('email')).toLowerCase()) || null);
  if (p === '/__log') return send(200, LOG);
  // Google: the browser opens /authorize; this page plays Google's and sends it on to /__google
  if (p === '/authorize') {
    LOG.push({ op: 'authorize', provider: q.get('provider'), redirect_to: q.get('redirect_to'), method: q.get('code_challenge_method'), challenge: q.get('code_challenge') || '' });
    if (q.get('provider') !== 'google') return fail(400, 'validation_failed', 'Unsupported provider: provider is not enabled');
    const flow = rnd(); FLOWS.set('a.' + flow, { to: back(q.get('redirect_to')), challenge: q.get('code_challenge'), method: q.get('code_challenge_method') });
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Google (local stand-in)</title>
<form action="/auth/v1/__google" style="font:16px system-ui;max-width:360px;margin:40px auto;display:grid;gap:12px"><h1>Sign in with Google</h1>
<p>The dev server's stand-in: no real Google account is used.</p><input type="hidden" name="flow" value="${flow}">
<label>E-mail <input name="email" value="gaby@gmail.test"></label><label>Name <input name="name" value="Gaby Google"></label>
<button id="gContinue" name="go" value="yes">Continue</button><button id="gCancel" name="go" value="no">Cancel</button></form>`);
    return;
  }
  if (p === '/__google') {   // "Google" said yes or no: back to the site, as Supabase sends people back
    const f = FLOWS.get('a.' + q.get('flow')); FLOWS.delete('a.' + q.get('flow'));
    if (!f) return fail(400, 'bad_oauth_state', 'OAuth state not found');
    const join = f.to + (f.to.includes('?') ? '&' : '?');
    if (q.get('go') !== 'yes') { const e = 'error=access_denied&error_code=access_denied&error_description=The+user+denied+access'; return go(join + e + '#' + e); }
    const email = String(q.get('email') || '').toLowerCase();
    let u = USERS.get(email);
    if (!u) u = newUser(email, { full_name: q.get('name') || '', avatar_url: 'https://example.test/me.png' }, 'google');
    else if (!u.providers.includes('google')) { u.providers.push('google'); u.meta = Object.assign({ full_name: q.get('name') || '' }, u.meta); }   // the same e-mail: linked to the account
    u.confirmed ||= Date.now();   // Google has checked the address
    const code = crypto.randomUUID(); FLOWS.set('c.' + code, { id: u.id, challenge: f.challenge, method: f.method, exp: Date.now() + 300e3 });
    return go(join + 'code=' + code);
  }
  if (!req.headers.apikey) return send(401, { message: 'No API key found in request', hint: 'No `apikey` request header or url param was found.' });
  const outage = e => /outage/.test(e || ''), flood = e => /ratelimit/.test(e || '');
  const weak = () => send(422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 8 characters.', weak_password: { reasons: ['length'] } });
  if (p === '/signup' && req.method === 'POST') {
    const { email: raw, password, data } = j(), email = String(raw || '').toLowerCase();
    LOG.push({ op: 'signup', redirect_to: q.get('redirect_to') });
    if (outage(email)) return down();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, 'validation_failed', 'Unable to validate email address: invalid format');
    if (!password || password.length < 8) return weak();
    if (flood(email)) return fail(429, 'over_email_send_rate_limit', 'email rate limit exceeded');
    let u = USERS.get(email);
    if (u && u.confirmed) return send(200, Object.assign(pub(u), { id: crypto.randomUUID(), identities: [] }));   // already has an account: Supabase does not say so openly
    if (!u) u = newUser(email, data || {}, 'email');
    u.password = password; u.meta = data || u.meta; u.ct = rnd();   // again before confirming: a new e-mail
    MAIL.set(email, back(q.get('redirect_to')) + '#token_hash=' + u.ct + '&type=email');
    return send(200, pub(u));
  }
  if (p === '/token' && req.method === 'POST') {
    const b = j(), grant = q.get('grant_type');
    if (grant === 'password') {
      const email = String(b.email || '').toLowerCase(), u = USERS.get(email);
      if (outage(email)) return down();
      if (!u || !u.password || u.password !== b.password) return fail(400, 'invalid_credentials', 'Invalid login credentials');
      if (!u.confirmed) return fail(400, 'email_not_confirmed', 'Email not confirmed');
      return send(200, issue(u));
    }
    if (grant === 'refresh_token') {
      const t = TOKENS.get('r.' + b.refresh_token), u = t && byId(t.id);
      if (!u) return fail(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
      TOKENS.delete('r.' + b.refresh_token); return send(200, issue(u));
    }
    if (grant === 'pkce') {   // Google's code, once, with the verifier whose S256 is the challenge sent to /authorize
      const f = FLOWS.get('c.' + b.auth_code); FLOWS.delete('c.' + b.auth_code);
      if (!f || f.exp < Date.now()) return fail(404, 'flow_state_not_found', 'invalid flow state, no valid flow state found');
      if (f.method !== 's256' || !b.code_verifier || crypto.createHash('sha256').update(b.code_verifier).digest('base64url') !== f.challenge) return fail(400, 'bad_code_verifier', 'code challenge does not match previously saved code verifier');
      return send(200, issue(byId(f.id)));
    }
    return fail(400, 'validation_failed', 'Unsupported grant type');
  }
  if (p === '/user') {
    const u = userOf(req); if (!u) return fail(403, 'bad_jwt', 'invalid JWT: unable to parse or verify signature');
    if (req.method === 'PUT') {
      const b = j();
      if (b.password != null) {
        if (b.password.length < 8) return weak();
        if (b.password === u.password) return fail(422, 'same_password', 'New password should be different from the old password.');
        u.password = b.password;
      }
      if (b.data && typeof b.data === 'object') u.meta = Object.assign({}, u.meta, b.data);   // as Supabase: merged into the metadata
    }
    return send(200, pub(u));
  }
  if (p === '/verify' && req.method === 'POST') {
    const { type, token_hash } = j();
    const u = token_hash && [...USERS.values()].find(x => (['email', 'signup'].includes(type) && x.ct === token_hash) || (type === 'recovery' && x.rt === token_hash));
    if (!u) return fail(403, 'otp_expired', 'Email link is invalid or has expired');
    if (type === 'recovery') u.rt = null; else u.ct = null;
    u.confirmed ||= Date.now();   // either link proves the address
    return send(200, issue(u));
  }
  if (p === '/recover' && req.method === 'POST') {
    const email = String(j().email || '').toLowerCase();
    LOG.push({ op: 'recover', redirect_to: q.get('redirect_to') });
    if (outage(email)) return down();
    if (flood(email)) return fail(429, 'over_email_send_rate_limit', 'email rate limit exceeded');
    const u = USERS.get(email); if (u) { u.rt = rnd(); MAIL.set(email, back(q.get('redirect_to')) + '#token_hash=' + u.rt + '&type=recovery'); }
    return send(200, {});
  }
  if (p === '/logout' && req.method === 'POST') {   // scope=local: this session only; global (Supabase's default): every session
    const at = (req.headers.authorization || '').replace(/^Bearer /, ''), t = TOKENS.get(at);
    LOG.push({ op: 'logout', scope: q.get('scope') });
    if (t) {
      if (q.get('scope') === 'local') { TOKENS.delete(at); TOKENS.delete('r.' + t.rt); }
      else for (const [k, v] of [...TOKENS]) if (v.id === t.id) TOKENS.delete(k);
    }
    res.writeHead(204); res.end(); return;
  }
  return fail(404, 'not_found', 'Not found');
}
// Supabase's database API, for the one call the site makes: POST /rest/v1/rpc/delete_my_account, the SQL function of
// docs/supabase/delete-account.sql, which deletes the caller's account. A user whose e-mail contains 'nodelete' gets
// PostgREST's answer for a function that was never created.
function restStandIn(req, res) {
  const send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (!req.headers.apikey) return send(401, { message: 'No API key found in request' });
  if (req.method !== 'POST' || req.url.split('?')[0] !== '/rest/v1/rpc/delete_my_account') return send(404, { code: 'PGRST202', message: 'Could not find the function in the schema cache' });
  const u = userOf(req); if (!u) return send(401, { code: '42501', message: 'permission denied for function delete_my_account' });
  if (/nodelete/.test(u.email)) return send(404, { code: 'PGRST202', message: 'Could not find the function public.delete_my_account without parameters in the schema cache' });
  USERS.delete(u.email); for (const [k, v] of [...TOKENS]) if (v.id === u.id) TOKENS.delete(k);
  LOG.push({ op: 'delete_my_account', id: u.id });
  res.writeHead(204); res.end();
}
// the real project (RH_AUTH_URL): /auth/v1/* and /rest/v1/* relayed as they are, redirects included, so Google's round
// trip works too
async function relay(req, res, body) {
  const headers = {}; for (const h of ['content-type', 'authorization', 'apikey', 'accept']) if (req.headers[h]) headers[h] = req.headers[h];
  if (process.env.RH_AUTH_KEY) headers.apikey = process.env.RH_AUTH_KEY;
  const target = req.url.startsWith('/rest/v1/') ? REAL.replace(/\/auth\/v1$/, '') + req.url : REAL + req.url.replace(/^\/auth\/v1/, '');
  try {
    const r = await realFetch(target, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body, redirect: 'manual' });
    const out = {}; for (const h of ['content-type', 'location']) if (r.headers.get(h)) out[h] = r.headers.get(h);
    const text = Buffer.from(await r.arrayBuffer());
    let why = ''; if (r.status >= 400) try { const b = JSON.parse(text); why = [b.error_code || b.code, b.msg || b.message || b.error_description].filter(Boolean).join(': '); } catch (e) { why = String(text).slice(0, 200); }
    console.log('auth', req.method, req.url.split('?')[0].replace('/auth/v1', ''), r.status, why);   // what the page asked, to follow a real check
    res.writeHead(r.status, out); res.end(text);
  } catch (e) { res.writeHead(502, { 'content-type': 'text/plain' }); res.end('relay failed: ' + e.message); }
}
globalThis.FORMS = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/ask') && req.url.includes('calls')) { res.end(JSON.stringify(CALLS)); return; }
  const api = ['ask', 'grade', 'exam', 'reviews', 'progress', 'presence', 'stats', 'push'].find(n => req.url.startsWith('/api/' + n));
  if (api) {   // the request as the host hands it over (Cloudflare's cf-connecting-ip: the caller's address)
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await API[api](new Request('http://localhost:' + PORT + req.url, { method: req.method, headers: { ...req.headers, 'cf-connecting-ip': req.socket.remoteAddress },
      body: ['POST', 'PATCH', 'DELETE'].includes(req.method) ? Buffer.concat(chunks) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  if (req.url.startsWith('/auth/v1/') || req.url.startsWith('/rest/v1/')) {
    const chunks = []; for await (const c of req) chunks.push(c); const body = Buffer.concat(chunks);
    return REAL ? relay(req, res, body) : req.url.startsWith('/rest/') ? restStandIn(req, res) : standIn(req, res, body.toString());
  }
  if (req.url.startsWith('/__push/')) { globalThis.PUSHES = (globalThis.PUSHES || 0) + 1; res.writeHead(req.url.includes('gone') ? 410 : 201); res.end(); return; }   // a stand-in push service
  if (req.url === '/__pushes') { res.end(String(globalThis.PUSHES || 0)); return; }
  if (req.url === '/__forms') { res.end(JSON.stringify(FORMS)); return; }
  if (req.method === 'POST' && req.url === '/') { const chunks = []; for await (const c of req) chunks.push(c); FORMS.push(Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()))); res.writeHead(200, { 'content-type': 'text/html' }); res.end('ok'); return; }
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, 'public', p);
  if (!f.startsWith(path.join(ROOT, 'public')) || !fs.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('dev server on http://localhost:' + PORT + '/  (Cloudflare functions, fake AI, local reviews, ' + (REAL ? 'REAL accounts: ' + REAL : 'local accounts') + ')'));
