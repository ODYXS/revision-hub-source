// Cloudflare Pages Function: /api/reviews, stored in D1. The work is in _lib/reviews.mjs (fb/reviews.mjs), shared with
// the Netlify build. env: the D1 binding DB, the REVIEWS_ADMIN_KEY secret (deleting).
import { reviews } from '../_lib/reviews.mjs';
import { daily, limit, reviewStore } from '../_lib/d1.mjs';

const REVIEWS_DAY = 5;

export async function onRequest({ request, env }) {
  // posting and deleting: at most 60 a minute per IP, and 5 new reviews a day from one address. Reading the list is not
  // counted: each count is a D1 write, and the hub reads the list on every visit
  if (request.method === 'GET') return reviews(request, env, reviewStore(env));
  const minute = await limit(env, request, 'reviews', 60);
  if (minute) return minute;
  if (request.method === 'POST') {
    const ip = request.headers.get('cf-connecting-ip') || '';
    const day = await daily(env, 'reviews:' + ip, REVIEWS_DAY, { message: 'Five reviews a day from this connection is the limit. Try again tomorrow.' });
    if (day) return day;
  }
  return reviews(request, env, reviewStore(env));
}
