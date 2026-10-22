# Liquid-glass redesign, phase 1 (base, hub, first course) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the shared liquid-glass base, the production hub (prototype v7) with real reviews, the restyled shared widgets, the Financial Accounting shell and Overview, and the seamless Enter course transition, then stop for the user's review.

**Architecture:** Two new shared files (`base/base.css`, `base/base.js`) are inlined by `build_site.py` into every page; a page opts into the new look with `class="rh"` on `<html>`, so not-yet-migrated pages (CCS, SGC) keep working unchanged. The hub's room (WebGL carousel + views) moves from the prototype into `hub/hub.css` + `hub/hub.js`, inlined into `hub_template.html`. `base.js` exposes one global `RH` (theme, Night/Day control, dock bubble, page transitions) used by the hub and by migrated course pages.

**Tech Stack:** Plain HTML/CSS/vanilla JS, WebGL2 (WebGL1 + `EXT_shader_texture_lod` fallback), cross-document View Transitions, Python build (`build_site.py`), Playwright (Python) suites run by `tests/run_all.py` against `dev/devserver.mjs`.

**Spec:** `docs/superpowers/specs/2026-10-23-liquid-glass-redesign-design.md`
**Look reference:** `.superpowers/brainstorm/1845-1792704549/content/hub-liquid-v7.html` (copy its CSS/JS/shader rather than re-deriving them).

**Out of scope here (phase 2, planned after the checkpoint):** the other Accounting views (Learn, Full cases, Mini-cases, Spot the error, Journal trainer, Drills, MCQ, Flashcards), the CCS site, the SGC site, the final release pass and the single deploy.

## Global Constraints

- Plain HTML/CSS/vanilla JS; one self-contained HTML file per page produced by `build_site.py`; no frameworks, no bundler, no CDN scripts; Google Fonts only.
- Fonts per page: Geist, Geist Mono, Atkinson Hyperlegible Next only (on migrated pages).
- Never edit `website/revision-hub/` by hand; build, then `python tests/run_all.py`.
- Keep localStorage keys `ccs-revision-desk-v1`, `sgc-loop-lab-v1`, `it4u-ledger-lab-v1`, `fb-v1`, `ask-ai-v1` and their shapes; new keys: `rh-theme-v1` (`"night"|"day"`), `rh-hub-v1` (`{"last":"ccs"|"fa"|"sgc"}`); new sessionStorage key: `rh-enter-v1` (`{"course":…,"color":"#rrggbb"}`).
- `window.trackEvent` ids unchanged.
- Real `<button>`s, aria labels, visible focus (2.5 px ink outline, offset 3 px), `prefers-reduced-motion` honoured, no horizontal scroll at 360/390/1280 px.
- Ask AI button stays bottom-left and must not cover controls.
- Tokens: Night room `#0a0d1a` ink `#f1f3fb` muted `#a3abc6` glass white 8% glass-hi white 15% edge white 34%; Day room `#e6e9f1` ink `#10152a` muted `#4f5873` glass white 50% glass-hi white 75% edge white 95%. Accents CCS `#3d5cff`, FA `#0f9d6b`, SGC `#c23a7c`, Macro `#d99a1e`; filled buttons use the accent darkened ~22%; text ≥ 4.5:1.
- Easings: ease `cubic-bezier(.22,1,.36,1)`, spring `cubic-bezier(.34,1.32,.64,1)`, glide `cubic-bezier(.65,0,.35,1)`.
- Pricing button on the hub only, leads nowhere (`href="#"`, default prevented).
- No deploy. Stop at the checkpoint (Task 9).

## Review Focus

1. A returning student with saved progress and an old `S.theme` of `"dark"`/`"light"` opens the new Accounting site: nothing is lost, the theme carries over (Task 4 test `seed_from_legacy`).
2. A device without WebGL (or a lost context): the hub still shows the four courses and the Enter course / Review & Contact actions (Task 2 test `hub_without_webgl`).
3. The reviews API fails or there are no reviews: the reviews view shows the existing empty/error text, no drifting row, no broken layout (Task 3 test `reviews_error_state`).
4. Browser Back/Forward around `#reviews` and between hub and course: the right view shows and the room is drawn again (Task 3 `reviews_back_button`, Task 7 `back_to_hub_via_history`).
5. 360 px phone with the Ask AI button and long subject names: no horizontal scroll, the Ask AI button does not cover the tabs dock or top bar (Task 5 `ask_fab_clear_of_controls`, existing `tabs_smoke_test.py`).

