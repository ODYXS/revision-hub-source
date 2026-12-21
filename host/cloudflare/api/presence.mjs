// Cloudflare Pages Function: /api/presence, a page saying it is open (once a minute). The work is in _lib/stats.mjs (acct/stats.mjs).
// env: the D1 binding DB, the STATS_SALT secret. 30 a minute per IP (a page pings once a minute); "Not now" on a review prompt (?notnow) and a cheat sheet's download (?download) have their own 30 each.
import { presence } from '../_lib/stats.mjs';
import { limit, statsStore } from '../_lib/d1.mjs';

export async function onRequest({ request, env }) {
  const q = new URL(request.url).searchParams;
  return (await limit(env, request, q.has('notnow') ? 'notnow' : q.has('download') ? 'download' : 'presence', 30)) || presence(request, env, statsStore(env));
}
