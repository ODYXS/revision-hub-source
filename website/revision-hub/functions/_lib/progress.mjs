// Progress: /api/progress, the account dashboard's data (logged-in users only)
//   GET    → the account's results and time on the site
//   POST   → merge one device's history into it, and send back the whole of it
//   DELETE → forget it
// The caller sends its login token (Authorization: Bearer …); currentUser (auth.mjs) asks the login service who that is.
// No login service (accounts closed): 503 'off'; no valid user: 401. The host's own function calls
// progress(request, env, store) (host/cloudflare/api/progress.mjs, host/netlify/progress.mjs); store keeps one entry per
// user id: get(id), put(id, doc), remove(id) (Cloudflare: D1; Netlify: Blobs). No e-mail or name is stored, only results
// and minutes.
import { accountsOpen, currentUser } from './auth.mjs';

// ccs, sgc, quiz and test: the removed courses' results; still accepted so a stored or device history keeps its data (the dashboard shows no card for them)
const COURSES = ['fa', 'word', 'excel', 'macro', 'pol', 'ccs', 'sgc', 'hub'];
const MODES = ['mcq', 'exam', 'case', 'quiz', 'test', 'explain'];
const MAX_ATT = 2000, MAX_DAYS = 400, MAX_DEVICES = 12, MAX_BODY = 300_000;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, error, message) => json(status, { error, message });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
function cleanTime(t) {   // { 'YYYY-MM-DD': { course: seconds } }, the last 400 days, at most a day per day
  const out = {}; if (!t || typeof t !== 'object') return out;
  const oldest = Date.now() - MAX_DAYS * 864e5;
  for (const [d, v] of Object.entries(t).slice(-MAX_DAYS)) {
    if (!DAY.test(d) || new Date(d).getTime() < oldest || !v || typeof v !== 'object') continue;
    for (const [c, s] of Object.entries(v)) if (COURSES.includes(c) && Number.isFinite(s) && s > 0) (out[d] ||= {})[c] = Math.min(86400, Math.round(s));
  }
  return out;
}
function cleanAtt(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(-MAX_ATT).filter(a => a && /^[a-z0-9]{6,24}$/.test(a.id) && COURSES.includes(a.c) && MODES.includes(a.m) && Number.isFinite(a.s) && Number.isFinite(a.x) && a.x > 0 && a.x <= 100000
    && a.s >= 0 && a.s <= a.x && Number.isFinite(a.t) && a.t > 1.6e12 && a.t < Date.now() + 864e5)
    .map(a => Object.assign({ id: a.id, c: a.c, m: a.m, s: a.s, x: a.x, t: a.t }, typeof a.lv === 'string' ? { lv: a.lv.slice(0, 20) } : null, Number.isFinite(a.d) && a.d > 0 ? { d: Math.min(86400, Math.round(a.d)) } : null));
}
// what the dashboard reads: every result, and the time per day added up over the devices
function view(doc) {
  const time = {};
  for (const t of Object.values(doc.dev || {})) for (const [d, v] of Object.entries(t)) for (const [c, s] of Object.entries(v)) { const x = time[d] ||= {}; x[c] = (x[c] || 0) + s; }
  return { att: (doc.att || []).slice().sort((a, b) => a.t - b.t), time };
}

export async function progress(req, env, store) {
  const origin = req.headers.get('origin');
  if (origin && req.method !== 'GET') {
    let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
    if (oh !== new URL(req.url).host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh)) return fail(403, 'origin', 'Not allowed.');
  }
  if (!accountsOpen(env)) return fail(503, 'off', 'Accounts are not available right now.');
  const u = await currentUser(req, env);
  if (!u) return fail(401, 'auth', 'Log in again.');
  // a read that fails stops here: merging into an empty entry would overwrite the account with this device's history
  const read = async () => (await store.get(u.id)) || { att: [], dev: {} };
  const unread = () => fail(500, 'storage', 'Progress is not available right now.');

  if (req.method === 'GET') { try { return json(200, view(await read())); } catch (e) { return unread(); } }
  if (req.method === 'DELETE') { try { await store.remove(u.id); } catch (e) { return fail(500, 'storage', 'Could not delete.'); } return json(200, { ok: true }); }
  if (req.method !== 'POST') return fail(405, 'method', 'Method not allowed.');

  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(413, 'size', 'Too much at once.');
  let b; try { b = JSON.parse(raw); } catch (e) { return fail(400, 'bad', 'Invalid data.'); }
  if (!b || typeof b.dev !== 'string' || !/^[a-z0-9]{6,24}$/.test(b.dev)) return fail(400, 'bad', 'Invalid data.');
  let doc; try { doc = await read(); } catch (e) { return unread(); }
  // results: one list, each result once (by its id); time: per device, the larger count of each day wins (a device only adds)
  const seen = new Set(doc.att.map(a => a.id));
  for (const a of cleanAtt(b.att)) if (!seen.has(a.id)) { doc.att.push(a); seen.add(a.id); }
  doc.att = doc.att.sort((x, y) => x.t - y.t).slice(-MAX_ATT);
  const mine = doc.dev[b.dev] || {}, inc = cleanTime(b.time);
  for (const [d, v] of Object.entries(inc)) for (const [c, s] of Object.entries(v)) { const x = mine[d] ||= {}; x[c] = Math.max(x[c] || 0, s); }
  doc.dev[b.dev] = cleanTime(mine);
  const devs = Object.keys(doc.dev); if (devs.length > MAX_DEVICES) for (const k of devs.slice(0, devs.length - MAX_DEVICES)) delete doc.dev[k];
  try { await store.put(u.id, doc); } catch (e) { return fail(500, 'storage', 'Could not save.'); }
  return json(200, view(doc));
}