---

### Task 0: Working environment and baseline

**Files:**
- Modify: `.gitignore`

- [ ] **Step 1: Install the test tooling** (CLAUDE.md "once" commands)

Run: `npm install` then `pip install playwright` then `python -m playwright install chromium`
Expected: no errors; `node_modules/@netlify/blobs` exists.

- [ ] **Step 2: Start a local git repository for the source** (local only, no remote; lets every task be committed and rolled back)

Append to `.gitignore`: `.superpowers/`, `website/`, `.impeccable/`. Then:
```bash
git init && git add -A && git commit -m "chore: snapshot before liquid-glass redesign"
```

- [ ] **Step 3: Record the baseline**

Run: `python build_site.py` then `python tests/run_all.py`
Expected: note the result (expected `ALL GREEN`). Any failure here is pre-existing; write it down in the task report and do not fix it in this plan.

---

### Task 1: Shared base and build integration

**Files:**
- Create: `base/base.css`, `base/base.js`
- Modify: `build_site.py` (inline base into every page; `RH_PAGES` opt-in)
- Create: `tests/redesign_test.py`; Modify: `tests/run_all.py` (`SUITES` += `'redesign_test.py'`)

**Interfaces:**
- Produces (global `window.RH`, defined by `base/base.js`, which runs in `<head>`):
  - `RH.theme.get(): 'night'|'day'|null` — stored preference, `null` = follow system.
  - `RH.theme.mood(): 'night'|'day'` — effective mood.
  - `RH.theme.set(mode: 'night'|'day'): void` — saves `rh-theme-v1`, sets `<html data-mood>` (on any page), dispatches `window` event `rh:theme` with `detail: {mood}`. At load, `data-mood` is applied automatically only on `html.rh` pages.
  - `RH.theme.seed(legacy: string): void` — if nothing stored and `legacy` is `'dark'`/`'light'`, stores `'night'`/`'day'`; otherwise does nothing.
  - `RH.mountThemeControl(host: HTMLElement): HTMLElement` — appends the Night/Day segmented control (`.seg`, two `button[role=radio][data-mood]`, sliding `.thumb`), keeps it in sync on `rh:theme`, returns it.
  - `RH.bubble(track: HTMLElement): {to(target: HTMLElement, color?: string): void}` — inserts `span.dock-bubble` in `track` and springs it under `target` (stiffness 420, damping ratio 0.6, stretch while moving).
  - `RH.reduced: boolean` — `prefers-reduced-motion: reduce`.
  - CSS from `base/base.css`: tokens on `:root[data-mood]`, `.lg`, `.irid`, `.pill`, `.dock`, `.dock-bubble`, `.seg`, focus ring, `@view-transition { navigation: auto; }`. Page-level rules (body background, fonts) only under `html.rh`.
  - `build_site.py`: `RH_PAGES = set()` for now (Task 2 adds `'index.html'`, Task 4 adds `'accounting.html'`); pages in it get `<html lang="en" class="rh">` and the Google Fonts `<link>` for Geist, Geist Mono and Atkinson Hyperlegible Next; every page gets `<style data-base>` + `<script data-base>` at the top of `<head>`.

- [ ] **Step 1: Write the failing tests** in `tests/redesign_test.py` (same style as `tabs_smoke_test.py`: `ok(c, m)` prints `PASS`/`FAIL`, `BASE` from env, async Playwright, collect `pageerror`).

