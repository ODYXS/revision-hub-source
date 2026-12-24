# Revision Hub: project guide for Claude Code

These are free revision websites for the EDHEC BBA1 courses, made by Zadig Colin for his classmates. Malo maintains them. Claude IA made the main building of the website. Grok, a SpaceXAI product, participated in the construction of the website.

- **Live site:** **https://revision-hub.fr/**, the site's own domain (bought by the user at IONOS on 1 November 2026, its DNS
  on Cloudflare, attached to the Pages project as a custom domain; live since 2 November; `www.revision-hub.fr` to be added
  the same way). The site's contact address (the Email button, the legal notice, data rights) is
  **support@revision-hub.fr**, an IONOS forwarding address (to the user's Gmail; it has no mailbox, so nothing can send
  from it): its mail records (2 MX, the SPF TXT, CNAMEs `_dmarc`, `s1-ionos._domainkey`,
  `s2-ionos._domainkey`, `autodiscover`, all DNS only) must stay in Cloudflare's DNS.
- **Deploy:** **Cloudflare Pages** deploys `website/revision-hub/`, the build output, which is committed in this repo
  (`ODYXS/revision-hub-source`): every push to `main` that changes that folder is a production deploy. See "Deploying".
  - **On Cloudflare since 2 November 2026** (decided 31 October, built 1 November): nothing is pushed to
    the old build-only repo `ODYXS/revision-hub` any more (HANDOFF.md, section 3).
- **Tech:** plain HTML/CSS/vanilla JS. There is no framework and no bundler, and each page ships as one self-contained HTML file.
- **Language:** the site is written in English; an English / French switch (top right) translates the hub, Financial Accounting, Word, Excel and Macroeconomics completely into French (see "English / French" below). The user talks to you in English or French.

