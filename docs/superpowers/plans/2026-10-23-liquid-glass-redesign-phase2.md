# Liquid-glass redesign, phase 2 (Accounting views, CCS, SGC, release) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the remaining Accounting views, the whole CCS site and the whole SGC site on the liquid-glass base, polish the hub points left open at the phase-1 checkpoint, and prepare the single release, stopping before any deploy.

**Architecture:** Phase 1 left a shared base (`base/base.css`, `base/base.js`, global `RH`) that a page joins with `class="rh"` (`RH_PAGES` in `build_site.py`). Phase 2 first moves the course-shell wiring that Accounting does by hand into one base call, `RH.shell()`, together with the right/wrong feedback CSS duplicated in the three heads. Then it restyles the remaining Accounting views and migrates CCS and SGC onto the same shell and base. Every site keeps its own content CSS, rewritten on the base tokens.

**Tech Stack:** Plain HTML/CSS/vanilla JS, Python build (`build_site.py`), Playwright (Python) suites run by `tests/run_all.py` against `dev/devserver.mjs`.

**Spec:** `docs/superpowers/specs/2026-10-23-liquid-glass-redesign-design.md` (sections 4, 6, 7, 8, 10 apply here).
**Phase 1:** `docs/superpowers/plans/2026-10-23-liquid-glass-redesign-phase1.md`, done on branch `liquid-glass-redesign` (head `185fac7`), approved by the user at the checkpoint. **Look reference:** the Accounting shell and Overview as built in phase 1, plus the hub.

## Global Constraints

- Everything in phase 1's Global Constraints still holds: plain HTML/CSS/vanilla JS; one self-contained page per site from `build_site.py`; Google Fonts only (Geist, Geist Mono, Atkinson Hyperlegible Next on migrated pages); never edit `website/revision-hub/` by hand; real `<button>`s, aria labels, visible focus, reduced motion honoured; no horizontal scroll at 360, 390 and 1280 px; the Ask AI button never hides a page's main actions.
- Never rename or reshape `ccs-revision-desk-v1`, `sgc-loop-lab-v1`, `it4u-ledger-lab-v1`, `fb-v1`, `ask-ai-v1`; `S.theme` stays saved as it is. Keys from phase 1: `rh-theme-v1`, `rh-hub-v1`, session `rh-enter-v1`, `rh-morph-v1`.
- `window.trackEvent` ids unchanged: `ccs-mock-mcq`, `ccs-practice-quiz`, `sgc-practice-quiz`, `sgc-mixed-test`, `fa-mcq`, `fa-mini-case`, `fa-full-case`.
- Test hooks that must keep working: `.tab[data-view]`, `.btn.primary`, every `.fx-*` and `#fxc-*`, `span.pill` badges, every `.fb-*` and `#reviews`, every `.ask-*`, `details.chap` (13 in Accounting Learn), `.label.grow`.
- Content, quiz logic, scoring and course facts do not change (spec 2, non-goals). Only CSS, the shell markup in the three heads, the hero element of each first view and the shell calls in the three engines change.
- Course colours (hub, glow, transition): CCS `#3d5cff`, FA `#0f9d6b`, SGC `#c23a7c`. Text in a course colour must reach 4.5:1 on that site's `--sheet` in both moods. Filled buttons use `--accent-fill` with white text.
- No deploy. Task 7 stops for the user's choice of deploy method. Pushing costs 15 Netlify credits and only happens when the user says so.

## Review Focus

1. A student in the middle of a full case, a mock MCQ or a flashcard session when the new version loads: the saved state renders and scores are unchanged (Task 2 `fa_state_survives`, Task 4 `ccs_state_survives`, Task 5 `sgc_state_survives`).
2. SGC causal diagrams in Night and Day: arrows, signs, loop badges and node strips keep their legend colours and stay readable (Task 5 `sgc_diagram_legible`).
3. A returning CCS or SGC student with an old `dark`/`light` theme: the choice carries over and nothing else changes (Task 4 `ccs_seed_from_legacy`, Task 5 `sgc_seed_from_legacy`).
4. A timed test (CCS mock MCQ, Accounting exam-mode MCQ): no view animation replays while answering, and the timer stays legible (Task 1 `no_view_motion_inside_a_quiz`).
5. 360 px phones, every tab of the three sites: no horizontal scroll, the active tab's name is fully visible, the Ask AI button clears each hero's buttons (existing `tabs_smoke_test.py`; Task 1 `active_tab_fully_visible`; Tasks 4 and 5 `*_hero_clear_of_ask`).