```python
async def base_inlined(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    for page in ('', 'ccs.html', 'sgc.html', 'accounting.html'):
        await p.goto(BASE + page); await p.wait_for_timeout(300)
        ok(await p.evaluate("!!document.querySelector('style[data-base]') && typeof RH === 'object' && typeof RH.theme.set === 'function'"), f'{page or "hub"}: base inlined')
    await p.goto(BASE + 'ccs.html'); await p.wait_for_timeout(200)
    ok(await p.evaluate("!document.documentElement.classList.contains('rh') && !document.documentElement.dataset.mood"), 'ccs not migrated: no rh class, no data-mood')
    await ctx.close()

async def theme_api(b, errs):
    ctx = await b.new_context(color_scheme='dark'); p = await ctx.new_page(); await p.goto(BASE); await p.wait_for_timeout(200)
    ok(await p.evaluate("RH.theme.get()") is None and await p.evaluate("RH.theme.mood()") == 'night', 'no preference follows system (dark → night)')
    await p.evaluate("RH.theme.seed('light')"); ok(await p.evaluate("localStorage.getItem('rh-theme-v1')") == 'day', "seed('light') stores day")
    await p.evaluate("RH.theme.seed('dark')"); ok(await p.evaluate("RH.theme.get()") == 'day', 'seed never overwrites a stored choice')
    await p.evaluate("RH.theme.set('night')"); ok(await p.evaluate("document.documentElement.dataset.mood") == 'night', 'set applies data-mood')
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(200)
    ok(await p.evaluate("RH.theme.get()") == 'night', 'preference shared across pages')
    await ctx.close()
```
`main()` launches Chromium once and awaits every check function in order, then prints `ok(not errs, 'no JavaScript errors …')`.

- [ ] **Step 2: Run to verify it fails**

Run: `python build_site.py; python tests/run_all.py redesign`
Expected: FAIL `hub: base inlined` (no `style[data-base]`).

- [ ] **Step 3: Implement** `base/base.css` and `base/base.js` with the interfaces above. Lift tokens, `.lg`/`.irid`/`.pill` (hover sheen, iridescent rim, accent glow, press) and `.seg` from the v7 prototype; `--accent` defaults to FA green. `base.js` sets `data-mood` synchronously at parse time only when `html.rh`, and listens to `matchMedia('(prefers-color-scheme: dark)')` while no preference is stored. Wrap every `localStorage` access in try/catch. In `build_site.py`, read both files and prepend them inside `<head>` for every site page and the hub; for pages in `RH_PAGES`, add `class="rh"` and the fonts `<link>`.

- [ ] **Step 4: Run to verify it passes**

Run: `python build_site.py; python tests/run_all.py`
Expected: `redesign_test.py` all PASS and every existing suite still OK; every page looks exactly as before (no page is in `RH_PAGES` yet).

- [ ] **Step 5: Commit**

```bash
git add base build_site.py tests/redesign_test.py tests/run_all.py
git commit -m "feat: shared liquid-glass base inlined into every page"
```

---

### Task 2: Production hub

**Files:**
- Create: `hub/hub.css`, `hub/hub.js` (from the v7 prototype: room shader, atlases, carousel, dock bubble, view switch)
- Modify: `hub_template.html` (v7 markup; `{{HUB_CSS}}`, `{{HUB_JS}}`, `{{UPDATED}}` placeholders), `build_site.py` (fill the two new placeholders; add `'index.html'` to `RH_PAGES`)
- Test: `tests/redesign_test.py`

**Interfaces:**
- Consumes: `RH.theme`, `RH.mountThemeControl`, `rh:theme` event (Task 1).
- Produces:
  - `hub.js` course table `COURSES = [{id:'ccs', course:'Composition & Communication Skills', color:'#3d5cff', href:'ccs.html'}, {id:'fa', course:'Financial Accounting', color:'#0f9d6b', href:'accounting.html'}, {id:'sgc', course:'Societal and Global Challenges', color:'#c23a7c', href:'sgc.html'}, {id:'macro', course:'Macroeconomics', color:'#d99a1e', href:null}]` (order = carousel order).
  - Start index: `rh-hub-v1.last` if it names an open course, else `'fa'`.
  - `#enterBtn` (`aria-label="Enter <course>"`) navigates to the course `href`; Task 7 replaces the plain navigation with `RH.go`.
  - `hubSnapshot(): HTMLCanvasElement` — a canvas the size of the middle card holding its current atlas cell (current mood), placed in `.hit` (used by Task 7).
  - `showView('hub'|'more')` and the `#more` section with an empty `[data-reviews-slot]` (filled in Task 3).
  - No-WebGL fallback: `html.no-gl` and a `.hub-flat` row of four glass cards, each with its own Enter course / Coming soon pill, plus the dock and Review & Contact.

- [ ] **Step 1: Write the failing tests**

