// Local stand-in for the host, for testing only.
//   node dev/devserver.mjs [siteFolder] [port]      (defaults: website/revision-hub 8766)
// Serves public/ and runs the site's real functions, in the layout the build wrote (DEPLOY_HOST in build_site.py):
//   Cloudflare Pages (functions/): the Pages Functions, with D1 stood in by a SQLite file (node:sqlite, Node 22.13+), so
//     their SQL and the per-IP limits run as written;
//   Netlify (netlify/functions/): the Netlify Functions on a local Blobs store (Netlify's rate limits are not applied).
// Either way Groq is FAKE (no API key, no cost), each start gets an empty store of its own (one per port, so servers side by
// side never empty each other's), and it stands in for Netlify Identity: the accounts, and the login service the progress
// function asks (the e-mailed links are read at /.netlify/identity/__mail). Survey posts are recorded at /__forms.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), PROJECT = path.join(HERE, '..');
const ROOT = path.resolve(process.argv[2] || path.join(PROJECT, 'website', 'revision-hub')), PORT = +process.argv[3] || 8766;
const imp = f => import(pathToFileURL(f).href);
process.env.GROQ_API_KEY = process.env.GROQ_API_KEY || 'gsk_test';
const realFetch = globalThis.fetch; globalThis.CALLS = [];
globalThis.fetch = async (url, opt) => {
  if (!String(url).includes('api.groq.com')) return realFetch(url, opt);
  const b = JSON.parse(opt.body); const q = b.messages[b.messages.length - 1].content;
  CALLS.push({ model: b.model, q, sys: b.messages[0].content, n: b.messages.length, params: Object.keys(b) });
  if (q.includes('BUSY')) return new Response('{"error":{"message":"rate"}}', { status: 429 });
  if (q.includes('FALLBACK') && b.model === 'openai/gpt-oss-120b') return new Response('{"error":{"message":"rate"}}', { status: 429 });
  if (q.includes('LATEX')) return new Response(JSON.stringify({ choices: [{ message: { content: 'Cost of the asset **excluding recoverable VAT** minus any residual value.\n\n- **Step 2 – Annual depreciation**\n\n\\[\n\\text{Annual Depreciation}= \\frac{\\text{Cost – Residual Value}}{\\text{Useful life (years)}}\n\\]\n\n- **Step 3 – Monthly depreciation**\n\n\\[\n\\text{Monthly Depreciation}= \\frac{\\text{Annual Depreciation}}{12}\n\\]\n\nInline: \\( 12{,}000 \\times 20\\% = 2{,}400 \\) and $$\\frac{12\\,000}{3} = 4\\,000$$ cost $5 only.' } }] }), { status: 200 });
  if (q.includes('BADKEY')) return new Response('{}', { status: 401 });
  const notes = (b.messages[0].content.split('COURSE NOTES:')[1] || '').trim().split('\n').slice(0, 2).map(l => '- ' + l.slice(0, 80)).join('\n');
  const table = b.messages[0].content.includes('IT-4U Ledger Lab') ? '\n\n| Account | Debit | Credit |\n|---|---|---|\n| Accounts Receivable | 12,000.00 | |\n| Revenue | | 10,000.00 |\n| Output VAT | | 2,000.00 |\n' : '';
  return new Response(JSON.stringify({ choices: [{ message: { content: `*Local preview: no AI key here, so this is a fixed test answer (the real site asks the AI).*

**Answer** (${b.model}) to: ${q}\n\nKey notes used:\n${notes}${table}\n\nAI can make <b>mistakes</b> & check.` } }] }), { status: 200 });
};
process.env.REVIEWS_ADMIN_KEY = 'admin-key-123456';
const CLOUDFLARE = fs.existsSync(path.join(ROOT, 'functions', 'api'));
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
  const env = { GROQ_API_KEY: process.env.GROQ_API_KEY, REVIEWS_ADMIN_KEY: process.env.REVIEWS_ADMIN_KEY, RH_AUTH_URL: 'http://localhost:' + PORT + '/.netlify/identity', DB: d1(new DatabaseSync(file)) };
  const fn = async name => {
    const m = await imp(path.join(ROOT, 'functions', 'api', name + '.mjs'));
    return request => (m['onRequest' + request.method[0] + request.method.slice(1).toLowerCase()] || m.onRequest)({ request, env, params: {}, data: {}, waitUntil() {}, next: () => new Response('nf', { status: 404 }) });
  };
  return { ask: await fn('ask'), reviews: await fn('reviews'), progress: await fn('progress') };
}
// Netlify: each /api/<name> is netlify/functions/<name>/<name>.mjs, on a Blobs server
async function netlify() {
  // @netlify/blobs comes from the project's node_modules (run `npm install` once at the project root)
  const { BlobsServer } = await import('@netlify/blobs/server'); const { setEnvironmentContext } = await import('@netlify/blobs');
  const DATA = path.join(HERE, '.blobs-data', String(PORT)); fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true });
  const bs = new BlobsServer({ directory: DATA, token: 'tok' }); const { port: bport } = await bs.start();
  setEnvironmentContext({ edgeURL: 'http://localhost:' + bport, uncachedEdgeURL: 'http://localhost:' + bport, siteID: 'site1', token: 'tok' });
  const fn = async name => (await imp(path.join(ROOT, 'netlify', 'functions', name, name + '.mjs'))).default;
  return { ask: await fn('ask'), reviews: await fn('reviews'), progress: await fn('progress') };
}
const API = CLOUDFLARE ? await cloudflare() : await netlify();
// Netlify Identity (GoTrue), as the site uses it: signup (confirmation by e-mail), token (password or refresh), user,
// verify (signup or recovery), recover, logout. No e-mail is sent: /.netlify/identity/__mail?email=… gives the last link.
const USERS = new Map(), TOKENS = new Map(), MAIL = new Map(), rnd = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const pub = u => ({ id: u.id, email: u.email, user_metadata: u.meta, confirmed_at: u.confirmed ? new Date(u.confirmed).toISOString() : null, role: '', app_metadata: { provider: 'email' } });
const issue = u => { const at = 'dev.' + rnd(), rt = rnd(); TOKENS.set(at, { id: u.id, exp: Date.now() + 3600e3 }); TOKENS.set('r.' + rt, { id: u.id }); return { access_token: at, token_type: 'bearer', expires_in: 3600, refresh_token: rt }; };
const userOf = req => { const t = TOKENS.get((req.headers.authorization || '').replace(/^Bearer /, '')); return t && t.exp > Date.now() ? [...USERS.values()].find(u => u.id === t.id) : null; };
async function identity(req, res, body) {
  const p = req.url.split('?')[0].replace('/.netlify/identity', ''), send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  const j = () => { try { return JSON.parse(body || '{}'); } catch (e) { return {}; } };
  if (p === '/__mail') return send(200, MAIL.get(new URL(req.url, 'http://x').searchParams.get('email')) || null);
  if (p === '/signup' && req.method === 'POST') {
    const { email, password, data } = j();
    if (!email || !/@/.test(email)) return send(422, { code: 422, msg: 'Unable to validate email address: invalid format' });
    if (USERS.has(email.toLowerCase())) return send(400, { code: 400, msg: 'A user with this email address has already been registered' });
    if (!password || password.length < 6) return send(422, { code: 422, msg: 'Password should be at least 6 characters' });
    const u = { id: rnd().slice(0, 24), email: email.toLowerCase(), password, meta: data || {}, confirmed: null, ct: rnd() };
    USERS.set(u.email, u); MAIL.set(u.email, '#confirmation_token=' + u.ct); return send(200, pub(u));
  }
  if (p === '/token' && req.method === 'POST') {
    const f = Object.fromEntries(new URLSearchParams(body));
    if (f.grant_type === 'password') {
      const u = USERS.get(String(f.username || '').toLowerCase());
      if (!u || u.password !== f.password) return send(400, { error: 'invalid_grant', error_description: 'No user found with that email, or password invalid.' });
      if (!u.confirmed) return send(400, { error: 'invalid_grant', error_description: 'Email not confirmed' });
      return send(200, issue(u));
    }
    if (f.grant_type === 'refresh_token') {
      const t = TOKENS.get('r.' + f.refresh_token), u = t && [...USERS.values()].find(x => x.id === t.id);
      if (!u) return send(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' });
      TOKENS.delete('r.' + f.refresh_token); return send(200, issue(u));
    }
    return send(400, { error: 'unsupported_grant_type' });
  }
  if (p === '/user') {
    const u = userOf(req); if (!u) return send(401, { code: 401, msg: 'Invalid token: signature is invalid' });
    if (req.method === 'PUT') { const b = j(); if (b.password) { if (b.password.length < 6) return send(422, { code: 422, msg: 'Password should be at least 6 characters' }); u.password = b.password; } }
    return send(200, pub(u));
  }
  if (p === '/verify' && req.method === 'POST') {
    const { token, type } = j(), u = [...USERS.values()].find(x => (type === 'signup' && x.ct === token) || (type === 'recovery' && x.rt === token));
    if (!u) return send(404, { code: 404, msg: 'User not found' });
    if (type === 'signup') { u.confirmed = Date.now(); u.ct = null; } else u.rt = null;
    return send(200, issue(u));
  }
  if (p === '/recover' && req.method === 'POST') { const u = USERS.get(String(j().email || '').toLowerCase()); if (u) { u.rt = rnd(); MAIL.set(u.email, '#recovery_token=' + u.rt); } return send(200, {}); }
  if (p === '/logout') { TOKENS.delete((req.headers.authorization || '').replace(/^Bearer /, '')); res.writeHead(204); res.end(); return; }
  return send(404, { code: 404, msg: 'Not found' });
}
globalThis.FORMS = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/ask') && req.url.includes('calls')) { res.end(JSON.stringify(CALLS)); return; }
  const api = ['ask', 'reviews', 'progress'].find(n => req.url.startsWith('/api/' + n));
  if (api) {   // the request as the host hands it over (Cloudflare's cf-connecting-ip: the caller's address)
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await API[api](new Request('http://localhost:' + PORT + req.url, { method: req.method, headers: { ...req.headers, 'cf-connecting-ip': req.socket.remoteAddress },
      body: ['POST', 'DELETE'].includes(req.method) ? Buffer.concat(chunks) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  if (req.url.startsWith('/.netlify/identity')) { const chunks = []; for await (const c of req) chunks.push(c); return identity(req, res, Buffer.concat(chunks).toString()); }
  if (req.url === '/__forms') { res.end(JSON.stringify(FORMS)); return; }
  if (req.method === 'POST' && req.url === '/') { const chunks = []; for await (const c of req) chunks.push(c); FORMS.push(Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()))); res.writeHead(200, { 'content-type': 'text/html' }); res.end('ok'); return; }
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, 'public', p);
  if (!f.startsWith(path.join(ROOT, 'public')) || !fs.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('dev server on http://localhost:' + PORT + '/  (' + (CLOUDFLARE ? 'Cloudflare' : 'Netlify') + ' functions, fake AI, local reviews, local accounts)'));