---

### Task 0: Working environment and baseline

- [ ] **Step 1:** On branch `liquid-glass-redesign`, create this plan's workspace with `sdd-workspace` and put the gate script in it: build, then `python tests/run_all.py "$@"`, passing when the only red line is `full_cases_test.py` "clicking sheet item scrolls to card" (a copy of phase 1's script is at the session scratchpad `suite.sh`). Task 3 removes that exception.
- [ ] **Step 2:** Run the gate. Expected: `SUITE OK`, redesign_test 66/66.
- [ ] **Step 3:** Add `tests/course_shell_test.py` (same style as `tests/redesign_test.py`: `ok(c, m)`, `BASE` from env, one Chromium for all checks, a `CHECKS` list, page errors collected and reported last) and register it in `tests/run_all.py` `SUITES`. Two helpers used by every later task:
  - `async def page(b, w, h=860, mood=None, **ctx) -> Page`: a new context at `w`×`h` (`is_mobile`/`has_touch` under 500 px), `rh-theme-v1` preset to `mood` by an init script when given, page errors appended to the shared list.
  - `def contrast(a: str, b: str) -> float`: WCAG contrast of two computed colours (`rgb(...)`/`rgba(...)`, alpha ignored).
  Commit `test: course shell suite scaffold`.

---

### Task 1: One course shell in the base (`RH.shell`), shared right/wrong feedback

**Files:**
- Modify: `base/base.js` (`RH.shell`), `base/base.css` (view entrance, tabs dock scroll padding, short-screen header, right/wrong feedback block)
- Modify: `fa/site/f2_engine.js` (replace the hand-made shell wiring and the tab code in `render()` with `RH.shell`), `fa/site/h_head.html` (drop its copy of the right/wrong block)
- Test: `tests/course_shell_test.py`

**Interfaces:**
- Consumes (phase 1): `RH.theme.seed`, `RH.mountThemeControl`, `RH.bubble`, `RH.scrollFades`, `RH.arrive`, `RH.go`, `#themeHost`, `#tabs.dock`, `.rh-back[data-hub]`.
- Produces:
  - `RH.shell({course: 'ccs'|'fa'|'sgc', color: '#rrggbb', legacyTheme: string, hero: string}) → {show(view: string, node: HTMLElement): void}`. On call: seeds the theme from `legacyTheme`, mounts the Night/Day control in `#themeHost`, creates the bubble and the edge fades on `#tabs`, writes `rh-hub-v1 = {last: course}`, calls `RH.arrive(hero)`, and wires `.rh-back` to `RH.go('./', {course, color, from: document.querySelector(hero)})` (plain link with a modifier key or a middle click).
  - `show(view, node)`: sets `aria-selected` on the `.tab[data-view]` buttons, scrolls the active tab into view (`inline: 'nearest'`), moves the bubble, and adds class `rh-view-in` to `node` only when `view` differs from the previous call (never on the first call).
  - CSS: `:where(.rh) .rh-view-in{animation: rh-view-in .35s var(--ease)}` (opacity 0→1, translateY 10px→0; none under reduced motion); `.tabs.dock{scroll-padding-inline: 40px}`; at `(max-height: 500px)` the sticky header is at most 100 px tall; the right/wrong block (`.verdict`, `.vicon`, `.vhead`, `.qcard`, `.opt.right/.wrong/.dim`, `.tag-ok/.tag-no`, `.pill-ok/.pill-no/.pill-skip`, `.rv2`, `.ansbox`, `.st-*`, `.split`, `.agrid/.acell`, `.anim-pop/.anim-shake`) moves to the base under `:where(.rh)`, written on the semantic tokens `--good`, `--good-soft`, `--bad`, `--bad-soft`, `--sheet`, `--ink`, `--muted`, `--rule`.

- [ ] **Step 1: Write the failing tests** in `course_shell_test.py`:

