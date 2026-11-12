# Handoff: Revision Hub (moving from Cowork to Claude Code)

This folder is the whole project:

- the source of the three revision sites and the hub;
- the build script;
- a local test server and the automated tests;
- the course text the content was written from;
- the current build (laid out for Cloudflare Pages, where the site is moving; the live site is still on Netlify).

`CLAUDE.md` is the technical guide. Claude Code reads it automatically when you open this folder.

## 1. What exists today

**Live:** https://revision-hub.fr/ since 2 November 2026: Cloudflare Pages deploys it from this repo (section 3). The old
address, https://midterms-revison.netlify.app/, still shows the last Netlify version until it redirects (section 3, step 7).
Contact: support@revision-hub.fr (an IONOS forwarding address to your Gmail; its mail records live in Cloudflare's DNS).

| Site | What's in it |
|---|---|
| **Revision Hub** (home page) | A liquid-glass room with the course cards in a carousel (Enter course on each). It opens on the course last entered. Night/Day for the whole site, Pricing (Entry Plan free, its list of contents left out until the user writes it; Premium Plan 5.99€ a month; nothing billed yet; closed to visitors since 2 November while you and your partners work on it: the link reads "Coming soon", and `/?pricing#pricing` opens it in that tab) and Account: register, log in, Continue with Google and reset a password, through Supabase Auth (one account also works on Nexus); logged in, a dashboard of MCQ / exam / case results over time and the time spent on the site. "Review & Contact" opens the reviews (average stars, breakdown by star, drifting cards, "Show all"), the three notes, the share button and the contact. |
| **Composition & Communication Skills** | Today, Learn (the key cards as chapters), flashcards, quiz and a 50-question mock MCQ (only the practice questions written for the site, none taken from the PDFs), essay trainer with thesis builder and timer. |
| **SGC Loop Lab** (hidden for now) | Still built and online by link; the hub shows "Not available at the moment". Overview, causal diagrams with guided tours, a diagram builder and a loop trainer, key cards, flashcards, drills, quiz and mixed test, a timeline and the poverty lab. |
| **Word and Excel** (Business Software) | TOSA training: MCQ and Exam of 35 adaptive questions; the tasks open in a Word built for the site (laid out like Microsoft 365 Word) or in Univer, a real spreadsheet, for Excel. Cases are on the way. |
| **Macroeconomics** | Business Economics chapters 2 to 7 (5, Inflation and money, 6, Labor market, and 7, Economic policies, added in November 2026): Learn, flashcards, an MCQ on one page, and fifteen cases with new stories and numbers every time. |
| **Financial Accounting** | Learn chapters (13) and **10 full cases**. Each case opens to a cover, then Start, then a split screen: case sheet on one side, answer sheet on the other, scored out of 100%. The MCQ is the exam exercise laid out the same way (a new company each time, its questions beside the case sheet, marked after Submit). Also spot the error with its calculator, and flashcards. |

On every course site:

- **Ask AI** button (bottom left): text only, free Groq AI, 30 questions a day per device. It answers in the student's language.
- **Reviews:** star rating and comment, published instantly.

All four pages share one liquid-glass look (October 2026 redesign): Night/Day, glass pills and docks, and a seamless Enter course transition.

The site is in English, with an English / French switch at the top right: in French, the hub, Financial Accounting, Word, Excel and Macroeconomics are fully translated (interface and course content).

## 2. What was decided along the way

- **IT-4U solved:** the old tab was replaced by 10 made-up full cases (about 1 hour each at most).
- **Accounts not yet covered in class were removed:** Salaries Payable, Interest Payable, Fees Expense, Supplies Expense, Unearned Revenue, Prepaid Expenses. Insurance Expense was kept.
- **Ask AI:** voice was dropped for now; text only, on Groq through a Netlify Function. The button sits on the left. Maths show as plain text, not LaTeX.
- **Reviews:** they appear instantly and are deleted only if they're spam or insults, so the reviews stay truthful.
- **Price survey:** removed in October 2026 (it asked "How much would you pay per month?" after a finished quiz).
- **Translation:** first 11 interface languages, then French only, then removed; in October 2026 brought back as a complete French version of the hub and Financial Accounting.
- **Money:** a subscription, an "exam pass" and ads were discussed but not built. See the end of `CLAUDE.md` for the conclusions, including the copyright caution about EDHEC material.

## 3. Putting a new version online, and the host settings

The site is moving from Netlify to **Cloudflare Pages** (decided 31 October 2026). Since 1 November, Cloudflare publishes the
folder `website/revision-hub/` straight from this repo, `ODYXS/revision-hub-source`: the build output is committed with the
source, and Cloudflare builds nothing. The live site stays on Netlify until the steps below are done.

For one more upload to Netlify before that, set `LEGAL_HOST = 'netlify'` and rebuild: the build then writes the Netlify layout
into `website/revision-hub-netlify/` (23 files, never committed), which goes to the old build-only repo `ODYXS/revision-hub`
as before, and the legal notice names Netlify.

### Moving to Cloudflare: once, in the Cloudflare dashboard (dash.cloudflare.com, free plan)

1. **The Worker made by mistake.** On 1 November a Worker project was created from the repo (build `npm run build`, deploy
   `npx wrangler deploy`). Its first build failed and nothing was published. Delete it (its Settings → Delete), or keep its
   builds disabled. The site is a **Pages** project, not a Worker.
2. **The database.** Storage & databases → D1 → **Create database**, named `revision-hub` (location: Western Europe). Copy
   its **Database ID** and give it to Claude: it goes in `CF_D1_ID` in `build_site.py`, and the build writes it into
   `wrangler.toml`. **Done on 1 November** (id `a85cb3f3-…`, in `CF_D1_ID`). Nothing to run in the D1 console: the functions
   make their tables themselves (`CREATE TABLE IF NOT EXISTS` on their first request after a start).
3. **Claude** rebuilds with the D1 id, runs the tests, commits, and pushes to `main` once you say so. `main` must hold
   `website/revision-hub/` before the next step, because Cloudflare publishes it at once.
4. **The project.** Workers & Pages → Create → the **Pages** tab ("Looking to deploy Pages?" when it is hidden) → **Connect
   to Git** → `ODYXS/revision-hub-source`. Then:
   - project name: it must match `CF_PROJECT`, the `name` in `wrangler.toml`. The project was created on 1 November as
     `revision-hub-source`, and `CF_PROJECT` says so (a Pages project cannot be renamed);
   - production branch `main`;
   - framework preset **None**, build command **empty**, build output directory `public`;
   - root directory (under Advanced) `website/revision-hub`;
   - build watch paths: include `website/revision-hub/*`, so a push that changes only the source deploys nothing;
   - preview deployments: none (Settings → Builds → Branch control: preview branches None), so only `main` deploys.

   The bindings and the output folder then show as read-only: `wrangler.toml` sets them.
5. **The secrets.** The project → Settings → Variables and Secrets → Add, type **Secret**, for Production:
   - `GROQ_API_KEY`: a **new** key from console.groq.com (the old one was pasted into a chat on 25 October);
   - `REVIEWS_ADMIN_KEY`: a new password of 12+ characters (needed to delete reviews at `/reviews-admin.html`).

   Secrets apply from the next deploy: Deployments → the latest one → ⋯ → **Retry deployment**.
6. **Check** the new address Cloudflare shows (`https://revision-hub-source.pages.dev` or close to it) with the five-minute check
   below.
6b. **The domain `revision-hub.fr`** (bought at IONOS on 1 November). In Cloudflare: **Add a domain** → `revision-hub.fr`, Free
   plan. At IONOS (Domaines & SSL → the domain): switch DNSSEC off, then replace the four `ui-dns` name servers with the two
   Cloudflare gives (`…ns.cloudflare.com`), save, and click **I updated my nameservers** in Cloudflare. Once Cloudflare says
   the domain is **Active**: Workers & Pages → revision-hub-source → **Custom domains** → Set up a custom domain →
   `revision-hub.fr`, then again for `www.revision-hub.fr`. If it says a record already exists, delete the old IONOS records
   for `revision-hub.fr` and `www` under DNS → Records first (Cloudflare copied them from IONOS's parking page).
   `WEBSITE_URL` and the share links already say `https://revision-hub.fr/`; push them once the domain shows the site.
7. **The old address.** Nothing is pushed to `ODYXS/revision-hub` any more, so Netlify stops deploying by itself; it keeps the
   last Netlify version until the project is deleted. Reviews posted there stay there; if some are worth keeping, Claude can
   copy them into D1. Netlify can then send visitors to the new address (a `_redirects` file, one Netlify deploy) or be
   deleted, and the repo `ODYXS/revision-hub` archived.

### A new version: build, test, commit, push

1. Claude builds and tests: `py build_site.py`, then `py tests/run_all.py` (it must print ALL GREEN).
2. Claude commits the source and `website/revision-hub/` together.
3. Claude asks you before pushing: **a push to `main` that changes `website/revision-hub/` is a production deploy.** Other
   branches never deploy.
4. Cloudflare publishes it by itself. Watch it under Workers & Pages → revision-hub → Deployments; it takes a minute or two.

Deploys cost nothing on Cloudflare's free plan (500 builds a month), but grouping changes into one push is still the rule.
There is nothing to upload by hand any more. Do **not** use Cloudflare's own drag-and-drop upload: the functions (Ask AI, the
reviews, account progress) don't run from it.

### Settings: Cloudflare → Workers & Pages → revision-hub → Settings

| Setting | Where | Status |
|---|---|---|
| Root directory `website/revision-hub`, no build command, output `public`, branch `main`, watch path `website/revision-hub/*`, no previews | Builds | To set when the project is created |
| `GROQ_API_KEY` (secret) | Variables and Secrets, type Secret | To add (a new key). It lives only here, never in a file |
| `GEMINI_API_KEY` (secret) | same place, type Secret | To add (Google AI Studio, free tier; asked first by Ask AI and Explain). It lives only here, never in a file |
| `GEMINI_MODEL` | same place | Leave unset: `gemini-4-hydrogen` |
| `GROQ_MODEL` | same place | Leave unset: the function has its own list of models |
| `REVIEWS_ADMIN_KEY` (12+ characters, secret) | same place | Optional. Needed to delete reviews at `/reviews-admin.html` |
| D1 database `revision-hub` (reviews, progress, request counts) | Storage & databases → D1; its id in `CF_D1_ID` | Created 1 November; the functions make the tables |
| D1 binding and output folder | `wrangler.toml`, written by the build | Read-only in the dashboard |
| Rate limits (Ask AI 30 a minute per IP) | nothing to set: the functions count in D1 | Works by itself |
| Free plan | 100,000 function calls a day; D1: 100,000 rows written and 5 million read a day | Past them, Ask AI, reviews and progress stop until midnight UTC; the pages stay online |
| GoatCounter (visitor stats) | `GOATCOUNTER` in `build_site.py` | Not set up (optional) |
| Accounts (Supabase Auth) | `SUPABASE_URL`, `SUPABASE_KEY` in `build_site.py`, baked in by the build; Supabase's own settings in `docs/supabase/README.md` | Open once the branch `claude/supabase-accounts` is deployed |

### Accounts: Supabase Auth, with Google

- Built on 2 November on the branch `claude/supabase-accounts` (design:
  `docs/superpowers/specs/2026-10-25-shared-login-supabase-design.md`). The page talks to Supabase directly; the progress
  function asks Supabase who the caller is. Both get the project's address and publishable key from the build: nothing to
  add in Cloudflare.
- One account also works on Nexus (your yes, 2 November); each site keeps its own progress. What Nexus must do:
  `docs/supabase/for-nexus.md` (forward it to Christo).
- Supabase's side (all in `docs/supabase/README.md`): you finished it on 2 November (password length, URL Configuration
  with Nexus and localhost, Google, and the two e-mail templates from `docs/supabase/`). The account e-mails go out through your Gmail
  (`zadigcolin76@gmail.com`, an app password named "Supabase Revision Hub"; about 500 a day; revoke it at
  myaccount.google.com/apppasswords to stop them). Delete my account (on the dashboard) uses one SQL function in
  Supabase, `docs/supabase/delete-account.sql`, created on 2 November and checked live. If the templates are
  ever reset, paste them again: Supabase's default links do not work with the hub.
