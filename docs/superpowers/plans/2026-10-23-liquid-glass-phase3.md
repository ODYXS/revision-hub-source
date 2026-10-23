# Liquid-glass redesign, phase 3 (the user's feedback after testing) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline, chosen by the user for phases 1 and 2). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Apply the changes the user asked for after testing phase 2 (23 October 2026), confirmed in chat question by question.

**Architecture:** Same base and build as phases 1-2 (`base/`, `hub/`, `RH.shell`, `RH_PAGES`). The changes are mostly removals and re-layouts inside the existing engines; the one new screen is the Accounting MCQ, built from the existing mini-case generator (`makeCase`, `caseQuestions`, `caseSolution` in `fa/site/f3_views.js`) and laid out like the full cases.

**Tech stack / tests:** plain HTML/CSS/vanilla JS; Playwright suites through `tests/run_all.py`; gate = build + `run_all` → `ALL GREEN`. Phase 2 workspace and ledger: `.superpowers/sdd/2026-10-23-liquid-glass-redesign-phase2/`.

## What the user decided (binding)

1. Hub dots: a hovered dot must never look bigger than the course bubble, and clicking a dot must move straight to that course (no sweep across the dock, no turning the other way).
2. SGC Loop Lab is hidden for now: on the hub its card and button say "Not available at the moment" (no Enter); `sgc.html` stays built and online for whoever has the link.
3. Site names become generic: "Financial Accounting" and "Composition & Communication Skills" (page title, top bar, share title).
4. Accounting tabs: Overview, Learn, Full cases, Spot the error, MCQ, Flashcards. Removed: Mini-cases, Journal trainer, Drills.
5. Accounting MCQ, new structure: like the full cases (case sheet on one side, the MCQ questions on the other), exam style: no score or % bar while answering, answers and corrections only after Submit.
6. CCS tabs: Today, Learn, Flashcards, Quiz & mock MCQ, Essay trainer. Removed: Drills, Paragraph lab. Key cards becomes Learn: chapters like Accounting's Learn. The quiz and the mock MCQ use only the original practice questions (`QUIZ_NEW`), none of the questions taken from the course PDFs (`QUIZ`).
7. Overview (Accounting) and Today (CCS): the hero card large and centred (not split in two), then one progress line. Nothing else.
8. Ask AI: the panel opens with an animation (grows out of the button).
9. Enter course: the same kind of transition as Review & Contact (the room melts, the stage leaves, the course page arrives in a cascade from the top); All courses does the reverse. This replaces the card morph.

## Global constraints (unchanged)

- Never rename or reshape `ccs-revision-desk-v1`, `sgc-loop-lab-v1`, `it4u-ledger-lab-v1`, `fb-v1`, `ask-ai-v1`; new fields get defaults. Removing a view does not delete its saved fields.
- `trackEvent` ids kept for what still exists: `ccs-mock-mcq`, `ccs-practice-quiz`, `sgc-practice-quiz`, `sgc-mixed-test`, `fa-mcq`, `fa-full-case`. `fa-mini-case` goes with the Mini-cases tab (document it in CLAUDE.md).
- Real buttons, aria labels, visible focus, reduced motion (no melt, no cascade, no panel growth), no horizontal scroll at 360/390/1280, Ask AI clear of the main actions. No deploy without the user's word.
- Tests that encode removed behaviour are updated deliberately in the task that removes it, and the ledger says so.

## Tasks

