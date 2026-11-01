// Who is calling? The one place on the server that knows the login service: /api/progress asks it, and the shared login
// (Supabase) is swapped in here. It reads two settings from the host's env:
//   RH_AUTH_URL  the login service's GoTrue API, whose /user answers "whose token is this": Supabase
//                https://<ref>.supabase.co/auth/v1, Netlify Identity https://<site>/.netlify/identity, the dev server its stand-in
//   RH_AUTH_KEY  sent as the apikey header when set (Supabase's publishable key)
// No RH_AUTH_URL: accounts are closed (Cloudflare until the shared login opens).

export const accountsOpen = env => !!env.RH_AUTH_URL;

// the user behind the request's Bearer token, { id }, or null; nothing but the token is trusted from the browser
export async function currentUser(req, env) {
  const h = req.headers.get('authorization') || '';
  if (!accountsOpen(env) || !/^Bearer [\w.-]{10,4096}$/.test(h)) return null;
  try {
    const r = await fetch(env.RH_AUTH_URL.replace(/\/$/, '') + '/user', { headers: Object.assign({ authorization: h }, env.RH_AUTH_KEY ? { apikey: env.RH_AUTH_KEY } : null) });
    if (!r.ok) return null;
    const u = await r.json();
    return u && typeof u.id === 'string' && /^[\w-]{6,64}$/.test(u.id) ? { id: u.id } : null;
  } catch (e) { return null; }
}
