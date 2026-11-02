# Accounts on Supabase Auth, with Google sign-in (and a login shared with a partner site)

Status: draft of 25 October 2026, updated 2 November 2026 (see "What changed on 2 November") and approved by the user that
day; built on the branch `claude/supabase-accounts`. The user chose "a login service both sites use (like Supabase Auth)", then: "Share only the login. Each site keeps
its own progress." On 2 November the user created the Supabase project and asked for Google sign-in.

## What changed on 2 November

- **The site runs on Cloudflare Pages** (https://revision-hub.fr/, live since 2 November). Progress is stored in D1 through
  `/api/progress`; the user check is `currentUser(request, env)` in `acct/auth.mjs`, shared by both hosts' functions.
- **The Supabase project exists:** organisation "EDHEC Revision Website", Free plan, project ref `dpmnavzzpdkyjstwenib`,
  region Stockholm (EU), GitHub not connected. Allow sign-ups and Confirm email are on; minimum password length 8.
- **Its settings are filled in** (`SUPABASE_URL`, `SUPABASE_KEY` in `build_site.py`), and the build bakes them into the page
  and into the progress function. No Cloudflare variable to add (see "Configuration in one place").
- **Google sign-in is now a goal** (asked by the user on 2 November): a "Continue with Google" button on the log-in and
  register cards, Supabase's redirect flow with PKCE, written with `fetch` and WebCrypto only.
- **E-mails go out through the user's Gmail** (custom SMTP with a Google app password), found in the live check:
  `support@revision-hub.fr` is an IONOS forwarding address with no mailbox, so it cannot send (535), and a mailbox costs
  extra; EDHEC's Microsoft 365 no longer accepts password SMTP.
- **Nexus shares the accounts** (the user's yes, 2 November): Nexus (https://nexus-revision.com/, published by Christo
  Czysz) already sits in the joint legal notice. `SHARED_LOGIN = True` shows the notice under Register, "Your data" says the
  account also works there, and the e-mails name both sites. What Nexus must do is in `docs/supabase/for-nexus.md`.
- **The legal notice's data section** names the login service and says what Google shares.
- **The `off` message** now also covers a paused project ("not available right now").
- **Delete my account** (asked by the user after the live check, 2 November): a second link beside "Delete my saved
  progress" on the dashboard. It asks first, in the page ("Delete your account? It is also closed on Nexus, and your saved
  progress is erased. You cannot undo this."), then deletes this site's saved progress (`/api/progress`, which needs the
  account to know who asks), then the account itself: `POST <project>/rest/v1/rpc/delete_my_account` with the person's
  token, a SQL function the user creates once (`docs/supabase/delete-account.sql`) that deletes `auth.uid()` only, so
  no secret key is needed. Without that function the page says it could not delete the account, and nothing else
  changes. The dev server stands in for it (a user whose e-mail contains `nodelete` gets "no such function"), and relays
  `/rest/v1/*` to the real project with the rest. "Your data" and the terms now point to the button. Checked live the
  same day: the function created in the SQL Editor, then a Google account deleted from the dashboard (progress, then
  account: 204).

## Why

A friend of the user (Nexus) is building a revision website with the same purpose. One account could then work on both
sites: someone who registers on either site logs in on the other with the same e-mail and password. Each Netlify site's
Identity had its own user list and could not share it, and Cloudflare has no login service of its own, so the site moves to
one login service that both sites can call.

No accounts and no saved progress need moving: accounts were never open.

## What the user decided

- **One login service: Supabase Auth,** in the project above.
- **Only the login is shared** (if Nexus joins). Each site keeps its own progress: this site keeps `/api/progress` and D1,
  and its dashboard shows only this site's results and time.
- **Google sign-in** on both cards (2 November).
- **Standing rules that apply here:**
  - no external scripts and no extra libraries (so no supabase-js);
  - never rename `rh-auth-v1` or `rh-history-v1`;
  - the project's secret key is never used, stored or asked for;
  - build, then run all the tests, before a change is called done; check 360, 390 and 1280 px;
  - the left-side Ask AI button must not hide controls;
  - one grouped deploy, only when the user asks (a push to `main` is a production deploy).

## Goals

- Register, confirm, log in, stay logged in, reset a forgotten password and log out, with the same screens and messages as
  today, now against the Supabase project.
