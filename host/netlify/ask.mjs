// Netlify Function: POST /api/ask (Ask AI). The work is in lib/ask.mjs (ask/ask.mjs), shared with the Cloudflare build.
import { ask } from '../../lib/ask.mjs';

export default req => ask(req, process.env);

export const config = {
  path: '/api/ask',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