```python
async def shell_api(b, errs):            # RH.shell exists and Accounting uses it
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    ok(await p.evaluate("typeof RH.shell === 'function'"), 'RH.shell in the base')
    await p.click('.tab[data-view=learn]'); await p.wait_for_timeout(120)
    ok(await p.evaluate("document.querySelector('#app > .view').classList.contains('rh-view-in')"), 'changing tab: the new view fades in')
    await p.reload(); await p.wait_for_timeout(400)
    ok(not await p.evaluate("document.querySelector('#app > .view').classList.contains('rh-view-in')"), 'first view of a visit: no entrance motion')

async def no_view_motion_inside_a_quiz(b, errs):   # Review Focus 4
    # Accounting MCQ, exam mode: start, answer one question, go to the next one
    # → no running animation on '#app > .view', the .view node is the same object as before answering, '.timer' color contrast ≥ 4.5 on --sheet

async def active_tab_fully_visible(b, errs):       # Review Focus 5
    # 360 px, accounting.html#trainer and #flash: the active tab's rect lies inside #tabs' rect minus the 36 px fades on each scrolling side

async def short_screen_header(b, errs):
    # 740×360: document.querySelector('.top').offsetHeight <= 100, no horizontal scroll
```
- [ ] **Step 2: Run to verify they fail** — `bash <workspace>/suite.sh course_shell` → FAIL `RH.shell in the base`.
- [ ] **Step 3: Implement** the interfaces above; Accounting's `render()` ends with `shell.show(v, node)`. `#case → #full` mapping stays in the engine.
- [ ] **Step 4: Run** the whole gate → `SUITE OK` (notably `full_cases_test.py`, `tabs_smoke_test.py`, `redesign_test.py` `fa_shell`, `enter_*`).
- [ ] **Step 5: Commit** `feat: RH.shell and shared right/wrong feedback in the base`.

---

### Task 2: Accounting views on the base

**Files:**
- Modify: `fa/site/h_head.html` (CSS of Learn, Full cases, Mini-cases, Spot the error with its calculator, Journal trainer, Drills, MCQ, Flashcards); `fa/site/f3_views.js`, `fa/site/f6_full.js` only where an inline style sets a colour or a font (today: one hint box in `f3_views.js`, written on tokens already, so normally no change)
- Test: `tests/course_shell_test.py`

**Interfaces:**
- Consumes: Task 1's shell and base feedback block; phase-1 Accounting tokens (`--sheet` opaque, `--card` glass, `--accent`/`--accent-fill`, `--dr`/`--cr`, `--good`/`--bad`, `--rule`, `--rule-strong`).
- Produces (what the views look like, spec 6.2): every card-like surface (`.kcard`, `.chap`, `.idea`, `.fx-tile`, `.fx-sheet`, `.fx-card`, `.tacc`, `.dbtn`, `.qcard`, `.face`, `.kcalc`) is content glass (`--card` + `--card-shadow`, no backdrop blur, no glass inside glass: inner groups use `--sheet` tints or dividers); headings Geist 600; ledgers, journals and statements (`.jt`, `.lt`, `.tacc`, `.fx-tot`, `.totals`) stay tabular in Geist Mono, right-aligned, Dr blue / Cr sepia, double rule under totals; inputs and selects on `--sheet`; `.kcalc` keeps an opaque surface when it docks at the bottom on phones; option buttons, chips, `.segb`, `.fx-sw`, `.fx-dot` become glass pills or tiles with the iridescent rim on hover only; right/wrong colours come from the base block.

- [ ] **Step 1: Write the failing tests:**

```python
async def fa_views_on_base(b, errs):
    # for each of learn, full, cases, spot, trainer, drills, mcq, flash at 1280, Night then Day:
    #   no element of '#app' uses Bitter, Source Sans 3 or IBM Plex Mono (computed fontFamily)
    #   '.jt td.n' (spot, trainer solution) → fontFamily contains 'Geist Mono', fontVariantNumeric contains 'tabular-nums'
    #   '.jt tr.tot td' → borderBottomStyle == 'double'
    #   contrast(color of '.jt td.n.d' and '.jt td.n.c', --sheet) >= 4.5
async def fa_state_survives(b, errs):    # Review Focus 1
    # seed it4u-ledger-lab-v1 with a half-done full case (S.fx.brightpixel with 3 answered transactions) and a flashcard box
    # → #full cover shows "3" answered, the score shown equals the one computed before the change (read it from the build at the task's BASE commit and hard-code it), flashcards resume
```
- [ ] **Step 2: Run to verify they fail** → FAIL on the font check (Learn still uses the old display face somewhere, or `.jt td.n` is not Geist Mono).
- [ ] **Step 3: Implement** the restyle. Keep every hook in Global Constraints; check the views by eye at 360, 390 and 1280 px, Night and Day (Playwright screenshots).
- [ ] **Step 4: Run** the whole gate → `SUITE OK`.
- [ ] **Step 5: Commit** `feat: Accounting views on the base`.

