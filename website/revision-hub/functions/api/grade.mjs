// Cloudflare Pages Function: POST /api/grade (Explain's grading), at most 20 requests a minute per IP. The work is in
// _lib/grade.mjs (ask/grade.mjs), shared with the Netlify build. env: the GROQ_API_KEY secret, the optional GROQ_MODEL, the D1 binding DB.
import { grade } from '../_lib/grade.mjs';
import { limit } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  return await limit(env, request, 'grade', 20) || grade(request, env);
}