- **Continue with Google** logs in, or creates the account on the first visit, and opens the dashboard.
- If Nexus joins: an account made on either site works on the other, and logging out of one site does not log the person
  out of the other. Before registering, people are told that the account also works on the other site, and who holds it.
- Everything can be tested locally without Supabase (the dev server's stand-in), Google included. It can also be tested
  against the real project before the deploy, so a setup mistake is found without a deploy.

## Non-goals

- Shared progress, or one dashboard for both sites.
- Being logged in on both sites after logging in on one (single sign-on). Each site keeps its own session.
- Other social logins (Apple, Microsoft…), e-mailed login links, changing the e-mail address.
- Paid plans or subscriptions shared across the sites.
- A full privacy page. The legal notice's "Your data" section is kept true to the code instead.

## Anti-goals (failures even if everything else works)

- Logging out on one site logs the person out on the other. Supabase's default logout ends every session the person has,
  so the page asks for this session only (`scope=local`).
- Real students never receive the confirmation e-mail. Supabase's built-in e-mail only reaches the project's own team, at
  2 messages an hour: custom SMTP is required.
- A university mail scanner opens the link before the student does and uses it up, so the student is told it has expired.
  Microsoft Safe Links does this, and student mail is often on Microsoft 365.
- A paused free project silently breaks login. Supabase pauses a free project after a week without requests, until someone
  restores it by hand. The page then says "Accounts are not available right now", and each device keeps its own results.
- The project's secret key in any file of the site or in the browser.
- A Google sign-in that leaves `?code=…` in the address, or opens the wrong view.

## How it works

### The login service

- **One Supabase project in Stockholm.** The page calls its Auth API, `https://dpmnavzzpdkyjstwenib.supabase.co/auth/v1`,
  directly with `fetch`. Supabase Auth is GoTrue, the engine behind Netlify Identity, so the calls are close to the old ones.
- **Every call sends the publishable key in an `apikey` header.** The publishable key (`sb_publishable_…`) is public by
  design: it identifies the project, not a person, and it lives in the site's files.
- **Supabase settings** (Authentication):
  - Sign In / Providers: Allow new users to sign up on, Confirm email on, minimum password length 8 (the form's own rule);
    Google on, with the client ID and secret of the user's Google Cloud OAuth client;
  - URL Configuration: Site URL `https://revision-hub.fr/`; Redirect URLs `https://revision-hub.fr/**`,
    `http://localhost:8766/**`, and Nexus's address if it joins. (Any address on the Site URL's own host is accepted anyway.)
- **Custom SMTP: Gmail** (`smtp.gmail.com`, port 465, `zadigcolin76@gmail.com` with a Google app password), sender name
  "Revision Hub", about 500 e-mails a day. Then raise Rate Limits › e-mails per hour if needed (30 by default with custom
  SMTP).
- **The two e-mail templates link back to whichever site the person used** (`{{ .RedirectTo }}`):
  - Confirm signup: `{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=email`
  - Reset password: `{{ .RedirectTo }}#token_hash={{ .TokenHash }}&type=recovery`
  - Each is written in English, then French, and names both sites. They are in `docs/supabase/` for the user to paste.

### Google sign-in

- **The Google Cloud side** (done by the user): a project "Revision Hub", an OAuth consent screen, and an OAuth web client
  whose Authorized redirect URI is `https://dpmnavzzpdkyjstwenib.supabase.co/auth/v1/callback`. Its client secret goes only
  into Supabase.
- **The button.** "Continue with Google" (French: "Continuer avec Google"), drawn to Google's branding rules: a white pill
  (`#FFFFFF`, a 1 px `#747775` border, text `#1F1F1F` in Roboto Medium), Google's four-colour G as inline SVG on the left.
  - White in both Night and Day. (Google also allows a dark version; it can be used in Night if the user prefers.)
  - Roboto Medium comes from Google Fonts, cut down to the letters of the two labels (`&text=`), on the hub only, loaded
    beside the page (`media="print"` until it is in): a blocking stylesheet held the hub's first paint and its arrival.
  - It sits under the card's title on the log-in and register cards, above the e-mail fields, with an "or" line between.
    In the other modes (forgotten password, new password, confirm) its row closes like the other rows.
- **The flow** (`RH.auth.google()` and `RH.auth.exchange(code)` in `base/progress.js`), Supabase's PKCE flow:
  1. The page makes a code verifier (32 random bytes, base64url) and its challenge (SHA-256 with WebCrypto, base64url), keeps
     the verifier in localStorage `rh-pkce-v1` (`{ v, t }`), and goes to
     `<auth>/authorize?provider=google&redirect_to=<origin>/&code_challenge=…&code_challenge_method=s256`.
  2. Supabase sends the person to Google, then back to `<origin>/?code=…`.
  3. The hub reads `code` before anything else, removes it from the address (other parameters, such as `?pricing`, stay),
     sets `#account`, and calls `POST <auth>/token?grant_type=pkce` with `{ auth_code, code_verifier }`. The verifier is
     dropped whatever the answer.
  4. The reply holds the tokens and `user`: the session lands in `rh-auth-v1` with the same shape as a password log-in, and
     the dashboard opens. Google gives the name as `user_metadata.full_name`.
- **When it fails:** Supabase sends errors back as `?error=…&error_description=…` and again in the fragment
  (`#error=…`); the hub removes both, opens Account, and says "Google sign-in did not finish. Try again." The same message
  covers a missing verifier (another browser), a cancelled consent, and `flow_state_not_found`, `flow_state_expired`,
  `bad_code_verifier`, `bad_oauth_callback` or `bad_oauth_state`.
- **One account per e-mail.** Supabase links a Google sign-in to an existing confirmed account with the same address. A
  Google-only account has no password: "Forgot your password?" gives it one.
- **Not from `file://`** or any page that is not http(s): accounts answer `off` there.

### Configuration in one place

- **Settings in `build_site.py`,** next to the Cloudflare ones:
  - `SUPABASE_URL = 'https://dpmnavzzpdkyjstwenib.supabase.co'`;
  - `SUPABASE_KEY = 'sb_publishable_…'`, the publishable key;
  - `SHARED_LOGIN = True` (Nexus uses these accounts too): the sign-up notice names `PARTNER_SITE`, linked to
    `PARTNER_URL` (both already in `build_site.py` for the joint legal notice), and "Your data" says the account works there.
- **The build bakes them in,** in two places, each with a placeholder it must find exactly once:
  - the page script (`base/progress.js`);
  - the progress function's user check (`acct/auth.mjs`, written into `functions/_lib/auth.mjs`, or `netlify/lib/` in the
    Netlify layout).
