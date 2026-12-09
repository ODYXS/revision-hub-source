// Cloudflare Pages Function: POST /api/grade (Explain's grading), at most 20 requests a minute. A logged-in student is
// counted on their account, so a class on one campus address does not share that minute. The counter fails closed.
// The work is in _lib/grade.mjs (ask/grade.mjs). env: the GEMINI_API_KEY and GROQ_API_KEY secrets, the optional
// GEMINI_MODEL and GROQ_MODEL, the D1 binding DB.
import { grade } from '../_lib/grade.mjs';
import { currentUser } from '../_lib/auth.mjs';
import { limit } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  const u = await currentUser(request, env);
  return await limit(env, request, 'grade', 20, { who: u ? u.id : '', closed: true }) || grade(request, env);
}
