// Local stand-in for Netlify, for testing only.
//   node dev/devserver.mjs [siteFolder] [port]      (defaults: website/revision-hub 8766)
// Serves public/, runs the real Ask AI function with a FAKE Groq (no API key, no cost),
// runs the real reviews function on a local Blobs store, and records survey posts at /__forms.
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
  return new Response(JSON.stringify({ choices: [{ message: { content: `**Answer** (${b.model}) to: ${q}\n\nKey notes used:\n${notes}${table}\n\nAI can make <b>mistakes</b> & check.` } }] }), { status: 200 });
};
const { default: fn } = await imp(path.join(ROOT, 'netlify/functions/ask/ask.mjs'));
// @netlify/blobs comes from the project's node_modules (run `npm install` once at the project root)
const { BlobsServer } = await import('@netlify/blobs/server'); const { setEnvironmentContext } = await import('@netlify/blobs');
const DATA = path.join(HERE, '.blobs-data'); fs.rmSync(DATA, { recursive: true, force: true });   // every start = empty review store
const bs = new BlobsServer({ directory: DATA, token: 'tok' }); const { port: bport } = await bs.start();
setEnvironmentContext({ edgeURL: 'http://localhost:' + bport, uncachedEdgeURL: 'http://localhost:' + bport, siteID: 'site1', token: 'tok' });
process.env.REVIEWS_ADMIN_KEY = 'admin-key-123456';
const { default: rv } = await imp(path.join(ROOT, 'netlify/functions/reviews/reviews.mjs'));
globalThis.FORMS = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/reviews')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await rv(new Request('http://localhost:' + PORT + req.url, { method: req.method, headers: req.headers, body: ['POST','DELETE'].includes(req.method) ? Buffer.concat(chunks) : undefined }));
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
}).listen(PORT, () => console.log('dev server on http://localhost:' + PORT + '/  (fake AI, local reviews)'));
