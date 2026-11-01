# Shared login with a friend's site (Supabase Auth)

Status: draft, 25 October 2026, not yet approved. The user chose "a login service both sites use (like Supabase Auth)",
then: "Share only the login. Each site keeps its own progress."

Update, 1 November 2026: the site is moving to Cloudflare Pages. Progress is stored in D1 (Netlify Blobs only in the Netlify
layout), and the progress function's `who()` became `currentUser(request, env)` in `acct/auth.mjs`, shared by both hosts.
It already reads `RH_AUTH_URL` and `RH_AUTH_KEY`, with `RH_AUTH_URL` as the auth API base itself
(`https://<ref>.supabase.co/auth/v1`, not the project address), and answers 503 `off` when it is unset. On Cloudflare these
are secrets on the Pages project; the dev server sets them to its stand-in.

## Why

A friend of the user is building a revision website with the same purpose. They want one account to work on both sites:
someone who registers on either site can log in on the other with the same e-mail and password. Each Netlify site's
Identity has its own user list and cannot share it, so both sites move to one login service that they both call.

Accounts are not live yet: HANDOFF.md still lists "Switch on Netlify Identity" as an open step. No accounts and no saved
progress need moving.

## What the user decided

- **One shared login service: Supabase Auth.**
- **Only the login is shared.** Each site keeps its own progress: this site keeps `/api/progress` and Netlify Blobs, and its
  dashboard shows only this site's results and time.
- **Standing rules that apply here:**
  - no external scripts and no extra libraries (so no supabase-js);
  - never rename `rh-auth-v1` or `rh-history-v1`;
  - `GROQ_API_KEY` never goes in files;
  - build, then run all the tests, before a change is called done; check 360, 390 and 1280 px;
  - the left-side Ask AI button must not hide controls;
  - one grouped deploy, only when the user asks.

## Goals

- Register, confirm, log in, stay logged in, reset a forgotten password and log out, with the same screens and messages as
  today, now against the shared Supabase project.
