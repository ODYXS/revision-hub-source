// Cloudflare Pages Function: /api/reviews, stored in D1. The work is in _lib/reviews.mjs (fb/reviews.mjs), shared with
// the Netlify build. env: the D1 binding DB, the REVIEWS_ADMIN_KEY secret (deleting).
import { reviews } from '../_lib/reviews.mjs';
import { limit, reviewStore } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  // posting and deleting: at most 60 a minute per IP. Reading the list is not counted: each count is a D1 write, and the
  // hub reads the list on every visit
  return (request.method !== 'GET' && await limit(env, request, 'reviews', 60)) || reviews(request, env, reviewStore(env));
}