```python
async def hub_page(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900)
    ok(await p.locator('html.rh canvas#gl').count() == 1 and await p.locator('h1', has_text='Revision Hub').count() == 1, 'hub: room and title')
    ok(await p.locator('#track .dot').count() == 4, 'hub: four dots')
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'hub starts on Financial Accounting')
    await p.click('#next'); await p.wait_for_timeout(1300)
    ok('Societal and Global Challenges' in await p.inner_text('#live'), 'next turns to SGC')
    await p.click('.seg [data-mood=day]'); await p.wait_for_timeout(100)
    ok(await p.evaluate("localStorage.getItem('rh-theme-v1')") == 'day', 'Day saved for the whole site')
    ok(await p.locator('.pricing').count() == 1, 'Pricing on the hub')
    await p.evaluate("localStorage.setItem('rh-hub-v1', JSON.stringify({last:'ccs'}))"); await p.reload(); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Composition & Communication Skills', 'hub reopens on the last course')
    await p.click('#enterBtn'); await p.wait_for_url('**/ccs.html', timeout=3000)
    ok(p.url.endswith('ccs.html'), 'Enter course opens the course')
    await ctx.close()

async def hub_without_webgl(errs):
    async with async_playwright() as pw:
        b2 = await pw.chromium.launch(args=['--disable-webgl', '--disable-3d-apis'])
        p = await b2.new_page(); p.on('pageerror', lambda e: errs.append('no-gl ' + str(e)))
        await p.goto(BASE); await p.wait_for_timeout(600)
        ok(await p.locator('html.no-gl .hub-flat .pill').count() >= 4, 'no WebGL: flat cards with their buttons')
        ok(await p.locator('#down').is_visible(), 'no WebGL: Review & Contact still there')
        await b2.close()
```

- [ ] **Step 2: Run to verify it fails**

Run: `python build_site.py; python tests/run_all.py redesign`
Expected: FAIL `hub: room and title`.

- [ ] **Step 3: Implement.** Move the v7 prototype into `hub/hub.css`, `hub/hub.js` and `hub_template.html`; replace its local mood code with `RH.theme` (`mixT` starts at `RH.theme.mood()==='day' ? 1 : 0`, fades on `rh:theme`) and its static Night/Day markup with `RH.mountThemeControl` inside `.topdock` before the Pricing link. Call `layout()` synchronously at start (positions of `.hit`/dock), build atlases after `document.fonts.load`. Wrap WebGL setup in try/catch: on failure add `html.no-gl` and render `.hub-flat`. Remove the prototype's "Sample" reviews and contact markup from `#more`, leaving the `Back to Course` pill, `[data-reviews-slot]` and a `.contact` placeholder that Task 3 fills. Keep `{{UPDATED}}`.

- [ ] **Step 4: Run to verify it passes**

Run: `python build_site.py; python tests/run_all.py`
Expected: `redesign_test.py` PASS; `tabs_smoke_test.py` hub lines PASS at 1280/390/360. `reviews_survey_test.py` hub checks are expected to FAIL until Task 3 (note it, do not patch around it here).

- [ ] **Step 5: Commit** `git add hub hub_template.html build_site.py tests/redesign_test.py && git commit -m "feat: production hub room from prototype v7"`

---

### Task 3: Hub reviews and contact view

**Files:**
- Modify: `fb/feedback.js` (`hub()`), `fb/feedback.css` (hub section only), `hub/hub.js`, `hub_template.html`
- Modify: `tests/reviews_survey_test.py`; Test: `tests/redesign_test.py`

**Interfaces:**
- Consumes: `showView`, `[data-reviews-slot]` (Task 2).
- Produces:
  - `feedback.js` `hub()` renders `section#reviews.fb-hub` into `[data-reviews-slot]` (fallback order unchanged: `.notes`, then `main`).
  - Drift: when the filtered list has ≥ 4 reviews, `.fb-list` gets class `fb-drift` and a second copy of the cards appended with class `fb-rev-copy` (not `fb-rev`) and `aria-hidden="true"`; the row animates continuously (no pause on hover); fewer than 4 → static, centred; `prefers-reduced-motion` → static, horizontally scrollable. "Show more" is not rendered in drift mode.
  - Hash: `#reviews` opens the view on load; `Review & Contact` sets `location.hash = 'reviews'`; `Back to Course` and Escape call `history.back()` when the hash was pushed by the hub, else clear the hash; `hashchange` drives `showView`.
  - Contact block (centred): "Created by Zadig Colin", the three links of the current footer, the share pill "Share with classmates" (current hub share logic), the row of three notes (current `.notes` text), "Last updated {{UPDATED}}", "A student project to help with revision. Not an official EDHEC website."

