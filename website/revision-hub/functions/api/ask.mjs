// Cloudflare Pages Function: POST /api/ask (Ask AI). A logged-in student has their own 30 questions a day (the same
// number the page shows) and their own minute bucket, so a class on one campus address does not share a quota.
// Everyone else shares one anonymous pool for the day, and the address's minute limit. The counter fails closed.
// The work is in _lib/ask.mjs (ask/ask.mjs). env: the GEMINI_API_KEY and GROQ_API_KEY secrets, the optional
// GEMINI_MODEL and GROQ_MODEL, the D1 binding DB.
import { ask } from '../_lib/ask.mjs';
import { currentUser } from '../_lib/auth.mjs';
import { daily, limit } from '../_lib/d1.mjs';

const USER_DAY = 30, ANON_DAY = 800;

export async function onRequest({ request, env }) {
  const u = await currentUser(request, env);
  const minute = await limit(env, request, 'ask', 30, { who: u ? u.id : '', closed: true });
  if (minute) return minute;
  const day = await daily(env, u ? 'ask:' + u.id : 'ask:anon', u ? USER_DAY : ANON_DAY, { closed: true,
    message: u ? 'You have used your 30 questions for today. Come back tomorrow!' : 'The assistant has reached its free limit for today. Come back tomorrow.' });
  return day || ask(request, env);
}
