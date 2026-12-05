// Cloudflare D1, the binding DB: the reviews, the account progress and the per-IP request counts, in one SQLite database.
// D1 rather than KV: KV is eventually consistent (a review just posted could miss the list for up to a minute, when reviews
// must appear at once), its free plan allows 1,000 writes and 1,000 lists a day, and it cannot count atomically. D1 reads
// its own writes, allows 100,000 written rows a day, and counts a request in one statement.
// The tables are made on first use: a new database needs nothing but the binding.
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, t INTEGER NOT NULL, stars INTEGER NOT NULL, text TEXT NOT NULL, name TEXT NOT NULL, course TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS progress (uid TEXT PRIMARY KEY, doc TEXT NOT NULL, t INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, vid TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (day, vid))',
];
let made = false;   // once per isolate
async function open(env) {
  const db = env.DB; if (!db) throw new Error('no D1 binding named DB');
  if (!made) { await db.batch(SCHEMA.map(q => db.prepare(q))); made = true; }
  return db;
}

// one row per review (reviews.mjs)
export const reviewStore = env => ({
  list: async () => (await (await open(env)).prepare('SELECT id, t, stars, text, name, course FROM reviews').all()).results,
  add: async r => { await (await open(env)).prepare('INSERT INTO reviews (id, t, stars, text, name, course) VALUES (?, ?, ?, ?, ?, ?)').bind(r.id, r.t, r.stars, r.text, r.name, r.course).run(); },
  remove: async id => { await (await open(env)).prepare('DELETE FROM reviews WHERE id = ?').bind(id).run(); },
});

// one row per account: its results and time as JSON (progress.mjs)
export const progressStore = env => ({
  get: async id => { const row = await (await open(env)).prepare('SELECT doc FROM progress WHERE uid = ?').bind(id).first(); return row ? JSON.parse(row.doc) : null; },
  put: async (id, doc) => { await (await open(env)).prepare('INSERT INTO progress (uid, doc, t) VALUES (?, ?, ?) ON CONFLICT (uid) DO UPDATE SET doc = excluded.doc, t = excluded.t').bind(id, JSON.stringify(doc), Date.now()).run(); },
  remove: async id => { await (await open(env)).prepare('DELETE FROM progress WHERE uid = ?').bind(id).run(); },
});

// one row per visitor per Paris day (stats.mjs): the key is a salted hash, the last time seen
export const statsStore = env => ({
  beat: async (day, vid, t) => { await (await open(env)).prepare('INSERT INTO visits (day, vid, last) VALUES (?, ?, ?) ON CONFLICT (day, vid) DO UPDATE SET last = excluded.last').bind(day, vid, t).run(); },
  count: async (day, since) => {
    const db = await open(env);
    const now = (await db.prepare('SELECT COUNT(*) AS n FROM visits WHERE day = ? AND last >= ?').bind(day, since).first()).n;
    const today = (await db.prepare('SELECT COUNT(*) AS n FROM visits WHERE day = ?').bind(day).first()).n;
    return { now, today };
  },
  prune: async day => { await (await open(env)).prepare('DELETE FROM visits WHERE day < ?').bind(day).run(); },
});

// Netlify's rateLimit, the Cloudflare way (Pages Functions have no rate-limiting binding, and a WAF rule needs a custom
// domain): at most `max` requests a minute per IP address and route. Answers a 429 when over, else null. Only a hash of
// the IP is kept, and only for its minute. If counting fails, the request goes through: a broken counter must not take
// Ask AI down with it.
export async function limit(env, req, route, max) {
  const win = Math.floor(Date.now() / 60000), ip = req.headers.get('cf-connecting-ip') || '';
  try {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${route} ${ip} ${win}`));
    const k = [...new Uint8Array(hash).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
    const db = await open(env);
    const { n } = await db.prepare('INSERT INTO hits (k, n, until) VALUES (?, 1, ?) ON CONFLICT (k) DO UPDATE SET n = n + 1 RETURNING n').bind(k, (win + 1) * 60000).first();
    if (n === 1) await db.prepare('DELETE FROM hits WHERE until < ?').bind(Date.now()).run();   // a new window sweeps the old ones
    if (n <= max) return null;
  } catch (e) { return null; }
  return new Response(JSON.stringify({ error: 'busy', message: 'Too many requests in a minute. Wait a moment and try again.' }),
    { status: 429, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '60' } });
}