- The Free plan pauses the project after a week without requests: the Account page then says "Accounts are not available
  right now", and each device keeps its own results. Restore it from the Supabase dashboard.

### After the deploy: a five-minute check

- The home page opens, and English / French works.
- Ask AI answers a question on a course page.
- A review can be posted, and it is still there after a reload (that proves the D1 binding).
- Word and Excel open their MCQ. The Excel task loads Univer, the 13 MB file.
- Account: register with a real e-mail, open the e-mail, Confirm my account; log out; Continue with Google; log out.

## 4. Switching to Claude Code (Windows)

1. Install these:
   - **Python 3** from python.org (tick "Add python.exe to PATH");
   - **Node.js 22 LTS** (22.13 or later) from nodejs.org;
   - **Git for Windows** (recommended; Claude Code uses it).
2. Install Claude Code in PowerShell with `irm https://claude.ai/install.ps1 | iex`. Then open a new terminal and run `claude --version`. It needs a paid Claude plan. The Claude desktop app can also run Claude Code without the terminal.
3. Get the project onto the computer, somewhere simple such as `Documents\revision-hub-project`. Either:
   - clone the private source repository on GitHub (`git clone https://github.com/ODYXS/revision-hub-source.git`);
   - or copy the whole project folder, including the hidden `.git` folder, which holds the history.

   `node_modules` doesn't need copying, because step 4 installs it. `website/revision-hub/` is the built site, committed in
   the repo: Cloudflare publishes it from there. (The old repo `ODYXS/revision-hub` held only the built site, for Netlify.)
