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
| **Revision Hub** (home page) | A liquid-glass room with the course cards in a carousel (Enter course on each; Macroeconomics "Coming soon"). It opens on the course last entered. Night/Day for the whole site and a Pricing button (a placeholder that leads nowhere yet). "Review & Contact" opens the reviews (average stars, breakdown by star, course filters, drifting cards, "Show all"), the three notes, the share button and the contact. Progress is shown inside each course, not on the hub. |
| **Composition & Communication Skills** | Today, Learn (the key cards as chapters), flashcards, quiz and a 50-question mock MCQ (only the practice questions written for the site, none taken from the PDFs), essay trainer with thesis builder and timer. |
| **SGC Loop Lab** (hidden for now) | Still built and online by link; the hub shows "Not available at the moment". Overview, causal diagrams with guided tours, a diagram builder and a loop trainer, key cards, flashcards, drills, quiz and mixed test, a timeline and the poverty lab. |
| **Financial Accounting** | Learn chapters (13) and **10 full cases**. Each case opens to a cover, then Start, then a split screen: case sheet on one side, answer sheet on the other, scored out of 100%. The MCQ is the exam exercise laid out the same way (a new company each time, its questions beside the case sheet, marked after Submit). Also spot the error with its calculator, and flashcards. |

On every course site:

- **Ask AI** button (bottom left): text only, free Groq AI, 30 questions a day per device. It answers in the student's language.
- **Reviews:** star rating and comment, published instantly.
- **Price survey:** "How much would you pay per month?" appears once per device after a finished quiz.

All four pages share one liquid-glass look (October 2026 redesign): Night/Day, glass pills and docks, and a seamless Enter course transition.

Everything is in English. A French/multi-language interface was built and then switched off at your request. It's kept in `i18n/` in case you want it back.

## 2. What was decided along the way

- **IT-4U solved:** the old tab was replaced by 10 made-up full cases (about 1 hour each at most).
- **Accounts not yet covered in class were removed:** Salaries Payable, Interest Payable, Fees Expense, Supplies Expense, Unearned Revenue, Prepaid Expenses. Insurance Expense was kept.
- **Ask AI:** voice was dropped for now; text only, on Groq through a Netlify Function. The button sits on the left. Maths show as plain text, not LaTeX.
- **Reviews:** they appear instantly and are deleted only if they're spam or insults, so the reviews stay truthful.
- **Price survey:** shows once per device, and answers go to Netlify Forms.
- **Interface translation:** first 11 languages, then French only, then removed.
- **Money:** a subscription, an "exam pass" and ads were discussed but not built. See the end of `CLAUDE.md` for the conclusions, including the copyright caution about EDHEC material.

## 3. Accounts and settings (on Netlify)

| Setting | Where | Status |
|---|---|---|
| `GROQ_API_KEY` (secret) | Site configuration → Environment variables | Set (Ask AI works) |
| `REVIEWS_ADMIN_KEY` (12+ characters, secret) | same place, then redeploy | Optional. Needed to delete reviews at `/reviews-admin.html` |
| Form detection | Forms → Enable form detection, then redeploy | **Needed for the survey answers.** Answers show under Forms → `willingness-to-pay`, and you can export them as CSV |
| Credits | Free plan: 300/month, **15 per deploy** | Group changes into one upload. If credits run out, the site goes offline until next month |
| GoatCounter (visitor stats) | `GOATCOUNTER` in `build_site.py` | Not set up (optional) |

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
- "Open the live site and check that Ask AI, the reviews and the survey work."
- "Build, run all tests, and show me what changed in website/revision-hub before I push."

## 5. Still open

- Turn on **form detection** in Netlify, or the survey answers won't be collected.
- Optionally set `REVIEWS_ADMIN_KEY` and bookmark `/reviews-admin.html`.
- Read the survey answers before deciding on any paid tier.
