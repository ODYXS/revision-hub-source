// Netlify Function: /api/progress, stored in Netlify Blobs. The work is in lib/progress.mjs (acct/progress.mjs), shared
// with the Cloudflare build. The login service is the site's own Netlify Identity, unless RH_AUTH_URL is set.
import { progress } from '../../lib/progress.mjs';
import { progressStore } from '../../lib/blobs.mjs';

export default req => progress(req, Object.assign({ RH_AUTH_URL: new URL('/.netlify/identity', req.url).href }, process.env), progressStore());

export const config = {
  path: '/api/progress',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
