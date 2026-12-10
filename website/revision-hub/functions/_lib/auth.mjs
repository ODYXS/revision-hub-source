// Who is calling? The one place on the server that knows the login service: /api/progress asks it.
// The login service is Supabase Auth, whose project build_site.py writes here (SUPABASE_URL, SUPABASE_KEY: the
// publishable key, public by design). The host's env can point elsewhere, and wins when set (only the dev server sets it):
//   RH_AUTH_URL  the login service's GoTrue API, whose /user answers "whose token is this": Supabase
//                https://<ref>.supabase.co/auth/v1, the dev server its stand-in at /auth/v1
//   RH_AUTH_KEY  sent as the apikey header
// Neither: accounts are closed.
const SUPABASE = { url: "https://dpmnavzzpdkyjstwenib.supabase.co", key: "sb_publishable_e1Jn1HhB2Kbntyzp4UwJbg_4rHqlZt1" };

const service = env => env.RH_AUTH_URL ? { url: env.RH_AUTH_URL.replace(/\/$/, ''), key: env.RH_AUTH_KEY || '' }
  : SUPABASE.url ? { url: SUPABASE.url + '/auth/v1', key: SUPABASE.key } : null;
export const accountsOpen = env => !!service(env);

// the user behind the request's Bearer token, { id, email, name }, or null; nothing but the token is trusted from the browser
export async function currentUser(req, env) {
  const h = req.headers.get('authorization') || '', s = service(env);
  if (!s || !/^Bearer [\w.-]{10,4096}$/.test(h)) return null;
  try {
    const r = await fetch(s.url + '/user', { headers: Object.assign({ authorization: h }, s.key ? { apikey: s.key } : null) });
    if (!r.ok) return null;
    const u = await r.json();
    const m = (u && u.user_metadata) || {}, nm = m.full_name || m.name;   // the name given at registration (or by Google)
    return u && typeof u.id === 'string' && /^[\w-]{6,64}$/.test(u.id) ? { id: u.id, email: typeof u.email === 'string' ? u.email : '', name: typeof nm === 'string' ? nm : '' } : null;
  } catch (e) { return null; }
}