- An account made on either site works on the other.
- Logging out of one site does not log the person out of the other.
- Before registering, people are told that the account also works on the other site, and who holds it.
- Everything can be tested locally without Supabase (the dev server's stand-in). Optionally, it can also be tested against
  the real project before the deploy, so no deploy credits are spent finding a setup mistake.

## Non-goals

- Shared progress, or one dashboard for both sites.
- Being logged in on both sites after logging in on one (single sign-on). Each site keeps its own session.
- Google or other social logins, e-mailed login links, changing the e-mail address.
- Deleting the account from the page. "Delete my saved progress" stays as it is and deletes this site's progress only. The
  project owner deletes an account on request (Supabase → Authentication → Users).
- Paid plans or subscriptions shared across the sites.
- A full privacy page listing everything the site keeps (accounts, progress, reviews, Ask AI questions). It is advisable,
  but it is a separate task.

## Anti-goals (failures even if everything else works)

- Logging out on one site logs the person out on the other. Supabase's default logout ends every session the person has,
  so this would happen unless the logout asks for this session only.
- Real students never receive the confirmation e-mail. Supabase's built-in e-mail only reaches the project's own team, at
  2 messages an hour.
- A university mail scanner opens the link before the student does and uses it up, so the student is told it has expired.
  Microsoft Safe Links does this, and student mail is often on Microsoft 365.
- A paused free project silently breaks login on both sites. Supabase pauses a free project after a week without activity
  until someone restores it by hand.
- The project's secret key in any file of the site or in the browser.

## How it works

### The login service

- **One Supabase project, in an EU region.**
  - Both sites call its Auth API, `https://<ref>.supabase.co/auth/v1`, directly with `fetch`.
  - That is how the site calls Netlify Identity today. Supabase Auth is built on the same GoTrue engine, so the calls are
    close to the current ones.
- **Every call sends the project's publishable key in an `apikey` header.**
  - The publishable key (`sb_publishable_…`) is public by design: it identifies the project, not a person, and it lives in
    the site's files.
  - This site never uses the project's secret key.
- **Supabase settings:**
  - Confirm email on;
  - Allow new users to sign up on;
  - minimum password length 8, the form's own rule;
  - Site URL: this site's address;
  - Redirect URLs: this site's address, the friend's site's address, and `http://localhost:8766/`.
- **Custom SMTP:** an e-mail service such as Brevo, with a sender address both sites agree on.
- **The two e-mail templates link back to whichever site the person used.**
  - Confirm signup: `{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=email`
  - Reset password: `{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=recovery`
  - One template serves both sites and both languages, so each e-mail names both sites and is written in English, then
    French.

### Configuration in one place

- **Settings in `build_site.py`.** Three settings sit next to `GOATCOUNTER`:
  - `SUPABASE_URL`, e.g. `'https://abcd1234.supabase.co'`;
  - `SUPABASE_KEY`, the publishable key;
  - `PARTNER = ('<site name>', '<https address>')`, used by the sign-up notice.
- **The build fills them in.** It writes them into the page script (`base/progress.js`) and into the progress function
  (`acct/progress.mjs`), where each has a placeholder. With one place to change, there is no Netlify environment variable
  to keep in step.
- **While `SUPABASE_URL` is empty,** the site still builds and works, and every account action says the `off` message. That
  message changes from "Accounts are not switched on yet. Try again later." to "Accounts are not available right now. Try
  again later.", so it also covers a paused project. French: "Les comptes ne sont pas disponibles pour le moment. Réessaie
  plus tard."
- **The progress function also reads `RH_AUTH_URL` and `RH_AUTH_KEY`** from its environment. When they are set they win,
  and only the dev server sets them. The names are deliberately not `SUPABASE_URL`, which Netlify's Supabase extension sets
  on its own.

### The page: `base/progress.js` (RH.auth)

Its interface stays the same:
- `RH.auth.user`, `token`, `signup`, `login`, `verify`, `recover`, `setPassword` and `logout`;
- the `AuthError` codes `wrong`, `unconfirmed`, `exists`, `weak`, `expired`, `busy`, `off`, `network` and `error`;
- the session in `rh-auth-v1`, with the same shape `{ at, rt, exp, id, email, name }`.

The page decides which address to call:
- on `localhost` or `127.0.0.1`, the base is the dev server's `/auth/v1`; when `SUPABASE_KEY` is empty it sends
  `sb_publishable_dev` as the key;
- anywhere else, the base is `SUPABASE_URL + '/auth/v1'`.

`redirect_to` is always `location.origin + '/'`, the hub, where the account view is.

| Action | Request | What the page does with the reply |
|---|---|---|
| Register | `POST /signup?redirect_to=…` with JSON `{ email, password, data: { full_name } }` | If the reply holds an `access_token`, the person is logged in (`confirm: false`). Otherwise the reply is the user itself. If that user has an empty `identities` list, the e-mail already has a confirmed account: `exists`. Anything else means an e-mail is on its way (`confirm: true`); Supabase also sends it again to an address that registered but never confirmed. |
| Log in | `POST /token?grant_type=password` with JSON `{ email, password }` | The reply holds the tokens and `user`. |
| Keep the session fresh | `POST /token?grant_type=refresh_token` with JSON `{ refresh_token }` | Same as today: on any failure except `network`, the session is dropped. |
| Use an e-mailed link | `POST /verify` with JSON `{ type, token_hash }`, where `type` is `email` or `recovery` | The reply holds the tokens and `user`. |
| Forgotten password | `POST /recover?redirect_to=…` with JSON `{ email }` | Nothing to read. |
| New password | `PUT /user` with JSON `{ password }` and the Bearer token | Nothing to read. |
| Log out | `POST /logout?scope=local` with the Bearer token | `local` ends this session only, so the other site's session stays. |
| Who is this | `GET /user` with the Bearer token | The user. |

**Turning errors into codes.** The page reads `error_code` first, or `code` when it is text:
- `invalid_credentials` → `wrong`;
- `email_not_confirmed` → `unconfirmed`;
- `user_already_exists` or `email_exists` → `exists`;
- `weak_password` → `weak`;
- `otp_expired`, `bad_jwt`, `session_not_found`, `session_expired`, `refresh_token_not_found` or
  `refresh_token_already_used` → `expired`;
- `over_email_send_rate_limit`, `over_request_rate_limit`, or any 429 → `busy`;
- any 5xx, which includes a paused project, or an empty `SUPABASE_URL` → `off`.

Anything else falls back to today's message matching, then `error`. A failed `fetch` stays `network`.

### The e-mailed links: `hub/hub.js` and `hub_template.html`

- **The hub recognises the new links.** `#token_hash=…&type=email` and `#token_hash=…&type=recovery` replace
  `#confirmation_token=` and `#recovery_token=`. The hub clears the link from the address bar at once and leaves
  `#account`, as it does now.
- **No link is used when the page loads,** so a mail scanner that opens it first cannot use it up.
- **Confirming an account takes one click.**
  - The account card opens in a new mode, `confirm`, with no fields:
    - its title is "Confirm your account";
    - its line is "One click and your account is ready.";
    - its button is "Confirm my account".
  - The click calls `RH.auth.verify('email', hash)`. Then the dashboard opens with "Your account is confirmed. Welcome!",
    as now.
  - French: "Confirme ton compte", "Un clic et ton compte est prêt.", "Confirmer mon compte".
- **Resetting a password checks the link only on submit.**
  - The card opens the new-password form straight away, as it does now.
  - The hub keeps the link's hash in memory and does nothing with it until the student submits the new password. Then it
    calls `verify('recovery', hash)`, then `setPassword`.
  - If verify fails, the card shows "This link has expired or was already used. Ask for a new one." and then the
    forgotten-password form, as now.
- **The register mode gets a notice** under the Create account button, shown in that mode only:
  - English: "Your account also works on {partner}. It is kept by {holder} with Supabase, in the EU. Each site keeps its
    own progress."
  - `{partner}` links to `PARTNER`'s address.
  - The translator swaps whole text nodes, so the link is its own element and each text piece around it gets its own
    dictionary line.
  - While `PARTNER` is empty, the notice is not shown.
  - The exact `{holder}` wording is open (see the end of this document).
- **The account card's footer line stays as it is.** It already reads "Accounts are handled by a separate login service:
  the hub never stores your password." The user asked for this change on 25 October, and the line names no service, so it
  stays true after the switch.
- **Every new and changed line gets its French** in `i18n/fr/10_core.txt`, in the site's "tu" voice.

### The progress function: `acct/progress.mjs`

- **Only `who()` changes.** It asks `<auth URL>/auth/v1/user`, with the `apikey` header and the caller's Bearer token.
- **When no auth URL is configured,** the function answers 503 `{ error: 'off' }`. The page then shows this device's
  history, as it does for any failed sync.
- **Nothing else changes:**
  - Supabase's user ids (UUIDs) pass the current id check;
  - there is one Blobs entry per user, `u/<id>`;
  - the origin check, limits and rate limit stay as they are.
- A token issued on the friend's site is accepted here too, because it is the same person. They get their own entry for
  this site.

### The dev server: `dev/devserver.mjs`

- **Without `RH_AUTH_URL` in its environment, it stands in for Supabase at `/auth/v1`:**
  - it uses Supabase's formats: JSON bodies, `?grant_type=` on `/token`, and `?redirect_to=` on `/signup` and `/recover`;
  - errors carry `error_code`;
  - registering behaves like the table above. Registering again before confirming sends the e-mail again. Registering
    again after confirming returns a user with an empty `identities` list.
  - `/verify` works by `token_hash`, and `/logout` reads `?scope=`;
  - a call without an `apikey` header gets a 401;
  - `/auth/v1/__mail?email=…` gives the last e-mailed link as a full address, `<redirect_to>#token_hash=…&type=…`;
  - `/auth/v1/__log` lists the scope of each logout and the `redirect_to` of each signup and recover, for the tests;
  - an e-mail containing `ratelimit` gets `over_email_send_rate_limit` (429), and one containing `outage` gets a 503;
  - it sets `RH_AUTH_URL=http://localhost:<port>` and `RH_AUTH_KEY` for the progress function, the way it sets
    `GROQ_API_KEY` today.
- **With `RH_AUTH_URL` and `RH_AUTH_KEY` set, it uses the real project:**
  - it forwards `/auth/v1/*` to the real project, using that key, instead of standing in;
  - the progress function uses the same project;
  - this is for one real check before the deploy. E-mails are really sent, and `http://localhost:8766/` must be in the
    Redirect URLs.

### Tests: `tests/account_test.py`

Every current check stays, updated for the new links, the Confirm button and `/auth/v1/__mail`. New and changed checks:

- **Registering twice:**
  - before confirming, the second try says "Almost there…" again;
  - after confirming, it says "already has an account".
- **Confirming:**
  - opening the confirmation link does not confirm the account;
  - logging in before clicking Confirm my account says "Confirm your e-mail first";
  - after the click, the dashboard opens with the welcome note.
- **Resetting:**
  - the reset link is not used until the new password is submitted: opening it twice still works;
  - a used or wrong link says it has expired and shows the forgotten-password form.
- **Requests:**
  - register and forgotten-password requests carry `redirect_to` set to the dev server's address (`/auth/v1/__log`);
  - logging out asks for `scope=local` (`/auth/v1/__log`);
  - the whole flow passing proves that the `apikey` header is sent, since the stand-in refuses calls without it.
- **Errors:**
  - an address containing `ratelimit` gets "Too many tries…";
  - one containing `outage` gets "Accounts are not available right now…".
- **The progress function:** `/api/progress` still refuses calls without a login, and accepts the stand-in's tokens (the
  flow).
