# Course page redesign: what was done on Political Science, and how to apply it to the other courses

Written 13 December 2026. Political Science (`polsci.html`) is the finished model. Macroeconomics (`macro.html`) got the
same typography and a different picture; Accounting, Word and Excel have not been touched yet. Nothing here is committed.

All the CSS below is already in the repo (`pol/site/p_head.html`, `base/base.css`, `base/base.js`). Copy from there.

## 1. The look in one paragraph

A picture drawn as a **dither** (ordered Bayer 4x4 on a fixed canvas behind the page) in the course colour; every card sits
on it as dark/white **frosted glass** (30 px blur); titles are **Archivo Black in capitals**, text is **Familjen Grotesk**,
small labels and figures **JetBrains Mono**. Night and Day both work. Nothing runs at rest.

## 2. Already shared (done in `base/`, every course page gets it)

| Change | Where | Notes |
|---|---|---|
| Header veil restored to 26 px / blur 7 / mask 15%, plus `z-index:-1` | `base.css` `.top::after` | A taller veil cut the dock's shadow with a straight edge. |
| Foot: Updates + Legal information pills (same size, 10 rem), copyright in its own glass pill (`.rh-copy`), margins `134px` each side, block 16 px above the bottom | `base.css` `.rh-foot*`, `base.js` foot markup | Class is `rh-copy`, not `pill`: a course's own `.pill` tag style hijacked it. Phone: round bubbles are 48.6 px, margins `bar-h + sp-2`. |
| Scrollbar thumb lighter: page bar 14% / hover 28%, panels 13% / 27%, Firefox 13% | `base.css` | Never set `scrollbar-width` on a panel: it replaces the site's glass bar in Chromium. |
| View change is a **slide only** (`.rh-view-in>*`, `translateY(10px)`, no opacity) | `base.css` | Any opacity or filter on a view takes the glass cards' blur away until it ends (blur popped in). |
| Fonts link `MACRO_FONTS` (Archivo, Familjen Grotesk, JetBrains Mono) | `build_site.py` | Only added for `macro.html` and `polsci.html`. Add the page's name to that tuple for a new course. |

## 3. Recipe for a new course (checklist)

