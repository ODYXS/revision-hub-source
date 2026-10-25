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
| **Revision Hub** (home page) | A liquid-glass room with the course cards in a carousel (Enter course on each). It opens on the course last entered. Night/Day for the whole site, Pricing (Entry Plan 1.45€ and Premium Plan 5.99€ a month, nothing billed yet) and Account: register, log in and reset a password through Netlify Identity; logged in, a dashboard of MCQ / exam / case results over time and the time spent on the site. "Review & Contact" opens the reviews (average stars, breakdown by star, drifting cards, "Show all"), the three notes, the share button and the contact. |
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
3. Unzip this project somewhere simple, e.g. `Documents\revision-hub-project`.
4. In a terminal inside that folder, run `claude`. Ask it:
   > Set up the project: run npm install, install Playwright with Chromium, build, and run the tests.
5. Optional, so you never drag-and-drop again: ask Claude Code to "clone the GitHub repo into website/revision-hub so I can push with git" (steps in `CLAUDE.md`). Log in to GitHub once when git asks.

Good first prompts:

- "Add a new full case at level 2 about a coffee roaster, then run the case data test."
- "Open the live site and check that Ask AI and the reviews work."
- "Build, run all tests, and show me what changed in website/revision-hub before I push."

## 5. Still open

- Accounts: switch on Netlify Identity now, or wait for the shared login (see 3).
- Business Software's Cases tab: waiting for the material.
- Macroeconomics: chapter 1 of the course was not given yet.

- Optionally set `REVIEWS_ADMIN_KEY` and bookmark `/reviews-admin.html`.
- Answers already collected by the old price survey stay under Netlify → Forms → `willingness-to-pay`.
