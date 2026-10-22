# Revision Hub: liquid-glass redesign of the whole site

Status: ready for approval · 23 October 2026
Reference prototype: `.superpowers/brainstorm/1845-1792704549/content/hub-liquid-v7.html` (the hub, approved by the user as "the general style I want for the website").

## 1. Intent

The four pages (hub, CCS Revision Desk, SGC Loop Lab, IT-4U Ledger Lab) currently look like three different products with three different design systems. The user wants **one common base** for all of them, replacing the current look entirely, built from the hub prototype they iterated on: a room of liquid glass, a centred title, the active course in the middle and its neighbours melting into the screen corners, iridescent glass buttons, Night/Day, smooth and slightly springy motion.

The course sites are study tools used by EDHEC BBA1 students before exams, often on a phone, often at night. The redesign must make them feel like the same premium object as the hub **without making studying harder**: content stays legible, quizzes and full cases keep working exactly as today.

## 2. Goals, non-goals, anti-goals

Goals
- One shared visual base (tokens, glass surfaces, pills, docks, motion, Night/Day) used by the hub and the three course sites.
- The hub becomes the production version of prototype v7.
- Every course site is restyled to the base, keeping all its features and content.
- The shared widgets (Ask AI, reviews strip and dialog, price survey, share dialog, footer) are restyled to the base.
- Clicking "Enter course" on the hub flows into the course with a seamless transition (section 8).

