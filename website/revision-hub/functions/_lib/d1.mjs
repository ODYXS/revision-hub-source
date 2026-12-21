// Cloudflare D1, the binding DB: the reviews, the account progress and the per-IP request counts, in one SQLite database.
// D1 rather than KV: KV is eventually consistent (a review just posted could miss the list for up to a minute, when reviews
// must appear at once), its free plan allows 1,000 writes and 1,000 lists a day, and it cannot count atomically. D1 reads
// its own writes, allows 100,000 written rows a day, and counts a request in one statement.
// The tables are made on first use: a new database needs nothing but the binding.
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, t INTEGER NOT NULL, stars INTEGER NOT NULL, text TEXT NOT NULL, name TEXT NOT NULL, course TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS progress (uid TEXT PRIMARY KEY, doc TEXT NOT NULL, t INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS push (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, t INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS pushmsg (id INTEGER NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, url TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, vid TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (day, vid))',
  'CREATE TABLE IF NOT EXISTS visitdays (day TEXT PRIMARY KEY, n INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS notnow (day TEXT PRIMARY KEY, clicks INTEGER NOT NULL, people INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS downloads (day TEXT NOT NULL, course TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, course))',
];
let made = false;   // once per isolate
async function open(env) {
  const db = env.DB; if (!db) throw new Error('no D1 binding named DB');
  if (!made) {
    await db.batch(SCHEMA.map(q => db.prepare(q)));
    try { await db.prepare('ALTER TABLE reviews ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0').run(); } catch (e) {}   // a table made before reviews could be hidden (a new one already has the column)
    try { await db.prepare('ALTER TABLE reviews ADD COLUMN verified INTEGER NOT NULL DEFAULT 0').run(); } catch (e) {}   // same for the account checkmark
    made = true;
  }
  return db;
}

// one row per review (reviews.mjs)
export const reviewStore = env => ({
  list: async () => (await (await open(env)).prepare('SELECT id, t, stars, text, name, course, hidden, verified FROM reviews').all()).results,
  add: async r => { await (await open(env)).prepare('INSERT INTO reviews (id, t, stars, text, name, course, verified) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(r.id, r.t, r.stars, r.text, r.name, r.course, r.verified ? 1 : 0).run(); },
  remove: async id => { await (await open(env)).prepare('DELETE FROM reviews WHERE id = ?').bind(id).run(); },
  setHidden: async (id, hidden) => { await (await open(env)).prepare('UPDATE reviews SET hidden = ? WHERE id = ?').bind(hidden ? 1 : 0, id).run(); },
});

// push subscriptions (one row per browser that said yes) and the latest message (push.mjs)
export const pushStore = env => ({
  subscribe: async s => { await (await open(env)).prepare('INSERT INTO push (endpoint, p256dh, auth, t) VALUES (?, ?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth').bind(s.endpoint, s.p256dh, s.auth, s.t).run(); },
  unsubscribe: async e => { await (await open(env)).prepare('DELETE FROM push WHERE endpoint = ?').bind(e).run(); },
  drop: async e => { await (await open(env)).prepare('DELETE FROM push WHERE endpoint = ?').bind(e).run(); },
  pending: async (id, n) => (await (await open(env)).prepare('SELECT endpoint FROM push WHERE sent <> ? LIMIT ?').bind(id, n).all()).results,
  remaining: async id => (await (await open(env)).prepare('SELECT COUNT(*) AS n FROM push WHERE sent <> ?').bind(id).first()).n,
  done: async (e, id) => { await (await open(env)).prepare('UPDATE push SET sent = ? WHERE endpoint = ?').bind(id, e).run(); },
  count: async () => (await (await open(env)).prepare('SELECT COUNT(*) AS n FROM push').first()).n,
  message: async () => (await (await open(env)).prepare('SELECT id, title, body, url FROM pushmsg LIMIT 1').first()) || null,
  setMessage: async m => { const db = await open(env); await db.batch([db.prepare('DELETE FROM pushmsg'), db.prepare('INSERT INTO pushmsg (id, title, body, url) VALUES (?, ?, ?, ?)').bind(m.id, m.title, m.body, m.url)]); },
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
  count: async (day, since, weekStart) => {
    const db = await open(env);
    const now = (await db.prepare('SELECT COUNT(*) AS n FROM visits WHERE day = ? AND last >= ?').bind(day, since).first()).n;
    const today = (await db.prepare('SELECT COUNT(*) AS n FROM visits WHERE day = ?').bind(day).first()).n;
    const week = (await db.prepare('SELECT COUNT(DISTINCT vid) AS n FROM visits WHERE day >= ?').bind(weekStart).first()).n;
    return { now, today, week };
  },
  // "Not now" on a review prompt: two plain counts a day, every click and the first one of each device
  declined: async (day, first) => { await (await open(env)).prepare('INSERT INTO notnow (day, clicks, people) VALUES (?, 1, ?) ON CONFLICT (day) DO UPDATE SET clicks = clicks + 1, people = people + excluded.people').bind(day, first ? 1 : 0).run(); },
  notnow: async week => (await open(env)).prepare('SELECT COALESCE(SUM(people), 0) AS people, COALESCE(SUM(clicks), 0) AS clicks, COALESCE(SUM(CASE WHEN day >= ? THEN clicks END), 0) AS week FROM notnow').bind(week).first(),
  // the cheat sheets downloaded: a plain count a day and a course
  downloaded: async (day, course) => { await (await open(env)).prepare('INSERT INTO downloads (day, course, n) VALUES (?, ?, 1) ON CONFLICT (day, course) DO UPDATE SET n = n + 1').bind(day, course).run(); },
  downloads: async week => (await open(env)).prepare('SELECT COALESCE(SUM(n), 0) AS total, COALESCE(SUM(CASE WHEN day >= ? THEN n END), 0) AS week FROM downloads').bind(week).first(),
  // the days older than `day`: each one's total goes to visitdays (a plain number), then its hashes are deleted, both or neither
  prune: async day => {
    const db = await open(env);
    await db.batch([
      db.prepare('INSERT INTO visitdays (day, n) SELECT day, COUNT(*) FROM visits WHERE day < ? GROUP BY day ON CONFLICT (day) DO UPDATE SET n = MAX(n, excluded.n)').bind(day),
      db.prepare('DELETE FROM visits WHERE day < ?').bind(day),
    ]);
  },
  // the admin's infographics: totals only, worked out by the database (a Function has 10 ms of CPU). `since` opens the 30 days, `week` the last 7.
  // Study time is in progress.doc: { dev: { device: { day: { course: seconds } } } }
  insights: async (since, week) => {
    const db = await open(env), first = async (q, ...a) => (await (a.length ? db.prepare(q).bind(...a) : db.prepare(q)).first()).n;
    const TIME = "progress p, json_each(p.doc, '$.dev') dev, json_each(dev.value) d, json_each(d.value) c";
    return {
      days: (await db.prepare('SELECT day, n FROM visitdays WHERE day >= ?1 UNION ALL SELECT day, COUNT(*) AS n FROM visits WHERE day >= ?1 GROUP BY day ORDER BY day').bind(since).all()).results,
      courses: (await db.prepare(`SELECT c.key AS course, SUM(c.value) AS s FROM ${TIME} WHERE d.key >= ? GROUP BY c.key`).bind(since).all()).results,
      saved: await first('SELECT COUNT(*) AS n FROM progress'),
      active: await first(`SELECT COUNT(DISTINCT p.uid) AS n FROM ${TIME} WHERE d.key >= ?`, week),
      push: await first('SELECT COUNT(*) AS n FROM push'),
    };
  },
});

// Shared counters on the hits table. Only a hash of the bucket is kept.
// limit: at most `max` a minute. opt.who, when set, is the logged-in account, so a campus sharing one address does not
// share one bucket; otherwise the caller's address is used. opt.closed: a broken counter refuses the call (the AI
// routes). Left unset, a broken counter lets the call through, as before.
// daily: at most `max` in one UTC day for a named bucket (one account, or the shared anonymous pool, or one address).
const counted = (status, error, message, retry) => new Response(JSON.stringify({ error, message }),
  { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(retry ? { 'retry-after': retry } : {}) } });
async function hit(env, seed, until) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed));
  const k = [...new Uint8Array(hash).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
  const db = await open(env);
  const { n } = await db.prepare('INSERT INTO hits (k, n, until) VALUES (?, 1, ?) ON CONFLICT (k) DO UPDATE SET n = n + 1 RETURNING n').bind(k, until).first();
  if (n === 1) await db.prepare('DELETE FROM hits WHERE until < ?').bind(Date.now()).run();   // a new window sweeps the old ones
  return n;
}
export async function limit(env, req, route, max, opt = {}) {
  const win = Math.floor(Date.now() / 60000), who = opt.who || req.headers.get('cf-connecting-ip') || '';
  try {
    const n = await hit(env, `${route}\n${who}\n${win}`, (win + 1) * 60000);
    if (n <= max) return null;
  } catch (e) {
    return opt.closed ? counted(503, 'busy', 'The assistant is not available right now. Try again in a minute.') : null;
  }
  return counted(429, 'busy', 'Too many requests in a minute. Wait a moment and try again.', '60');
}
export async function daily(env, bucket, max, opt = {}) {
  const day = new Date().toISOString().slice(0, 10), until = Date.parse(day + 'T00:00:00Z') + 86400000;
  try {
    const n = await hit(env, `day\n${bucket}\n${day}`, until);
    if (n <= max) return null;
  } catch (e) {
    return opt.closed ? counted(503, 'busy', 'The assistant is not available right now. Try again in a minute.') : null;
  }
  return counted(429, 'daily', opt.message || 'The free limit for today is used up. Come back tomorrow.');
}
