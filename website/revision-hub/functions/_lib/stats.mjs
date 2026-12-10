// Visitors: how many are on the site now and how many came today. Two routes, host-neutral:
//   POST /api/presence → a page says it is open (every minute, base/base.js). Nothing about the visitor is kept: the
//                        server stores, per Paris day, a hash of (STATS_SALT, day, IP, browser), so one visitor counts once a day.
//   GET  /api/stats    → the counts (now, today, week = distinct visitors over the last 7 Paris days), for the admin only: the login's e-mail must be STATS_ADMIN_EMAIL, else 403 (the
//                        hub's dashboard shows the card only when this answers 200).
// env: STATS_SALT (a long random secret; without it presence is off), STATS_ADMIN_EMAIL. The login is checked by currentUser (auth.mjs).
import { accountsOpen, currentUser } from './auth.mjs';

const NOW_WINDOW = 150_000;   // seen in the last 2.5 minutes = on the site now (a page pings every minute, a hidden tab not at all)
const KEEP_DAYS = 7;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, error, message) => json(status, { error, message });

// the day in Paris, YYYY-MM-DD (the admin's day, not UTC's)
const parisDay = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));

// the visitor's key for the day: a hash, never the address or the browser string
async function visitor(req, env, day) {
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '', ua = req.headers.get('user-agent') || '';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([env.STATS_SALT, day, ip, ua].join('\n')));
  return [...new Uint8Array(d).slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function presence(req, env, store) {
  if (req.method !== 'POST') return fail(405, 'method', 'Method not allowed.');
  const origin = req.headers.get('origin');
  if (origin) {   // only from the site itself (the same check as the other POST routes)
    let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
    if (oh !== new URL(req.url).host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh)) return fail(403, 'origin', 'Not allowed.');
  }
  if (!env.STATS_SALT) return fail(503, 'off', 'Not counted here.');
  const now = Date.now(), day = parisDay(now);
  try { await store.beat(day, await visitor(req, env, day), now); } catch (e) { return fail(500, 'storage', 'Not counted.'); }
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

export async function stats(req, env, store) {
  if (req.method !== 'GET') return fail(405, 'method', 'Method not allowed.');
  if (!accountsOpen(env)) return fail(503, 'off', 'Accounts are not available right now.');
  const u = await currentUser(req, env);
  if (!u || !env.STATS_ADMIN_EMAIL || (u.email || '').toLowerCase() !== env.STATS_ADMIN_EMAIL.trim().toLowerCase()) return fail(403, 'forbidden', 'Not available.');
  const now = Date.now(), day = parisDay(now);
  try {
    const counts = await store.count(day, now - NOW_WINDOW, parisDay(now - (KEEP_DAYS - 1) * 864e5));
    await store.prune(parisDay(now - KEEP_DAYS * 864e5));
    return json(200, { now: counts.now, today: counts.today, week: counts.week });
  } catch (e) { return fail(500, 'storage', 'Not available right now.'); }
}
