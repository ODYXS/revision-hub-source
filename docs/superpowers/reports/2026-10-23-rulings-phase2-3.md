# Decisions taken during phases 2 and 3 (liquid-glass redesign)

Every call made on your behalf while building, with what it costs if it was the wrong call, and the small findings left for later.
Copied from the progress logs (`.superpowers/sdd/…/progress.md`).

## Phase 2

### Rulings

- Task 1: Ruling: show() keeps the active tab clear of the fades by setting the dock's scrollLeft itself (40 px pad) and again once web fonts load, instead of tab.scrollIntoView({inline:'nearest'}) — scrollIntoView ran before Geist arrived, the tabs then widened and the MCQ/Drills tab ended 70 px under the right fade (test showed it) — cost if wrong: none visible, scroll-padding-inline:40px is still set for keyboard focus.
- Task 1: Ruling: short screens (max-height 500px) put the top bar and the tabs dock in one row (labels hidden, icons kept) rather than two shrunk rows — the plan fixes only "≤ 100 px"; one row leaves ~56 px of a 360 px-tall phone to the header instead of ~96 — cost if wrong: a CSS block in base.css.
- Task 1: Ruling: .tally, .track, .dot, .seg/.segb and .switch stay in the site heads (not moved to the base) — the hub has #track and .dot of its own and the plan's list leaves them out — cost if wrong: a few duplicated lines per site.
- Task 1: Ruling: the base's .qcard is content glass (--card + --card-shadow) from now on — Task 2 lists .qcard as content glass and the block lives in the base after Task 1 — cost if wrong: one rule.
- Task 2: Ruling: added a content-glass check (study cards use --card + --card-shadow, no backdrop blur, no glass card inside a glass card) to fa_views_on_base, plus fa_calc_docks_opaque — the plan's font/ledger checks already passed on the phase-1 head, so they could not show RED; the glass check is what the restyle changes — cost if wrong: a stricter test.
- Task 2: Ruling: the iridescent hover rim for option tiles, drill tiles, chips, case dots and pane switches is one base rule over .opt/.dbtn/.chip/.fx-dot/.fx-sw (CCS/SGC reuse the same class names) — cost if wrong: a selector list in base.css.
- Task 2: Ruling: the full-case score bar and phone pane switch became floating glass (78% room + blur) instead of the opaque room colour, so the green glow does not show a hard band behind them — one extra backdrop blur on that view only — cost if wrong: two declarations.
- Task 3: Ruling: added full_case_sheet_jump to course_shell_test.py (card in view 250 ms after the click, below the score bar; only the chosen sheet item lights up) at 1280×900 and 1440×760 — the existing full_cases check fails only on timing, so it could not show RED/GREEN deterministically — cost if wrong: one extra check.
- Task 4: Ruling: ccs_seed_from_legacy checks the saved best on the Quiz tab ("Best: 72%"), not on Today — CCS's Today has no quizBest tile (it shows the best mock), so the plan's "Today shows 72%" could not hold — cost if wrong: none, same saved value checked where the app shows it.
- Task 4: Ruling: ccs_hero_clear_of_ask checks '.hero a, .hero button' (the hero and the countdown card beside it) — the CCS hero card itself has no buttons, so '#hero …' would test nothing; "Start a mock MCQ" collided at 390×844 and, once reordered, at 360×740, so on phones it sits on the right of its card (the phone Ask AI button is a small circle bottom-left) — cost if wrong: one alignment rule.
- Task 4: Ruling: fixed a phase-1 base defect found in the CCS sweep — on a scrolled tabs dock the .lg::before rim scrolled with the tabs and drew an arc mid-dock (CCS #lab at 390); the tabs dock now draws its rim as an inset shadow ring; test scrolled_dock_rim (CCS + Accounting) RED→GREEN — cost if wrong: the dock's rim is a plain ring, not the conic sheen.
- Task 4: Ruling: the CCS caret sits lower (bottom −.78em, line-height 1) so it reads as an insertion mark under the verb instead of touching the "e" — cost if wrong: one value.
- Task 5: Ruling: e2_causal.js changed after all — the default arrowhead marker is built as `fill:var(--${color})` with 'edge', so after joining the base it read the glass rim (white 95% in Day: invisible); now 'cld-edge'. sgc_diagram_legible gained an arrowhead check (Night 17.13 → solid, Day 1.07 → solid), RED→GREEN — cost if wrong: none, one argument.
- Task 5: Ruling: the SGC brand keeps its loop logo (two arcs in plum and green) inside .rh-brand — cost if wrong: one svg.
- Task 5: Ruling: SGC Day legend shades darkened so loop badges and signs reach 4.5:1 on their tints (rein #a64a08, bal #0d6d6a, env #22783f, soc #b5303f, eco #22609f); Night keeps the old dark values — cost if wrong: slightly deeper orange/teal than the old light theme.
- Task 6: Ruling: RH.arrive('.hit', onMorph) is called from hub.js instead of the template's head script — the callback needs the hub's drawing code; on a morph arrival the first paint is held until the document is parsed (rel=expect), so hub.js has run before pagereveal — cost if wrong: the morph back lands on the bare frame as before.
- Task 6: Ruling: carousel_focus_ring compares the middle card's ring with the ring of any focused control instead of the literal "2.5px" — Chromium reports every 2.5px outline (the base focus ring included) as 2px, at 1× and 2× — cost if wrong: none, same CSS value.
- Task 6: Ruling: "the flat-card fallback adds its scroll listener once" already held (goFlat returns early once flat), so no change there; flat links now go through RH.go (test flat_links_go) — cost if wrong: none.
- Task 6: Ruling: the new hub tests fail cleanly instead of aborting the suite (expect_page with a 4 s timeout; the Show-all click only when the button exists) so every RED could be seen — cost if wrong: none.
- Final: Ruling: reviewer's "declined to judge" — rim spinning under a resting pointer (plan requires hover rim; stands), Space on the Enter link (standard link; stands), quiz in progress not saved across reloads (pre-existing; stands), dormant i18n mount point (spec keeps i18n off; stands), 5 s handoff on slow connections (graceful; stands), two blurs on the full case (earlier ruling), SGC Day legend (earlier ruling), Show all kept across filters (stands), one-row header at ≤500 px tall (layout viewport, keyboard does not trigger it; stands), hero order on phones (phase-1 pattern; stands), no carousel ring without WebGL (flat links are focusable; stands), color-mix on iOS ≤16.1 (phase-1; stands), legacy data-theme star rules (deferred minor) — cost if wrong: small polish items.

### Deferred minors

- Final: minor (deferred): conflicting old themes on two sites — the pre-paint seed checks FA, CCS, SGC in that order instead of the current page's own key first.
- Final: minor (deferred): the view entrance's transform makes the view the containing block of the docked calculator for 0.35 s (#spot at 390 px, calculator open).
- Final: minor (deferred): CCS flashcard faces lost overflow:auto (no card overflows today).
- Final: minor (deferred): dead CSS in fa/site/h_head.html @media (hover:none) .tab padding.
- Final: minor (deferred): test gaps — no_view_motion_inside_a_quiz, active_tab_fully_visible and short_screen_header cover Accounting only (checked by hand on CCS/SGC by the reviewer).
- Final: minor (deferred): fb/feedback.css lines 4-5 — legacy data-theme dark rules are dead now every page is html.rh; under a dark system they still set --fb-star #f5b83d instead of #f0b23c (same gold to the eye).
- Final: minor (deferred): when the browser skips a cross-document view transition (hidden tab or pane), Chrome logs 'Uncaught (in promise) AbortError: Transition was skipped' once per navigation; navigation itself works. A ready.catch(() => {}) in RH.arrive and on pageswap would silence it.

## Phase 3

### Rulings

- Task 1: Ruling: a returning student whose last course was SGC lands on Financial Accounting (the hub only reopens on a course that can be entered — existing rule); sgc_enter_morph now pins that instead of "SGC hidden on the hub" (covered by sgc_not_available) — cost if wrong: one test line.
- Task 1: Ruling: the drawn card's label shrinks to fit a narrow card ("Not available at the moment" at 360 px) — cost if wrong: one measureText.
- Task 2: Ruling: on phones (≤ 560 px) the course name wraps onto two smaller lines instead of being cut off ("Composition & C…") — the user asked for these full names; cost if wrong: one CSS block.
- Task 3: Ruling: the removed views' generators and data (GEN, MCQ_GEN, DRILLS, the trainer's helpers) stay in the source for now; only their views and tabs go — less risk of breaking a shared helper; cost if wrong: dead code in the page (deferred cleanup).
- Task 3: Ruling: the MCQ questions are the mini-case set (2 per transaction + 10 balance-sheet amounts, 40-48 questions), seeded with the case (seed+7) so answers can be restored — cost if wrong: question count.
- Task 3: Ruling: tests updated on purpose: fa_shell 9→6 tabs; fa_views_on_base, active_tab_fully_visible, no_view_motion_inside_a_quiz (now answers in the new MCQ, the clock checked instead of the timer), picked_answer_stays_marked_on_hover (pointer moved away before reading the resting state), right_wrong_pills_readable (FA pills read on the MCQ result).
- Task 4: Ruling: "a question from the PDFs" = same stem AND same right answer as an entry of QUIZ — 24 original questions share a generic stem ("Choose the correct sentence.") with a PDF question but none shares the answer — cost if wrong: if the user meant to drop those stems too, 24 questions to remove.
- Task 4: Ruling: the CCS Learn chapters keep the key-card content word for word (title, "must know" as the rule, table, bullets); no new course content written — cost if wrong: chapters are shorter than Accounting's.
- Task 4: Ruling: tests updated on purpose: ccs_shell 7→5 tabs; right_wrong_pills (CCS pills read in the practice quiz); scrolled_dock_rim (CCS #essay, FA #flash, since #lab and the old FA mcq menu are gone).
- Task 5: Ruling: SGC's Overview is left as it is — SGC is hidden for now (the user's choice), so it is not reworked — cost if wrong: one more Overview to redo when SGC comes back.
- Task 5: Ruling: "Reset progress" stays, as a small button at the end of the progress line — it is the only way to erase a device's progress — cost if wrong: one button.
- Task 5: Ruling: tests updated on purpose: ccs_state_survives reads the best mock in .progress; ccs_hero_clear_of_ask checks #hero (no .hero grid any more).
- Task 6: Ruling: closing animates too (shrinks back, 0.22 s) — the reverse of the requested opening; reduced motion: instant both ways — cost if wrong: 0.22 s before the panel is gone.
- Task 6: Ruling: ask_ai_test given the animation's time on purpose (Escape check after 450 ms, phone full-screen check after 700 ms).
- Task 7: Ruling: the card morph, its render hold (rel=expect) and the colour-cover fallback are removed — one movement for every browser, and the "Transition was skipped" console errors go with them — cost if wrong: the morph would have to come back.
- Task 7: Ruling: the melt starts on the click itself (with the button's bounce) and the course opens 0.7 s later; the test allows 1.5 s because headless Chromium draws the WebGL room in software and delays timers — cost if wrong: a slightly longer wait on slow phones.
- Task 7: Ruling: tests replaced on purpose: enter_transition, enter_fallback, enter_reduced_motion, return_morph_has_card, stale_cover_ignored, hub_restore_from_history, flat_links_go and enter_morph (course_shell) now check the cascade, the reverse, reduced motion, a stale handoff and the history restore.

### Final review (opus, 22384dd..aa6a613): ready to merge with fixes

All suites were green on the reviewer's own build; Playwright probes at 360-1280 px, without WebGL and with reduced motion.

- Final: important (fixed): on phones and tablets the MCQ questions never showed their transaction, so students had to switch to the Case sheet pane about 19 times per exam and lost their place each time. The first question on each transaction now repeats its text (`.fx-ctext`, shown below 980 px only).
- Final: important (fixed): "Write entries yourself" on the Spot the error result went to the removed Journal trainer and landed on the Overview. It is now "Write entries in a full case" and opens Full cases.
- Final: minor (fixed): a jump from the case sheet on a phone hid the question header under the pane switch; `.mq` gets the full cases' +64 px scroll margin below 980 px.
- Final: minor (fixed): from 601 to 979 px the Ask AI button covered the MCQ bar's count and its "not answered" message; the bar starts 124 px in at those widths.
- Final: minor (fixed): MCQ accessibility. Each answer group is named by its number, transaction and question (`aria-labelledby`). After Submit focus goes to the result; after New case, to the MCQ heading.
- Final: minor (fixed): saved exams depended on the question generator never changing; `S.mcqx.v` (`MCQ_V = 1`) starts a fresh case when it differs. No student has an exam saved yet (phase 3 is not deployed).
- Final: minor (fixed): the copy named removed features: a Learn tip ("…in the Mini-cases") and the CCS and Accounting link-preview descriptions.
- Final: minor (fixed): stale docs and comments: `rh-morph-v1` and the `#rh-end` first-paint mark in CLAUDE.md, the `#rh-end` span itself (nothing reads it any more, now removed from the build), the "morph target" and "card morphs into the hero" comments in Accounting and CCS (SGC's are left, as SGC is going away).
- Final: minor (deferred): a cancelled navigation (Stop pressed during a slow load) leaves the page in its leaving state until a reload. It is rare, and a safety timer would bring the page back during genuinely slow loads.
- Final: minor (deferred): MCQ options are toggle buttons; radio semantics would fit a single choice better.
- Final: minor (deferred): CCS dead code: `drillQ`, `ALL_DRILL_ITEMS`, `TOTAL_DRILL_ITEMS`, `daysUntil`, `tile`, `cardFilter`, `labMode` and the empty section headers. CCS's DRILLS and QUIZ data must stay: `ask/kb_build.js` builds the Ask AI notes from them.
- Final: minor (deferred): `RH.shell`'s `hero` and `color` options are ignored, and `RH.arrival` is exported but unused.
- Ruling: the MCQ correction cards lose their 5 px inset side stripe (the same pattern the design checker flagged on `.rv2`): the border says right or wrong and a blank question has a dashed one. Cost if wrong: one CSS line.
- Ruling: the transaction text appears on the first question of each transaction only, not on both: the second question follows straight after it. Cost if wrong: one condition.
- Ruling: test changed on purpose: `fa_mcq_cards_no_stripe` counts only an inset shadow pushed sideways as a stripe, because the card's own top highlight (`--card-shadow`) is an inset shadow too.

### Requests during the fix pass (the user, in chat)

- **The price survey is removed:** no card after a finished quiz, no hidden form, and its CSS, the docs and the tests are updated. The `fb-v1` key keeps the review state, and any old survey fields in it stay unused. Answers already collected stay with the old form store.
- **The CCS headline stays on one line:** "Writing *verb* thought." is sized to fit the longest verb ("organizes", 11.5 em) in the hero (`min(5.2rem, 8.2cqi)`, no wrapping), so the hero no longer grows when the verb changes. Ruling: one line at every width, as asked, so on a 360 px phone the headline is about 24 px. Cost if wrong: a fixed two-line layout on phones instead.
- **The flashcard deck picker is restyled:** `RH.pick(select)` in the base turns a select into a glass pill with the iridescent hover rim, and the chevron sits in a bubble of the course colour; the native list still opens. Ruling: only the CCS deck picker uses it for now, and the form selects inside exercises stay plain. Cost if wrong: one call per select.

## October 24: hub, Pricing, English / French (the user's batch of requests)

### Decided with the user

- Political Science replaces Composition & Communication Skills as a new course, shown as "Work in progress for now" like
  Business Software (which replaces SGC). ccs.html and sgc.html stay online, unlinked.
- The English / French switch translates the whole website ("in All"), course content included.

### Rulings

- The hub's course ids become `pol` and `bs`; a student whose last course was CCS or SGC lands on Financial Accounting.
  Macroeconomics keeps "Coming soon".
- Pricing is a third hub view (`#pricing`) with the Review & Contact movement. The two plans use the flat course-card look, and the
  Premium card gets the iridescent rim. The plan contents are placeholders, as the user asked ("write whatever"): Free = the site as
  it is; Premium = unlimited Ask AI, timed exam simulations, progress on all devices, new courses first; the price is "Soon".
- "Back to Main" is a button styled like Pricing, `aria-disabled`, and does nothing for now.
- English / French: a pill like Night / Day ("English | French", "EN | FR" on phones). On the hub it sits in the top-right corner
  (on phones, under the top bar on the right); on courses, beside Night / Day. English is the default: the browser's language no
  longer picks French on its own. Choosing reloads the page.
- Small phones (≤ 400 px): the course top bar tightens (6 px gaps, 7 px seg padding, .8 rem course name) so the name still fits
  next to Share, English / French and Night / Day.
- Course footers are removed with everything in them (creator block, reviews strip, Share this site, LinkedIn, e-mail,
  Instagram); the top bar's Share keeps the share dialog (its title and fallback link moved to `header.top`). Reviews are left
  from the hub only.
- The "EDHEC BBA1 · …" line is removed from every course hero (Accounting, CCS, SGC).
- Ask AI: the icon is redrawn (round bubble centred at 12, 11.5, the "?" centred in it); closing takes 0.38 s and accelerates into
  the button, which eases back in from 55% of the way.
- Translation engine: the old 2025 dictionary (`i18n/out/fr.json`, 718 interface strings) is no longer merged: some of its loose
  patterns ("{0} of {1}") grabbed course sentences. The new dictionary lives in `i18n/fr/*.txt` (`english||français`).
- In French, numbers show the French way (thin no-break spaces, decimal comma, "80 €", "25 %"); the dictionary keeps English
  number formats and the page converts them. Typed answers accept both (`parseAmt` already did).
- Account names in French follow the course's own glossary (`FR` in f3_views.js), shortened for tables: Trésorerie, Créances
  clients, Immobilisations corporelles, Amortissements cumulés, TVA déductible / collectée / à décaisser, Crédit de TVA, Dettes
  fournisseurs, Emprunt bancaire, Impôt à payer, Capital social, Chiffre d'affaires…; Dr / Cr become D / C; MCQ becomes QCM.
- "Correct" is "Juste" both as the full-case column (the right value) and as the Spot the error answer (the entry is right).
- The glossary's English column stays in English (`data-noi18n`); in the entry-reasoning tables the small French hint under each
  account is hidden in French (the name above is already French).
- MCQ options are matched by `data-o` and "Show more reviews" by a class, never by their (translatable) text; entry text now
  carries "€" ("Dr Cash €1,200.00") so a pattern can find where the account name ends.
- The hub's spoken course line says "Course 2 of 4" (was "2 of 4"), so its French pattern cannot catch other sentences.
- Ask AI's example chips send the question as shown (French in French); Ask AI's own error messages are translated, its answers
  are not.
- CCS and SGC are not translated beyond the shared interface (unlinked pages).
- Tests changed on purpose: the hub tests (SGC → Business Software, CCS → Political Science, the reopen test on Financial
  Accounting), the footer and strip checks (now: none on course pages; reviews posted from the hub), CCS's tab "Overview", the
  theme-control count (`:not(.lang)`), and `tests/french_ui_test.py`, rewritten for the new switch and the full translation.
- Design checker: `flat-type-hierarchy` on hub_template.html recorded as an exception (markup only; its CSS is injected at build).

## October 24 (later): language change animated, Account

- Changing language plays the Review & Contact movement instead of a plain reload: the thumb slides, the page lifts away (on the hub
  the room melts as for Enter course; from a view, the view sinks away; the docks fade), the dictionary is fetched meanwhile, then
  the page reloads and rises in the new language (the hub arrives melted and settles, or reopens the same view). A slow dictionary
  holds the page at most 2.5 s. Reduced motion: a plain reload.
- "Account" sits in the hub's top-left corner (hub only; on courses the top-left is the course name). It opens a fourth view,
  #account, with the same movement as Pricing.
- The Account view is one card drawn like the course cards (the site's green, 30 px corners, glass rim, the iridescent pill at the
  bottom like Enter course): a Log in / Register switch, E-mail and Password (Register adds Name). Accounts are not open yet: the
  button only says so, nothing is sent or saved, and the fields ask browsers not to fill or save them (`autocomplete="off"`).
- Up to 840 px wide, Account and English / French sit on a second row under the top bar (between 601 and 840 px the three docks
  overlapped; English / French already overlapped the top bar there before).

## October 24 (evening): Business Software opens, the language change is a blur

### Decided with the user

- Business Software is open: its Enter course opens a view like Pricing with two cards, Word and Excel, each with its logo, a
  small line underneath and Enter Training. Enter Training opens a course page with the same movement as the other courses,
  and the tabs Overview, Cases, MCQ and Exam.
- The courses train for the TOSA certification. MCQ and Exam both run the full TOSA format; the Exam is timed (1 hour), the MCQ
  is not. Cases: the user will send what they want.
- Word and Excel themselves follow the site's language (English Excel: SUM, Home; French Excel: SOMME, Accueil); typed
  formulas are accepted in both.
- The language change is only a blur, with no movement.

### Rulings

- The cards show the names only. The user asked for the real logos unless copyright applies: Microsoft's Word and Excel logos
  are its copyrighted artwork and trademarks, and its brand guidelines do not let other sites use them, so there is no logo
  (the drawn W / X tiles of the first version were removed too).
- Word and Excel are one page built twice (`bs/site/`, `{{APP}}`); the hub remembers Business Software (`hub: 'bs'` in
  `RH.shell`), and All courses goes back to the hub's Word / Excel view (`./#software`), which rises in over the melted room.
- The cards list what each exam covers (the TOSA domains); the footnote says TOSA is Isograd's certification and this is
  independent practice.
- Overview: the hero, best exam / best MCQ / cases done, the five TOSA levels with their score ranges, the four domains, and
  how the training works. Cases, MCQ and Exam show "on the way" until they are built.
- No Ask AI on Word and Excel yet: it needs course notes for its answers; it comes with the MCQ and the Exam.
- The language change: a backdrop blur over the whole page (`html::after`) with a light veil of the room colour; nothing
  lifts, melts or rises, and a view that is open stays open. After the user found the first version abrupt: 0.65 s to blur
  (ease in and out), the reload happens under the full blur, the blur holds until the new page is drawn (load and fonts, at
  most 1.5 s), then clears in 1.1 s.
- Enter Training plays Enter course's click: the button squashes and bounces, the iridescent ring and the droplets fly off, the
  liquid ring runs through the room; the view lifts away fading and blurring (as the hub's controls do), then the training
  rises in.

## October 24–25: the TOSA MCQ and Exam for Excel

### Decided with the user

- MCQ and Exam are both the full TOSA format (35 adaptive questions, score out of 1000); the Exam has a 1-hour clock.
- Word and Excel follow the site's language (formulas typed in either language).
- The Excel tasks open in Univer, a real spreadsheet; the 7 tasks its free version cannot do became questions; "find the
  command" keeps the copy of Excel's ribbon; Word stays built-in.
- A note on every task, on the start pages and on the Overview says the software is emulated and not every function works.

### Rulings

- Univer 1.0.4 (10 October), not 1.2.0 (three days old): the newest version that has had two weeks. Exact versions pinned.
- Univer's "grid" ribbon (commands in groups on two rows, like Excel's) rather than "classic": in the page's 1060 px the
  classic one hid half the commands in an overflow menu.
- Values loaded into Univer carry their type, or it sorts numbers as text (140 before 60).
- A fill counts as yellow by its colour (Univer's palette differs from Excel's #FFFF00).
- The levels use the blueprint's official English names (Beginner, Basic, Productive, Advanced, Expert) and the domains its
  four official names per software.

## October 25: the TOSA MCQ and Exam for Word

### Rulings

- Word is written for the site (w1_model.js, w2_ui.js), not a library: no free Word editor in the browser has the ribbon,
  the page layout and the checks the TOSA tasks need, and the user chose the built-in one.
- 90 questions (35 tasks, 27 "find the command", 28 MCQs) over the four official Word domains; every task has a reference
  solution that the tests run, and a check that fails on the untouched document.
- The documents keep their English text in French; the task names the words to work on as they appear in the document.
- The ribbon follows Word: its nine tabs, Table Design and Table Layout only while the document has a table, B I U ab on one
  row; in French the labels of the French Word (Accueil, G for bold, Titre 1). A command the exercise does not do says
  "Unavailable in this exercise" and changes nothing.
- Typing goes through the model (a `beforeinput` handler), so the checks read what the student sees; table cells edit as
  plain fields, and phones type through `compositionend`.

## October 25 (later): the user's fixes on the hub and the tests

### Decided with the user

- "End the test" asks in the page (End the test / Cancel): the in-app browser blocked the browser's confirm(), so the button
  did nothing.
- A language change on a view (Pricing, Account, Review & Contact, Word / Excel) plays only the blur: the view is open at
  once behind it, it no longer rises in again.
- The reviews have no filter by course any more (All / CCS / SGC / Accounting).
- The contact links read LinkedIn, Email, Instagram (the address and the handle stay as hover titles); the three pills
  share one width, so Share with classmates sits centred under the middle one.
- Free Plan became Entry Plan at €1.

### Rulings

- The Entry Plan's line under the price is now "for every student" (it said "free for every student"); the period is not
  given. French: Offre Découverte, 1 €.
- In French, words quoted from a Word document are set in « » (two tasks); the French check skips quoted text.

## October 25 (evening): Word like Word, prices, accounts and the dashboard, Macroeconomics

### Decided with the user

- Accounts use the host's login (its confirmation and "forgot password" e-mails); results and time are kept per user
  through /api/progress. That login has to be switched on in the host's settings. This note is from 25 October; accounts are on Supabase now.
- Entry Plan €1.45 and Premium Plan €5.99 a month, all taxes included ("/ month" beside the price, a badge for the taxes).
- Macroeconomics: Overview, Learn, Flashcards, MCQ and Cases (exercises); no separate Exercises tab. Overview only the hero and the
  progress line, as on the other courses. Chapters are named by their title, never "Chapter 2". A case opened again gives
  another story and other questions.
- The Word window looks and works as Word as far as the page can: icons, large and small buttons, split buttons, File's
  backstage, ruler, status bar, right-click menu, dialogs.

### Rulings

- Word's icons are Microsoft's Fluent System Icons (MIT), copied once into bs/site/w0_icons.js with the licence: data, not a
  library or a CDN. The French Word keeps letters for G, I, S as French Word does.
- A tab too wide for the window shrinks its groups from the right (small buttons keep only their icon), as Word does; the ribbon
  scrolls only if that is not enough (French Review).
- The dashboard's charts: one series for the time per day (columns), lines per test type for results (MCQ blue, exam orange,
  case aqua: the validated reference palette, light and dark), a legend, labels at the line ends unless they collide, hover
  tooltips and a table view.
- Time on the site counts 15-second steps while a page is visible and was used in the last 2 minutes.
- The local AI answer says it is a test answer: the dev server has no AI key.
- The Macroeconomics French uses PIB, PNB, PMC / PME, PPA, IDH, RNB; formulas with no words stay as they are.