4. In a terminal inside that folder, run `claude`. Ask it:
   > Set up the project: run npm install, install Playwright with Chromium, build, and run the tests.
5. Log in to GitHub once when git asks: pushing to `main` is how a new version goes online (section 3).

Good first prompts:

- "Add a new full case at level 2 about a coffee roaster, then run the case data test."
- "Open the live site and check that Ask AI and the reviews work."
- "Build, run all tests, and show me what changed in website/revision-hub before I push."

## 5. Still open (31 October 2026)

**Accounts on Supabase, shared with Nexus, with Google sign-in.** Built on 2 November on the branch
`claude/supabase-accounts`, **not online yet** (see "Accounts: Supabase Auth, with Google" in section 3). Design approved
on 2 November: `docs/superpowers/specs/2026-10-25-shared-login-supabase-design.md`. The project: organisation "EDHEC Revision
Website", ref `dpmnavzzpdkyjstwenib`, Stockholm, Free plan; its settings and e-mail templates are done, and the live check passed
on 2 November (Google, reset by e-mail, log in, log out; a new e-mail sign-up was not tried live). Left: the deploy with your OK.

**Reviews.** Asked on 25 October, to do after the shared login: reviews only on the hub, only when logged in, one per
account. Proposed: a second review replaces the first.

**The hub on phones.** Asked on 25 October ("le rendu est assez meh"), built on 31 October, **not online yet** (it goes
with the next upload). Everywhere, Back to Main and Account swapped places: Back to Main is in the top-left corner,
Account first in the top bar, and the top of the hub stays on one line at every width and in every view (from 700 to
899 px with Night / Day as icons and EN / FR; under 700 px, one glass bar). On a phone held upright:
- one glass capsule at the top, centred and as wide as its buttons, all 34 px tall with a hairline between each: Back to
  Main and Account (their icons), Night / Day, Pricing, EN / FR;
