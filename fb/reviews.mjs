// Netlify Function: /api/reviews
//   GET    → published reviews + star statistics
//   POST   → add a review (shown straight away)
//   DELETE → remove a review (only with the REVIEWS_ADMIN_KEY set on Netlify; for spam or insults)
// Reviews are stored in Netlify Blobs (store "reviews"), one entry per review.
import { getStore } from '@netlify/blobs';

const COURSES = ['ccs', 'sgc', 'fa', 'all'];
const MAX_TEXT = 400, MAX_NAME = 30, MAX_LIST = 300;
const json = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const fail = (status, error, message) => json(status, { error, message });
const store = () => getStore({ name: 'reviews', consistency: 'strong' });
const pub = r => ({ id: r.id, t: r.t, stars: r.stars, text: r.text, name: r.name, course: r.course });
const clean = s => String(s || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

function stats(list) {
  const mk = () => ({ n: 0, sum: 0, dist: [0, 0, 0, 0, 0] });
  const s = { all: mk(), ccs: mk(), sgc: mk(), fa: mk() };
  for (const r of list) for (const k of ['all', r.course]) { const x = s[k]; if (!x) continue; x.n++; x.sum += r.stars; x.dist[r.stars - 1]++; }
  for (const k in s) { s[k].avg = s[k].n ? Math.round(10 * s[k].sum / s[k].n) / 10 : null; delete s[k].sum; }
  return s;
}

export default async (req) => {
  const url = new URL(req.url);
  const origin = req.headers.get('origin');
  if (origin && req.method !== 'GET') {
    let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
    if (oh !== url.host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh)) return fail(403, 'origin', 'Not allowed.');
  }
  let st; try { st = store(); } catch (e) { return fail(500, 'storage', 'Reviews are not available right now.'); }

  if (req.method === 'GET') {
    try {
      const { blobs } = await st.list({ prefix: 'r/' });
      const all = (await Promise.all(blobs.map(b => st.get(b.key, { type: 'json' }).catch(() => null))))
        .filter(r => r && r.stars >= 1 && r.stars <= 5).sort((a, b) => b.t - a.t);
      return json(200, { reviews: all.slice(0, MAX_LIST).map(pub), stats: stats(all) },
        { 'cache-control': 'public, max-age=0, must-revalidate', 'netlify-cdn-cache-control': 'public, s-maxage=20, stale-while-revalidate=60' });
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
    let name = clean(b.name).replace(/\n/g, ' ').slice(0, MAX_NAME);
    if (!/^[\p{L}\p{M} .'’-]*$/u.test(name)) name = '';
    const rec = { id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), t: Date.now(), stars, text, name, course };
    try { await st.setJSON('r/' + rec.id, rec); } catch (e) { return fail(500, 'storage', 'Your review could not be saved. Try again in a moment.'); }
    return json(201, { review: pub(rec) });
  }

  if (req.method === 'DELETE') {
    const key = process.env.REVIEWS_ADMIN_KEY;
    if (!key || key.length < 12) return fail(403, 'admin', 'Deleting is switched off: add REVIEWS_ADMIN_KEY (12+ characters) on Netlify first.');
    if (req.headers.get('x-admin-key') !== key) return fail(403, 'admin', 'Wrong admin key.');
    const id = url.searchParams.get('id') || '';
    if (!/^[a-z0-9-]{6,40}$/.test(id)) return fail(400, 'bad', 'Invalid id.');
    try { await st.delete('r/' + id); } catch (e) { return fail(500, 'storage', 'Could not delete.'); }
    return json(200, { ok: true });
  }
  return fail(405, 'method', 'Method not allowed.');
};

export const config = {
  path: '/api/reviews',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
