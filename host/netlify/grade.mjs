// Netlify Function: POST /api/grade (Explain's grading). The work is in lib/grade.mjs (ask/grade.mjs), shared with the Cloudflare build.
import { grade } from '../../lib/grade.mjs';

export default req => grade(req, process.env);

export const config = {
  path: '/api/grade',
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
