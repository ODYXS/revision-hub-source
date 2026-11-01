// Netlify Function: /api/reviews, stored in Netlify Blobs. The work is in lib/reviews.mjs (fb/reviews.mjs), shared with
// the Cloudflare build.
import { reviews } from '../../lib/reviews.mjs';
import { reviewStore } from '../../lib/blobs.mjs';

export default async req => {
  const r = await reviews(req, process.env, reviewStore());
  if (req.method === 'GET' && r.ok) r.headers.set('netlify-cdn-cache-control', 'public, s-maxage=20, stale-while-revalidate=60');   // Netlify's CDN keeps the list 20 s
  return r;
};

export const config = {
  path: '/api/reviews',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
