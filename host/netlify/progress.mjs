// Netlify Function: /api/progress, stored in Netlify Blobs. The work is in lib/progress.mjs (acct/progress.mjs), shared
// with the Cloudflare build; the login service (Supabase) is baked into lib/auth.mjs, unless RH_AUTH_URL is set.
import { progress } from '../../lib/progress.mjs';
import { progressStore } from '../../lib/blobs.mjs';

export default req => progress(req, process.env, progressStore());

export const config = {
  path: '/api/progress',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