---

### Task 3: Fix the long-standing full-case scroll failure

The test `full_cases_test.py` "clicking sheet item scrolls to card" failed before the redesign began (top −186) and still fails (−202/−240 with the taller sticky header). The release must be all green.

**Files:** `fa/site/f6_full.js` (and the full-case CSS if the cause is there); test exists.

- [ ] **Step 1:** Use superpowers:systematic-debugging. Reproduce at 1280 px: open BrightPixel, click the sheet item for transaction 10, read `#fxc-10`'s top over time and the scroll calls made (`scrollIntoView`, IntersectionObserver `setOn`, `--toph`).
- [ ] **Step 2:** Fix the cause (not the test): the card must end between the sticky score bar and 400 px from the top, on desktop and phones.
- [ ] **Step 3:** Remove the exception from the gate script. Run the whole gate → `ALL GREEN`.
- [ ] **Step 4: Commit** `fix: clicking a case-sheet item brings its answer card into view`.

---

### Task 4: CCS Revision Desk on the base

**Files:**
- Modify: `ccs/site/p1_head.html` (fonts link removed; tokens per mood; shell markup; content CSS rewritten; share, footer and right/wrong blocks removed, the base has them), `ccs/site/p3_app.js` (theme code → `RH.shell`; `render()` → `shell.show`; Today hero element; its 13 inline styles checked: any colour or font in them comes from a token), `build_site.py` (`RH_PAGES` += `'ccs.html'`)
- Modify tests deliberately: `tests/redesign_test.py` `base_inlined` ("ccs not migrated" becomes "sgc not migrated"), `ccs_untouched` is replaced by `ccs_widgets_on_base` (CCS is migrated now)
- Test: `tests/course_shell_test.py`

