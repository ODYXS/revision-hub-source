// Cloudflare Pages Function: /api/progress, the account dashboard's data, stored in D1, at most 60 requests a minute per
// IP. The work is in _lib/progress.mjs (acct/progress.mjs), shared with the Netlify build; the user check is
// _lib/auth.mjs (acct/auth.mjs). env: the D1 binding DB; RH_AUTH_URL and RH_AUTH_KEY once the shared login opens (until
// then accounts are closed and every call gets 503 'off').
import { progress } from '../_lib/progress.mjs';
import { limit, progressStore } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  return await limit(env, request, 'progress', 60) || progress(request, env, progressStore(env));
}