### Task 1: Hub dots and SGC not available
- Tests (redesign_test): `dot_hover_stays_in_bubble` (hovered dot rendered size ≤ the bubble's height; the active dot is not drawn over the bubble); `dot_click_goes_straight` (from FA, click the Macroeconomics dot: the bubble's x only increases, the carousel only turns one way); `sgc_not_available` (on SGC: `#enterBtn` hidden, `#live` says "Not available at the moment"; without WebGL the SGC flat card's button says it and is disabled). Update `enter_is_a_link` (the link follows the card: use CCS) and `sgc_enter_morph` (now: SGC cannot be entered from the hub).
- Code: `hub/hub.css` dots; `hub/hub.js` `goTo` (direct travel), `COURSES` SGC `href: null` with a `soon` label, `drawPill` shrinks a long label to fit.

### Task 2: Generic names
- Test (course_shell): `generic_names` (`document.title` and `.rh-brand b` are "Financial Accounting" / "Composition & Communication Skills"; no `.rh-brand span` duplicate).
- Code: both heads (title, brand, `data-share-title`). Ask AI's server-side names stay.

### Task 3: Accounting tabs and the new MCQ
- Tests (course_shell): `fa_tabs` (6 tabs in order; `#cases`, `#trainer`, `#drills` fall back to Overview); `fa_mcq_exam` (split layout: case sheet with every transaction, one question card per question; no `.bar`/`%`, no right/wrong before Submit; picking marks `.picked`; a sheet item scrolls to its questions; Submit → score, `.opt.right` corrections, the solution; best % saved to `mcqBestPct`; `fa-mcq` tracked); `fa_mcq_survives_reload` (answers persist under `S.mcqx`). Update deliberately: `fa_views_on_base` (views list), `active_tab_fully_visible` (tabs), `no_view_motion_inside_a_quiz` and `picked_answer_stays_marked_on_hover` and `right_wrong_pills_readable` (the FA entries now use the new MCQ / Flashcards).
- Code: `fa/site/h_head.html` (tabs, MCQ CSS from the full-case CSS), `fa/site/f3_views.js` (remove `VIEWS.trainer`, `VIEWS.drills`, `VIEWS.cases`; new `VIEWS.mcq`).

### Task 4: CCS tabs, Learn and original questions only
- Tests (course_shell): `ccs_tabs` (5 tabs; `#cards` → Learn, `#drills`/`#lab` → Today); `ccs_learn_chapters` (one `details.chap` per key card, the "must know" line as the chapter's key rule); `ccs_original_questions_only` (practice quiz and mock MCQ questions all come from `QUIZ_NEW`, none from `QUIZ`; no source selector). Update `ccs_shell` (5 tabs).
- Code: `ccs/site/p1_head.html`, `ccs/site/p3_app.js`.

### Task 5: Overview and Today, hero and progress only
- Tests (course_shell): `overview_hero_and_progress` (FA and CCS: `#hero` spans ≥ 90% of the content width, its text centred; a single `.progress` line with the saved numbers; none of `.tiles`, `.steps`, `.plan`, `.count`, the old second card). Existing hero/Ask AI checks keep passing. Update `fa_overview` (actions).
- Code: `fa/site/f3_views.js` `VIEWS.home`, `ccs/site/p3_app.js` `viewToday`, both heads.

### Task 6: Ask AI opening animation
- Test (redesign_test or ask_ai_test): `ask_panel_grows_from_button` (opening runs a scale+opacity animation whose transform-origin is at the button's side; none under reduced motion; closing works and focus returns).
- Code: `ask/ask.css` (+ `ask/ask_client.js` only if the open/close needs a class hook).

### Task 7: Enter course and All courses like Review & Contact
- Tests (redesign_test): `enter_melts_then_cascades` (click Enter: the hub goes into its melt/leave state, navigates within 1 s; the course page arrives with the cascade class and its header and first view animate in order; class removed afterwards); `all_courses_reverse` (All courses: course content leaves, the hub arrives un-melting with the course in the middle); `transitions_reduced_motion` (plain navigation, no classes). Replace deliberately the morph-specific checks (`enter_transition`, `enter_fallback`, `return_morph_has_card`, `first_paint_not_held`, `hub_restore_from_history`, `stale_cover_ignored`, `flat_links_go`, `ccs_enter_morph`) with their cascade equivalents.
- Code: `base/base.js` (`RH.go`/`RH.arrive` become leave/arrive with a sessionStorage flag; no cross-document view transition), `base/base.css`, `hub/hub.js` (play the melt and the stage leave before navigating; arrive un-melted), `hub/hub.css`.

### Task 8: Checks, docs, link
- `CLAUDE.md`/`HANDOFF.md` updated (tabs, MCQ, SGC hidden, transitions, events). Whole gate `ALL GREEN`; sweep of every remaining tab at 360/390/1280, Night and Day; run the site locally and give the user the link. No deploy.
