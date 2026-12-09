// Cloudflare Pages Function: POST /api/exam (the final exam's written answers), at most 10 requests a minute.
// A logged-in student is counted on their account. The counter fails closed. The work is in _lib/exam.mjs (ask/exam.mjs).
// env: the GEMINI_API_KEY and GROQ_API_KEY secrets, the optional GEMINI_MODEL and GROQ_MODEL, the D1 binding DB.
import { exam } from '../_lib/exam.mjs';
import { currentUser } from '../_lib/auth.mjs';
import { limit } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  const u = await currentUser(request, env);
  return await limit(env, request, 'exam', 10, { who: u ? u.id : '', closed: true }) || exam(request, env);
}
