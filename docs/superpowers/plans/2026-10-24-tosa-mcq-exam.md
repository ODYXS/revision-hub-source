# Tosa MCQ and Exam (Word and Excel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a full 35-question adaptive Tosa test for Word and for Excel, timed (Exam) or not (MCQ). Its questions are MCQs,
"click the command" zones and tasks done in an emulated Word or Excel, with a score out of 1000, the level and the corrections.

**Architecture:** one test engine shared by both pages, plus one emulator per page (Excel: a sheet model with a formula
engine; Word: a document model). Each emulator exposes the same small interface (`EMU`). Questions are data: tasks carry a
starting state, declarative checks and a reference solution (model operations), so Node tests prove every task can be
solved and is not solved at the start.

**Tech Stack:** plain JS and CSS built by `build_site.py`; Node for the unit tests; Playwright (Python) for the page tests.

**Spec:** `docs/superpowers/specs/2026-10-24-tosa-mcq-exam-design.md`

## Global Constraints

- No framework, no external library; only Google Fonts load from outside.
- Each page carries only its own software: word.html = b1 + b3 + w1 + w2 + w3 + b2; excel.html = b1 + b3 + x1 + x2 + x3 + b2.
- Saved progress: `bs-word-v1`, `bs-excel-v1` (never renamed); the in-progress test lives in `S.run`.
- Official level names: Beginner 1–350, Basic 351–550, Productive 551–725, Advanced 726–875, Expert 876–1000; certified
  from 351.
- Excel domains: Environment and Methods, Functions, Formatting, Data Manipulation.
- Word domains: Environments and Methods, Page Layout and Formatting, Editing Tools, Graphic Objects and Tables.
- Tasks check the result, never the click path.
- The emulator draws its own labels in the site's language (`document.documentElement.lang`), and its root carries
  `data-noi18n`. Questions and explanations are English text translated by `i18n/fr/` files.
- Emulated Office uses words and simple drawn marks, never Microsoft's icons or logos.
- After each task: build (`python build_site.py`), run the new tests, then commit. The full gate (`python tests/run_all.py`)
  runs before the last commit.

## Review Focus

1. A formula typed in French on an English page (and the reverse): `=SOMME(B2:B5)` and `=SUM(B2;B5)` evaluate the same.
   Test it in x1.
2. A task done another way: `=B2+B3+B4+B5` where the question asks for a total, or Ctrl+B instead of the Bold button. Each
   such task carries an `alt` solution in the bank, and the bank test runs both.
3. A reload in the middle of an Exam keeps the question, the answers and the clock (started time). Playwright test.
4. Running out of time ends the test, and the unreached questions count as wrong. Engine unit test with a fake clock.
5. A phone at 360 px: the sheet scrolls inside its frame, and the ribbon scrolls without the page scrolling sideways.
   Playwright test.

---

### Task 1: Official names and the test engine's score

**Files:**
- Modify: `bs/site/b1_data.js` (official domains, levels Beginner…Expert, difficulty per level), `i18n/fr/70_bs.txt`
- Create: `bs/site/b3_test.js` (the engine), `tests/bs_engine_test.js`
- Modify: `tests/run_all.py` (run the Node test)

**Interfaces:**
- Produces:
  - `LEVELS` = `[[name, lo, hi, diff]]`;
  - `levelOf(score) → name`;
  - `ADAPT = { start(bank, rng) → run, next(run) → question, answer(run, q, ok) → run, score(run) → { score, level, domains: {name: pct} } }`.
  - The test file loads `b1_data.js` and the pure part of `b3_test.js` with `vm` (as `fullcase_data_test.js` does).

- [ ] Test: all right → score ≥ 876; all wrong → ≤ 350; alternating right and wrong around a Productive student → 551–725;
      the same answers with the same bank → the same score.
- [ ] Test: each domain gets 8 or 9 of the 35 questions; the type mix is about 20 tasks / 7 zones / 8 MCQs when the bank
      allows.
- [ ] Implement `ADAPT` in `b3_test.js`. Elo update `K = 140 → 30` linearly; expected = `1/(1+10^((d−e)/200))`; start 450.
- [ ] Run `node tests/bs_engine_test.js` → all pass. Commit.