1. **Fonts.** Add the course to the `MACRO_FONTS` condition in `base_block()` (`build_site.py`).
2. **Type block** (copy from `p_head.html` lines "the Macroeconomics page's type"): `--f-head/--f-display/--f-body/--f-mono`, `h1,h2` uppercase 900 `font-stretch:115%`.
3. **Hero.** `.rh-hero.wide` rules: `h1` `clamp(1.4rem,6.1vw,4.6rem)`, buttons `flex:1 1 0; min-width:11.5rem; height:3.1rem`, all the same size; no lead sentence under the title.
4. **Centring.** `#app:has(>section>.rh-hero){display:flex;flex-direction:column;padding-top:0}` and `#app>section:has(>.rh-hero){margin:auto 0}`. Overview with a Reset progress button: the grid `1fr auto 1fr` block, the button `top:18px` (half of the foot's 36 px air). Reset progress and `.confirm` get glass + blur, not bare text.
5. **Blur on every card** (one rule, keep it in sync when adding card classes):
   `html.rh :is(.rh-hero,.mcq-start,.sheet,.kcard,.mq,.cq){backdrop-filter:blur(30px) saturate(1.6)}`. Add `.chapbtn`, the sticky `.mq-foot` (was 14 px) and the progress buttons.
   **Do not** blur `.fact` inside a start card (plain text there; a blurred box showed as a dark pill in Night).
6. **Picture.** A `pXX_bg.js`-style file (see `pol/site/p5_bg.js`): `CELL=2`, canvas `position:fixed; z-index:-1`, body `position:relative; z-index:0`, `opacity .95`.
   - Source image, resized (288x162 here), stored as `window.X = { w, h, ch:3, b64 }` raw RGB bytes in its own `pXX_image.js` (`p4_hemicycle.js`).
   - Day: density `pow(1-l, 2.2)*0.97` (dark parts dense, in the course colour; white dots vanish on the pale room). Night: `pow(l, 1.7)*0.97` (lit parts dense white), dark tone in a light version of the colour.
   - Edge emphasis `clamp01((grad-0.04)*4)*0.95` so the shapes read; irregular oval side fade; a wavy top ramp (`200 + 60 sin(.011X+1.1) + 35 sin(.029X+.4) + 20 sin(.067X)`) so the top fades naturally, never a straight line.
   - Redraw on resize (debounced) and on `data-mood` change (`MutationObserver`). Static. Add the files to the course's list in `SITES`.
7. **Night cards.** In the Night token block: `--card:rgba(11,14,30,.8)`, `--sheet:#161b30`, `--tint:20%`. Lift muted text to `color-mix(in oklab, var(--ink) 72-88%, transparent)`, stat numbers to a light tint of the colour, segmented pills `rgba(255,255,255,.06)`. See the "Night:" block at the end of `p_head.html`.
8. **French.** Every new English string needs a line in the course's file under `i18n/fr/` (Political Science: `85_pol.txt`). Code that must work in both languages uses `tx(en, fr)` instead.

## 4. Political Science screens (the model to copy)

**Tabs:** Overview, Learn, Exercises, Exam. Old hashes `#mcq` and `#explain` route to `#exercises` (`render()`).

**Exercises** (`VIEWS.exercises`, `p3_app.js`): one start screen for MCQ and Explain. A run in progress (or a finished one) keeps its own view.
- Row 1, two equal halves: **Type** (MCQ / Explain) and **Length** (10/20/30 for MCQ, 3/5/10 for Explain). Row 2: **Sessions** chips, 4 columns (2 under 820 px), small. Then **Start**.
- Switching Type updates in place (`paint()`): length labels, scores, Start label. No redraw, so no jump.
- Saved fields: `S.exType` (new, default MCQ); everything else keeps its old key. `pol-lab-v1` unchanged.
- Fits a PC window without scrolling: compact card, small title, stats in one line under the title.

**Learn:** the session's title and lead sit in one card (`.lhead`); the Listen bar sits **outside** it (a glass bar inside a blurred card made the card's text vanish); tiles frosted, open tile solid. End of each session: `Exercise this session` + `Next session` in `.lnav` (same size, 172x52 on phone). Exercise sets `S.pick` and `S.exPick` to that session and opens Exercises (a finished run is cleared, one in progress stays).
**Phone bug fixed:** the sessions strip counted in the page's width, so the whole page came out 825 px wide on a 387 px screen. `.chapview{contain:inline-size}` fixes it (also added to Macroeconomics, which had the same bug; check Accounting's Learn if it has a strip).

**Exam intro:** same parts as Exercises: title, one-line stats (`.facts`), a labelled pill group (Rules: 8 pts / 12 pts / AI), Start the exam, and **History** (a dropdown, 46 px like Start, list shows 2 rows and scrolls inside with the site's glass scrollbar, `overscroll-behavior:contain`).
**Exam paper:** no Ask AI there, so the **timer takes its place**: fixed bottom left, glass, 48.6 px high, same bottom as Cookies. PC: `H:MM:SS` pill. Phone (<= 600 px): a 48.6 px circle with a ring that empties and the minutes left inside (`.xt-ring`). Red under 5 minutes. The bottom bar's button is centred (`html.rh .mq-foot.exam-foot{padding:0 5px}`; base's margins place the bar between the two bubbles). Title and the top Hand-in button stay on one line.

## 5. Gotchas found the hard way

- `base.css` rules like `html.rh .mq-foot{padding:...}` beat a course's `.mq-foot` rules: raise specificity (`html.rh .mq-foot.x`) or the padding silently does nothing. Measure in the browser, do not trust the CSS.
- A glass element (`.lg`, backdrop-filter) **inside** a blurred card can make Chromium skip the card's text. Keep glass bars outside.
- `opacity`/`filter` animations on a view remove the blur of the cards under it until the animation ends.
- A percentage-width flex strip inside `overflow:hidden` still widens its parent's intrinsic size: use `contain:inline-size`.
- `h('svg')` creates an HTML element. Use `document.createElementNS` (see `ARROW`).
- Mobile emulation keeps a widened layout viewport until reload: reload after a layout fix before measuring.
- The dev server's page is cached in the browser: hard reload after a build.

