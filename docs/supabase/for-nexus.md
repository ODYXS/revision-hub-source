# Shared accounts: what Nexus's site needs to do

Revision Hub and Nexus share one login (Supabase Auth). Each site keeps its own progress. To use the same accounts, Nexus
calls the same Supabase project, in the same way:

- **Project:** `https://dpmnavzzpdkyjstwenib.supabase.co` (Auth API: `…/auth/v1`), publishable key
  `sb_publishable_e1Jn1HhB2Kbntyzp4UwJbg_4rHqlZt1`, sent as the `apikey` header on every call. The publishable key is public
  by design. The secret key must never be in a browser or a site's files.
- **Your address in the Redirect URLs:** `https://nexus-revision.com/` is in the project's list, exactly as written (Supabase
  › Authentication › URL Configuration). Send that address as `redirect_to`; if your account page lives at another path, ask
  for `https://nexus-revision.com/**` to be added instead.
- **`redirect_to`:** pass your own address (no `#` in it) when registering (`POST /signup?redirect_to=…`), for a forgotten
  password (`POST /recover?redirect_to=…`) and for Google (`GET /authorize?provider=google&redirect_to=…`, with PKCE).
- **The e-mails are shared,** so your page at that address must handle what they link to:
  - `#token_hash=…&type=email` (confirm an account) and `#token_hash=…&type=recovery` (choose a new password), both with
    `POST /auth/v1/verify` and JSON `{ "type": "email" | "recovery", "token_hash": "…" }`. With supabase-js:
    `supabase.auth.verifyOtp({ type, token_hash })`.
  - Please check the link only when the person clicks (a "Confirm my account" button, or on saving the new password), not
    as the page loads: university mail scanners open links first and would use them up.
- **Log out with `scope=local`** (`POST /logout?scope=local`; supabase-js: `signOut({ scope: 'local' })`), so logging out of
  one site does not log the person out of the other.
- **The person's name** goes in user metadata as `full_name` (`data: { full_name }` at sign-up), so both sites greet them
  by the same name. Google sign-in fills it in by itself.
- **`rh_terms` in user metadata** is the date of Revision Hub's terms of use the person accepted (since 3 November 2026):
  leave it as it is. To record that someone accepted Nexus's own terms, use a key of your own (for example `nx_terms`).
- **Accounts can be deleted** from Revision Hub's dashboard (Delete my account): the person's Supabase user is then
  gone on both sites. If your site keeps data under the user id, delete it when that user no longer exists. To offer the
  same button, call `POST /rest/v1/rpc/delete_my_account` with the person's token: the function is already in the project.
- **Before registering,** show a short notice that the account also works on Revision Hub (https://revision-hub.fr/), that
  it is kept by Zadig Colin with Supabase in the EU, and that each site keeps its own progress.
- **Your legal notice** should name Supabase as the login service (accounts stored in Stockholm, Sweden) and, if you offer
  Google sign-in, say that Google gives the login service the person's name, e-mail address and profile picture.

Questions: support@revision-hub.fr