- **The notice:** it shows in register mode only, with the partner link.
- **French:** the confirm card and the notice in French.
- **Widths:** at 360, 390 and 1280 px the notice and the confirm card fit, and the Ask AI button hides neither.

### Documentation

- `CLAUDE.md` and `HANDOFF.md`: Supabase replaces Netlify Identity everywhere it is described. HANDOFF's "Still open" gets
  the setup checklist below in place of "Switch on Netlify Identity".
- The comment in `build_site.py`.

## Setup outside the code (the user, with the friend)

1. **Create the Supabase project** in an EU region and add the other person as a member of its organisation. Choose a plan:
   - Free pauses after a week without activity and must be restored by hand;
   - Pro costs $25 a month and does not pause.
2. **Authentication settings:** Confirm email on, sign-ups on, minimum password length 8.
3. **URL configuration:** the Site URL and the three Redirect URLs listed above.
4. **SMTP:** connect an e-mail service and a sender address, then check the e-mail limit on the Rate Limits page.
5. **E-mail templates:** Confirm signup and Reset password, with the link formats above and text that names both sites, in
   English and French.
6. **Settings in the build:** copy the project URL and the publishable key into `build_site.py` and give them to the friend.
   Fill in `PARTNER`.
7. **Leave Netlify Identity off.**

