// Push notifications for new big updates: /api/push
//   GET  ?latest → the message the service worker shows when a push arrives (the push itself carries no text): {id, title, body, url}
//   POST {action:'subscribe', sub} / {action:'unsubscribe', endpoint}: a visitor who said yes in the browser
//   POST {action:'send', title, body} → admin only (the STATS_ADMIN_EMAIL account): stores the message and pushes it to the
//        first batch of subscribers; {action:'send'} again pushes the next batch of the same message until remaining is 0
// A push is an empty POST to the browser's push service, signed with VAPID (RFC 8292): env.VAPID_PRIVATE is the private key as
// a JWK (secret), the public key is baked into the page (build_site.py). Only the known browser push services are called.
// store: subscribe(sub), unsubscribe(endpoint), drop(endpoint), pending(msgId, n), remaining(msgId), done(endpoint, msgId),
//        count(), message(), setMessage(m)
import { accountsOpen, currentUser } from './auth.mjs';

const VAPID_PUBLIC = "BMaSnd3l76YXHOmgbVZ8oAUajYNQ1HlsG2CHgwZH64Maclbdrva0fRd_UFdgpTpT7Ispobn943jzWosHC_VT45Q";   // build_site.py writes the public key here
const SUBJECT = 'mailto:support@revision-hub.fr';
const BATCH = 40;          // the free plan allows 50 outgoing requests per function call
const HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
const json = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const fail = (status, error, message) => json(status, { error, message });
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = s => b64(new TextEncoder().encode(s));

function okEndpoint(u, env) {
  let x; try { x = new URL(u); } catch (e) { return false; }
  if (u.length > 600) return false;
  if (env.PUSH_ALLOW_LOCAL && /^(localhost|127\.0\.0\.1)$/.test(x.hostname)) return true;
  return x.protocol === 'https:' && HOSTS.some(r => r.test(x.hostname));
}
async function isAdmin(req, env) {
  if (!/^Bearer /i.test(req.headers.get('authorization') || '') || !accountsOpen(env) || !env.STATS_ADMIN_EMAIL) return false;
  let u = null; try { u = await currentUser(req, env); } catch (e) {}
  return !!u && (u.email || '').toLowerCase() === env.STATS_ADMIN_EMAIL.trim().toLowerCase();
}
async function vapidKey(env) {
  const jwk = JSON.parse(env.VAPID_PRIVATE);
  return crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}
async function authFor(key, aud, pub) {
  const head = text(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), claims = text(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT }));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head + '.' + claims));
  return 'vapid t=' + head + '.' + claims + '.' + b64(sig) + ', k=' + pub;
}

// a path on this site only: a stored message cannot send the notification click to another site
const sitePath = u => (typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') && !u.startsWith('/\\')) ? u : '/#patches';

export async function push(req, env, store) {
  const url = new URL(req.url), pub = env.VAPID_PUBLIC || VAPID_PUBLIC;
  if (req.method !== 'GET') {
    // the browser sends Origin; a missing one is refused, same as Ask AI, so a script cannot subscribe or send
    const origin = req.headers.get('origin');
    if (!origin) return fail(403, 'origin', 'Not allowed.');
    let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
    if (oh !== url.host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh)) return fail(403, 'origin', 'Not allowed.');
  }
  if (req.method === 'GET') {
    try {
      const m = await store.message();
      return json(200, m ? { id: m.id, title: m.title, body: m.body, url: sitePath(m.url) } : { id: 0, title: '', body: '', url: '/#patches' });
    } catch (e) { return fail(500, 'storage', 'Not available.'); }
  }
  if (req.method !== 'POST') return fail(405, 'method', 'Method not allowed.');
  let b; try { b = await req.json(); } catch (e) { return fail(400, 'bad', 'Invalid request.'); }
  const action = b && b.action;

  if (action === 'subscribe') {
    const s = b.sub || {}, k = s.keys || {};
    if (!okEndpoint(String(s.endpoint || ''), env) || typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 200 || k.auth.length > 100) return fail(400, 'bad', 'Invalid subscription.');
    try { await store.subscribe({ endpoint: s.endpoint, p256dh: k.p256dh, auth: k.auth, t: Date.now() }); } catch (e) { return fail(500, 'storage', 'Could not save.'); }
    return json(201, { ok: true });
  }
  if (action === 'unsubscribe') {
    try { await store.unsubscribe(String(b.endpoint || '')); } catch (e) { return fail(500, 'storage', 'Could not save.'); }
    return json(200, { ok: true });
  }
  if (action === 'send') {
    if (!(await isAdmin(req, env))) return fail(403, 'admin', 'Not allowed.');
    if (!pub || !env.VAPID_PRIVATE) return fail(500, 'config', 'Push keys are not set.');
    let m = await store.message();
    if (b.title) {
      const title = String(b.title).slice(0, 80).trim(), body = String(b.body || '').slice(0, 160).trim();
      if (!title) return fail(400, 'bad', 'A title is needed.');
      m = { id: Date.now(), title, body, url: '/#patches' }; await store.setMessage(m);
    }
    if (!m || !m.id) return fail(400, 'bad', 'No message to send.');
    let key; try { key = await vapidKey(env); } catch (e) { return fail(500, 'config', 'Push keys are not valid.'); }
    const list = await store.pending(m.id, BATCH), auth = {};
    let sent = 0, gone = 0, failed = 0;
    await Promise.all(list.map(async s => {
      try {
        const aud = new URL(s.endpoint).origin; auth[aud] = auth[aud] || await authFor(key, aud, pub);
        const r = await fetch(s.endpoint, { method: 'POST', headers: { authorization: auth[aud], ttl: '86400', urgency: 'normal', 'content-length': '0' } });
        if (r.status === 404 || r.status === 410) { gone++; await store.drop(s.endpoint); }
        else if (r.ok) { sent++; await store.done(s.endpoint, m.id); }
        else { failed++; await store.done(s.endpoint, m.id); }   // not retried for this message
      } catch (e) { failed++; await store.done(s.endpoint, m.id); }
    }));
    const left = await store.remaining(m.id);
    return json(200, { sent, gone, failed, remaining: left, total: await store.count() });
  }
  return fail(400, 'bad', 'Unknown action.');
}
