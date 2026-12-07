// Cloudflare Pages Function: POST /api/exam (the final exam's written answers), at most 10 requests a minute per IP.
// The work is in _lib/exam.mjs (ask/exam.mjs). env: the GEMINI_API_KEY and GROQ_API_KEY secrets, the optional
// GEMINI_MODEL and GROQ_MODEL, the D1 binding DB.
import { exam } from '../_lib/exam.mjs';
import { limit } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  return await limit(env, request, 'exam', 10) || exam(request, env);
}
