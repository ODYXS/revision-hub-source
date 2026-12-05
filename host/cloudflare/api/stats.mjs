// Cloudflare Pages Function: /api/stats, the visitor counts for the admin only. The work is in _lib/stats.mjs (acct/stats.mjs).
// env: the D1 binding DB, STATS_ADMIN_EMAIL, STATS_SALT (secrets). 60 a minute per IP.
import { stats } from '../_lib/stats.mjs';
import { limit, statsStore } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  return (await limit(env, request, 'stats', 60)) || stats(request, env, statsStore(env));
}
