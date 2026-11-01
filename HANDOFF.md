# Handoff: Revision Hub (moving from Cowork to Claude Code)

This folder is the whole project:

- the source of the three revision sites and the hub;
- the build script;
- a local test server and the automated tests;
- the course text the content was written from;
- the current build that is live on Netlify.

`CLAUDE.md` is the technical guide. Claude Code reads it automatically when you open this folder.

## 1. What exists today

**Live:** https://midterms-revison.netlify.app/. Netlify deploys it from the private GitHub repo `ODYXS/revision-hub`.

| Site | What's in it |
|---|---|
| **Revision Hub** (home page) | A liquid-glass room with the course cards in a carousel (Enter course on each). It opens on the course last entered. Night/Day for the whole site, Pricing (Entry Plan free, its list of contents left out until the user writes it; Premium Plan 5.99€ a month; nothing billed yet) and Account: register, log in and reset a password through Netlify Identity; logged in, a dashboard of MCQ / exam / case results over time and the time spent on the site. "Review & Contact" opens the reviews (average stars, breakdown by star, drifting cards, "Show all"), the three notes, the share button and the contact. |
| **Composition & Communication Skills** | Today, Learn (the key cards as chapters), flashcards, quiz and a 50-question mock MCQ (only the practice questions written for the site, none taken from the PDFs), essay trainer with thesis builder and timer. |
| **SGC Loop Lab** (hidden for now) | Still built and online by link; the hub shows "Not available at the moment". Overview, causal diagrams with guided tours, a diagram builder and a loop trainer, key cards, flashcards, drills, quiz and mixed test, a timeline and the poverty lab. |
| **Word and Excel** (Business Software) | TOSA training: MCQ and Exam of 35 adaptive questions; the tasks open in a Word built for the site (laid out like Microsoft 365 Word) or in Univer, a real spreadsheet, for Excel. Cases are on the way. |
| **Macroeconomics** | Business Economics chapters 2 to 4: Learn, flashcards, an MCQ on one page, and six cases with new stories and numbers every time. |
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

## 3. Putting a new version online, and the Netlify settings

### Upload: one upload is one deploy, and each deploy costs 15 credits

1. Claude builds and tests: `python build_site.py`, then `python tests/run_all.py`.
2. In File Explorer, open `website\revision-hub`. Upload what is **inside** it, not the folder itself:
   - the `netlify` and `public` folders;
   - `netlify.toml` and `package.json`.

   That is 18 files and 16 MB.
3. In Chrome or Edge, which keep the sub-folders, open https://github.com/ODYXS/revision-hub, then Add file → Upload files.
   Select all four items and drag them onto the page **in one go**.
4. Check that the list shows 18 files. Leave "Commit directly to the main branch" selected, then click **Commit changes**.
5. Netlify sees the commit and deploys by itself. Watch it under Netlify → your project → Deploys; it takes a minute or two.

Each GitHub commit is one deploy. Deleting or fixing files one at a time in GitHub costs 15 credits each, so upload
everything at once. If you see files in GitHub that are not in the list of 18, ask Claude before deleting anything.

Do **not** use Netlify's own drag-and-drop deploy: the functions (Ask AI, the reviews, account progress) don't run from it.

### Settings: Netlify → your project → Project configuration

Set environment variables **before** the upload. The functions pick them up on the next deploy, and a deploy made only to
apply a setting costs 15 credits too.

| Setting | Where | Status |
|---|---|---|
| `GROQ_API_KEY` (secret) | Environment variables | Set (Ask AI works). It lives only here, never in a file |
| `GROQ_MODEL` | same place | Leave unset: the function has its own list of models |
| `REVIEWS_ADMIN_KEY` (12+ characters, secret) | same place | Optional. Needed to delete reviews at `/reviews-admin.html` |
| Blobs (stored reviews and progress) | nothing to set | Works by itself |
| Credits | Free plan: 300 a month, **15 per deploy** | If they run out, the site goes offline until next month |
| GoatCounter (visitor stats) | `GOATCOUNTER` in `build_site.py` | Not set up (optional) |
| **Identity** (accounts) | Identity | See the choice below |

### Accounts: switch Identity on now, or wait for the shared login

- **Now (accounts only for this site):**
  1. Project configuration → Identity → **Enable Identity**.
  2. Registration preferences: **Open**.
  3. Leave external providers off, and leave autoconfirm off, so every new account gets the confirmation e-mail.
  4. Keep Netlify's default e-mail templates: their links come back to the hub, which handles them.
  5. Test it: register with your own e-mail, open the link, and the dashboard opens.
  - Netlify deprecated Identity in February 2025, then reversed that in February 2026, so it can be switched on again.
- **Wait for the shared login with the friend's site** (Supabase, design in
  `docs/superpowers/specs/2026-10-25-shared-login-supabase-design.md`):
  - leave Identity off;
  - the Account page says "Accounts are not switched on yet. Try again later."
- Accounts made on Netlify Identity don't move to the shared login: people would register again. Each device also keeps
  its own copy of the results, so when someone logs in again, that device's results come back. Only results from devices
  they no longer use would be lost.

### After the deploy: a five-minute check

- The home page opens, and English / French works.
- Ask AI answers a question on a course page.
- A review can be posted.
- Word and Excel open their MCQ. The Excel task loads Univer, the 13 MB file.
- Account: either register and confirm (Identity on), or the "not switched on" message (Identity off).

## 4. Switching to Claude Code (Windows)

1. Install these:
   - **Python 3** from python.org (tick "Add python.exe to PATH");
   - **Node.js 22 LTS** from nodejs.org;
   - **Git for Windows** (recommended; Claude Code uses it).