## What the friend's site must do (the shared rules)

- Call the same project with the same publishable key. Never put the secret key in a browser.
- Pass its own address as `redirect_to` when registering and for a forgotten password. That address has no `#` in it and is
  in the Redirect URLs.
- Handle `#token_hash=…&type=email` and `#token_hash=…&type=recovery` at that address with `POST /verify`, because the
  e-mail templates are shared.
- Log out with `scope=local`.
- Keep the person's name in user metadata as `full_name`, so both sites greet them by the same name.
- Keep its own progress.
- Show the same kind of notice before registering, naming this site.

## Privacy

- Because one account serves two sites, people are told before they register:
  - which two sites use the account;
  - who holds it, and where (Supabase, in the EU);
  - that each site keeps its own progress.
- This notice is the minimum. It is not legal advice, and the separate privacy page is recommended (see Non-goals).

## Left to the builder

- How the code is laid out inside `progress.js` and the stand-in, and the test helpers' names.
- The placeholder strings that the build replaces in `progress.js` and `progress.mjs`.
- Whether signing in uses the `user` in the token reply or asks `/user`.
- The exact French wording of lines this document gives only in English, in the site's "tu" voice.

## Calls made by Claude (the user can overrule them)

- **The Confirm my account button**, instead of confirming on page load, and checking the reset link only on submit,
  because of mail scanners.
- **The settings live in `build_site.py`,** baked into the page and the function, rather than in Netlify environment
  variables.
- **The `off` message is reworded** to cover a paused project.
- **The dev server can forward to the real project** for a check before the deploy.
- **One bilingual e-mail template** that names both sites.
- **The project is in an EU region.**

## Open: only the user can answer

1. The friend's site: its name and its web address (for `PARTNER`, the notice and the Redirect URLs).
2. Who owns the Supabase project, and how the notice names them as holding the accounts.