- one course card at a time, with no other cards on the sides: the next one slides in with a swipe or the arrows;
- a compact card with the course's name only (a line under the name was removed on 1 November: the user does not want it);
- Review & Contact right under the dock, clear of the bottom corners where Netlify's badge appears.

Apart from the swap, tablets, landscape phones and computers look as before.

The user also turns off the "Powered by Netlify" badge: Project configuration → General. It needs no redeploy.

**Legal information.** Built on 31 October, **not online yet**. Under the contact in Review & Contact: the disclaimer,
"© <year> Zadig Colin. All rights reserved." and a Legal information button. It opens a hub view (`#legal`) with About the
project, Legal notice (publisher Zadig Colin as a private individual, contact, the host set by `LEGAL_HOST`), Terms of
use, Your data (what the hub stores, where, and the rights), Copyright and Prices and sales (nothing is sold). It is
written from what the code really does; it is a careful draft, not advice from a lawyer. Since 1 November every course
page ends with the same lines and its own Legal information link to that view (`RH.shell` adds them), so the notice can
be reached from every page.
- To confirm: Zadig Colin as publisher and the one responsible for the data (the site already credits him).
- The host: `LEGAL_HOST` in `build_site.py`, set to `'cloudflare'` on 31 October at the user's request (Cloudflare,
  Inc., 101 Townsend St., San Francisco, CA 94107, +1 650 319 8930, from its privacy page). The site is still on Netlify:
  **publish this build together with the move to Cloudflare**, or set it back to `'netlify'` for an upload made before
  (since 1 November that word also lays the build out for that host).
  The data section only says "the host", so nothing else changes. French law asks for the host's phone: Cloudflare
  publishes one, Netlify does not.