- [ ] **Step 1: Update the existing test and add new ones**

In `tests/reviews_survey_test.py`, the first hub visit becomes `await p.goto(B + '#reviews'); await p.wait_for_timeout(1400)` (reviews are no longer on the first screen). Add to `redesign_test.py`:

```python
async def reviews_view(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(800)
    ok(not await p.locator('#reviews').is_visible(), 'reviews hidden on the room')
    await p.click('#down'); await p.wait_for_timeout(1500)
    ok(await p.evaluate('location.hash') == '#reviews' and await p.locator('#reviews').is_visible(), 'Review & Contact opens #reviews')
    t = await p.inner_text('#more')
    ok('Created by Zadig Colin' in t and 'Not an official EDHEC website' in t and 'No account needed' in t, 'contact, notes and disclaimer present')
    await p.go_back(); await p.wait_for_timeout(1600)
    ok(not await p.locator('#reviews').is_visible() and await p.locator('#enterBtn').is_visible(), 'reviews_back_button: Back returns to the room')
    await ctx.close()

async def reviews_error_state(b, errs):
    ctx = await b.new_context(); p = await ctx.new_page()
    await p.route('**/api/reviews', lambda r: r.fulfill(status=500, body='{}'))
    await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500)
    ok('Reviews are unavailable right now' in await p.inner_text('#reviews') and await p.locator('.fb-drift').count() == 0, 'reviews_error_state')
    await ctx.close()
```
The existing `filter by course` assertion (`.fb-rev` count == 1) must keep passing with drift on.

- [ ] **Step 2: Run to verify they fail**

Run: `python build_site.py; python tests/run_all.py reviews redesign`
Expected: FAIL on `Review & Contact opens #reviews`.

- [ ] **Step 3: Implement** the interfaces above. Style `.fb-hub` with the base (`.lg` cards, pills for `.fb-btn`/`.fb-chip`, Geist headings, stars `#f0b23c`), drift keyframe `translateX(calc(-50% - gap/2))` over ~52 s.

- [ ] **Step 4: Run to verify they pass**

Run: `python build_site.py; python tests/run_all.py`
Expected: `reviews_survey_test.py` OK, `redesign_test.py` OK.

- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: hub reviews and contact view with live reviews"`

---

### Task 4: Accounting shell (top bar, tabs dock, footer, theme)

**Files:**
- Modify: `fa/site/h_head.html` (new shell markup; site CSS rewritten on base tokens: room glow in FA green, Geist/Atkinson/Geist Mono, content glass for `.sheet`, `.tile`, `.btn`→pill mapping, Dr `#1d5fa8`/Cr `#94550f` re-tuned per mood)
- Modify: `fa/site/f2_engine.js` (theme → `RH`, tabs bubble, `rh-hub-v1.last = 'fa'`)
- Modify: `build_site.py` (add `'accounting.html'` to `RH_PAGES`; for `RH_PAGES` the build no longer injects the old "All courses" `.hubbtn`, since the shell has its own `.rh-back`)
- Test: `tests/redesign_test.py`

**Interfaces:**
- Consumes: `RH.theme.*`, `RH.mountThemeControl`, `RH.bubble` (Task 1).
- Produces:
  - Shell markup: `header.rh-top.lg` containing `a.pill.rh-back[href="./"]` ("All courses"), site name "IT-4U Ledger Lab" + subject "Financial Accounting", `#shareBtn`, theme control host `#themeHost`; `nav#tabs.dock.lg` with the existing nine `.tab[data-view]` buttons (`role=tab`, `aria-selected`) and a `RH.bubble` on it; footer `.site-foot` centred (contact + `.fb-strip`).
  - `#themeBtn` is removed; `f2_engine.js` calls `RH.theme.seed(S.theme)` once at start and `RH.mountThemeControl($('#themeHost'))`; `S.theme` is left as saved.
  - `render()` calls `bubble.to(activeTab)` after setting `aria-selected`.

