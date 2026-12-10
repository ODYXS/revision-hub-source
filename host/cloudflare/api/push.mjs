// Cloudflare Pages Function: /api/push, browser notifications for new big updates. The work is in _lib/push.mjs (acct/push.mjs).
// env: the D1 binding DB, the secret VAPID_PRIVATE (JWK), STATS_ADMIN_EMAIL (who may send). 60 a minute per IP.
import { push } from '../_lib/push.mjs';
import { limit, pushStore } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') { const l = await limit(env, request, 'push', 60); if (l) return l; }
  return push(request, env, pushStore(env));
}