- Accounts (2 November): Your data names the login service, Supabase (accounts kept in Stockholm), says what Google shares
  with it when someone chooses Continue with Google, and that the same account works on Nexus.
- The joint project: About the project says Revision Hub and a partner site are gathered on one main page, and the legal
  notice that each has its own publisher. The partner is **Nexus** (https://nexus-revision.com/), published by
  Christo Czysz (christo.czysz@edhec.com), as its own legal notice says; his notice names Zadig Colin and this site
  back. These are `PARTNER_…` in `build_site.py`. The main page is **https://nexusandhub.com/** (`MAIN_PAGE_URL`,
  the user's choice on 2 November; the domain did not answer yet that day): Back to Main opens it in the same tab and
  About the project names it. Emptied, Back to Main reads "Coming soon" again and the page says "To come".
- The fonts come from Google Fonts, which sees visitors' IP addresses. Serving them from the site itself would remove that.
- Before selling anything, the page needs: the seller's full details (name, postal address, phone, SIRET, and "TVA non
  applicable, art. 293 B du CGI" under the micro-entrepreneur threshold), terms of sale (price, payment, subscription and
  cancellation, the 14-day right of withdrawal and how it is waived for immediate digital access, guarantees), a consumer
  mediator (required to sell to consumers in France), Stripe and the login service added to Your data, and a cookie banner
  if analytics or ads are added. Have a professional check it then.

**Moving to Cloudflare.** Decided on 31 October; the code side was **built on 1 November, not online yet**. Cloudflare Pages
publishes `website/revision-hub/` from this repo (`ODYXS/revision-hub-source`, root directory `website/revision-hub`), so the
build output is now committed with the source. What is left, in section 3: delete the Worker made by mistake, create the D1
database and give Claude its id, push to `main` (with your OK), create the Pages project, add the two secrets.
- The three functions are Cloudflare Pages Functions at the same addresses (`/api/ask`, `/api/reviews`, `/api/progress`).
  Their logic is shared with the Netlify build (`ask/`, `fb/`, `acct/`); each host has its own thin wrapper in `host/`.
- Reviews and progress are stored in **D1**, not KV: KV can take up to a minute to show a new review everywhere (reviews must
  appear at once), and its free plan allows only 1,000 writes a day.
- The rate limits (Ask AI 30 a minute per IP; posting reviews and progress 60) are counted in D1: Pages Functions have no
  rate-limiting setting, and Cloudflare's firewall rules need a domain of our own.
- Accounts: Supabase Auth replaces Netlify Identity (2 November); the user check is one function, `currentUser` in
  `acct/auth.mjs`, which the build gives the Supabase project.
- The Netlify layout stays available (`LEGAL_HOST = 'netlify'`) until the move is done; then `host/netlify/` and the Netlify
  branches of the build and dev server can go.
- After the move: push the links to revision-hub.fr (ready since 1 November) once the domain shows the site, and, if wanted, the Netlify reviews copied into D1.

**Stripe.** To do after the shared login.
- The user needs micro-entrepreneur status (SIRET), a Stripe account, and the legal pages: mentions légales, CGV and a
  privacy policy.
- Charge for original features (Ask AI, exam simulations, the made-up cases, sync), not for content drawn from EDHEC
  material.
- Proposed first: compare the site's text with `course-material/` and rewrite the passages that are too close.

**Security.** The Groq key and the reviews admin password were pasted into a chat on 25 October. Replace both: make a new
key on console.groq.com, then add the new `GROQ_API_KEY` and `REVIEWS_ADMIN_KEY` as secrets on Cloudflare (section 3), and
delete the old Groq key on console.groq.com once Netlify is retired.

**Netlify.** The project was recreated on 25 October 2026 at the same address. The old reviews and the old price-survey
answers stayed with the old project and are gone. After that upload, nobody has yet checked that the live site's
functions (Ask AI, reviews) work.

**Also open:**
- Business Software's Cases tab: waiting for the material.
- Macroeconomics: chapter 1 of the course was not given yet.
- Optionally bookmark `/reviews-admin.html`.