Non-goals
- No change to course content, quiz logic, scoring, full-case grading, the Ask AI backend or the reviews backend.
- No new features (pricing page, accounts, payments). The "Pricing" button exists on the hub only and leads nowhere for now (user's decision).
- The dormant i18n system stays off; the redesign must not break it, but it is not re-tested beyond the existing suite.

Anti-goals (would be a failure even if it "works")
- Lower legibility of study content: long text, tables, ledgers and diagrams sitting on busy or blurred backgrounds.
- Students losing progress (renamed or reset localStorage keys).
- A heavy page on phones: WebGL or many backdrop blurs on course pages, jank while scrolling or answering.
- Effects that distract during a quiz or a timed mock exam.

## 3. Constraints (from the project, non-negotiable)

- Plain HTML/CSS/vanilla JS, one self-contained HTML file per page produced by `build_site.py`. No frameworks, no bundler, no CDN scripts; Google Fonts only.
- Never edit `website/revision-hub/` by hand; build, then `python tests/run_all.py`, before calling anything done.
- localStorage keys `ccs-revision-desk-v1`, `sgc-loop-lab-v1`, `it4u-ledger-lab-v1`, `fb-v1`, `ask-ai-v1` must keep their names and shapes. New fields get defaults.
- `window.trackEvent` ids stay the same (the price survey hooks into them).
- Real `<button>`s, aria labels, visible focus, `prefers-reduced-motion` respected, no horizontal scroll at 360 px, checked at 360, 390 and 1280 px.
- The Ask AI floating button stays bottom-left and must not cover controls.
- Netlify free plan: the whole redesign ships in **one** deploy, and only when the user says so.
- The test suites select on these and they must keep working (or the tests are updated deliberately in the same change, see section 10): `.tab[data-view]`, `.btn.primary`, every `.fx-*` and `#fxc-*` in the full cases, every `.fb-*` and `#reviews`, every `.ask-*`, `details.chap`, `.label.grow`.

## 4. The shared base

### 4.1 Tokens (as in the prototype)

| Token | Night | Day |
|---|---|---|
| room (page background) | `#0a0d1a` | `#e6e9f1` |
| ink | `#f1f3fb` | `#10152a` |
| muted | `#a3abc6` | `#4f5873` |
| glass (control fill) | white 8% | white 50% |
| glass-hi (hover fill) | white 15% | white 75% |
| edge (rim light) | white 34% | white 95% |

Course accents: CCS `#3d5cff`, Financial Accounting `#0f9d6b`, SGC `#c23a7c`, Macroeconomics (coming soon) `#d99a1e`. Filled buttons use the accent darkened about 22% so white text keeps 4.5:1. Text in the accent colour on the Day background must also reach 4.5:1 (use a darker shade there if needed).

Semantic colours keep their meaning and get re-tuned to sit well on both rooms: right/wrong (good/bad/warn), SGC's diagram legend (environmental green, social red, economic blue, reinforcing orange, balancing teal), Accounting's debit blue and credit sepia.

Typography: **Geist** for the display (titles, headings, buttons, docks), weight 560–600, tight tracking (−0.03 to −0.045 em on large sizes). **Atkinson Hyperlegible Next** for all reading text (kept for legibility; it is the study text). **Geist Mono** with tabular figures replaces JetBrains Mono / IBM Plex Mono for numbers, ledgers, timers and code-like labels. Bitter, Archivo, IBM Plex Sans, Source Sans 3, Bricolage Grotesque and Mona Sans are removed.

Theme: Night/Day, one preference for the **whole site** (hub and courses share it, stored under a new key, e.g. `rh-theme-v1`). If the visitor never chose, it follows the system. On first load of the new version, a course's existing `S.theme` (`light`/`dark`) seeds the shared preference; `S.theme` stays in the saved object untouched.

### 4.2 Surfaces

- **Floating glass** (top bar, docks, dialogs, Ask AI panel, the hub's controls): translucent fill + `backdrop-filter` blur/saturate + rim light (`.lg` in the prototype). The SVG refraction filter is Chromium-only progressive enhancement, as in the prototype.
- **Content glass** (cards, sheets, tiles, quiz options, flashcards, ledgers): translucent fill + rim light, **no backdrop blur** (performance; the course background is calm). Content glass must keep text contrast ≥ 4.5:1 in both themes.
- **Iridescent rim** (`.irid`): reserved for primary navigation actions (Enter course, Review & Contact, Back to Course, Ask AI button). Secondary pills get the iridescent rim only on hover.
- No nested glass cards (a glass card inside a glass card); inner groups use spacing, dividers or a flat tint.

### 4.3 Components

- **Pill button** (`.pill`): the prototype's hover (lift, sheen sweep, iridescent rim, soft accent glow) and press. Course sites map their existing classes onto it: `.btn` → glass pill, `.btn.primary` → filled accent pill with the sheen, `.btn.ghost`, `.chip`, `.segb`, `.share-btn`, `.fb-btn` restyled the same way. Class names stay.
- **Dock** (`.dock`): a glass capsule holding arrows/dots or tabs, with the **course bubble**: a small glowing gradient pill in the accent colour that slides to the active item with a springy lag, stretches while moving and wobbles when it lands.
- **Segmented control**: Night/Day thumb that slides (prototype).
- **Focus**: 2.5 px outline in ink, offset 3 px, on every interactive element.

### 4.4 Motion

- Easing: `ease` cubic-bezier(.22,1,.36,1); `spring` (.34,1.32,.64,1) for small elements only; `glide` (.65,0,.35,1) for big scene moves. Hovers 0.5–0.7 s, presses 0.15 s.
- Course pages: switching tab fades and lifts the new view (about 0.35 s); no motion inside running quizzes beyond the existing right/wrong feedback (kept, restyled).
- `prefers-reduced-motion`: no spring, sheen, drift, ripple or melt; instant state changes.

## 5. The hub (production version of v7)

What the prototype does stays: WebGL liquid room with the infinite carousel (wheel, drag/swipe, arrows, dots, keyboard), title "Revision Hub", Night/Day + Pricing dock at the top, full-width "Enter course" button on every card (drawn in the canvas, real button on the middle card), "Coming soon" button on Macroeconomics, the course bubble dock, "Review & Contact" → melt transition → reviews and contact view with "Back to Course", Escape to go back.

Changes from the prototype for production
- "Enter course" opens the course (section 8). Card order and the starting card: the hub opens on the course the visitor last entered (remembered on this device), otherwise Financial Accounting.
- The reviews view uses the **real** reviews from `fb/feedback.js` (hub mode), restyled: average with stars and count, the 5→1 bar breakdown, course filter chips, "Leave a review" (existing dialog), the "reviews are shown as written" note, empty and error states. The cards drift on their own without pausing (approved) when there are enough to fill the width; with fewer, they sit still and centred. Duplicated cards used for the loop are hidden from assistive tech and **do not carry the `.fb-rev` class**.
- `#reviews` is the reviews view: loading the hub with `#reviews` opens it directly, "Review & Contact" sets the hash, "Back to Course" clears it (so the browser Back button works).
- Contact block centred (approved), plus the "Not an official EDHEC website" line and the "Last updated" date (`{{UPDATED}}`).
- The old hub's three notes (always up to date; progress saved in this browser, no account; add to Home Screen) move into the reviews/contact view as one compact row above the contact block. The progress note matters for privacy and is kept word for word in substance.
- The share button of the old hub moves into the reviews/contact view as a pill ("Share with classmates"), same behaviour.
- The per-course progress line of the old hub is dropped from the hub (cards show the title only, by the user's choice); progress stays visible inside each course.
- No WebGL fallback is visible as a broken page: without WebGL, the hub shows the same layout with flat glass cards side by side and the dock.

## 6. The course sites

All three keep their tabs, views, content, logic and saved data. What changes is the look and the shell.

### 6.1 Shell (same on the three sites)

- Background: the room colour with a soft, static glow of the course accent behind the top of the page. No WebGL, no animated blobs.
- Top bar (floating glass, sticky): "All courses" pill (back to the hub, section 8), the site name in Geist (e.g. "IT-4U Ledger Lab") with the subject name under or beside it on wide screens, then Share and the Night/Day control. There is no Pricing button on course pages. The old `Theme: system` text button is replaced by the Night/Day segmented control (same `#themeBtn`-driven logic rewritten to two states plus "follow system" until chosen).
- Tabs: a glass dock (`#tabs`, `.tab[data-view]` kept) with the sliding course bubble under the active tab. On narrow screens the dock scrolls horizontally with edge fades so it is obvious there are more tabs.
- Footer: centred glass contact block like the hub's, with the reviews strip (`.fb-strip`).
- Ask AI: glass pill with iridescent rim bottom-left; panel in floating glass. Layout and behaviour unchanged.

### 6.2 Content

Every view is restyled with content glass, pills, Geist headings and Atkinson text. Per site, what must survive the restyle:

- **CCS Revision Desk**: the "Writing reveals thought" caret motif may stay as a typographic detail in the Today hero; quiz/MCQ right/wrong states and the answer grid; flashcard flip; paragraph lab (PIE) controls; essay trainer with word count and timer.
- **SGC Loop Lab**: the causal diagrams (SVG) keep their legend colours and readable labels on both themes; the diagram canvas sits on a calm, opaque-enough panel; tours, builder and loop trainer; timeline; poverty lab.
- **IT-4U Ledger Lab**: ledgers, journal entries and statements stay tabular, monospaced, right-aligned, with clear debit/credit colours and the double rule under totals; the 10 full cases (cover, split case sheet / answer sheet, scoring) keep every `.fx-*` / `#fxc-*` hook; the side calculator; Learn chapters (`details.chap`).

Inline styles set from the JS (about 95 places across the sites) are reviewed so colours and fonts come from the base tokens.

## 7. Shared widgets

`fb/feedback.css` (strip, dialog, survey card, hub reviews), `ask/ask.css` (FAB, panel, chips, messages) and the share dialog in each head are rewritten on the base tokens and components. Their JS keeps its markup and classes; only the hub reviews layout gets the changes listed in section 5.

## 8. Seamless "Enter course" transition

It is possible. The approach:

1. **Cross-document View Transitions** (Chrome/Edge 126+, Safari 18.2+). Both pages opt in with `@view-transition { navigation: auto; }`. When "Enter course" is pressed, the hub turns the middle card into a real element (a copy of its canvas artwork) named `course-card`; the course page names its top hero/header area `course-card` on arrival. The browser morphs the card into the course header while the rest cross-fades; the room colour and glow match on both sides, so the background does not flash. The course bubble in the hub's dock can morph into the active-tab bubble of the course's tab dock the same way.
2. **Fallback for other browsers** (Firefox today) and as a safety net: the hub plays the transition itself (the card grows to fill the screen in the course colour, about 0.5 s), then navigates; the course page, seeing a flag in `sessionStorage`, starts covered in the same colour and dissolves into the page. Visually continuous, no white flash.
3. **Back to the hub** ("All courses"): the same morph in reverse, and the hub opens with that course in the middle.
4. Reduced motion: plain navigation, no morph.

"Enter course" always opens the course on its first view (CCS Today, SGC Overview, Accounting Overview); the hero card of that view is the morph target. When a course is opened another way (deep link to a tab, reload), there is no morph. The course page must render that hero before fonts and the app script finish (so the morph has a target), and the transition must never delay navigation by more than about 0.6 s.

## 9. Build and code organisation

- New shared files: `base/base.css` (tokens, room, glass, pills, docks, segmented control, focus, motion, reduced-motion) and `base/base.js` (theme preference shared across pages, Night/Day control, dock bubble behaviour, view-transition and fallback handoff, `sessionStorage` flags). `build_site.py` inlines them into every page, before the site's own CSS/JS, the same way it inlines `fb/` and `ask/` today.
- Each site head (`ccs/site/p1_head.html`, `sgc/site/h_head.html`, `fa/site/h_head.html`) keeps only that site's own component CSS, rewritten on the base tokens; the duplicated share/footer/verdict CSS moves to the base.
- The hub template (`hub_template.html`) becomes the v7 page with its WebGL script inline, plus the `{{UPDATED}}` placeholder and the feedback block the build already injects.
- Google Fonts request per page: Geist, Geist Mono, Atkinson Hyperlegible Next only.

## 10. Testing and verification

- `python build_site.py`, then `python tests/run_all.py` must pass. Expected deliberate test updates: the hub reviews test opens `#reviews` (or clicks "Review & Contact") before checking the reviews section, since the reviews are no longer on the first screen. Any other test change must be justified by a behaviour the user approved.
- Manual checks at 360, 390 and 1280 px, Night and Day, on the hub and on every tab of the three sites: no horizontal scroll, text contrast, focus visible, Ask AI not covering controls.
- The seamless transition checked in Chromium and with the fallback path forced.
- `node tests/fullcase_data_test.js` still prints `ALL OK` (content untouched).
- **Checkpoint with the user**: once the base, the hub and the first course site's shell plus first view are built, the user reviews them in the browser before the remaining views and sites are restyled. Nothing is deployed until the user asks.

## 11. Who decided what

Decided by the user: one common base replacing the current look; the hub as in prototype v7 (corridor carousel, liquid-glass side walls, title only on cards, full-width Enter course on every card, Coming soon in the Macro button, Review & Contact / Back to Course pills, reviews drifting without pausing, centred contact, Night/Day + Pricing dock at the top, smoother and more vibrant hovers, jumpy Enter course click); a seamless Enter course transition is wanted; Pricing stays on the hub only, as a button that leads nowhere for now.

My calls (to check while reading): Geist + Atkinson Hyperlegible Next + Geist Mono; one theme for the whole site; no WebGL and no backdrop blur on course content; course sites keep their tabs and views; progress dropped from the hub; hub opens on the last course entered; share and the three notes moved to the reviews view; Enter course lands on each course's first view; View Transitions with a cover fallback; `base/` files inlined by the build; a review checkpoint after the hub and the first course.

Left to the builder: exact spacing and sizes per view, how each existing component maps to the base, the order the sites are done in, the no-WebGL hub fallback layout.