- [ ] **Step 1: Write the failing tests**

```python
async def fa_shell(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(700)
    ok(await p.locator('.rh-top .rh-back[href="./"]').count() == 1 and await p.locator('#tabs.dock .tab[data-view]').count() == 9, 'FA: top bar and tabs dock')
    await p.evaluate("location.hash='mcq'"); await p.wait_for_timeout(900)
    d = await p.evaluate("""(() => { const b = document.querySelector('#tabs .dock-bubble').getBoundingClientRect(), t = document.querySelector('.tab[data-view=mcq]').getBoundingClientRect();
      return Math.abs((b.left + b.right) / 2 - (t.left + t.right) / 2); })()""")
    ok(d <= 4, f'FA: bubble sits under the active tab ({d:.1f}px)')
    await p.click('#themeHost [data-mood=day]'); ok(await p.evaluate("document.documentElement.dataset.mood") == 'day', 'FA: Night/Day control')
    ok(await p.evaluate("JSON.parse(localStorage.getItem('rh-hub-v1')).last") == 'fa', 'FA remembered as last course')
    await ctx.close()

async def seed_from_legacy(b, errs):
    ctx = await b.new_context(color_scheme='light'); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html')
    await p.evaluate("localStorage.clear(); localStorage.setItem('it4u-ledger-lab-v1', JSON.stringify({theme:'dark', trained: 7, mcqBestPct: 80}))")
    await p.reload(); await p.wait_for_timeout(600)
    ok(await p.evaluate("document.documentElement.dataset.mood") == 'night', 'old dark theme carries over')
    s = await p.evaluate("JSON.parse(localStorage.getItem('it4u-ledger-lab-v1'))")
    ok(s['theme'] == 'dark' and s['trained'] == 7 and s['mcqBestPct'] == 80, 'saved progress untouched')
    ok('80%' in await p.inner_text('#app'), 'Overview shows the saved MCQ best')
    await ctx.close()
```

- [ ] **Step 2: Run to verify it fails** — `python build_site.py; python tests/run_all.py redesign` → FAIL `FA: top bar and tabs dock`.

- [ ] **Step 3: Implement** the interfaces above. Keep every `.fx-*`, `#fxc-*`, `details.chap`, `.label.grow`, `.btn.primary` hook. Views other than Overview only need to stay usable and legible on the new tokens (their full restyle is phase 2).

- [ ] **Step 4: Run** `python build_site.py; python tests/run_all.py` → all OK (notably `full_cases_test.py`, `tabs_smoke_test.py`, `ask_ai_test.py`, `reviews_survey_test.py` for the `.fb-strip` in the new footer).

- [ ] **Step 5: Commit** `git commit -am "feat: Accounting shell on the liquid-glass base"`

---

### Task 5: Shared widgets on the base

**Files:**
- Modify: `fb/feedback.css` (strip, dialog, survey card), `ask/ask.css`, `base/base.css` (share dialog `.share-*` and footer `.site-foot`/`.foot-*` rules moved here, scoped to `html.rh`)
- Test: `tests/redesign_test.py`

**Interfaces:**
- Consumes: base tokens and components (Task 1); the Accounting shell `.rh-top` and `#tabs.dock` (Task 4).
- Produces: on `html.rh` pages, `.ask-fab` is a `.pill`-styled iridescent glass button bottom-left; `.ask-panel`, `.fb-ov .fb-dlg`, `.fb-card`, `.share-ov .share-box` are floating glass; `.fb-btn.main` is a filled accent pill. No markup or class changes in `ask_client.js` / `feedback.js` for this task. Non-`rh` pages keep today's look (old rules stay as the fallback for CCS/SGC until phase 2).

- [ ] **Step 1: Write the failing tests**

