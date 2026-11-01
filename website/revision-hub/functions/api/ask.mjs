// Cloudflare Pages Function: POST /api/ask (Ask AI), at most 30 requests a minute per IP. The work is in _lib/ask.mjs
// (ask/ask.mjs), shared with the Netlify build. env: the GROQ_API_KEY secret, the optional GROQ_MODEL, the D1 binding DB.
import { ask } from '../_lib/ask.mjs';
import { limit } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  return await limit(env, request, 'ask', 30) || ask(request, env);
}