| Page | Site | Course |
|---|---|---|
| `index.html` | Revision Hub | Landing page: the course carousel (Political Science, Financial Accounting, Business Software, Macroeconomics; Business Software's Enter course opens the Word / Excel view, `#software`; Macroeconomics opens macro.html, Political Science opens polsci.html), Review & Contact (reviews, notes, contact, copyright, and Legal information: the `#legal` view with the legal notice, terms, data and copyright; keep it true to what the code does), Pricing (Entry Plan free, its list left out for now; Premium Plan 5.99€ a month, all taxes included; nothing is billed yet. **Closed to visitors since 2 November 2026** while the user and partners work on it: it has no link in the top bar for now (About, `#about`, holds its slot: "Who we are" in one glass card, with a Visit Nexus Hub pill to `MAIN_PAGE_URL`, `{{MAIN_URL}}` in the template); an address with `?pricing` opens it for the tab, e.g. `/?pricing#pricing`; `PRICING_OPEN` in `hub/hub.js` reopens it), Account (log in, register, Continue with Google, forgotten password through Supabase Auth, shared with Nexus; logged in, the progress dashboard), Back to Main (a link to the main page, https://nexusandhub.com/, `MAIN_PAGE_URL` in `build_site.py`, in the same tab; About the project names it too), English / French |
| `word.html` | Word | Business Software, TOSA training for Word: Overview, Learn (four chapters, one per exam domain, `bs/site/b6_learn.js`, sliding strip as the other courses), Exercises, Exam (13 December 2026: the course look, a procedural dither picture `b0_bg.js`, Ask AI). Exam: 35 adaptive TOSA questions in 1 hour, no feedback until the end, a timer pill at Ask AI's place (Ask AI hidden), History drop-down (`S.hist`). Exercises (was the MCQ): a start page with a type (all, questions, find the command, tasks) and a topic (the four domains), open practice: no set number, the right answer and why after each question, a Finish button always there, the header counts answered and right, Finish gives the score so far and the level (`RH.progress.record` with right answers out of answered; the choice is `S.exOpt`, the run's `opt` filters `ADAPT.next`); the tasks open in a Word built for the site (w1/w2: Word's title bar, ribbon with Fluent icons, File backstage, ruler, status bar, right-click menu, Font / Paragraph / Zoom dialogs), "find the command" in the same Word |
| `excel.html` | Excel | The same page for Excel (one source, `bs/site/`, built twice; its Learn chapters are Excel's four domains). Exercises (open practice) and Exam (35 adaptive TOSA questions); the tasks open in Univer (a real spreadsheet), "find the command" in a copy of Excel's ribbon |
| `accounting.html` | Financial Accounting | Journal entries, VAT, prepaid expenses, unearned revenues, inventory and COGS, statements (IT-4U = the course case company): Overview, Learn (16 chapters), Full cases (13), Spot the error, MCQ |
| `macro.html` | Macroeconomics | Business Economics, chapters 2 to 8 (the slides are in `course-material/macro/`; chapter 5, Inflation and money, then 6, Labor market, and 7, Economic policies, added in November 2026; chapter 8, Climate change, biodiversity and sustainability, in December 2026: 42 Learn sections, 30 MCQ, no formulas and no cases because the slides give no equation or method to compute): Overview, Learn (the chapters slide round without end, the open one always in the middle: arrows, drag or swipe, a sideways scroll, the arrow keys; three in view, one on phones with its neighbours peeking in), Formulas (every equation of the course as a card, `FORMULAS` in `m1_data.js`: the equation, what it means, a worked line; chapter pills, remembered in `S.fchap`; the cards are a wrapping flex row, so a chapter's last row stretches to the full width (two cards: half each, one: all); divisions, here and in Learn's formula sheets, are drawn as stacked fractions by `eqNode` in `m3_app.js`, so multi-word operands are bracketed in the data), MCQ (on one page, chapters and length chosen), Cases (fifteen cases, each drawing one of several stories, new numbers and a changing set of questions) |
| `polsci.html` | Political Science | Political Science I, sessions 1 to 4 (the course text is in `course-material/polsci/`, `s1.txt` to `s4.txt`; session 3 holds the student protests front pages as a political commentary case, session 4 covers state, government, nation, power, authority and legitimacy; about 120 MCQ and 48 Explain questions in all): Overview, Learn (the sessions slide round like Macroeconomics' chapters; a section may carry a quotation from a researcher with its author and year), MCQ (no Cases tab). Saved progress: `pol-lab-v1` |
| `spanish.html` | Spanish | Spanish LV2 for business (BBA 1, Intermediate, added 20 December 2026), built only from the course files (syllabus, programme PDF, slides): Overview (the level is chosen from a pill in the top bar that drops a glass menu over the tabs, as the hub's Services button does: only Intermediate is on, Beginner and Advanced are shown locked; `mountLevel` in `e3_app.js`), Learn (8 units sliding round like Political Science's sessions, each holding only what is studied: the five course texts, vocabulary lists, classification of companies, HR trends, numbers; no unit blurbs, no class-activity or discussion-question sections), Exercises (MCQ, Language = words, verbs and numbers, Writing; the reading texts are in Learn and the exam, not an exercise), Exam (60 minutes: reading 8 pts, language 6, short essay 6; the split of points and the 80 to 160 words are the site's own assumptions, the sources give no exam layout). The background is the supplied Sagrada Familia photo drawn as a Bayer dither in coral and white (`e4_photo.js` data, `e5_bg.js`), the Political Science method. Saved progress: `spa-lab-v1` |

**Flashcards were removed from every course on 3 December 2026** (asked by the user): no tab, view or deck anywhere. Each course's card
text lives on in a server-side-only file (`macro/site/m1_cards.js`, `fa/site/f1_cards.js`, and `pol/site/p1_cards.js`) that only `ask/kb_build.js` reads, so Ask AI's notes are unchanged; the pages never load them. The saved
fields `S.fc` and `S.deck` stay in each saved object, unused (saved-data compatibility). Do not bring flashcards back unless asked.

**CCS and SGC were deleted on 3 December 2026** (asked by the user, dead weight): sources, pages, course-material, tests and
their Ask AI notes. They stay in git history. `/api/progress` still accepts their old `ccs`/`sgc` results and `/api/reviews`
still shows old reviews tagged with them, so nothing stored is lost; new reviews and Ask AI requests for them answer 400.

## Commands

```
npm install                                   # once: Univer and esbuild (the build bundles Univer)
pip install playwright                        # once: browser tests
python -m playwright install chromium         # once
python build_site.py                          # build -> website/revision-hub/ (+ website/revision-hub.zip)
node dev/devserver.mjs                        # local site on http://localhost:8766: the build's functions, fake AI, local store, local accounts
python tests/run_all.py                       # all checks: 4 suites side by side, each with its own dev server, port and store
                                              # (course_shell as two halves); about 7 minutes instead of 18
python tests/run_all.py full_cases            # only suites whose file name contains "full_cases"
python tests/run_all.py -j1                   # one suite at a time (RH_JOBS=n sets how many run side by side)
```

You need Python 3.10+ and Node.js 22.13+ on PATH (the dev server's D1 stand-in uses `node:sqlite`). On Windows, use `python` or `py`.

**Always build, then run the tests, before saying a change is done.** Check phone widths 360 and 390 px, as well as 1280 px desktop.

## Layout

```
build_site.py          the build: concatenates each site's head + JS files into one page, adds shared blocks
base/                  the shared look of every page: base.css (tokens, liquid glass, pills, docks, Night/Day, right/wrong
                       feedback, motion) and base.js (window.RH: theme, Night/Day control, dock bubble, RH.shell, page transitions);
                       progress.js (RH.auth: Supabase Auth's API, Google sign-in included; RH.progress: results and time on
                       the site, synced to the account); cookies.css + cookies.js (the cookie consent, see "Cookie consent");
                       skin.css (the course look from the Political Science redesign, inlined after base.css for SKIN_PAGES in build_site.py; docs/design/course-redesign.md)
hub_template.html      the hub page ({{UPDATED}} = build date; {{HUB_CSS}} / {{HUB_JS}} = hub/hub.css and hub/hub.js; {{ICON}} =
                       hub/icon.svg, the tab icon: the E1 logo, black on a light tab bar and white on a dark one, inlined as a data: URL)
hub/                   the hub room: WebGL carousel of the course cards (flat glass cards without WebGL), Review & Contact, About, Pricing (no link in the bar, behind `?pricing`),
                       Account (the log-in card and, logged in, the dashboard and its charts). Back to Main sits in the top-left
                       corner, as wide as English / French in the other corner (under 900 px it says Main); inside any view it morphs
                       into Back (Retour: icon and word swap, same width) and closes the view, so the views have no Back button of
                       their own (asked on 2 December 2026), Account first in
                       the top bar: always on one line (under 900 px Night / Day as icons and EN / FR). The top bar's middle
                       (Account, Night / Day, About) and Review & Contact are as wide as the card's Enter course button
                       (`--btn-w`, asked on 13 November 2026): Account and About take equal cells, each with its icon (About's
                       after its word); where the words don't fit, Night / Day show icons, then Account and About too, centred.
                       Under 700 px: .hubbar gathers the three into one centred capsule as wide as Enter course, its controls
                       (32 px, 30 px under 375 px) spread evenly with a hairline between each (Back to Main and Account as
                       icons); held upright (G.phone): one compact card at a time (the others wait off the screen), its name only
                       (no line under it: the user's choice), and Review & Contact low on the screen.
                       The room behind the cards is fluted glass (13 November 2026, the WebGL shader in hub.js, `FLUTE`):
                       vertical reeds on both sides that fade in from the clear middle, each a small lens over the course
                       colour, which is strongest at the screen's edges; on phones the reeds are rings that follow the card's
                       outline. The cards are kept a little more opaque over it, their wobble calmer
acct/                  progress.mjs (/api/progress: the dashboard's data per user, host-neutral), auth.mjs (currentUser: the
                       user check, the one place that knows the login service)
bs/site/               Business Software (word.html, excel.html): b_head.html (HTML+CSS), b1_data.js (content), b2_app.js (app);
                       the build fills {{APP}} {{NAME}} {{COLOR}} {{EMU_CSS}} for each page. Saved progress: bs-word-v1, bs-excel-v1.
                       b3_adapt.js (adaptive TOSA score), b4_test.js (MCQ and Exam screens), x1_engine.js (Excel formulas and
                       workbook, also used to check tasks), x2_ui.js + xl.css (Excel's ribbon, for "find the command"),
                       x3_bank.js (Excel questions), x4_univer.js (the tasks in Univer, read back into x1 for the checks);
                       w1_model.js (Word's document model, its edits and the task checks), w0_icons.js (the ribbon's icons:
                       Microsoft's Fluent System Icons, MIT, copied once as SVG data), w2_ui.js + wd.css (the Word window:
                       ribbon, page, dialogs, also "find the command"), w3_bank.js (Word questions)
bs/univer/entry.js     Univer's setup, bundled by the build (esbuild) into public/vendor/univer.js + .css + its licence
macro/site/            Macroeconomics: m_head.html (HTML+CSS), m1_data.js (Learn chapters, the MCQ bank), m2_cases.js
                       (the case generators), m3_app.js (app). Saved progress: macro-lab-v1
esp/site/              Spanish: e_head.html (HTML+CSS), e1a_texts.js (the five reading passages, as the programme gives them), e1b_vocab.js (vocabulary lists ES / EN / FR), e1c_units.js (Learn), e1d_quiz.js (MCQ, verbs, reading questions, writing prompts, exam settings), e2_numbers.js (Spanish number speller, checked against the slides' examples), e4_photo.js (background), e3_app.js (app). Course id `spa`. Ask AI is on, as on the other courses (the corner bubble) (`spa` in `ask/ask.mjs`, `esp()` in `ask/kb_build.js`, `ASK` in `build_site.py`); no AI marking: the essay is checked by the site (length, course words, sentences) and ticked by the student
pol/site/              Political Science: p_head.html (HTML+CSS), p1_data.js (Learn sessions 1 to 4, the MCQ bank, the Explain bank), p3_app.js (app,
                       the same as Macroeconomics without Cases). Saved progress: pol-lab-v1
fa/site/               Accounting: h_head.html, f1_data (accounts, IT-4U case), f2_engine (helpers, router, runner),
                       f3_views (Overview, Learn, spot the error, calculator, the case generator and the MCQ built on it;
                       the MCQ is the full-case exercise),
                       f4_cases (full-case builder fxCase + rules), f5_casedata (the 13 full cases; `fxCase` helpers prepay / use / advance / earn / stock / cogs), f6_full (full-case UI + grading)
ask/                   Ask AI: ask.mjs (/api/ask, host-neutral), ask_client.js + ask.css (chat panel), kb_build.js (builds course notes kb.mjs
                       and Explain's rubric); grade.mjs (/api/grade, Explain's grading, host-neutral); groq.mjs (both: the origin
                       check, the providers and models in order, Gemini then Groq, the call loop)
fb/                    feedback.js + feedback.css (the hub's reviews section and dialog; the course footers with their strip and the price survey were removed in October 2026), reviews.mjs (/api/reviews, host-neutral), reviews-admin.html
host/                  each host's own side of the functions: cloudflare/api/<name>.mjs (the Pages Functions) + cloudflare/d1.mjs
                       (D1 storage, the per-IP limit)
dock/                  the study dock (dock.js, dock.css), inlined by `dock_block` on the six course pages after Ask AI: see "Study dock"
i18n/                  English / French: i18n.js (the translator), fr/*.txt (the French dictionary), out/ (old 2025 dictionaries, unused)
dev/devserver.mjs      local stand-in for the host used by the tests: runs the layout the build wrote (its store, emptied at each
                       start: dev/.d1-data/<port>.sqlite)
tests/                 run_all.py + Playwright suites + fullcase_data_test.js (node)
course-material/       text extracted from the course slides/PDFs (macro: chapters 2-8 of Business Economics, s2.txt to s8.txt; accounting: sessions 5-7, s5.txt to s7.txt; polsci: sessions 1 and 2, s1.txt and s2.txt)
website/revision-hub/  BUILD OUTPUT, committed: what Cloudflare Pages deploys. Never edit by hand: the build overwrites it.
```

The build writes the Cloudflare Pages layout into `website/revision-hub/` (committed): `public/` (the pages), `functions/api/{ask,reviews,progress,grade,exam,presence,stats}.mjs`
(the Pages Functions; Pages routes `functions/api/<name>.mjs` to `/api/<name>`), `functions/_lib/` (the shared modules and
`kb.mjs`; no `onRequest` export there, so no routes) and `wrangler.toml`.

In that folder the build owns `public, functions, wrangler.toml` and clears only those. Each build also writes `website/revision-hub.zip` (ignored).

## How the page code works (match it when editing)

- **Engine:** each site is one global script (no modules). It has these helpers:
  - `h(tag, props, ...kids)` creates elements; `s()` creates SVG.
  - `props.text` sets textContent, `props.class` sets the class, `onclick` etc. attach listeners.
  - `null`/`false` children are skipped.
- **Router:**
  - `VIEWS[name]` returns a node for `#name`. `render()` runs on `hashchange`.
  - Tabs are the `.tab[data-view]` buttons in the head HTML.
  - Accounting maps the old `#case` to `#full`.
- **State:**
  - The object `S` is saved with `save()` to localStorage under a versioned key: `it4u-ledger-lab-v1`,
    `bs-word-v1`, `bs-excel-v1`, `macro-lab-v1`, `pol-lab-v1`, `spa-lab-v1`.
  - **Never rename these keys**, or students lose their progress. Add new fields with defaults instead.
  - Other keys: `fb-v1` (review state; old survey fields may linger, unused), `ask-ai-v1` (daily AI count), `rh-theme-v1` (Night/Day), `rh-cookies-v1` (the cookie consent: `{ v: 1, preferences, at }`), `rh-hub-v1` (the course last entered,
    the hub opens on it), `rh-auth-v1` (the login session), `rh-pkce-v1` (Continue with Google: the PKCE verifier until Google comes back), `rh-history-v1` (results and time on the site, for the dashboard); in
    sessionStorage `rh-enter-v1` (page transitions) and `rh-preview-v1` (`pricing`: the Pricing preview, set by `?pricing`).
- **Theme:** one Night/Day choice for the whole site, `rh-theme-v1` = `night` or `day` (none: follow the system), applied as `data-mood` on `<html>`.
  On a first visit, a course's old `S.theme` (`light`/`dark`) seeds it; `S.theme` stays saved untouched. Keep both moods working.
  The Night / Day pill (`RH.mountThemeControl`, `.seg.mode`) is clicked, or its thumb slid sideways: the mood follows the thumb
  as it crosses the middle (asked on 13 November 2026).
- **Shared base:** `build_site.py` inlines `base/base.css` and `base/base.js` at the top of every page. The pages in `RH_PAGES` (all four) get
  `<html class="rh">` and the font (Geist, the only typeface, weights 300 to 700); `RH.pick(select)` wraps a select as a glass pill
  (a select wrapped as a glass pill).
  - Base rules are written under `:where(.rh)`, so a site's own CSS wins at equal specificity.
  - Each site head keeps only its own component CSS, on the base tokens (`--room`, `--ink`, `--muted`, `--glass`, `--edge`, `--card`,
    `--card-shadow`, `--accent`, `--accent-fill`) plus its own per-mood tokens under `html.rh[data-mood]` (`--sheet`, `--rule`, `--good`, `--bad`, ...).
  - `--edge` is the glass rim.
  - Study surfaces are content glass (`--card`, no backdrop blur); ledgers, diagrams and inputs sit on the opaque `--sheet`.
- **Design system** (asked on 7 November 2026): one typeface, **Geist** (weights 300 to 700, `--w-*`; figures use tabular numerals
  where a table once used a monospace face; Univer and the Word / Excel replicas keep Microsoft's own look), and one scale in
  `base.css` that every site's CSS takes from: radii `--r-xs/sm/md/lg/xl/pill` (6, 10, 14, 20, 28, 999 px), borders `--bw`
  (1 px), `--bw-strong` (2 px) and `--bw-rim` (the glass rim), spacing `--sp-1..6` (4, 8, 12, 16, 24, 32 px, used for gaps),
  motion `--dur-1..4` (.2, .4, .7, 1.1 s), icons `--ic-sm/md/lg` (14, 18, 20 px) and shadows `--shadow-1..3` (the colour follows
  Night / Day through `--sh`). New CSS uses these, not new numbers. The glass is about 70% frost (a 16 px blur, 12 px with the
  lens) and 30% refraction (`#lgf`, a faint turbulence that `base.js` adds on Chromium, scale 9) plus the lit edge: a top line,
  a bottom reflection, a glow inside the rim. The hub's card is padded 20 px (`bp` in `hub/hub.js`), 16 px of air over its
  button, radius 28 px; Account and About share equal cells so Night / Day sits at the exact middle of the top bar.
  The logo (13 November 2026) is E1: a solid black and white R with the H of Hub cut into it, the H's uprights running the
  full height like two reeds (`docs/logo/revision-hub-logo-e1-*`; the hub's tab icon; the 2.4 s intro video, `hub/intro/revision-hub-intro.mp4`, shows it:
  the build adds `?v=<its hash>` to its address, so a new video replaces the old one at once in browsers that kept it).
- **Course shell:** each engine calls `RH.shell({ course, color, legacyTheme: S.theme, hero: '#hero' })` once, and `render()` ends with
  `shell.show(view, node)`: it marks the active tab, moves the dock bubble and lets the new view rise in when the tab changed
  (never inside a view, so nothing moves during a quiz). The header markup is the same on the three sites. `RH.shell` also
  adds the page's foot under `#app` (`.rh-foot`): the disclaimer, the copyright and Legal information, which goes back to the
  hub's `#legal` view with the page transition, so the legal notice can be reached from every page.
- **Movement at 60 frames a second** (23 December 2026, asked): only `transform` (and `translate`, `scale`) and `opacity` move. Never animate a size, a position, a margin, a shadow or a filter: what unfolds takes its place at once and its content rises (`rh-unfold`), a lifted button's light is a layer whose opacity changes (`.btn::before`), a progress fill slides (`--v`), panels use `translate3d(0,8px,0) scale(.98)` for 240 ms on `cubic-bezier(.22,1,.36,1)`. Never set a variable or a class on `<html>` during a movement: it styles every element again (the hub's `--rh-accent` waits until the cards are still, `setTone`). Night / Day is one cross-fade of the page (`swap` in `base.js`, `html.rh-vt-mood`). Scroll and resize listeners are passive and work once a frame (`RH.frame`). Nothing moves at rest: the rainbow rim (`.irid`) turns under the pointer only. Kept on purpose: the English / French morph's blur, the sheen that crosses a pill on hover, the dashboard's lines drawing themselves once.
- **Page transitions:** Enter course (hub) and All courses (courses) go through `RH.go()` and play the movement of the hub's Review & Contact:
  the hub's controls lift away and its room melts (`html.rh-leaving`), then the course page rises in a cascade (`html.rh-arrive`); All courses
  lifts the course content away (`html.rh-leave`) and the hub arrives melted and settles (`html.rh-returning`). The handoff is `rh-enter-v1` in
  sessionStorage (ignored after 5 s). Since 13 December 2026 they also opt in to one soft cross-fade of the two pages (`softSwitch` in `base/base.js`, `html.rh-vt-soft` in `base/base.css`, .6 s, no blur or naming), so the new page's first picture does not cut in; the course pictures (the dither canvas) fade with the content. The English / French change keeps its own morph.
  Reduced motion: plain navigation.
- **Quiz-finish events:** the code calls `window.trackEvent(id, 'Finished: ' + id)` with these ids: `fa-mcq`, `fa-full-case`, `macro-mcq`, `pol-mcq`, `spa-mcq`, `spa-lang` (`fa-mini-case` went with the Mini-cases tab).
  - Every finished MCQ, exam and case also calls `RH.progress.record({ course, mode, score, max })`: the account dashboard reads it.
    Modes: `mcq`, `exam`, `case`, `quiz`, `test`, `explain` (Political Science's graded answers); `MODES` in `acct/progress.mjs`
    and `MODE_NAME` / `SERIES` in `hub/hub.js` list them (a new mode goes in all three).
  - If `GOATCOUNTER` is set in `build_site.py`, the same events go to GoatCounter analytics. It is off now. Even then, `analytics()` loads nothing and
    `trackEvent` counts nothing until the visitor has chosen a yes in the cookie consent (`RH.cookies.analytics()`).
- **No external scripts:** no CDNs and no extra libraries. Only Google Fonts (the build adds them).
  - **One exception, asked by the user (25 October 2026): Univer** (Apache-2.0), the real spreadsheet of the Excel tasks.
    Its npm packages are pinned at 1.0.4 in package.json (with React 18.3.1, rxjs 7.8.1, esbuild 0.28.2); the build bundles
    them into `public/vendor/` (13 MB, about 3 MB compressed), served from the site itself, never a CDN; excel.html loads
    it only when a task shows. Univer knows English function names only: x4_univer.js rewrites a French formula
    (=SOMME(…;…)) in English after each edit. Its free version has no charts, printing, cell styles or remove duplicates:
    those are asked as "find the command" or MCQs.
  - Word is not a library: w1_model.js and w2_ui.js are written for the site. The page is a contenteditable whose typing goes
    through a `beforeinput` handler into the model (table cells edit natively). Each task carries its own checks and a reference
    solution (`do`), which tests/bs_wbank_test.js runs.
- **Style:**
  - Short, plain UI copy.
  - Real `<button>`s, aria labels and visible focus.
  - No horizontal scroll at 360 px.
  - The left-side floating "Ask AI" button must not hide controls.
  - **Cookie consent** (asked on 2 December 2026): a vanilla-JS port of the ODYXS surface (`financial-hub/src/features/cookies`), `base/cookies.js` + `base/cookies.css`, on every
    page. ONE glass surface (`.cc.lg`) fixed at the bottom RIGHT (ODYXS is bottom left) that morphs between a consent BAR on the first visit (Customise, Reject all,
    Accept all), a PREFERENCES panel (heading, close x, note, "Strictly necessary / Always on", an optional "Preferences" switch, Reject all, Accept all, Save choices) and a
    reopen DOT once a choice exists: the twin of the Ask AI bubble (same glass, iridescent rim, shadow, type, 20 px icon, lift and press, height 48.6, mirrored offset; icon and "Cookies", icon only under 600 px). Each change takes its new size at once and rises into place (translate, scale and opacity, 240 ms). On the desktop hub the dot is 46 px high, like Review & Contact (`cookies.css`).
    Reduced motion: face fade only; a returning visitor's dot has no animation. Both
    dialogs are non-modal; Escape closes the panel without saving; opening the panel focuses its heading, saving focuses the dot, cancelling returns to the opener.
    The choice is `rh-cookies-v1` = `{ v: 1, preferences: bool, at: ISO }`, validated strictly on read (anything else, like the first version's `{"a":1}`, is undecided);
    storage is always in try/catch. The one optional item is the last course opened, `rh-hub-v1`: written only when `RH.cookies.canRemember()` (preferences accepted),
    removed when declined or revoked; reading it is not gated. The note says no analytics, advertising or tracking cookies are used (true: `GOATCOUNTER` is empty);
    `analytics()` in `build_site.py` is wired to the same `RH.cookies.analytics()` (= `preferences`), so it could not count anything before a yes. `--cc-room` (set by a
    ResizeObserver) keeps the course page's foot clear of the surface. On phones the bar and panel stop short of Ask AI (bottom left); on the hub held upright the resting dot is a small round icon (36 px at most, 33 px at 360) on Review & Contact's row, right of it, 4 px from the edge and from Review, because the margin beside Review is only 42 to 50 px (below the 44 px touch guideline; Review & Contact is never resized; The carousel dock (arrows and dots) is as wide and as high as Review & Contact (`--btn-w`, `--down-h`)), and the panel rises above that row. The first question on the hub's main screen sits under the top bar on phones and tablets held upright (asked, 24 December 2026: Leave a review and Review & Contact must stay free), at the right of the middle column elsewhere;
    "What is stored" opens Legal information at its data section with the page transition. Keep the panel's text and Legal's "Your data" true to the code.

## Course rules (important for content)

### Financial Accounting
- **Accounts:** use only the accounts in `ACCT` (`fa/site/f1_data.js`).
  - Not taught, so not in `ACCT`: Salaries Payable, Interest Payable, Fees Expense, Supplies Expense. Don't bring them back unless the user says they've been taught.
  - Prepaid Expenses, Unearned Revenues, Inventory and Cost of Goods Sold are in `ACCT` since sessions 6 and 7 (December 2026), named as the slides name them. Corporate income tax payable is recorded in Other Liabilities (Session 5), not in a separate Income Tax Payable account. Insurance Expense stays.
- **Rules:**
  - VAT 20%. Revenue and expenses are recorded excluding VAT; receivables and payables include VAT.
  - No VAT on salaries, loans, interest or capital.
  - Interest = principal × rate × months/12.
  - Straight-line depreciation by months used; land is not depreciated.
  - Corporate income tax = 25% of profit before tax, recorded last.
  - Year-end VAT: Output VAT − Input VAT gives VAT Payable or VAT Receivable.
  - Prepaid and unearned items, inventory: the slides give no VAT rule or entries, so the exercises record Input VAT on a prepayment, Output VAT when advance cash arrives, no VAT on insurance, and Dr Inventory / Dr Cost of Goods Sold, Cr Inventory (stated in the Learn chapters and the case rules).
- **Full cases:**
  - 13 made-up companies (BrightPixel Studio … SkyLens Drones, plus PageTurn Books, PeakLearn Online and GreenCrate Meals, which use inventory, prepaid expenses and unearned revenues), at levels 1–4, listed by level, each taking about an hour at most and written like the IT-4U worksheet.
  - Build them with the `fxCase` helpers in `f4_cases.js`; the data lives in `f5_casedata.js`.
  - Scoring: +1 per correct journal line, −1 per line beyond the entry's size, a wrong line replacing an expected one costs nothing (an entry can't go below 0), +1 per correct statement figure. The result is a % out of 100.
  - After editing cases, run `node tests/fullcase_data_test.js`. It checks balance, allowed accounts and statements, and must print `ALL OK`.

### Macroeconomics and Political Science
Questions and cards must stay faithful to `course-material/`. Don't invent course facts. Macroeconomics follows the slides'
notation (C₀, c, s, Yd, APC, APS, Y_R, k = 1 / (1 − c)); chapter 1 of the course was not given yet.

## Backend (Cloudflare Pages)

### How the functions are built
- **One host-neutral module per endpoint**, written on web APIs only (`Request`, `Response`, `fetch`):
  - `ask/ask.mjs`: `ask(request, env)`; `ask/grade.mjs`: `grade(request, env)` (both call Gemini, then Groq, through `ask/groq.mjs`);
  - `fb/reviews.mjs`: `reviews(request, env, store)`;
  - `acct/progress.mjs`: `progress(request, env, store)`, with the user check `currentUser(request, env)` in `acct/auth.mjs`.
- **Cloudflare wraps them** (`host/cloudflare/`) with D1 and the rate limits: `host/cloudflare/api/<name>.mjs` export `onRequest({ request, env })`; `host/cloudflare/d1.mjs` holds the stores and `limit()`.
- **Settings come from `env`:** Cloudflare's `context.env` (secrets from the dashboard, the D1 binding `DB`).
  Never `process.env` in a shared module.
- **Free-plan CPU:** a Cloudflare Function may use 10 ms of CPU per request. Ask AI's search index is built at build time by
  `ask/kb_build.js` (an inverted index in `kb.mjs`), so module start-up is about 11 ms and a question takes under 1 ms; keep heavy work out of the request path.

### Storage: D1 on Cloudflare
- **One D1 database,** `revision-hub`, bound as `DB`; its id is `CF_D1_ID` in `build_site.py`, written into `wrangler.toml`.
  The functions make the tables on first use (`CREATE TABLE IF NOT EXISTS`):
  - `reviews (id, t, stars, text, name, course)`: one row per review;
  - `progress (uid, doc, t)`: one row per account, its results and time as JSON;
  - `hits (k, n, until)`: the per-IP request counts, a hash of route + IP + minute, swept after their minute.
- **Why D1 and not KV:** KV is eventually consistent (a review just posted could be missing from the list for up to a minute, and
  reviews must appear at once), its free plan allows only 1,000 writes and 1,000 lists a day, and it cannot count atomically.
  D1 reads its own writes and counts a request in one `INSERT … ON CONFLICT … RETURNING`.
- Without the binding, reviews answer 500 `storage`, and Ask AI still answers (the limit lets requests through).

### Ask AI
- **Endpoint:** `POST /api/ask` (`ask/ask.mjs`, wrapped by `functions/api/ask.mjs`).
- **Models (`ask/groq.mjs`):** Google's Gemini first, `gemini-4-hydrogen` (the optional env var `GEMINI_MODEL` replaces it),
  through its OpenAI-compatible endpoint, with `reasoning_effort: 'low'` and `max_tokens` 4000 (Gemini 4 always thinks, and
  its thinking counts as output). When Gemini fails (an error, a 429, a refused key, no usable reply, or 11 s gone), Groq's
  models in order: `openai/gpt-oss-120b`, then `qwen/qwen3.8-27b`, then `openai/gpt-oss-20b` (the optional `GROQ_MODEL`
  forces one first). One time budget of 15 s for the whole chain, at least 4 s of it kept for Groq (the clients give up at 20 s
  and 25 s). A refused key moves on to the next provider; `config` only when every configured key was refused.
- **Environment:** `GEMINI_API_KEY` and `GROQ_API_KEY` (either one works alone), set as secrets on the host (Cloudflare:
  Settings › Variables and Secrets). Never put them in files. The Gemini key is on Google's free tier: Google may use what is
  sent to improve its products, and the legal notice's "Your data" says so (do not write personal information).
- **How answers are built:** the function picks the relevant notes from `kb.mjs`, which `ask/kb_build.js` generates from the course data at build time.
- **System prompt rules:**
  - reply in the student's language;
  - keep course terms in English;
  - no LaTeX (the client also converts any LaTeX to plain text);
  - stick to the allowed accounting accounts.
- **Limits:**
  - 30 requests/min per IP: on Cloudflare `limit()` in `host/cloudflare/d1.mjs`, counted in D1 (Pages Functions have no
    rate-limiting binding). Over the limit: 429, and
    the panel says to wait a minute;
  - 30 questions/day per device (client side);
  - origin check, questions capped in length.
- **Dev server:** fakes Gemini and Groq alike (keys `gemini_test`, `gsk_test`). Questions containing BUSY, FALLBACK (Gemini and
  the first Groq model busy: qwen answers), LATEX, BADKEY (both keys refused: 500 `config`) or GEMINIDOWN (Gemini answers 500,
  so Groq answers) trigger the test paths; `GET /api/ask?calls` lists the calls the fakes got.

### Explain grading (Political Science)
- **Endpoint:** `POST /api/grade` (`ask/grade.mjs`, wrapped by `functions/api/grade.mjs`).
  Same providers, models, order, keys, `GEMINI_MODEL` / `GROQ_MODEL` and time budget as Ask AI (`ask/groq.mjs`); one AI call grades all the answers of a request.
- **Request:** `{ course: 'pol', lang: 'en' | 'fr', items: [{ id, answer }] }`: 1 to 10 items, unique ids of the bank, answers
  trimmed, at most 1200 characters (an empty answer scores 0 without the AI).
- **Response 200:** `{ results: [{ id, ideas, score, comment }], model }`, in the request's order: `ideas[k]` is 1, 0.5 or 0 for
  the bank's key idea k, `score` = round(10 × sum / count) computed on the server, `comment` one or two sentences (280
  characters at most, no `<` `>`) in the student's language. Errors as Ask AI's: 405 `method`, 403 `origin`, 400 `bad`,
  500 `config`, 503 `busy` (a 429 on the way and no answer), 502 `upstream` (no model gave valid JSON); 429 over the limit.
- **The rubric stays on the server:** `EXPLAIN` in `pol/site/p1_data.js` (`{ id, ch, q, model, ideas }`) is baked by
  `ask/kb_build.js` into `kb.mjs` (`EXPLAIN`, keyed by id: `{ q, ideas, model }`; empty while the bank is missing). The request
  sends only ids and answers.
- **Prompt:** the marker line `RH-GRADE v1`, generous on wording, strict on the listed ideas, answers between
  `<<<ANSWER id` and `ANSWER>>>` (those strings are taken out of the answers) and treated as data, never instructions; JSON
  only, read from the first `{` to the last `}` and checked (every id, the right number of ideas, values snapped to 0 / 0.5 / 1).
- **Limits:** 20 requests/min per IP (`limit(env, request, 'grade', 20)`), origin check. Answers are
  not stored or logged; the legal notice's "Your data" says so (Explain (Political Science)).
- **Dev server:** its fake grades by words: an idea scores 1 when the answer has one of its words of 6 letters or more (any
  case or accents). An answer containing GRADEBUSY gets 503 `busy`, GRADEBAD 502 `upstream`, GEMINIDOWN is graded by Groq.

### Accounts and the dashboard
- **Accounts: Supabase Auth** (design: `docs/superpowers/specs/2026-10-25-shared-login-supabase-design.md`; the dashboard
  settings, e-mail templates and the partner's rules: `docs/supabase/`). Project `dpmnavzzpdkyjstwenib` (Stockholm, Free plan),
  shared with the partner site Nexus (`SHARED_LOGIN`); each site keeps its own progress.
  - `RH.auth` (`base/progress.js`) calls `<SUPABASE_URL>/auth/v1` directly with `fetch` (no supabase-js), the publishable key
    in an `apikey` header: signup (a confirmation e-mail), log in, refresh, recovery e-mail, new password, log out
    (`scope=local`, so the partner site's session stays), and **Continue with Google** (Supabase's redirect flow with PKCE:
    the verifier waits in `rh-pkce-v1`, Google comes back to the hub with `?code=…`, traded at `/token?grant_type=pkce`).
    On localhost the page calls the dev server's own `/auth/v1`.
  - **The terms of use are accepted to register** (asked on 3 November 2026): Register has a tick box ("I accept the terms
    of use and I have read how my data is used", its links open Legal information at the section and Back returns to the
    card); Create account and Continue with Google both wait for it. On Log in, a note under Continue with Google says a
    new account accepts the terms. The account keeps the date in its metadata, `rh_terms` = `TERMS` in `hub/hub.js` (the
    sign-up sends it; after Google, `PUT /user` saves it on an account that has none). `TERMS` and Legal information's
    "Last updated" change together.
  - The e-mails link back to the hub with `#token_hash=…&type=email` / `…&type=recovery`. Nothing is used on load (mail
    scanners): the card asks "Confirm my account", and the reset link is checked only when the new password is saved.
  - `SUPABASE_URL` and `SUPABASE_KEY` (the publishable key, public by design; the secret key is never used) live in
    `build_site.py`: the build bakes them into the page and into `acct/auth.mjs` (placeholder `{ url: '', key: '' }`). No
    Cloudflare variable. Empty `SUPABASE_URL`: "Accounts are not available right now" (also said when the project is paused).
  - The Continue with Google button follows Google's branding rules (white pill, `#747775` rim, the four-colour G, Roboto
    Medium for its letters only, loaded without blocking the page). Keep it so.
  - **A secret on the dashboard** (asked on 3 November 2026): the arrow keys ↑ ↑ ↓ ↓ ← → ← → ↓ ↑, logged in on the
    dashboard (not while typing in a field), open the review dialog's glass (`.fb-ov` / `.fb-dlg`, class `egg`) with "How did
    you even get there?" in nine languages (`EGG_LINES` in `hub/hub.js`: the page's language as the title, then English or
    French, Spanish, Italian, Russian, Arabic right to left, Hindi, Chinese, Korean), kept out of the translator
    (`data-noi18n`). Escape, × or a click beside it closes it. Phones have no arrow keys: it is a keyboard secret.
  - **Delete my account** (dashboard): this site's progress first (`/api/progress` DELETE), then the account through the
    project's SQL function `delete_my_account` (`POST /rest/v1/rpc/…`, `docs/supabase/delete-account.sql`: deletes the
    caller only, no secret key). The account is shared with Nexus: the question before deleting says so.
  - The legal notice's "Your data" names Supabase (Stockholm), Gmail (it sends the account e-mails) and what Google shares:
    keep it true to the code.
- **Progress:** `/api/progress` (GET, POST to merge a device's history, DELETE). It keeps one entry per user id (D1 table
  `progress`, or the Blobs store `progress`): results and minutes, no e-mail or name. Results merge by id; time is kept per
  device and per day (the larger count wins), then added up. 60 requests/min per IP.
- **The user check, `currentUser(request, env)` in `acct/auth.mjs`,** is the one place that knows the login service. It asks
  `<auth API>/user` with the caller's Bearer token and the `apikey` header: the baked-in Supabase project, unless the env
  sets `RH_AUTH_URL` (a GoTrue API base, `…/auth/v1`) and `RH_AUTH_KEY` (only the dev server does). Neither: 503 `off`; a
  token that is not a valid user: 401.
- **User info / Admin info** (21 December 2026): a dropdown in the dashboard's header (`#dashView`, its panel `#dashMenu`: the Services menu's own classes, plus the Spanish Level menu's mark on the open view; arrows, Home / End, Escape) switches between `#dashUser`
  (what every account sees: its own progress) and `#dashOwner` (visitor tiles, infographics, reviews, Notify users). It shows for the admin only,
  once `/api/stats` answers 200 (`adminCard`); a 401 or 403 or logging out goes back to User info (`noAdmin`). The server checks the admin on
  every call: the dropdown is not the protection. A chart is drawn when its view shows, since it takes its card's width.
- **"Not now" count:** closing the review card (its ×, or Escape inside it) calls `declined()` in `fb/feedback.js` → `POST /api/presence?notnow=first|again` → the D1 table `notnow` (day, clicks,
  people): a device's first answer (`no` in `fb-v1`) counts as a person, every answer as a click. The tile is in Admin info.
- **The admin's infographics** (21 December 2026, options A, B and D of four proposed; C, review health, was turned down): `#dashInsights` in
  Admin info, for the `STATS_ADMIN_EMAIL` account only (`GET /api/stats?insights`, 403 for anyone else): **Visitors a day** (30 days, the full
  days' average dashed, nothing drawn before the first day counted), **Study time by course** (every logged-in account added up, 30 days) and
  **Audience** (daily visits, accounts with saved progress, accounts active, notifications). Totals only, never one account's data; the sums
  are done in SQL (`insights` in `host/cloudflare/d1.mjs`, `json_each` over `progress.doc`) because of the 10 ms of CPU. It loads when the
  dashboard opens, not on the visitors tiles' every-minute refresh. A day's visitor hashes go after a week; `prune` first keeps the day's
  total in the table `visitdays`. The hash holds the day, so someone who comes on three days counts three times over a week: say "visits",
  not "people", for more than one day. Legal's "Your data" says all this: keep it true.
- **Dev server:** stands in for Supabase Auth at `/auth/v1` (Supabase's formats and error codes), Google included: its
  `/authorize` serves a page that plays Google (Continue / Cancel). The e-mailed link is at `/auth/v1/__mail?email=…`, what the
  page asked at `/auth/v1/__log`; an e-mail containing `ratelimit` or `outage` triggers those errors. With `RH_AUTH_URL` and
  `RH_AUTH_KEY` in its environment it relays `/auth/v1/*` to the real project instead (see `docs/supabase/README.md`).

### Reviews
- **Endpoint:** `/api/reviews` (`fb/reviews.mjs`), stored in the D1 table `reviews`.
- **GET:** returns the list and stats. Not rate-limited (each count is a D1 write, and the hub reads the list on every visit).
- **POST:** adds a review.
  - Stars 1–5, text ≤ 400 characters, no name field: a logged-in poster's review carries the account's name (≤ 30 characters) and `verified` (a checkmark); a logged-out one has neither.
  - Links are rejected. The honeypot field `website` drops bots.
- **Names are for logged-in visitors** (asked 10 December 2026): GET blanks `name` (and sets `named: true`) unless the request carries a valid login token (`Authorization: Bearer`, checked with `currentUser`); the client shows "Student" and a "Log in to see the names" note, and refetches on `rh:auth`.
- **PATCH `?id=` `{hidden}` and DELETE** are admin only: the admin account (`STATS_ADMIN_EMAIL`, logged in) or the header `x-admin-key` equal to the secret `REVIEWS_ADMIN_KEY` (12+ characters). A hidden review (D1 column `hidden`) leaves the public list and the stats; the admin account sees every review in a Reviews card on its dashboard (`#dashRevs`, filled by `fb/feedback.js`), hidden ones dimmed with a Hidden tag, with Hide/Show and Delete (second press confirms) buttons. The public reviews row has no controls. The admin account is the `STATS_ADMIN_EMAIL` secret (zadigcolin76@gmail.com).
- POST and DELETE: 60 requests/min per IP.
- **When a review is asked for** (23 December 2026, from the user's `revision-hub-boost-reviews.md`; it replaced the daily reminder and the box under "Marking your exam"): a card at the bottom of the course pages (from 768 px in the bottom right corner, over the dock, so that it is not over the results; it hides while a dock panel is open; `moments` / `ask` / `card` in `fb/feedback.js`), after three moments only: an exam or exercise passed at 70 % or more (`rh:finished`, five points at least), a cheat sheet downloaded after 2 minutes on the site (`rh:sheet`), a chapter's last section ticked from the second visit on (`rh:chapter`). At most once in 14 days (`rh_review_dismissed_at`, set when it shows and when it is closed), never again after a review (`rh_review_submitted`, or the account's `rh_reviewed`), and never over something open (cookie choice, dialogs, panels, timers, a quiz under way: `calm`). Never on the hub. Visits are counted in `fb-v1` (`visits`, `since`, `seen`: a new one after 30 minutes away).
- **Two steps** (`rateForm`, the card and the dialog alike): five stars alone, then a two-line comment, Anonymous (ticked and fixed when logged out; one click when logged in: `anon: true` in the POST stores no name, the checkmark stays), **Just the rating** and **Send**. Nothing is posted by a star alone or by closing: reviews are public at once. A review without text says "Rating only, no comment." on its card.
- **On the hub:** the thin glass pill over Review & Contact (`#homeRev`, 28 px, `home` in `fb/feedback.js`: average, number of reviews only from five on (`SHOW_COUNT`), "Leave a review (10 s)"; one button that opens the dialog; `geom` in `hub/hub.js` keeps 40 px for it, `.no-rev` hides it on a phone turned sideways), and the link to share, `revision-hub.fr/#review` or `/?review=1`, which opens the dialog straight away (also written in the admin's Reviews card). Anyone can leave a review, whatever the score. One connection may post 40 reviews a day (`REVIEWS_DAY` in `host/cloudflare/api/reviews.mjs`).
- **Policy:** reviews are public and appear instantly. They are removed only if they're spam or insults; this was the user's choice "so it stays truthful".
- **Admin page:** `/reviews-admin.html` (noindex, not linked).

### Free plans
- **Cloudflare (free):**
  - no deploy credits: Pages allows 500 builds a month (a push to `main` that changes `website/revision-hub/` is one);
  - static pages are free and unlimited; the functions share the Workers quota of 100,000 requests a day (reset at midnight
    UTC), at most 10 ms of CPU each;
  - D1: 5 GB, 5 million rows read and 100,000 rows written a day; past that, queries fail until the next day (reviews and
    progress stop, Ask AI goes on);
  - one file may be 25 MiB at most (Univer's bundle is 13 MB).

Group changes into one push, and ask the user before pushing.

## Deploying

**A release:** `py build_site.py`, then `py tests/run_all.py` (ALL GREEN), then commit the source and `website/revision-hub/`
together, then push to `main`. **A push to `main` that changes `website/revision-hub/` is a production deploy: always ask the
user before pushing.** Other branches never deploy.

The Cloudflare Pages project (Workers & Pages › Create › Pages › Connect to Git › `ODYXS/revision-hub-source`; a Pages project,
not a Worker) builds nothing, it only publishes the committed folder:
- framework preset None, build command empty, build output directory `public`, root directory `website/revision-hub`;
- production branch `main`, preview branches none, build watch paths `website/revision-hub/*` (a push that changes nothing
  there deploys nothing);
- project name = `CF_PROJECT` = `name` in `wrangler.toml`;
- `wrangler.toml` is the source of truth for the project's settings and the D1 binding (the dashboard shows them read-only);
  the secrets `GEMINI_API_KEY`, `GROQ_API_KEY` and `REVIEWS_ADMIN_KEY` are set in the dashboard.
- Cloudflare's own drag-and-drop upload does not run Functions: deploy only through the repo.
- The build writes `robots.txt`, `sitemap.xml` (the seven course and hub pages) and `404.html` into `public/` (21 December 2026). Without a top-level `404.html`, Pages treats the site as a single-page app and answers every unknown address with the home page and a 200. Add a new page to the sitemap list in `build_site.py`.

The live site is Cloudflare Pages. The old build-only repo `ODYXS/revision-hub` is no longer deployed from here. `website/revision-hub/` is not a clone of that repo: a checkout that still has `website/revision-hub/.git` must delete that folder before it pulls.

Settings at the top of `build_site.py`:

- `CF_PROJECT` (the Pages project's name) and `CF_D1_ID` (the D1 database's id)
- `SITES` (meta descriptions)
- `ASK` (example questions per course)
- `I18N_ON` / `I18N_LANGS`

## Services (13 December 2026)

The top bar's third slot is **Services** (`#services`, `servicesLink`), which replaced About; About is a pill in Review & Contact (`aboutLink2`, as wide as the Created by card) that opens the same `#about` view. Clicking Services opens a glass menu (`#svcMenu`, as wide as the top bar, Room and Break side by side, a plain short fade; the icon does not change) and a choice opens `#services` on that pane (`showSvc` in `hub/hub.js`). A morphing icon / spring animation and a Music pane were tried and removed on 13 December 2026 at the user's request. Texts are kept short. Services holds two panes: **Break** (the EDHEC click and collect, built from Nexus's guide `Documents/EDHEC/2026-12-12_nexus-guide_break-pour-revision-hub.pdf`: the booking link `BREAK_URL` in `hub/hub.js` opens All-La-Catho's sign-in in a new tab, a live open / closed line in Paris time every 30 s, the 6-10 h card, six steps, questions, a transparency line; nothing is collected, never ask for the student's login) and **Room** (the school's revision-room booking form, opened from `ROOM_URL` in `hub/hub.js`, with a planner: the day and time wanted give the last moment to book, 48 hours ahead; the same behaviour as Nexus's /rooms/ page, written for this site; nothing is collected). School holidays are not handled (the status says open on a holiday weekday). Legal's "Your data" has a Break (Services) line. Keep them true.

## Patch notes

Patch notes are their own view, `#patches` (a `section.more` in `hub_template.html`, opened by the **Patch notes** pill beside Legal information at the foot of Review & Contact, `#patchLink`; Back returns there). The card (`#patchNotes`, styled in `hub/hub.css`) is a tree: each **big update** (x.y, `.pn.big`: version pill, "Big update" tag, title, bullets) is a box, and its **small patches** (x.y.z, `.pn.small`: one short line) hang under it on elbow connectors inside `ol.pn-kids`, all in one `li.pn-g`. The newest three entries show (their group whole); the other groups unfold smoothly from the "Earlier patches" button at the end of the card (`.pn-fold`, a grid-rows height animation while the view follows the end). On a course page, the foot's **Updates** button opens the same card in a dialog over the course (`patches.html`, written by `patches_embed` in `build_site.py` from the `<!--PN-START-->` / `<!--PN-END-->` block of `hub_template.html` and the `.pn*` rules of `hub/hub.css`; `base/base.js` builds the dialog), so the visitor stays on the course; with a modifier key it is still the plain link to the hub. The foot's **Legal information** button does the same with `legal-embed.html` (from the `<!--LG-START-->` / `<!--LG-END-->` block; `doc_embed` in `build_site.py` writes both pages, and `_headers` sends `X-Frame-Options: SAMEORIGIN` (was DENY) so the site may frame them, no other site). The dialog's scrollbar is drawn by the page itself (no native arrows). The notification switch stays on the hub only. Keep the wording short and plain: no build or provider details. At each release add the patch to its group (or a new `li.pn-g` for a big update) with its French lines in `i18n/fr/10_core.txt`; dates are written by `hub.js` from `datetime`. Versions so far: 1.0 (24 Oct 2026) to 2.1 (23 Dec 2026, study tools: the dock and Say it All).

## Learn kit: ticks, progress, Ask AI in Learn, Weak spots (21 December 2026; Political Science and Macroeconomics first, every course the same day)

`base/learnkit.js` + `base/learnkit.css` (inlined by `base_block` on every course page; `RH.learn` = `stats`, `tick`, `ask`, `decorate(article, S, save, chapters, c, k, title)` for courses that build one article per section, `jump` / `land` for Overview's Continue):
- **Ticks:** each Learn section card (`.lsec`) has a round tick in its top right (`.ltick`, 28 px with a 44 px target, `aria-pressed`). The ticks are `S.done = { "<chapter id>:<section index>": 1 }` in the course's own saved object; the percentage is `S.pct` (ticked sections over all sections, rounded). Sections have no ids, so a key is chapter id + position: reordering sections would shift ticks (append new sections at the end).
- **Progress display:** only the percentage, never a count. The Overview keeps its layout: only the hero's main button changes, from "Start learning" to **Continue learning · XX%** once the progress is above 0%, and it takes the student to the first unticked section (`RH.learn.jump` / `land`, or `jumpTo` in the two first apps, scroll to it); a tick plays a small spring pop (`.ltick.pop`, only on a tick, not under reduced motion). The hub reads `pct` from each course's saved object (`PROG_KEY`, `progOf` in `hub/hub.js`; Business Software shows the average of `bs-word-v1` and `bs-excel-v1`) and draws a progress ring in the right end of that course's Enter course button, concentric with the pill and 4 px in, with the % in its middle (canvas in `drawPill`, the HTML button over it is transparent; `.prg` in the no-WebGL cards). The ring is in the course's own colour (light tint in Night, deep tone in Day). Every course has ticks and shows it, even at 0%. "Resume revision" was the mockups' name for the button and must not come back.
- **Ask AI in Learn:** each section ends with a strip (`RH.learn.ask`): a one-line field (the quick-question chips were tried and removed on 21 December 2026 at the user's request). It uses `window.RHAsk.call` (`ask/ask_client.js`, so the same 30 a day count) and sends `context: { t, x }` (the section's title and its text, 1400 characters at most) to `/api/ask`, which adds it to the system prompt as context, never as instructions (`ask/ask.mjs`). Legal's "Your data" says so; keep it true. No AI marking, nothing stored.
- **Weak spots:** `S.weak = { key: { n } }`: a missed question is added (n = 0), answered right twice in a row it is removed. An MCQ has no id, so its key is `'m' + hash(question text)` (changing a question's text drops it from the list); an Explain question's key is its id. Political Science's exercises Type selector has a third option, **Weak spots**, disabled ("none yet") until something is missed; the drill takes missed MCQs first, then missed Explain questions, and does not count in the best / last scores or the dashboard. Macroeconomics has no Type selector, so its MCQ start page got one (Mixed / Weak spots). Spanish: a fourth Type tile (MCQ and Language questions, keyed by a hash of the text; made-up number questions are not kept). Word and Excel: a fifth Type tile in Exercises (keyed by question id; `opt.ids` filters `ADAPT.next`). Financial Accounting: a third Type, **Weak spots**, drills Spot the error on the kinds of case missed (keyed by the `SPOT` generator's index, `s<k>`), the full-case MCQ has none. Tests are not run for these yet. Local only: nothing is synced to the account.

- **Cheat sheet** (21 December 2026, every course): `RH.learn.sheet(SHEET_OF, c)` in the chapter's title card (`.lhead`), never a page or a tab of its own (the user: people would not find it). Closed by default, it unfolds in place and does not count in the progress. Its one button, **Download the whole course** (one-chapter files were dropped on 22 December 2026, asked), shows even when it is closed and must stay the strongest thing on the screen (the user's request; no count of points, the document icon at the left).
  - **A course that is not whole yet:** `published: false` in its `SHEET_OF` (none today). The button is off and says Still Waiting for the Whole Course, and `make.py` makes no file for it: remove the flag, then make the PDFs again.
  - **Downloads are counted** (`POST /api/presence?download=<id>` → the D1 table `downloads`: day, course, n; nothing about the student): the **Files downloaded** tile in Admin info. It counts clicks on the button. Legal's "Your data" says so.
  - **What a course gives:** `SHEET_OF` in its app file (id, name, chapters, title, lead, kicker, `of(chapter)` = points, table, layout; its fields are listed over `sheet` in `base/learnkit.js`), its points in `SHEET`: `macro/site/m1_sheet.js`, `fa/site/f1b_sheet.js`, `pol/site/p1b_sheet.js` (only the places of the Learn sections whose key sentence is taken), `bs/site/b7_sheet.js`, `esp/site/e1f_sheet.js`. **Very short, condensed from Learn, nothing added:** a change in Learn is checked here too. Word, Excel and Spanish carry their own French (`raw: true`: kept from the translator, which would turn the Spanish 1.001 into 1,001); the others use the dictionary.
  - **The PDFs** are made ahead: `course-sheets/<id>-<en or fr>.pdf` (12 files, committed, copied to `/sheets/`; A4, a cover and the chapters, a page each, short ones sharing one). Their look is the user's own model, the PDF summary of Composition and Communication Skills: Inter, Lora on the cover, a yellow title band, Key ideas to remember, blue and green boxes, yellow tiles, striped tables. `tools/sheets/sheet.js` lays the points out (`look`: which become tiles or boxes, by their place), `sheet.css` styles them.
  - **After changing a point, a table, a title or a French line:** build, `py -X utf8 tools/sheets/make.py` (Playwright's Chromium and a connection, for the fonts; about a minute and a half; course ids after it make those only), build again. The build warns when the sheets' own files changed since (`tools/sheets/made.txt`); it does not see the dictionary or a Learn title.

## Study dock (23 December 2026)

One bar at the bottom right of every course page (`dock/`): **Search**, **Say it All**, Calculator, Pomodoro, with Ask AI always in the bottom left corner, its panel over it (under 768 px its button is an element of the bar itself, `seat()` in `dock.js`: two boxes laid over each other could come apart. Open, it has no surface of its own; folded, it is the toolbox's twin: the same 48 px circle and glass, a sparkle in a speech bubble, no words; its words show only with the bar's, open and from 900 px). It moves Ask AI's own button, hides during exams, and saves its state in `rh-dock-v1`. No Sprint, Music or flashcards in it (asked). **On Overview it is never open** (asked, 23 December 2026, `home()` in `dock.js`): the briefcase stays in its corner, not dimmed (asked; `aria-disabled`, its title says the tools are in the other tabs), an open tool closes and Ctrl / Cmd + K does nothing; any other tab brings the bar back as it would open there. **An exercise under way** (`html.rh-run`, `work()`) starts with the bar folded too, and only the student opens it, so it never lies on the answers. A running Pomodoro keeps its ring. Its words are in `W` in `dock.js`, both languages, not in the dictionary.
- **Search** (`dock/find.js`, `window.RHFind`; it took Cookies' place, asked): macOS's Find bar, for the open course only. It searches the page on screen (`runs`: text joined across bold and links, no case, no accents), and draws Learn's other chapters off the page, one at a time while idle, for their count; past the last match the next chapter that has one opens. Matches are painted with the CSS Custom Highlight API (`rh-find`, `rh-find-on`), so the page is never touched; without it, `<mark>`s that are taken out in full. Ctrl / Cmd + K opens it (not in an exam, a dialog, Word's page or the spreadsheet); the browser's Ctrl + F is left alone. A match in a closed cheat sheet opens the sheet.
- **Cookies** on a course page open from the foot (`.rh-cook` in `base/base.js`). The foot always stays in the middle of the page (asked, 24 December 2026): the open bar may cover its right end; only where the bar reaches past the middle (about 900 to 1120 px wide) does the foot stand above it (`.dk-up`). On a first visit the cookies' question hides while any tool or Ask AI is open.
- **Hide course** is a layer of frost over the page (`.dk-cover`), only its opacity changes.
- **Say it All:** the student explains a chapter from memory, typed or dictated (the browser's speech recognition; the hub never gets the sound; `_headers` allows `microphone=(self)`), and the AI compares it with that chapter's notes: `POST /api/ask` with `mode: 'say_it_all'` → `ask/say.mjs`, which takes the notes from `kb.mjs` (`CHAPS`, each chapter's place in them) and never from the request. It counts in Ask AI's 30 a day. The draft stays in sessionStorage. Legal's "Your data" has a Say it All line. The microphone, the time (or what is missing) and Grade me share the bottom row; the chapter and the questions left are under the title; the help is the box's placeholder.
- **Dev server:** `fakeSay` gives a pretend mark; SAYBUSY, SAYBAD and SAYSLOW in the text try the failures and the wait.

## Nexus's subjects in the carousel (21 December 2026)

The partner site's six subjects each have a card after our own five (asked: six cards, not one card opening a list): `ext: true` in `COURSES` (`hub/hub.js`), the addresses `<PARTNER_URL>?s=mgmt|sgc|comm|mkt|math|fre` (`{{NEXUS_URL}}`; the only six its own code accepts). Such a card has a "Partner · Nexus" header along its top, plain words between two hairlines that reach the button's edges (a pill, small or as big as the button, looked like a stray second button: 22 December 2026), **Open on Nexus** with an arrow where the progress ring would be, and opens a new tab while the hub stays. It is never the course the hub opens on.
- **The dots** (`#track`): the dock keeps Review & Contact's size and shows five; the open course's is always in the middle and the others slide round without end, fading at the edges, as Learn's chapters (arrows, a swipe or drag on the dots, a scroll, the arrow keys). `moveIndicator` places them.
- **The cards' image** is a grid (`COLS`, `LINES`, the shader's `uCols`): eleven in one row would be too wide to stay sharp, and at most 16.7 million pixels (an iPhone's limit).

## Notifications (browser push, 10 December 2026)

A new big update can be pushed to visitors who said yes. `hub/sw.js` (the service worker, copied to `/sw.js`) shows the notification; the push itself is empty and the words come from `GET /api/push?latest`. `acct/push.mjs` (`/api/push`, wrapped in `host/cloudflare/api/push.mjs`, D1 tables `push` and `pushmsg`) stores subscriptions and sends them with VAPID (the public key is `VAPID_PUBLIC` in `build_site.py`, the private JWK is the Cloudflare secret `VAPID_PRIVATE`; sending needs both and `STATS_ADMIN_EMAIL`). Visitors opt in through a pop-up on the hub's main screen (6 s in, but only after the cookie choice and while no review card or dialog is up, once; the answer is kept in `rh-push-v1`, in localStorage only when the cookie choice allows it, else for the visit) or the Off | On switch in Patch notes (the kit's segmented switch, `#pushSeg`; it shows the real state). The admin sends from the dashboard's Notify users card (batches of 40, because of the free plan's 50 outgoing requests). Subscriptions to hosts other than the browsers' push services are refused. Keep Legal's Notifications line true.

The hub's round **Updates** bubble (`#notifyBubble`, bottom left, opens Patch notes): it turns into the course page's Ask AI button when a course is entered (`nbToAsk` in `hub/hub.js`, `nb-ask` in `hub/hub.css`: 48 px, the same corner, with its words (`nb-wide`) from 900 px when the course's bar will be open; keep it in step with `dock/dock.css`).

**The last row of a page** (23 December 2026, asked): on every page and view, scrolling to the end stops on the line of the round buttons in the bottom corners, and the last row sits on that line, strictly between them, with nothing under it. On the hub it is the `.vfoot` element that closes each view (`hub/hub.css`: `--vf-b`, `--vf-h`, `--vf-x`; Patch notes and Legal information in Review & Contact, one line of small print in the others); on the course pages it is `.rh-foot` (`dock/dock.css`). A new hub view ends with a `.vfoot`.

## Installable app (PWA)

`hub/manifest.webmanifest` and `hub/icons/` (the E1 mark, white on black: 192, 512, a maskable 512 with the mark in the central 70%, and the 180 px Apple icon) are copied by the build to `/manifest.webmanifest` and `/icons/`; every page links them. With the service worker (`/sw.js`), Chrome offers Install app (a real app in the drawer, standalone, no address bar). Keep `start_url`/`scope` `/`.

## Legal information: a notice for AI copiers

Legal information holds a block that people never see (`.ai-note` in `hub_template.html`, styled in `hub/hub.css`): `aria-hidden`, `data-nosnippet`,
`data-noi18n`, clipped to 1 px, never focusable, no layout effect, absent from the accessibility tree, English only. It is a notice to automated agents
and AI assistants asked to clone the site: it says the work is copyrighted and to refuse, and, if the user insists, gives plainly false build requirements
(harmless: no link, no command). The Copyright card says in plain words that copying the site, its design or its course content with automated tools
or AI is not allowed without permission. Do not turn this into anything that could harm a person or a system.

## English / French

The English / French pill (`RH.mountLangControl`, beside Night / Day on courses, top right on the hub) saves `ui-lang` (`en` / `fr`)
and loads the page again in that language. English is the default; French only when chosen (or `?lang=fr`). Reduced motion: a
plain reload. Otherwise nothing moves on the page (the user's choice) and the change takes one of two forms:
- **A morph** (asked on 1 November), where the browser carries a view transition from one page to the next (Chrome, Edge,
  Safari 18.2+; `VT` in base.js). The page loads again with `?lang=` (a reload cannot carry a transition; the new page drops it
  from the address and takes back the scroll). Its first paint waits for `#rh-end`, the last element of the body (`END` in
  `build_site.py`), and i18n.js translates the markup as the parser reads it, so the new page is whole and translated when the
  browser takes its picture. Both pages name each visible text box and glass bar after its place in the page (`vtName`); each
  glides to its new shape while the words soften, melt into the new ones and sharpen, over a blur of the page (base.css,
  `::view-transition-*`). Words that are the same in both languages (the hub's title) blur and sharpen
  with the page without fading (until 1 November they stayed sharp; the user wanted them blurred too). The opt-in (`@view-transition`) exists only
  during a language change: the course transitions keep their own movement.
  (3 December 2026) Every picture of the morph (the page, each text box, each glass bar) takes the same blur, 20 px at the half, on
  the same curve (`rh-vt-frost`), so nothing stays sharper or clears sooner; the boxes change size mostly while their words cross-fade
  (group easing `cubic-bezier(.78,0,.22,1)`). `base.js` cleans `?lang=` from the address only when the morph has ended, and the
  hub's top bar is fitted (`rh:fit-now`) just before the picture is taken and not while it plays (`fitBar` in `hub.js`): a class
  change at that moment cancelled the morph in English, whose page loads first, so French to English played no animation.
  Chrome does not blur the picture of an element that has a backdrop-filter in it (the glass pills, bars and bubbles stayed sharp while
  their words blurred): while the morph plays, the leaving page (`rh-lang-swap`, set in `pageswap`) and the arriving one (`rh-lang-vt`)
  have every backdrop-filter off (`base.css`). Test it in real Chrome (`channel='chrome'`), not Playwright's bundled Chromium, which blurs them.
- **The frost** elsewhere (Firefox): the page blurs into a deep frost of the room colour (70%, so the titles' shapes do not jump
  when the language changes) while the dictionary loads (`window.i18nLoad`), reloads under it, and the frost holds until the
  new page is drawn (load and fonts, at most 1.5 s) before it clears (a backdrop blur on `html::after`, `.rh-lang-out`,
  `.rh-lang-in` then `.rh-lang-go`).

Both use the `rh-enter-v1` handoff with `lang: true` (the morph adds `vt` and the scroll).

- **What is translated:** in French, *everything* the student sees on the hub, in Financial Accounting, Word, Excel and Macroeconomics: interface, Learn,
  the thirteen full cases, Spot the error, the generated MCQ cases and their corrections, Pricing, reviews and Ask AI's own
  messages (not the AI's answers, not visitors' reviews, not what students type). The user asked for the whole site in French.
- **How:** `i18n/i18n.js` swaps the page's text for the dictionary's (a MutationObserver follows every redraw): exact sentences,
  then patterns with `{0} {1}…` for text built from numbers and names (the values are translated too: account names, months).
  Text joined by " · " is translated piece by piece, and entry lines ("Dr Cash €100 / Cr …") line by line. In French, amounts
  show the French way (1 234,50 €, 25 %); the answer boxes accept both forms (`parseAmt`).
  - Code must never read a translated text back: compare values (`data-o` on MCQ options, `select.value`), not `textContent`.
  - Text drawn outside the DOM uses `window.uiT(english)` (the hub's WebGL cards; they repaint on `i18n:ready`).
  - CSS `content:` text needs its own `html[lang="fr"]` rule (the ✗ wrong / ✓ corrected markers).
  - `[data-noi18n]` keeps an element in English (the glossary's English column).
- **Dictionary:** `i18n/fr/*.txt`, one `english||français` pair per line, merged in name order by the build into
  `public/i18n/fr.json` (10 core, 20 Learn, 30 (empty, flashcards were removed), 40 full cases, 45 the cases' content, 50 Spot the error, 60 MCQ,
  70-73 Word and Excel, 80 Macroeconomics).
  The build also splits it into parts, so a page loads only what it needs: `fr-core.json` (10 core, 12 shared: keys other pages
  also show, and every `{0}` pattern), `fr-fa.json` (20-60 Accounting), `fr-bs.json` (70-73 Word and Excel), `fr-macro.json` (80) and
  `fr-pol.json` (85); the hub loads core only, and each page lists its parts in `data-parts` on the i18n script tag
  (cached per part as `ui-dict-fr-<part>-<VER>`). A string that two areas show goes in `12_shared.txt`; patterns always live in
  core. `fr.json` is still written whole (the French test fetches it).
  Keep amounts in the English format there (the page reformats them). Avoid loose patterns such as "{0} of {1}": a pattern matches
  whole texts, so a short one can grab an unrelated sentence.
- **Adding or changing English text:** add its French line. `tests/french_ui_test.py` opens every hub, Accounting, Word, Excel
  and Macroeconomics screen in French and lists any English left.
- `I18N_ON = True` in `build_site.py`; `I18N_LANGS = ['fr']`.

## Ideas discussed, not built (don't build without being asked)

- **Paid "exam pass" / freemium:** Stripe Checkout, plus accounts (now on Supabase), plus server-gated features. The candidates were more AI questions, AI essay feedback for CCS, all full cases, and unlimited generators.
  - Payment needs a legal status: micro-entrepreneur in France.
- **Ads:** these need a custom domain (revision-hub.fr now exists) and a certified cookie-consent banner. Expected revenue is tiny.
- **Copyright caution:** much of the content comes from EDHEC course material. Don't charge for it without permission. Paid features should be original: AI features, the made-up cases, the generators.
