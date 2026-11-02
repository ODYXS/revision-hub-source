// Cloudflare Pages Function: /api/progress, the account dashboard's data, stored in D1, at most 60 requests a minute per
// IP. The work is in _lib/progress.mjs (acct/progress.mjs), shared with the Netlify build; the user check is
// _lib/auth.mjs (acct/auth.mjs), which the build gives the Supabase project. env: the D1 binding DB.
import { progress } from '../_lib/progress.mjs';
import { limit, progressStore } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  return await limit(env, request, 'progress', 60) || progress(request, env, progressStore(env));
}