- **Why not Cloudflare variables:** the values are public, `wrangler.toml` manages the project's variables (the dashboard
  shows them read-only), and baking them in serves both layouts from one place with nothing to keep in step.
- **The function's environment still wins:** `RH_AUTH_URL` (the auth API base itself, `…/auth/v1`) and `RH_AUTH_KEY`. Only
  the dev server sets them. The names are deliberately not `SUPABASE_URL`, which hosts' Supabase integrations set on their own.
  The Netlify wrapper no longer points them at its own Identity.
- **While `SUPABASE_URL` is empty,** the site still builds and works, every account action says the `off` message, and
  `/api/progress` answers 503 `off`. That message changes from "Accounts are not switched on yet. Try again later." to
  "Accounts are not available right now. Try again later.", so it also covers a paused project. French: "Les comptes ne sont
  pas disponibles pour le moment. Réessaie plus tard."

### The page: `base/progress.js` (RH.auth)

Its interface stays the same, plus Google:
- `RH.auth.user`, `token`, `signup`, `login`, `verify`, `recover`, `setPassword` and `logout`; new: `google()` and
  `exchange(code)`;
- the `AuthError` codes `wrong`, `unconfirmed`, `exists`, `weak`, `expired`, `busy`, `off`, `network` and `error`; new:
  `same` (the new password is the old one), `email` (an address Supabase refuses) and `google` (a Google sign-in that did
  not finish);
- the session in `rh-auth-v1`, with the same shape `{ at, rt, exp, id, email, name }`.

The page decides which address to call:
- on `localhost` or `127.0.0.1`, the base is the dev server's own `/auth/v1` (its stand-in, or its forwarder to the real
  project); the key is `SUPABASE_KEY`, or `sb_publishable_dev` when it is empty;
- anywhere else, the base is `SUPABASE_URL + '/auth/v1'`.

`redirect_to` is always `location.origin + '/'`, the hub, where the account view is.