2. Install Claude Code in PowerShell with `irm https://claude.ai/install.ps1 | iex`. Then open a new terminal and run `claude --version`. It needs a paid Claude plan. The Claude desktop app can also run Claude Code without the terminal.
3. Get the project onto the computer, somewhere simple such as `Documents\revision-hub-project`. Either:
   - clone the private source repository on GitHub, if it was set up (`git clone https://github.com/ODYXS/<repository>.git`);
   - or copy the whole project folder, including the hidden `.git` folder, which holds the history.

   `node_modules` and `website` don't need copying, because step 4 rebuilds them. The GitHub repo `ODYXS/revision-hub` is
   only the built site, not the source.
4. In a terminal inside that folder, run `claude`. Ask it:
   > Set up the project: run npm install, install Playwright with Chromium, build, and run the tests.
5. Optional, so you never drag-and-drop again: ask Claude Code to "clone the GitHub repo into website/revision-hub so I can push with git" (steps in `CLAUDE.md`). Log in to GitHub once when git asks.

Good first prompts:

- "Add a new full case at level 2 about a coffee roaster, then run the case data test."
- "Open the live site and check that Ask AI and the reviews work."
- "Build, run all tests, and show me what changed in website/revision-hub before I push."

## 5. Still open (31 October 2026)

**Shared login with a friend's site (Supabase).** The user chose it on 26 October. The design is
`docs/superpowers/specs/2026-10-25-shared-login-supabase-design.md`, not yet approved.
- The user is creating the Supabase project: organisation "EDHEC Revision Website", Free plan, Europe, suggested name
  `revision-accounts`.
- Still waiting for the friend's site name and address, and the user's name as the sign-up notice should show it. The user
  owns the project.
- Then: approve the design, write the plan, build. Netlify Identity stays off until then.

**Reviews.** Asked on 25 October, to do after the shared login: reviews only on the hub, only when logged in, one per
account. Proposed: a second review replaces the first.

**The hub on phones.** Asked on 25 October ("le rendu est assez meh"), built on 31 October, **not online yet** (it goes
with the next upload). Everywhere, Back to Main and Account swapped places: Back to Main is in the top-left corner,
Account first in the top bar, and the top of the hub stays on one line at every width and in every view (from 700 to
899 px with Night / Day as icons and EN / FR; under 700 px, one glass bar). On a phone held upright:
- one glass capsule at the top, centred and as wide as its buttons, all 34 px tall with a hairline between each: Back to
  Main and Account (their icons), Night / Day, Pricing, EN / FR;
- one course card at a time, with no other cards on the sides: the next one slides in with a swipe or the arrows;
- a compact card with one line about the course (none for Political Science, which has no content yet);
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
  **publish this build together with the move to Cloudflare**, or set it back to `'netlify'` for an upload made before.
  The data section only says "the host", so nothing else changes. French law asks for the host's phone: Cloudflare
  publishes one, Netlify does not.
- Accounts: the page says they are not open yet and that the login service will be named when they open. Name it then
  (Supabase if the shared login is built).
- The joint project: About the project says Revision Hub and a partner site are gathered on one main page, and the legal
  notice that each has its own publisher. The partner is **Nexus** (https://nexus-revision.com/), published by
  Christo Czysz (christo.czysz@edhec.com), as its own legal notice says; his notice names Zadig Colin and this site
  back. These are `PARTNER_…` in `build_site.py`. The main page, Nexus Hub, is not online yet (nexus-revision.com/hub/
  led to Nexus's home page on 31 October): set `MAIN_PAGE_URL` when it is (until then the page says "To come"). Back to
  Main could then open it (it does nothing yet).
- The fonts come from Google Fonts, which sees visitors' IP addresses. Serving them from the site itself would remove that.
- Before selling anything, the page needs: the seller's full details (name, postal address, phone, SIRET, and "TVA non
  applicable, art. 293 B du CGI" under the micro-entrepreneur threshold), terms of sale (price, payment, subscription and
  cancellation, the 14-day right of withdrawal and how it is waived for immediate digital access, guarantees), a consumer
  mediator (required to sell to consumers in France), Stripe and the login service added to Your data, and a cookie banner
  if analytics or ads are added. Have a professional check it then.

**Moving to Cloudflare.** The user plans to leave Netlify for Cloudflare (31 October). Not started. The static pages move
as they are; what is tied to Netlify has to be redone: the three functions (Ask AI, reviews, progress) as Cloudflare
Workers or Pages Functions, Netlify Blobs (reviews, progress) as Cloudflare storage (KV or D1), the rate limits in
`netlify.toml`, the environment variables (`GROQ_API_KEY`, `REVIEWS_ADMIN_KEY`), Netlify Identity (replaced anyway by the
shared login), the dev server and the deploy steps above. `LEGAL_HOST` already says `'cloudflare'`.

**Stripe.** To do after the shared login.
- The user needs micro-entrepreneur status (SIRET), a Stripe account, and the legal pages: mentions légales, CGV and a
  privacy policy.
- Charge for original features (Ask AI, exam simulations, the made-up cases, sync), not for content drawn from EDHEC
  material.
- Proposed first: compare the site's text with `course-material/` and rewrite the passages that are too close.

**Security.** The Groq key and the reviews admin password were pasted into a chat on 25 October. Replace both: make a new
key on console.groq.com, then update `GROQ_API_KEY` and `REVIEWS_ADMIN_KEY` in Netlify.

**Netlify.** The project was recreated on 25 October 2026 at the same address. The old reviews and the old price-survey
answers stayed with the old project and are gone. After that upload, nobody has yet checked that the live site's
functions (Ask AI, reviews) work.

**Also open:**
- Business Software's Cases tab: waiting for the material.
- Macroeconomics: chapter 1 of the course was not given yet.
- Optionally bookmark `/reviews-admin.html`.