```python
async def widgets_on_base(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    ok('Geist' in await p.evaluate("getComputedStyle(document.querySelector('.ask-fab')).fontFamily"), 'Ask AI button uses the base type')
    ok(await p.evaluate("getComputedStyle(document.querySelector('.ask-fab')).backdropFilter") != 'none', 'Ask AI button is glass')
    await ctx.close()

async def ask_fab_clear_of_controls(b, errs):
    for w in (360, 390):
        ctx = await b.new_context(viewport={'width': w, 'height': 780}, is_mobile=True, has_touch=True); p = await ctx.new_page()
        await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
        hit = await p.evaluate("""(() => { const f = document.querySelector('.ask-fab').getBoundingClientRect();
          return [...document.querySelectorAll('.rh-top a, .rh-top button, #tabs .tab')].some(e => { const r = e.getBoundingClientRect();
          return r.width && !(r.right < f.left || r.left > f.right || r.bottom < f.top || r.top > f.bottom); }); })()""")
        ok(not hit, f'{w}px: Ask AI button clear of the top bar and tabs')
        await ctx.close()
```
- [ ] **Step 2: Run to verify it fails** — `python build_site.py; python tests/run_all.py redesign` → FAIL `Ask AI button uses the base type` (Accounting is an `rh` page since Task 4, but its Ask AI button still has the old look).

- [ ] **Step 3: Implement** the restyle under `html.rh` selectors only.

- [ ] **Step 4: Run** `python build_site.py; python tests/run_all.py` → all OK, including `ask_ai_test.py` and `reviews_survey_test.py`.

- [ ] **Step 5: Commit** `git commit -am "feat: Ask AI, reviews, survey and share widgets on the base"`

---

### Task 6: Accounting Overview

**Files:**
- Modify: `fa/site/f3_views.js` (`VIEWS.home`), `fa/site/h_head.html` (Overview CSS; `<link rel="expect" href="#rh-end" blocking="render">` in the head), `build_site.py` (append `<span id="rh-end" hidden></span>` after the site `<script data-site>` for `RH_PAGES`)
- Test: `tests/redesign_test.py`

**Interfaces:**
- Produces: the Overview hero is `div#hero.rh-hero` (content glass, FA green tint, Geist headline "Every debit has a credit." with debit/credit in the Dr/Cr colours, the three existing action buttons as pills, `.btn.primary` kept on "Start a full case"); tiles, method steps and reset row restyled. `#hero` exists before first paint on a fresh load of `accounting.html` (render blocked until `#rh-end` is parsed).

- [ ] **Step 1: Write the failing test**

```python
async def fa_overview(b, errs):
    ctx = await b.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    ok(await p.locator('#hero.rh-hero h1').count() == 1 and await p.locator('#hero .btn.primary', has_text='Start a full case').count() == 1, 'FA Overview hero')
    ok(await p.evaluate("!!document.querySelector('link[rel=expect][href=\"#rh-end\"]') && !!document.getElementById('rh-end')"), 'render waits for the hero')
    ok(await p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0, '390px Overview: no horizontal scroll')
    await ctx.close()
```

- [ ] **Step 2: Run to verify it fails** → FAIL `FA Overview hero`.
- [ ] **Step 3: Implement** the interface above.
- [ ] **Step 4: Run** `python build_site.py; python tests/run_all.py` → all OK.
- [ ] **Step 5: Commit** `git commit -am "feat: Accounting Overview on the base"`

---

### Task 7: Seamless Enter course / All courses transition

**Files:**
- Modify: `base/base.js` (`RH.go`, `RH.arrive`, fallback cover), `base/base.css` (view-transition group timing, `.rh-cover`), `hub/hub.js` (Enter course → `RH.go`; reveal target), `fa/site/f2_engine.js` (All courses → `RH.go`; `RH.arrive('#hero')`)
- Test: `tests/redesign_test.py`