### Task 2: The Excel formula engine and sheet model

**Files:**
- Create: `bs/site/x1_engine.js`, `tests/bs_excel_test.js`

**Interfaces:**
- Produces:
  - `XLM.sheet(spec) → model`, where spec is `{ cells: {A1: 'Product' | 12 | '=SUM(B2:B5)'}, cols, rows, name, fmt: {A1: {bold, …}} }`;
  - `XLM.set(model, ref, input, lang)`, which stores formulas in the internal form;
  - `XLM.value(model, ref)`;
  - `XLM.display(model, ref, lang)`, the shown text in the cell's number format;
  - `XLM.formulaText(model, ref, lang)`;
  - `XLM.op(model, name, args)` for every command a task uses: format, merge, sort, filter, freeze, chart, cf, table,
    rename, fill, copy, paste, insertRow, deleteRow;
  - `XLM.check(model, checks) → { ok, fails }`.

- [ ] Tests (both languages): the operators, references `$A$1`, ranges, every function listed in the spec, the errors
      (#DIV/0!, #N/A, #NAME?, #REF!, #VALUE!), `;` and the decimal comma in French, `=SOMME(B2:B5)` = `=SUM(B2:B5)`,
      relative refs moved by fill, recalculation of dependants, circular references → `#REF!`-like error without hanging.
- [ ] Implement a tokenizer, a recursive-descent parser to an AST, an evaluator with a dependency-free recalculation (evaluate
      on read with a visiting set), and the localisation tables (EN ↔ FR names, separators).
- [ ] Implement the `op` commands and `check` kinds from the spec (value, formula [uses], fmt, merged, sorted, filtered,
      frozen, sheetName, chart, cf, table).
- [ ] Run `node tests/bs_excel_test.js` → all pass. Commit.

### Task 3: The Excel emulator UI

**Files:**
- Create: `bs/site/x2_ui.js`, `bs/site/xl.css`
- Modify: `bs/site/b_head.html` (`{{EMU_CSS}}`), `build_site.py` (per-page js lists and `EMU_CSS`)

**Interfaces:**
- Consumes: `XLM`.
- Produces: `EMU = { mount(host, start, { mode: 'task' | 'zone', onZone(cmd) }) → { model(), reset(), destroy() }, check: XLM.check, name: 'Excel' }`.

- [ ] Draw the window: title bar, ribbon tabs (Home, Insert, Formulas, Data, View) with their groups, the name box, the
      formula bar, the grid with column and row headers, and the sheet tabs. The ribbon commands with ids match the spec
      list; the others are inactive.
- [ ] Selecting: click, drag, Shift+click, Shift+arrows, headers select a column or row; on touch, tap and the handles.
- [ ] Editing:
  - type in the cell or in the formula bar; Enter, Tab and Esc; F2;
  - F4 cycles the references;
  - the fill handle (drag) and Ctrl+D; Ctrl+C / Ctrl+V; Ctrl+Z;
  - when a formula is being edited, a click on a cell inserts its reference.
- [ ] Commands call `XLM.op`. In zone mode, the first click on any command (tabs excluded) calls `onZone(id)` and nothing
      changes.
- [ ] Charts are drawn as simple SVG on the sheet.
- [ ] Phone: the grid scrolls inside the frame, the ribbon tabs and groups scroll sideways, and the page itself never does.

### Task 4: The Excel question bank

**Files:**
- Create: `bs/site/x3_bank.js`; extend `tests/bs_excel_test.js`

**Interfaces:**
- Produces `BANK = [{ id, dom: 0..3, lvl: 0..4, type: 'mcq' | 'zone' | 'task', q, opts?, ok?, cmd?, start?, checks?, do?, alt?, why }]`.
  - `do` and `alt` are lists of `[opName, …args]` or `['set', ref, input]` applied by the test.

- [ ] Write about 90 questions following the Excel 365 blueprint (4 domains × 5 levels), about 55 % tasks, 20 % zones and
      25 % MCQs.
- [ ] Bank test, for every task:
  - `check(start)` fails;
  - `check(start + do)` passes;
  - `check(start + alt)` passes when there is an `alt`.
- [ ] Bank test, for every MCQ: 4 distinct options and one right answer. For every zone: the command exists in the ribbon
      ids.
- [ ] Run → all pass. Commit.

### Task 5: The test screens (MCQ and Exam) on excel.html

**Files:**
- Modify: `bs/site/b3_test.js` (screens), `bs/site/b2_app.js` (MCQ and Exam views, Overview scores), `bs/site/b_head.html`
  (test CSS)
- Create: `tests/bs_ui_test.py`; add it to `tests/run_all.py`

- [ ] Screens per the spec: start, question (n / 35, domain, clock in the Exam, Validate and Skip, no going back), result
      (scale with levels, certified or not, domains, time), review list.
- [ ] `S.run` saved after each answer; a reload resumes; the Exam clock is computed from `S.run.t0`; at 0 the result shows.
- [ ] Playwright: a full Excel MCQ run answering by the reference solutions (through the UI for 3 tasks, typed
      formula and fill handle included) reaches Expert; a run that skips everything reaches Beginner; a reload in the middle
      of an Exam resumes with the clock; 1280, 390 and 360 px without sideways scroll.
- [ ] Build, run, commit.

### Task 6: The Word document model

**Files:**
- Create: `bs/site/w1_model.js`, `tests/bs_word_test.js`

**Interfaces:**
- Produces `WDM.doc(spec)`, `WDM.op(doc, name, args)` (every Word command in the spec), `WDM.text(doc)`,
  `WDM.check(doc, checks)`.

- [ ] Tests:
  - formatting a selection that spans runs splits them;
  - styles, alignment, spacing, lists, orientation, margins, columns, page break, header, footer, page numbers;
  - tables (insert r × c, style, merge);
  - pictures, shapes, find and replace;
  - the table of contents built from the headings.
- [ ] Implement, run, commit.

### Task 7: The Word emulator UI

**Files:**
- Create: `bs/site/w2_ui.js`, `bs/site/wd.css`

**Interfaces:**
- Produces `EMU` as in Task 3, for Word (`name: 'Word'`).

- [ ] Draw the window: ribbon tabs (Home, Insert, Layout, References, Review, View), the page drawn from the model
      (portrait or landscape, margins, columns, header and footer), and the status bar with the page and word counts.
- [ ] Selection: the page is editable text mapped to model offsets (click, drag, Shift+arrows, double-click selects a
      word); typing and deleting go through `WDM.op`; shortcuts Ctrl+B/I/U/Z/A/Enter.
- [ ] Commands call `WDM.op`; zone mode as in Excel; phone layout as in Excel.

### Task 8: The Word question bank

**Files:**
- Create: `bs/site/w3_bank.js`; extend `tests/bs_word_test.js` and `tests/bs_ui_test.py`

- [ ] About 90 questions following the Word 365 blueprint, with the same mix and the same bank tests as Task 4.
- [ ] Playwright: a full Word Exam run reaches Expert by the reference solutions; three tasks done through the UI.
- [ ] Build, run, commit.

### Task 9: French

**Files:**
- Create: `i18n/fr/71_bs_excel.txt`, `i18n/fr/72_bs_word.txt`; modify `tests/french_ui_test.py`

- [ ] French for every question, option, explanation and screen text. The emulator's own labels come from its EN/FR
      tables (`data-noi18n`).
- [ ] The French check visits a full run of each test and its corrections, and finds no English left.

### Task 10: Ask AI for Word and Excel

**Files:**
- Modify: `ask/ask.mjs` (courses `word` and `excel`: name and scope), `ask/kb_build.js` (notes from b1 domains and the
  banks' explanations), `build_site.py` (`ASK` entries), `tests/ask_ai_test.py` if it lists courses

- [ ] Ask AI on both pages with three examples each; the KB build lists word and excel.

### Task 11: Docs and the gate

- [ ] CLAUDE.md (site table, folder list, the keys), HANDOFF.md, the rulings report.
- [ ] Full gate green; screenshots at 1280, 390 and 360 px in Night and Day; commit. No deploy without the user's word.