## 6. Still open

- **Licences** of the supplied photos (Earth in `macro/site/m4_earth.js`, hemicycle in `pol/site/p4_hemicycle.js`) are not checked. Check before publishing.
- Macroeconomics' Earth still shimmers (about 12 fps). Asked the user whether it should stop moving: no answer yet.
- **`?fakeexams`** in `examIntro()` (`p3_app.js`) shows 12 fake past exams for previewing History. Marked "PREVIEW ONLY": remove before a push. Opening a fake exam can break the results page.
- `tests/` still look for the old MCQ / Explain tabs (not updated, not run: standing order).
- Other courses to do: Accounting, Word, Excel (Macroeconomics needs steps 5 to 8 of the recipe and the Exercises merge if wanted).
- Nothing is committed. A push to `main` is a production deploy: ask first.

## 7. Applied to the other courses (13 December 2026)

`base/skin.css` holds the course-agnostic part of the recipe (steps 1 to 5: type, hero, centring, 30 px blur on cards, Learn tile,
`.lhead`, `.chapview{contain:inline-size}`, `.row.lnav`). `build_site.py` inlines it after `base.css` for `SKIN_PAGES`
(accounting, word, excel, macro) and loads the three fonts for those pages and polsci. Political Science keeps its own copy in `p_head.html`.

| Course | Done | Not done |
|---|---|---|
| Macroeconomics | skin, Learn: header card, Listen bar outside, `Exercise this chapter` (MCQ with that chapter ticked) + `Next chapter` | Night-card tokens (it has no photo behind the cards yet; its Earth is a small corner picture), Earth still animates |
| Financial Accounting | skin, Learn: header card, Listen bar outside, `Practise with the MCQ` + `Next chapter` as equal buttons | the MCQ takes no chapter, so no chapter is ticked |
| Word, Excel | skin, picture, Learn, Exercises, Exam, Ask AI: see "Word and Excel (13 December 2026)" below | phones show the "needs a computer" notice |

**No background picture on Accounting, Word, Excel**: no image was supplied. Add one the way step 6 says (a `pXX_image.js` + a dither file),
then the Night-card tokens of step 7 become needed for that course (over a plain room the existing Night cards read fine).
The Exercises merge, the Exam page and the exam timer are Political Science only: the other courses' tabs differ.

### Macroeconomics, second pass (13 December 2026)

- Picture: the orrery hall (`m4_bg.js`, 320x180) dithered by `macroDither` in `m3_app.js`, three tones: navy (darkest), amber (middle), white. Night: light blue, bright amber, white. Replaces the Earth + donut.
- Night cards dark (`--card:rgba(14,13,20,.82)`), `--tint:20%`, readability rules at the end of `m_head.html`.
- Exam: intro as Political Science's (facts under the title, three rule cells, History drop-down, `?fakeexams` preview, to remove before a push), timer pill / ring at Ask AI's place (48.6 px, same as Cookies), hand-in bar `.exam-foot`. The compact starter and History CSS is a copy of `p_head.html`'s, appended to `m_head.html`.
- Same in Political Science and here: the dither colours are set by three constants at the top of the dither file; a new course needs a picture, a main colour and a contrast colour.

### Financial Accounting (13 December 2026)

