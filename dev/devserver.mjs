// Local stand-in for Netlify, for testing only.
//   node dev/devserver.mjs [siteFolder] [port]      (defaults: website/revision-hub 8766)
// Serves public/, runs the real Ask AI function with a FAKE Groq (no API key, no cost),
// runs the real reviews and progress functions on a local Blobs store, stands in for Netlify Identity (accounts; the
// e-mailed links are read at /.netlify/identity/__mail), and records survey posts at /__forms.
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
const { default: fn } = await imp(path.join(ROOT, 'netlify/functions/ask/ask.mjs'));
// @netlify/blobs comes from the project's node_modules (run `npm install` once at the project root)
const { BlobsServer } = await import('@netlify/blobs/server'); const { setEnvironmentContext } = await import('@netlify/blobs');
// every start = empty review store; one store per port, so servers side by side (tests/run_all.py) never empty each other's
const DATA = path.join(HERE, '.blobs-data', String(PORT)); fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true });
const bs = new BlobsServer({ directory: DATA, token: 'tok' }); const { port: bport } = await bs.start();
setEnvironmentContext({ edgeURL: 'http://localhost:' + bport, uncachedEdgeURL: 'http://localhost:' + bport, siteID: 'site1', token: 'tok' });
process.env.REVIEWS_ADMIN_KEY = 'admin-key-123456';
const { default: rv } = await imp(path.join(ROOT, 'netlify/functions/reviews/reviews.mjs'));
const { default: pg } = await imp(path.join(ROOT, 'netlify/functions/progress/progress.mjs'));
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
  if (req.url.startsWith('/api/reviews')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await rv(new Request('http://localhost:' + PORT + req.url, { method: req.method, headers: req.headers, body: ['POST','DELETE'].includes(req.method) ? Buffer.concat(chunks) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  if (req.url.startsWith('/.netlify/identity')) { const chunks = []; for await (const c of req) chunks.push(c); return identity(req, res, Buffer.concat(chunks).toString()); }
  if (req.url.startsWith('/api/progress')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await pg(new Request('http://localhost:' + PORT + req.url, { method: req.method, headers: req.headers, body: ['POST', 'DELETE'].includes(req.method) ? Buffer.concat(chunks) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  if (req.url === '/__forms') { res.end(JSON.stringify(FORMS)); return; }
  if (req.method === 'POST' && req.url === '/') { const chunks = []; for await (const c of req) chunks.push(c); FORMS.push(Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()))); res.writeHead(200, { 'content-type': 'text/html' }); res.end('ok'); return; }
  if (req.url.startsWith('/api/ask')) {
    if (req.url.includes('calls')) { res.end(JSON.stringify(CALLS)); return; }
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await fn(new Request('http://localhost:' + PORT + req.url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, 'public', p);
  if (!f.startsWith(path.join(ROOT, 'public')) || !fs.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('dev server on http://localhost:' + PORT + '/  (fake AI, local reviews, local accounts)'));
