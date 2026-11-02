# Supabase: the accounts' settings outside the code

The project: organisation "EDHEC Revision Website", project ref `dpmnavzzpdkyjstwenib` (Stockholm, Free plan). The site's
side is in `build_site.py` (`SUPABASE_URL`, `SUPABASE_KEY`, `SHARED_LOGIN`); the design is
`docs/superpowers/specs/2026-10-25-shared-login-supabase-design.md`.

- `confirm-signup.html` and `reset-password.html`: the two e-mail templates, English then French, to paste in
  Supabase › Authentication › Emails › Templates (the subject is in each file's first lines).
- `delete-account.sql`: the function behind the dashboard's Delete my account, to run once in the SQL Editor.
- `for-nexus.md`: what the partner site must do to share the accounts.

## Dashboard checklist (Authentication)

1. **Sign In / Providers:** Allow new users to sign up on; Confirm email on; minimum password length 8. Google on, with the
   Google Cloud OAuth client's ID and secret (its Authorized redirect URI:
   `https://dpmnavzzpdkyjstwenib.supabase.co/auth/v1/callback`).
2. **URL Configuration** (done 2 November): Site URL `https://revision-hub.fr/`. Redirect URLs: `https://revision-hub.fr/`,
   `https://nexus-revision.com/`, `http://localhost:8766/` (exact addresses; `/**` after one also allows its other pages).
3. **Emails › SMTP Settings:** custom SMTP on, through Gmail (2 November): sender `zadigcolin76@gmail.com`, name
   "Revision Hub"; host `smtp.gmail.com`, port 465, username `zadigcolin76@gmail.com`, password a Google app password
   (myaccount.google.com/apppasswords, needs 2-Step Verification). About 500 e-mails a day. `support@revision-hub.fr`
   cannot send: at IONOS it is a forwarding address with no mailbox (SMTP answered 535), and a mailbox costs extra.
4. **Emails › Templates:** Confirm signup and Reset password from this folder.
4b. **SQL Editor › New query:** paste `delete-account.sql`, then **Run**, once: the dashboard's Delete my account needs it
    (done 2 November). If the database API (`/rest/v1`) answers 503 `PGRST002` ("could not query the database for the
    schema cache"), run `notify pgrst, 'reload config'; notify pgrst, 'reload schema';` in the SQL Editor, wait a
    minute, and restart the project (Settings › General) if it persists. It happened once, on 2 November.
5. **Rate Limits:** e-mails per hour (30 by default with custom SMTP): raise it before a busy week if needed.

The Free plan pauses the project after a week without requests. The site then says "Accounts are not available right now",
and each device keeps its own results; restore the project from the Supabase dashboard.

## Testing against the real project (before a deploy)

Build, then start the dev server with the project's address and publishable key (PowerShell):

```
$env:RH_AUTH_URL='https://dpmnavzzpdkyjstwenib.supabase.co/auth/v1'; $env:RH_AUTH_KEY='sb_publishable_e1Jn1HhB2Kbntyzp4UwJbg_4rHqlZt1'; node dev/devserver.mjs
```

Then open http://localhost:8766/#account: e-mails are really sent, Google really asks, and the e-mailed links come back to
localhost. Accounts made this way are real: delete them afterwards in Supabase › Authentication › Users.
