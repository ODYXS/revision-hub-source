// Reviews: /api/reviews
//   GET    → published reviews + star statistics. Names go only to a logged-in visitor (Authorization: Bearer <login token>);
//            the admin account (STATS_ADMIN_EMAIL) also gets the hidden reviews, flagged
//   POST   → add a review (shown straight away). Logged in: it carries the account's name (unless `anon`) and a checkmark (verified); logged out: neither
//   PATCH  → ?id=… with {hidden: true|false}: hide a review from the site, or show it again (admin only)
//   DELETE → remove a review (admin only: the admin account, or the REVIEWS_ADMIN_KEY secret set on the host)
// The host's own function calls reviews(request, env, store) (host/cloudflare/api/reviews.mjs);
// store keeps one record per review: list() → every record, add(record), remove(id), setHidden(id, hidden). Storage is D1.
import { accountsOpen, currentUser } from './auth.mjs';

const COURSES = ['fa', 'all'];   // courses a new review may name; stored reviews of the removed CCS and SGC stay listed
const MAX_TEXT = 400, MAX_NAME = 30, MAX_LIST = 300;
const json = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const fail = (status, error, message) => json(status, { error, message });
const pub = r => ({ id: r.id, t: r.t, stars: r.stars, text: r.text, name: r.name, course: r.course, verified: !!r.verified });
const clean = s => String(s || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

// who is asking: a logged-in visitor sees the names; the admin account also manages the reviews
async function viewer(req, env) {
  const v = { user: false, admin: false, name: '' };
  if (!/^Bearer /i.test(req.headers.get('authorization') || '') || !accountsOpen(env)) return v;
  let u = null; try { u = await currentUser(req, env); } catch (e) {}
  if (!u) return v;
  v.user = true; v.name = u.name || '';
  v.admin = !!(env.STATS_ADMIN_EMAIL && (u.email || '').toLowerCase() === env.STATS_ADMIN_EMAIL.trim().toLowerCase());
  return v;
}
async function keyOk(req, env) {
  const key = env.REVIEWS_ADMIN_KEY || '', given = req.headers.get('x-admin-key') || '';
  if (!given) return false;
  // hash both, then compare every byte, so the time does not track how much of the secret matched
  const enc = new TextEncoder(), dig = s => crypto.subtle.digest('SHA-256', enc.encode(s));
  const a = new Uint8Array(await dig(given)), b = new Uint8Array(await dig(key));
  let diff = given.length ^ key.length; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return key.length >= 12 && diff === 0;
}
const adminOk = async (req, env) => (await keyOk(req, env)) || (await viewer(req, env)).admin;

function stats(list) {
  const mk = () => ({ n: 0, sum: 0, dist: [0, 0, 0, 0, 0] });
  const s = { all: mk(), fa: mk() };
  for (const r of list) for (const k of new Set(['all', r.course])) { const x = s[k]; if (!x) continue; x.n++; x.sum += r.stars; x.dist[r.stars - 1]++; }   // a hub-wide review (course 'all') counts once
  for (const k in s) { s[k].avg = s[k].n ? Math.round(10 * s[k].sum / s[k].n) / 10 : null; delete s[k].sum; }
  return s;
}

export async function reviews(req, env, store) {
  const url = new URL(req.url);
  const origin = req.headers.get('origin');
  if (origin && req.method !== 'GET') {
    let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
    if (oh !== url.host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh)) return fail(403, 'origin', 'Not allowed.');
  }

  if (req.method === 'GET') {
    try {
      const v = await viewer(req, env);
      const all = (await store.list()).filter(r => r && r.stars >= 1 && r.stars <= 5).sort((a, b) => b.t - a.t);
      const shown = all.filter(r => !r.hidden);   // the public list and the stats leave the hidden reviews out
      const out = (v.admin ? all : shown).slice(0, MAX_LIST).map(r => {
        const o = pub(r); if (v.admin && r.hidden) o.hidden = true;
        if (!r.verified) o.name = '';                                  // retroactive: a name typed before accounts were required is no longer shown
        else if (!v.user) { if (o.name) o.named = true; o.name = ''; }   // names are for logged-in visitors
        return o;
      });
      return json(200, { reviews: out, stats: stats(shown), user: v.user, admin: v.admin }, { 'cache-control': 'private, max-age=0, must-revalidate', vary: 'authorization' });
    } catch (e) { return fail(500, 'storage', 'Reviews are not available right now.'); }
  }

  if (req.method === 'POST') {
    let b; try { b = await req.json(); } catch (e) { return fail(400, 'bad', 'Invalid request.'); }
    if (b && b.website) return json(201, { ok: true });               // honeypot: bots fill every field
    const stars = Number(b && b.stars), course = String(b && b.course || '');
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail(400, 'bad', 'Choose between 1 and 5 stars.');
    if (!COURSES.includes(course)) return fail(400, 'bad', 'Unknown course.');
    const text = clean(b.text).slice(0, MAX_TEXT);
    if (/https?:\/\/|www\.|\.(com|net|org|io|xyz)\b/i.test(text)) return fail(400, 'link', 'Links are not allowed in reviews.');
    // a name (and the checkmark) only comes with an account: it is the account's own name, never typed in the form.
    // anon: the account chose to post without its name; the checkmark stays
    const v = await viewer(req, env);
    let name = v.user && b.anon !== true ? clean(v.name).replace(/\n/g, ' ').slice(0, MAX_NAME) : '';
    if (!/^[\p{L}\p{M} .'’-]*$/u.test(name)) name = '';
    const rec = { id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), t: Date.now(), stars, text, name, course, verified: v.user };
    try { await store.add(rec); } catch (e) { return fail(500, 'storage', 'Your review could not be saved. Try again in a moment.'); }
    const out = pub(rec);
    return json(201, { review: out });
  }

  if (req.method === 'DELETE' || req.method === 'PATCH') {
    if (!(await adminOk(req, env))) return fail(403, 'admin', 'Not allowed.');
    const id = url.searchParams.get('id') || '';
    if (!/^[a-z0-9-]{6,40}$/.test(id)) return fail(400, 'bad', 'Invalid id.');
    if (req.method === 'PATCH') {
      let b; try { b = await req.json(); } catch (e) { return fail(400, 'bad', 'Invalid request.'); }
      if (!b || typeof b.hidden !== 'boolean') return fail(400, 'bad', 'Say whether the review is hidden.');
      try { await store.setHidden(id, b.hidden); } catch (e) { return fail(500, 'storage', 'Could not change the review.'); }
      return json(200, { ok: true, hidden: b.hidden });
    }
    try { await store.remove(id); } catch (e) { return fail(500, 'storage', 'Could not delete.'); }
    return json(200, { ok: true });
  }
  return fail(405, 'method', 'Method not allowed.');
}