- Picture: the scale over a round pool (`f7_bg.js`, data + dither `accDither`), tones: debit blue (darkest), green (middle), white. Night cards dark (`--card:rgba(12,15,26,.82)`), readability rules at the end of `h_head.html`.
- Overview: title, two buttons (Start learning, Exercises), the two counters inside the card, Reset progress alone below (centred by `base/skin.css`). No lead paragraph.
- Tabs: Overview, Learn, Exercises, Exam. **Exam = the Full cases** (`VIEWS.exam = VIEWS.full` in `f6_full.js`; `#full` and `#case` open it; its starter is the exam-page look: facts under the title, difficulty, Start, History drop-down filled from `S.fxHist`).
- Exercises = Spot the error + MCQ behind one start page like Political Science's (`VIEWS.exercises` in `f3_views.js`): Type (MCQ | Spot the error), Difficulty (MCQ) or Length (Spot: 5, 10, 15, 20 cases, `S.spotLen`), Start. Same four-button group for both so nothing jumps. A run in progress opens its own view (`S.mcqx` is saved; the Spot round is in `exRun`, with a Leave this test button). The kind is the address (`#spot`, `#mcq`, `S.exType`).
- Picture colours: green and white, contrast charcoal (the user refused blue, orange, violet, crimson and gold in turn, then picked charcoal). Overview title is the course name, as the other courses.
- Exam = level 5 of the generator (`fxGen1` in `f5_casedata.js`): the level 3 events minus the easy ones, 17 transactions, fixed 90 min (`C.minutes`), no difficulty choice. Exercises' facts follow the chosen type.
- Timer pill (`rhTimer` in `f2_engine.js`, CSS copied from Macroeconomics): bottom left where Ask AI sits (hidden meanwhile), in the MCQ run (1 h countdown) and the Exam run (time left of the case's aim). The Exam starter has the Rules cells group.
- Cards over the picture (`.sheet, .mq, .fx-sheet, .fx-card`) take a 30 px blur; no bare paragraph over the picture.
- Learn: header card with the Listen bar outside, `Practise with the MCQ` + `Next chapter` equal buttons.

### Word and Excel (13 December 2026)

- One page built twice (`bs/site/`). Tabs: Overview, Learn, Exercises, Exam (`#mcq` opens Exercises, `#cases` opens Learn).
- Picture: drawn by code, no image file (`b0_bg.js`, `APP` picks it): Word = three sheets of paper with text lines and a table over a ground that thickens downwards, Excel = a spreadsheet with a bar chart and a pie. Same dither as the other courses (Bayer 4x4, cell 2); tones: charcoal (darkest), the software's colour (middle), white. At Night the lit parts are dimmer (x0.42) so the cards' text reads.
- Overview: as the other courses: the title card with Start learning + Exercises, the counters that have a value and Reset progress in `.progress`, nothing else (the levels and the domains went; Learn and the Exam page say it).
- Learn: `b6_learn.js` (`LEARN.word`, `LEARN.excel`: four chapters = the four TOSA domains, every text an `[English, French]` pair, French read directly, kept out of the translator with `data-noi18n`). Blocks: `p`, `list`, `tip`, `keys` (shortcuts). The sliding strip is Accounting's, with 4 chapters (a ring of 7 repeats them, only the three in the middle are not `inert`). No Listen bar (no audio for Word / Excel).
- Exercises (`TEST.view('mcq')` in `b4_test.js`): Type (all, questions, find the command, tasks) and Topic (all + the four domains), stored in `S.exOpt`; the run keeps `opt`, which `ADAPT.next` uses to filter the bank. Still open practice, the right answer after each question.
- Exam: facts under the title (1 h, 35 questions, exams finished), Rules cells, Start, History drop-down (`S.hist`, newest first), timer pill (`rhTimer` copied into `b4_test.js`), Ask AI hidden while it shows.
- Ask AI: `word` and `excel` in `ask/ask.mjs` COURSES, notes from the English Learn text (`bs()` in `ask/kb_build.js`), examples in `ASK` in `build_site.py`.
- Phones (13 December 2026): Overview and Learn work on a phone; Exercises and Exam show a "need a computer" note (`html.needs-pc`, set in `render()`, with a Go to Learn button). The hub's "Computer only" lock on the Word / Excel cards is gone.

## The hub (13 December 2026)

The hub takes the same type as the course pages: Archivo Black (expanded, capitals) for titles and h1/h2 (`hub/hub.css`, end of file), Familjen Grotesk for text and buttons (`--f-display` / `--f-body` redefined under `html.rh`), JetBrains Mono for figures. The WebGL cards draw their names in `900 Archivo` in capitals (`titleFont` / `shownT` in `hub/hub.js`) and the card button in Familjen Grotesk; the fonts are preloaded for the atlases. `index.html` loads the same Google Fonts link (`MACRO_FONTS`, `SKIN_PAGES + polsci + index`).