**Interfaces:**
- Consumes: `hubSnapshot()` (Task 2), `#hero` (Task 6), `rh-hub-v1` (Tasks 2, 4).
- Produces:
  - `RH.go(href: string, opts: {course: 'ccs'|'fa'|'sgc', color: string, from: HTMLElement|null}): void` — writes `rh-hub-v1.last = course`; reduced motion → `location.href = href`; cross-document View Transitions supported (`'onpagereveal' in window` and `CSS.supports('view-transition-name: a')`) and not `window.RH_FORCE_FALLBACK` → names `from` `course-card` and navigates; otherwise appends `div.rh-cover` (fixed, course colour over the room) growing from `from`'s rect to full screen in 0.5 s, stores `rh-enter-v1 = {course, color}`, then navigates. Never delays navigation more than 600 ms.
  - `RH.arrive(selector: string): void` (call from the page's head-time code) — on `pagereveal` with a `viewTransition`, names `document.querySelector(selector)` `course-card` and clears the name when `finished` resolves; without a view transition but with `rh-enter-v1` in sessionStorage, starts with `html.rh-covering` (full-screen cover in the stored colour) and fades it out over 0.45 s after the first frame, then deletes the key.
  - Hub: Enter course calls `RH.go(href, {course, color, from: hubSnapshot()})`; on arrival back from a course, `RH.arrive('.hit')`.
  - FA: `.rh-back` click calls `RH.go('./', {course:'fa', color:'#0f9d6b', from: document.getElementById('hero')})` (falls back to normal link if `RH` is missing).
  - CSS: `::view-transition-group(course-card){animation-duration:.55s;animation-timing-function:cubic-bezier(.22,1,.36,1)}`, root cross-fade `.4s`.

- [ ] **Step 1: Write the failing tests**

```python
async def enter_transition(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=3000)
    ok(await p.locator('#hero').count() == 1, 'Enter course lands on the Accounting Overview')
    ok(await p.evaluate("[...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.cssText.startsWith('@view-transition')); } catch (e) { return false; } })"), 'course page opts into view transitions')
    await p.go_back(); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting' and await p.locator('#enterBtn').is_visible(), 'back_to_hub_via_history: hub drawn again on FA')
    await ctx.close()

async def enter_fallback(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); await ctx.add_init_script('window.RH_FORCE_FALLBACK = true')
    p = await ctx.new_page(); await p.goto(BASE); await p.wait_for_timeout(900)
    t0 = await p.evaluate('Date.now()'); await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=3000)
    ok(await p.evaluate(f'Date.now() - {t0}') < 1500, 'fallback navigates promptly')
    await p.wait_for_timeout(1200)
    ok(await p.locator('.rh-cover').count() == 0 and not await p.evaluate("document.documentElement.classList.contains('rh-covering')"), 'cover dissolves on arrival')
    ok(await p.evaluate("sessionStorage.getItem('rh-enter-v1')") is None, 'handoff flag cleared')
    await p.click('.rh-back'); await p.wait_for_url(BASE, timeout=3000); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'All courses returns with Accounting in the middle')
    await ctx.close()

async def enter_reduced_motion(b, errs):
    ctx = await b.new_context(reduced_motion='reduce'); p = await ctx.new_page(); await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=2000)
    ok(await p.locator('.rh-cover').count() == 0, 'reduced motion: plain navigation')
    await ctx.close()
```

- [ ] **Step 2: Run to verify they fail** → FAIL `cover dissolves on arrival` / `handoff flag cleared` (no `RH.go` yet).
- [ ] **Step 3: Implement** the interfaces above.
- [ ] **Step 4: Run** `python build_site.py; python tests/run_all.py` → all OK.
- [ ] **Step 5: Commit** `git commit -am "feat: seamless Enter course and All courses transitions"`

---

### Task 8: Phase-1 verification pass

**Files:** none new (fixes go to the files of the task that owns them)

- [ ] **Step 1:** `python build_site.py; python tests/run_all.py` → `ALL GREEN`; `node tests/fullcase_data_test.js` → `ALL OK`.
- [ ] **Step 2:** Start the dev server (`node dev/devserver.mjs`, port 8766) and check by eye, Night and Day, at 360, 390 and 1280 px: hub room, carousel, Enter course morph (Chromium) and fallback (type `window.RH_FORCE_FALLBACK = true` in the console before clicking), Review & Contact view with a few posted reviews, Accounting top bar/tabs/Overview, every other Accounting tab still usable and legible, Ask AI open/close, the review dialog, the price survey (`window.trackEvent('fa-mcq','x')`).
- [ ] **Step 3:** Fix anything found (commit per fix with the owning task's files).

### Task 9: Checkpoint with the user

- [ ] **Step 1:** Show the user the running site (hub, transition, Accounting) and list what is still in the old style (CCS, SGC, the Accounting views other than Overview).
- [ ] **Step 2:** Collect the user's feedback; write the phase-2 plan (Accounting views, CCS, SGC, release) from it. Do not deploy.