| Action | Request | What the page does with the reply |
|---|---|---|
| Register | `POST /signup?redirect_to=…` with JSON `{ email, password, data: { full_name } }` | If the reply holds an `access_token`, the person is logged in (`confirm: false`). Otherwise the reply is the user itself. If that user has an empty `identities` list, the e-mail already has a confirmed account: `exists`. Anything else means an e-mail is on its way (`confirm: true`); Supabase also sends it again to an address that registered but never confirmed (at most once a minute: sooner is `busy`). |
| Log in | `POST /token?grant_type=password` with JSON `{ email, password }` | The reply holds the tokens and `user`. |
| Continue with Google | the browser goes to `GET /authorize?provider=google&redirect_to=…&code_challenge=…&code_challenge_method=s256` | Comes back to `?code=…` (see "Google sign-in"). |
| Finish Google | `POST /token?grant_type=pkce` with JSON `{ auth_code, code_verifier }` | The reply holds the tokens and `user`. |
| Keep the session fresh | `POST /token?grant_type=refresh_token` with JSON `{ refresh_token }` | On any failure except `network` or `off` (a paused project logs nobody out), the session is dropped, unless another tab has meanwhile stored a fresher one (Supabase's refresh tokens are used once). |
| Use an e-mailed link | `POST /verify` with JSON `{ type, token_hash }`, where `type` is `email` or `recovery` | The reply holds the tokens and `user`. |
| Forgotten password | `POST /recover?redirect_to=…` with JSON `{ email }` | Nothing to read. |
| New password | `PUT /user` with JSON `{ password }` and the Bearer token | Nothing to read. |
| Log out | `POST /logout?scope=local` with the Bearer token | `local` ends this session only. |

**Turning errors into codes.** The page reads `error_code` first, or `code` when it is text:
- `invalid_credentials` → `wrong`;
- `email_not_confirmed` → `unconfirmed`;
- `user_already_exists` or `email_exists` → `exists`;
- `weak_password` → `weak`; `same_password` → `same`; `email_address_invalid` → `email`;
- `otp_expired`, `bad_jwt`, `session_not_found`, `session_expired`, `refresh_token_not_found` or
  `refresh_token_already_used` → `expired`;
- `flow_state_not_found`, `flow_state_expired`, `bad_code_verifier`, `bad_oauth_callback`, `bad_oauth_state` → `google`;
- `over_email_send_rate_limit`, `over_request_rate_limit`, or any 429 → `busy`;
- `signup_disabled`, `email_provider_disabled`, `provider_disabled`, `email_address_not_authorized` (no custom SMTP), any
  5xx (which includes a paused project), an answer that is not JSON, or an empty `SUPABASE_URL` → `off`.

Anything else falls back to today's message matching, then `error`. A failed `fetch` stays `network`.

### The e-mailed links and Google's return: `hub/hub.js` and `hub_template.html`

- **The hub recognises the new links.** `#token_hash=…&type=email` and `#token_hash=…&type=recovery` replace
  `#confirmation_token=` and `#recovery_token=`. The hub clears the link from the address bar at once and leaves
  `#account`, as before. Google's `?code=` and `?error=` / `#error=` are handled in the same place (see "Google sign-in").
- **No link is used when the page loads,** so a mail scanner that opens it first cannot use it up.
- **Confirming an account takes one click.**
  - The account card opens in a new mode, `confirm`, with no fields:
    - its title is "Confirm your account";
    - its line is "One click and your account is ready.";
    - its button is "Confirm my account".
  - The click calls `RH.auth.verify('email', hash)`. Then the dashboard opens with "Your account is confirmed. Welcome!",
    as before.
  - French: "Confirme ton compte", "Un clic et ton compte est prêt.", "Confirmer mon compte".
- **Resetting a password checks the link only on submit.**
  - The card opens the new-password form straight away.
  - The hub keeps the link's hash in memory and does nothing with it until the student submits the new password. Then it
    calls `verify('recovery', hash)`, then `setPassword`.
  - If verify fails, the card shows "This link has expired or was already used. Ask for a new one." and then the
    forgotten-password form.
- **The register mode gets a notice** under the Create account button, while `SHARED_LOGIN` is True (it is):
  - English: "Your account also works on {partner}. It is kept by Zadig Colin with Supabase, in the EU. Each site keeps its
    own progress."
  - `{partner}` is `PARTNER_SITE`, linked to `PARTNER_URL`. The translator swaps whole text nodes, so the link is its own
    element and each text piece around it gets its own dictionary line.
- **The account card's footer line stays as it is:** "Accounts are handled by a separate login service: the hub never
  stores your password." It names no service, and stays true.
- **The legal notice, "Your data" (`#legal`):**
  - Accounts: "Your name, e-mail and password are kept by the login service, Supabase, on its servers in Stockholm (Sweden).
    Your password is sent to it directly: the hub never sees it. Your results and your time on the site are kept with the
    host under an account number, without your name or e-mail, until you delete them."
  - Google sign-in (new): "If you choose Continue with Google, Google tells the login service your name, your e-mail address
    and your profile picture, and Google knows you signed in to the hub. The hub uses only your name and e-mail."
  - Outside the EU: Supabase joins the list of companies based outside the EU; the accounts themselves stay in Sweden.
  - "Last updated" moves to the build's date of this change.
- **Every new and changed line gets its French** in `i18n/fr/10_core.txt`, in the site's "tu" voice.

### The progress function: `acct/progress.mjs` and `acct/auth.mjs`

- **Only the user check changes.** `currentUser` asks `<auth URL>/user`, with the `apikey` header and the caller's Bearer
  token, where the auth URL and key are the environment's, or else the baked-in Supabase ones.
- **When neither is set,** the function answers 503 `{ error: 'off' }`. The page then shows this device's history, as it
  does for any failed sync.
- **Nothing else changes:** Supabase's user ids (UUIDs) pass the id check; one D1 row per user; the origin check, limits and
  rate limit stay as they are. A token issued on Nexus is accepted here too, because it is the same person; they get their
  own entry for this site.

### The dev server: `dev/devserver.mjs`

- **Without `RH_AUTH_URL` in its environment, it stands in for Supabase at `/auth/v1`:**
  - Supabase's formats: JSON bodies, `?grant_type=` on `/token`, `?redirect_to=` on `/signup` and `/recover`, errors with
    `error_code`;
  - registering behaves like the table above: again before confirming sends the e-mail again; again after confirming
    returns a user with an empty `identities` list;
  - `/verify` works by `token_hash`, and `/logout` reads `?scope=`;
  - **Google:** `/authorize?provider=google` serves a small local page standing in for Google (an e-mail, a name, Continue
    and Cancel). Continue makes or finds that user, confirmed, and sends the browser to `<redirect_to>?code=…`; Cancel sends
    it back with `?error=access_denied…#error=access_denied…`, as Supabase does. `/token?grant_type=pkce` checks the
    verifier against the challenge (S256) and answers once per code;
  - a call without an `apikey` header gets a 401 (except `/authorize`, which a browser opens without headers);
  - `/auth/v1/__mail?email=…` gives the last e-mailed link as a full address, `<redirect_to>#token_hash=…&type=…`;
  - `/auth/v1/__log` lists the scope of each logout, the `redirect_to` of each signup and recover, and each authorize's
    parameters, for the tests;
  - an e-mail containing `ratelimit` gets `over_email_send_rate_limit` (429), and one containing `outage` gets a 503;
  - it gives the functions `RH_AUTH_URL=http://localhost:<port>/auth/v1` and `RH_AUTH_KEY`.
- **With `RH_AUTH_URL` (and `RH_AUTH_KEY`) set, it uses the real project:** it forwards `/auth/v1/*` to it (redirects
  included, so Google works), and the progress function asks the same project. This is for one real check before the
  deploy: e-mails are really sent, and `http://localhost:8766/**` must be in the Redirect URLs.

### Tests: `tests/account_test.py`

Every check stays, updated for the new links, the Confirm button and `/auth/v1/__mail`. New and changed checks:

- **Registering twice:** before confirming, the second try says "Almost there…" again; after confirming, it says "already
  has an account".
- **Confirming:** opening the confirmation link does not confirm the account; logging in before clicking Confirm my account
  says "Confirm your e-mail first"; after the click, the dashboard opens with the welcome note.
- **Resetting:** the reset link is not used until the new password is submitted (opening it twice still works); a used or
  wrong link says it has expired and shows the forgotten-password form; the old password as the new one is refused.
- **Google:** the button shows on the log-in and register cards only; it goes to `/authorize` with `provider=google`,
  `redirect_to` = the hub and an S256 challenge; back on the hub the address has no `code`, the dashboard shows the Google
  name, and `rh-pkce-v1` is gone; other query parameters survive; Cancel says the Google message; a code without its
  verifier says it too; a second Google sign-in with the same e-mail finds the same account (its results are there).
- **Requests:** register and forgotten-password requests carry `redirect_to` set to the dev server's address; logging out
  asks for `scope=local`; the whole flow passing proves that the `apikey` header is sent.
- **Errors:** an address containing `ratelimit` gets "Too many tries…"; one containing `outage` gets "Accounts are not
  available right now…".
- **The progress function:** `/api/progress` still refuses calls without a login, and accepts the stand-in's tokens.
- **French:** the confirm card, the Google button and its message in French.
- **Widths:** at 360, 390 and 1280 px the Google button and the confirm card fit, and the Ask AI button hides neither.

### Documentation

- `CLAUDE.md` and `HANDOFF.md`: Supabase replaces Netlify Identity everywhere it is described; HANDOFF's "Still open" gets
  the setup checklist below.
- The comments in `build_site.py`, `wrangler.toml`'s template and the functions.

## Setup outside the code (the user)

Done on 2 November (the user said so; not checked from the dashboard): the project (Stockholm, Free), sign-ups and Confirm
email on, the publishable key copied, minimum password length 8, custom SMTP through Gmail, the Google provider, and URL
Configuration: Site URL `https://revision-hub.fr/`, Redirect URLs `https://revision-hub.fr/`, `https://nexus-revision.com/`
and `http://localhost:8766/`. These exact addresses match what the page sends (`location.origin + '/'`); Nexus must send
exactly `https://nexus-revision.com/`, or the entry becomes `https://nexus-revision.com/**`. Supabase's public settings
confirm Google, e-mail sign-ups and Confirm email (read on 2 November).

The two e-mail templates from `docs/supabase/` (Confirm signup, Reset password) were pasted the same day (the user said
so). Without them the e-mails would carry Supabase's default links, which the hub does not read.

Checked against the real project on 2 November (the dev server's relay, the user's own Chrome): Continue with Google
(account created, progress saved through `/api/progress`), log out, Forgot your password? (e-mail sent through Gmail, the
template's link accepted), the new password, log in with it. Not tried live: registering a new e-mail and Confirm my
account (same e-mail path and link format as the reset).

Left to keep in mind: the Free plan pauses after a week without requests and must then be restored by hand (Pro, $25 a
month, does not).

In Google Cloud: the OAuth consent screen (app name "Revision Hub", support e-mail, the site's home page and its legal
page), and the web client with the redirect URI above.

## What Nexus's site must do (only if it joins)

- Call the same project with the same publishable key. Never put the secret key in a browser.
- Pass its own address as `redirect_to` when registering, for a forgotten password and for Google. That address has no `#`
  in it and is in the Redirect URLs.
- Handle `#token_hash=…&type=email` and `#token_hash=…&type=recovery` at that address with `POST /verify`, because the
  e-mail templates are shared.
- Log out with `scope=local`.
- Keep the person's name in user metadata as `full_name`, so both sites greet them by the same name.
- Keep its own progress, and show the same kind of notice before registering, naming this site.

## Privacy

- The legal notice names the login service, where it keeps the accounts, and what Google shares.
- If Nexus joins, people are told before they register which two sites use the account, who holds it and where, and that
  each site keeps its own progress. This is the minimum, not legal advice.

## Left to the builder

- How the code is laid out inside `progress.js` and the stand-in, and the test helpers' names.
- The placeholders the build replaces in `progress.js` and `auth.mjs`.
- The exact French wording of lines this document gives only in English, in the site's "tu" voice.

## Calls made by Claude (the user can overrule them)

- **The Confirm my account button**, instead of confirming on page load, and checking the reset link only on submit,
  because of mail scanners.
- **The settings are baked in by the build** (page and function), rather than Cloudflare variables.
- **The `off` message is reworded** to cover a paused project.
- **The dev server can forward to the real project** for a check before the deploy.
- **The Google button:** white in both moods, Roboto Medium from Google Fonts (only its letters), above the e-mail fields
  with an "or" line, the same words on both cards ("Continue with Google").
- **The PKCE verifier waits in localStorage** (`rh-pkce-v1`), like supabase-js, so the return works even if the browser
  opens it in another tab; it is dropped once used.
- **One message for every failed Google sign-in.**

## Answered by the user (2 November)

1. **Nexus shares these accounts:** yes. `SHARED_LOGIN = True`.
2. The notice's holder wording is Claude's proposal, "kept by Zadig Colin with Supabase, in the EU"; the user can change it.