**Interfaces:**
- Consumes: `RH.shell` (Task 1), base feedback block, share/footer base CSS (phase 1).
- Produces:
  - Shell markup as Accounting's: `header.top > div.rh-top.lg` (`a.pill.lg.rh-back[href="./"][data-hub]` "All courses", `.rh-brand` "CCS Revision Desk" + "Composition & Communication Skills", `button.pill.lg.sharebtn#shareBtn[data-share-open]`, `#themeHost`), `nav#tabs.tabs.dock.lg[role=tablist]` with the seven existing `.tab[data-view]` (today, cards, flash, drills, lab, quiz, essay).
  - `p3_app.js`: `const shell = RH.shell({course: 'ccs', color: '#3d5cff', legacyTheme: S.theme, hero: '#hero'})`; `#themeBtn` and `applyTheme` removed; `S.theme` stays saved.
  - Tokens on `html.rh[data-mood]`: CCS CSS keeps its names, so `--pencil` (text-safe course blue: Night ≈ `#86a6ff`, Day ≈ `#2453d4`), `--pencil-ink`, `--pencil-soft`, `--accent-fill` (from `#3d5cff`), `--good/--bad/--warn` with soft variants, `--line`/`--rule`, `--sheet` opaque and `--card` glass, `--glow` (`#3d5cff`, 30% Night / 20% Day).
  - Today: the left hero card becomes `div#hero.rh-hero` (blue tint like Accounting's green; Geist headline "Writing reveals thought." with the `^` caret on "reveals" kept as a typographic detail); the countdown card, tiles, plan steps restyled.
  - Content views per spec 6.2: quiz/MCQ right/wrong states and answer grid (base block), flashcard flip, paragraph-lab PIE buttons and builder, essay trainer word count and timer (Geist Mono, tabular).

- [ ] **Step 1: Write the failing tests:**

```python
async def ccs_shell(b, errs):
    # 1280: '.rh-top .rh-back[href="./"]' == 1, '#tabs.dock .tab[data-view]' == 7; #quiz → bubble centre within 4 px of the quiz tab;
    #       '#themeHost [data-mood=day]' sets data-mood day; rh-hub-v1.last == 'ccs'
async def ccs_seed_from_legacy(b, errs):       # Review Focus 3
    # color_scheme light, ccs-revision-desk-v1 = {theme:'dark', quizBest: 72} → data-mood night, saved object unchanged, Today shows 72%
async def ccs_state_survives(b, errs):         # Review Focus 1
    # a saved mock in progress (S.mock with one finished attempt) and essay drafts (S.essay) render as before
async def ccs_hero_clear_of_ask(b, errs):      # Review Focus 5
    # 360×640, 360×740, 390×844: '#hero a, #hero button' do not intersect '.ask-fab'
async def ccs_enter_morph(b, errs):
    # hub with rh-hub-v1.last = 'ccs' → Enter course lands on ccs.html with '#hero' and the render hold link present
```
- [ ] **Step 2: Run to verify they fail** → FAIL `ccs_shell`.
- [ ] **Step 3: Implement.** Update the two phase-1 tests named above in the same commit.
- [ ] **Step 4: Run** the whole gate → `ALL GREEN` (including `ask_ai_test.py` and `reviews_survey_test.py` on CCS).
- [ ] **Step 5: Commit** `feat: CCS Revision Desk on the base`.

---

### Task 5: SGC Loop Lab on the base

**Files:**
- Modify: `sgc/site/h_head.html` (as Task 4, plus the diagram CSS), `sgc/site/e1_engine.js` (theme → `RH.shell`, `render()` → `shell.show`), `sgc/site/e3_views.js` (Overview hero element), `sgc/site/e2_causal.js` only if an inline style or SVG attribute hard-codes a colour (today none; it uses classes and tokens), `build_site.py` (`RH_PAGES` += `'sgc.html'`)
- Modify tests deliberately: `tests/redesign_test.py` `base_inlined` ends as "every page is on the base (html.rh)"
- Test: `tests/course_shell_test.py`

**Interfaces:**
- Consumes: as Task 4.
- Produces:
  - Shell markup as Task 4, with "SGC Loop Lab" + "Societal and Global Challenges" and the eight existing tabs (home, loops, cards, flash, drills, quiz, time, poverty); the dot on the "Causal diagrams" tab (`.tab.star`) is kept.
  - `e1_engine.js`: `RH.shell({course: 'sgc', color: '#c23a7c', legacyTheme: S.theme, hero: '#hero'})`.
  - **Name collision:** SGC's diagram colour `--edge` collides with the base's glass rim `--edge`. Rename SGC's to `--cld-edge` everywhere in `h_head.html` (`.cld-edge`, `.sgnchip`, `.lg-sign` rules) before joining `RH_PAGES`.
  - Tokens per mood: `--accent` text-safe plum (Night ≈ `#e58ab2`, Day ≈ `#7a1f48`), `--accent-ink`, `--accent-soft`, `--accent-fill` (from `#c23a7c`), the legend `--env/--soc/--eco/--neu/--rein/--bal` and their `-soft` variants re-tuned per mood (start from the old light/dark values), `--cld-edge`, `--sheet`, `--card`, `--glow` (`#c23a7c`).
  - The diagram canvas (`.canvas`) sits on an opaque calm panel (`--sheet`), not on glass; node labels, signs and loop badges keep their sizes. Guided tours (`.tour`, `.tstep`), the builder, the loop trainer, key cards, flashcards, drills and the quiz take the same content glass, pills and base right/wrong block as Accounting.
  - Overview: left hero card becomes `div#hero.rh-hero` (plum tint; "Think in loops, not lines." with "loops" in the accent); the live mini-diagram card beside it, tiles and session list restyled; timeline and poverty lab restyled.

- [ ] **Step 1: Write the failing tests:**

```python
async def sgc_shell(b, errs):                  # as ccs_shell: 8 tabs, bubble under #loops, rh-hub-v1.last == 'sgc'
async def sgc_seed_from_legacy(b, errs):       # Review Focus 3: sgc-loop-lab-v1 = {theme:'light', loopBest: 9}, color_scheme dark → data-mood day, object unchanged, Overview shows 9
async def sgc_state_survives(b, errs):         # Review Focus 1: a saved builder (S.builder) reloads with the same nodes and links
async def sgc_diagram_legible(b, errs):        # Review Focus 2
    # #loops, first diagram, Night then Day: stroke of '.cld-edge path.vis' is opaque (alpha 1) and contrast(stroke, canvas background) >= 3;
    # fill of '.cld-node.env rect.strip', '.soc', '.eco' differ from each other; '.loopbadge text' contrast >= 4.5 against its badge fill
async def sgc_hero_clear_of_ask(b, errs):      # Review Focus 5, as ccs_hero_clear_of_ask
```
- [ ] **Step 2: Run to verify they fail** → FAIL `sgc_shell`.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the whole gate → `ALL GREEN`.
- [ ] **Step 5: Commit** `feat: SGC Loop Lab on the base`.

---

### Task 6: Hub points left open at the checkpoint

**Files:** `hub_template.html`, `hub/hub.js`, `hub/hub.css`, `base/base.js`, `fb/feedback.js`, `fb/feedback.css`; Test: `tests/redesign_test.py`

**Interfaces:**
- Consumes: phase-1 hub (`setActive`, `leave`, `hubSnapshot`, `showView`), `RH.arrive`, `RH.go`.
- Produces:
  - `#enterBtn` is an `<a>` whose `href` follows the middle course; a plain click keeps the bounce and `RH.go`; a modifier key, middle click or long press opens the link normally. On Macroeconomics it is `hidden` and the live region says "Macroeconomics, coming soon".
  - `RH.arrive(selector, onMorph?: (el) => void)`: `onMorph` runs when a morph lands on `el`. The hub uses it to draw the remembered card straight into `.snap` (2D canvas, current mood) and show it until the transition finishes, so the way back from a course ends on the card, not an empty frame.
  - Keyboard focus on the carousel shows a 2.5 px ink ring around the middle card.
  - Reviews: drift uses the 12 most recent reviews of the current filter; when there are more, a "Show all N reviews" pill switches the row to the static list with "Show more".
  - The review dialog closes when the hub leaves the reviews view (Back, Escape, Back to Course).
  - `rh-enter-v1` carries a timestamp `t`; a handoff older than 5 s is ignored.
  - The flat-card fallback adds its scroll listener once, and its links go through `RH.go`.

- [ ] **Step 1: Write the failing tests** (one per point): `enter_is_a_link` (`#enterBtn` is `a[href=accounting.html]` on FA; ctrl-click opens a new page in the context), `macro_not_announced` (on Macroeconomics `#enterBtn` is hidden and `#live` contains "coming soon"), `return_morph_has_card` (`RH.arrive` callback fires on a simulated reveal and `.snap` has non-transparent pixels at its centre), `carousel_focus_ring` (Tab onto `#stage` → `.hit` outline width 2.5px), `drift_capped` (mocked 30 reviews → 12 `.fb-rev` drifting, "Show all 30 reviews" present; clicking it → 12 `.fb-rev` and "Show more"), `dialog_closes_on_back` (open "Leave a review", `go_back()` → `.fb-ov` gone), `stale_cover_ignored` (sessionStorage `rh-enter-v1` with `t` 10 s old → accounting.html loads without `rh-covering`).
- [ ] **Step 2: Run to verify they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the whole gate → `ALL GREEN`.
- [ ] **Step 5: Commit** `feat: hub polish (link, focus, return morph, review drift cap)`.

---

### Task 7: Release preparation (stop before deploying)

**Files:** `CLAUDE.md`, `HANDOFF.md` (sections that describe the old look), no product code unless a check finds a fault (fix it in the owning task's files, test first).

- [ ] **Step 1: Docs.** In `CLAUDE.md`: theme is `rh-theme-v1` (Night/Day, shared, seeded once from `S.theme`); new keys `rh-hub-v1`, session `rh-enter-v1`, `rh-morph-v1`; the base (`base/`), the hub files (`hub/`, `hub_template.html` placeholders), `RH_PAGES`, `RH.shell`, the transitions and their fallback; remove "The hub reads the site keys to show Your progress". In `HANDOFF.md`, update the hub row (no per-course progress, Review & Contact view, Night/Day, Pricing placeholder).
- [ ] **Step 2: Checks.** `python build_site.py`, `python tests/run_all.py` → `ALL GREEN`; `node tests/fullcase_data_test.js` → `ALL OK`; Playwright screenshot sweep of the hub, Review & Contact and every tab of the three sites at 360, 390 and 1280 px in Night and Day, read for legibility, overflow and the Ask AI button.
- [ ] **Step 3: Branch.** Use superpowers:finishing-a-development-branch for `liquid-glass-redesign` → `main` (local repo, no remote).
- [ ] **Step 4: Stop and ask the user** how to deploy: `website/revision-hub/` is not a clone of `ODYXS/revision-hub` yet, so either the user uploads `website/revision-hub.zip`'s contents on GitHub, or the folder is set up once as CLAUDE.md "Deploying" describes and then committed and pushed. One deploy, 15 credits, only on the user's word.
