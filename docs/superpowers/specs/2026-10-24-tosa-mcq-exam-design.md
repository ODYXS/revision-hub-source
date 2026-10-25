# Business Software: the TOSA MCQ and Exam (Word and Excel)

Status: approved by the user on 24 October 2026 ("I do want you to do the exam and MCQ part… go look at Tosa Certification
how they work"); updated with the official Tosa exam blueprints. word.html and excel.html exist with Overview; Cases stays
"on the way" (the user sends that material later).

## Why

EDHEC students take the Tosa certification (Isograd) in Word and Excel. The user wants two training pages that put them in the
exam's situation: the same kind of questions, the same tasks in the software, the same length and the same score, so the real
exam holds no surprise. The value is in being close to the real exam, not in being a full Word or Excel.

## What the user decided

- Word and Excel each get a course page (done) with four tabs: Overview, Cases, MCQ, Exam.
- **MCQ and Exam are both the full Tosa format.**
  - Each test has 35 questions: multiple-choice questions and, sometimes, a task to do yourself in an emulated Word or Excel.
  - The **Exam is timed (1 hour)**; the **MCQ is not timed**.
- **Cases:** the user will send what they want later. Out of scope here.
- **Word and Excel follow the site's language.**
  - English: English menus and English Excel functions (SUM, Home).
  - French: French menus and functions (SOMME, Accueil).
  - Typed formulas are accepted in both languages.

## What the real Tosa is (official Isograd exam blueprints, Microsoft 365 versions)

Sources: the Tosa Microsoft Excel 365 and Word 365 exam blueprints (static.tosa.org), the France Compétences records, and
training providers' descriptions of the exam day.

- **35 questions in 1 hour, adaptive.**
  - The questions are drawn from a bank of more than 250.
  - After each validated answer, the algorithm re-estimates the level and picks the next question, until it reaches the
    candidate's limit.
  - The score is computed with Item Response Theory.
  - **There is no going back to an earlier question.**
- **Score 1 to 1000**, five levels. The official English names are used; the French ones come through the dictionary.
  - Beginner (Initial) 1–350: no certification, a certificate of completion.
  - Basic (Basique) 351–550: certified.
  - Productive (Opérationnel) 551–725: certified, plus a Credly digital badge from 551.
  - Advanced (Avancé) 726–875.
  - Expert 876–1000.
- **Question types.**
  - Mostly direct manipulation in an environment that reproduces the software: apply a formula, change a format, manage a
    table or a chart.
  - Business scenarios.
  - Visual interactions: click on a zone, drag and drop, pick an option, link items.
  - A few multiple-choice questions.
- **Domains of Excel 365.**
  1. Environment and Methods: editing tools, navigating the interface, organizing workbooks, sheets and tables, display modes.
  2. Functions: calculation functions in formulas, database functions, managing formulas.
  3. Formatting: number formats, formatting data, conditional formatting.
  4. Data Manipulation: data tools, charts, pivot tables.
- **Domains of Word 365.**
  1. Environments and Methods: main functions, display modes, themes and the environment.
  2. Page Layout and Formatting: characters, paragraphs, styles, page layout.
  3. Editing Tools: automation tools, data entry tools, selecting and moving, references.
  4. Graphic Objects and Tables: graphic objects, tables, inserting and formatting objects.
- The blueprints list, for each sub-domain, what a candidate does at each of the five levels. **The question bank follows those
  lists.** Expert skills that cannot be emulated (VBA, scripts, external data, real-time co-authoring) are asked as MCQs.

## Goals

1. A student can take a full 35-question Word or Excel test, timed or not, and get a score out of 1000, a level and a result
   per domain that would roughly match the real Tosa.
2. Most questions are done in a Word or an Excel that runs in the page and feels like the real software: the ribbon, the
   formula bar, selecting, typing, the fill handle.
3. After the test, every question can be reviewed: the student's answer, the right answer and a short explanation. A task
   shows the steps.
4. English and French (interface, questions, explanations and the emulated software itself), Night and Day, computer and phone.

## Non-goals

- Not a complete Word or Excel: only what the questions use.
- No opening or saving real .docx / .xlsx files, no macros, no VBA, no printing.
- No server: progress stays in the browser (`bs-word-v1`, `bs-excel-v1`).
- Cases (later).
- Drag-and-drop and "link the items" questions: not in this version (click on zone and pick an option cover the visual
  interactions).
- No claim to be an official Tosa test: the footnote says it is independent practice.

## Anti-goals (would make it a failure even if it works)

- A task that fails a right answer because it was done another way. Examples: `=B2+B3+B4` instead of `=SUM(B2:B4)` when the
  question asks only for the total; bold set with Ctrl+B instead of the button. **Tasks check the result, never the click
  path**, unless the question names the tool ("with a function").
- French Excel rejecting `;` or the decimal comma, or English function names (and the reverse).
- An emulator that lags, loses what was typed, or breaks the page on a phone.
- A score that jumps around for the same performance, or that never reaches Expert or never drops to Beginner.
- Pictures of Microsoft's real interface, icons or logos. Everything is drawn for the site, with words where Office has icons.

## How it works

### One engine, two modes

- **MCQ** and **Exam** run the same test engine. The Exam adds a 60-minute countdown; at 0 the test ends, and the questions
  not reached count as wrong. The MCQ has no clock.
- Each question has one **Validate** button. Once validated, an answer is final: there is no going back.
  - **Skip** validates without an answer, which counts as wrong (builder's call).
- **Corrections come at the end in both modes**, as in the real test (builder's call).
- A test in progress survives a reload. The Exam's clock keeps running from its start time.

### Question types

- **`mcq`**: a question and 4 options, one right. Some show a drawn picture (a sheet, a ribbon group).
- **`zone`**: "Click the command that…". The emulated software is shown and the student may switch tabs; the first command
  clicked is the answer. This is the Tosa "click on a zone".
- **`task`**: an instruction above the emulated software, opened in a prepared state; Validate checks the final state.
- A test of 35 questions has about 20 tasks, 7 zone questions and 8 MCQs, close to the real mix.

### Adaptive choice and score (builder's call, tuned with simulated runs)

- Every question has a difficulty on the 1–1000 scale, from its blueprint level: Beginner ≈ 200, Basic ≈ 450,
  Productive ≈ 640, Advanced ≈ 800, Expert ≈ 940. Each question can sit ±40 around its level.
- The estimate starts at 450 and moves like an Elo rating after each answer:
  - estimate += K × (result − expected);
  - expected = 1 / (1 + 10^((difficulty − estimate) / 200));
  - K goes from 140 down to 30 over the 35 questions.
- The four domains take turns. The next question is the unused one in that domain closest in difficulty to the estimate;
  the type is chosen to keep the overall mix.
- The final score is the estimate, kept between 1 and 1000; the level follows the five ranges.
- The result per domain is the share of right answers in that domain, weighted by difficulty.
- Checks:
  - all right gives Expert, all wrong gives Beginner;
  - the same answers always give the same score (questions are chosen at random among equals, but the score depends only
    on the answers and their difficulties).

### Question bank

- About **90 questions per software**: 4 domains × 5 levels × 4 to 5 each. Each question has:
  - id, domain, level, type;
  - the question;
  - for an MCQ: options and the right one;
  - for a zone question: the command id;
  - for a task: the starting state and declarative checks;
  - a short explanation.
- **Task checks are data, not code.**
  - Excel: a cell's value; a cell holds a formula, optionally using a given function; bold, italic, fill, number format,
    alignment, merge; a range sorted by a column; a filter on a column; frozen panes; the sheet's name; a chart's type and
    data; conditional formatting on a range with a rule; a table.
  - Word: a paragraph's style, alignment and spacing; text in bold, italic, underline or colour; a list; the page
    orientation, margins and columns; a page break; header and footer text; page numbers; a table's size and style; a
    picture or a shape; find and replace done; the text contains or no longer contains a phrase.
- Written in English from the blueprints and Microsoft 365's real behaviour. The French comes through the site's dictionary
  (`i18n/fr/`), as for Accounting.

### The Excel emulator

- A sheet of 10 to 15 columns × 20 to 30 rows, the name box, the formula bar, sheet tabs (rename, add).
- The ribbon, kept to what the questions use:
  - **Home:** clipboard; font (bold, italic, underline, font colour, fill); alignment (left, centre, right, wrap, merge and
    centre); number formats (General, Number, Currency, Percentage, Date, more / fewer decimals); conditional formatting
    (greater than, less than, between, equal to, top 10, data bars); format as table; cell styles; sort and filter; AutoSum.
  - **Insert:** table, PivotTable (zone and MCQ only), column / bar / line / pie chart.
  - **Formulas:** insert function, AutoSum, name manager (zone only).
  - **Data:** sort A→Z / Z→A, custom sort, filter, remove duplicates.
  - **View:** freeze panes (top row, first column, at the selection), gridlines, zoom.
- Selecting with the mouse, Shift+arrows and touch; typing in a cell or in the formula bar; Enter, Tab, Esc; F4 to switch
  references; the fill handle and Ctrl+D; copy and paste; Ctrl+Z.
- **Formulas.**
  - Operators: `+ − * / ^ &` and the comparisons.
  - References: `A1`, `$A$1`, ranges.
  - Functions: SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, COUNTIF, SUMIF, IF, AND, OR, NOT, ROUND, INT, VLOOKUP, INDEX, MATCH,
    IFERROR, CONCAT, LEFT, RIGHT, MID, LEN, UPPER, LOWER, ABS, TODAY, DATE, YEAR, MONTH, DAY.
  - French names: SOMME, MOYENNE, MIN, MAX, NB, NBVAL, NB.SI, SOMME.SI, SI, ET, OU, NON, ARRONDI, ENT, RECHERCHEV, INDEX,
    EQUIV, SIERREUR, CONCAT, GAUCHE, DROITE, STXT, NBCAR, MAJUSCULE, MINUSCULE, ABS, AUJOURDHUI, DATE, ANNEE, MOIS, JOUR.
  - Errors as in Excel: #DIV/0!, #N/A, #NAME?, #REF!, #VALUE!.
  - Formulas are stored in one internal form and shown in the site's language.
  - In French, `;` separates the arguments and the comma is the decimal mark; `;` is accepted in English too.

### The Word emulator

- One document in a Word-like window: the ribbon, the page, and the status bar with the page and word counts.
- The document is a model (paragraphs, runs, styles, lists, tables, objects, sections, header and footer) drawn on the page.
  The checks read the model.
- The ribbon:
  - **Home:** clipboard, font, size, bold / italic / underline, font colour, highlight, the format painter, alignment, line
    spacing, bullets and numbering, indent, the styles gallery (Normal, Title, Heading 1–3), find and replace.
  - **Insert:** cover page and page break, table (grid picker), pictures (a ready-made drawing), shapes, header, footer,
    page number.
  - **Layout:** margins, orientation, size, columns, breaks.
  - **References:** table of contents, footnote (zone and MCQ, plus a table-of-contents task).
  - **Review:** word count, track changes (zone and MCQ).
  - **View:** read mode, print layout, web layout, zoom.
- Selecting with the mouse, the keyboard and touch; typing; Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z, Ctrl+A, Ctrl+Enter.

### Screens

- **Start (MCQ or Exam):**
  - the format: 35 questions, the clock or none, no going back;
  - on a phone, a note that the real test is taken on a computer;
  - the last and best score;
  - Start, or Resume when a test is in progress.
- **Question:**
  - n / 35, the domain and, in the Exam, the time left;
  - the question with its options, the zone, or the task over the emulated software (with Reset);
  - Validate and Skip.
- **Result:**
  - the score on the 1–1000 scale with the five levels marked, the level, and whether it would be certified;
  - the result per domain and the time used;
  - then the 35 questions to review.
- **Overview:** best exam and best MCQ show the real scores. The level names and the domains use the official blueprint names.

### Phones

- The emulators work on a phone: the grid and the page scroll, the ribbon tabs scroll, and the groups wrap.
- The start screen notes that the real test is taken on a computer (builder's call).

### Ask AI

Ask AI comes to Word and Excel with this work.
- Its notes are the blueprint domains and the explanations of the questions.
- This means a `word` and an `excel` course in `ask/ask.mjs` and `ask/kb_build.js`, and an entry in `ASK` in
  `build_site.py`.

## Constraints

- Same stack as the other courses: plain HTML / CSS / JS built by `build_site.py`, no framework, no external library.
- Each page loads only its own software: word.html gets the engine and the Word emulator; excel.html gets the engine and
  the Excel emulator.
- Same base: the liquid-glass shell, Night / Day, English / French, the shared tests.
- `bs-word-v1` and `bs-excel-v1` must never be renamed once released.
- Tests:
  - the formula engine (both languages, the errors, the references);
  - every task's checks (a right answer done two ways passes, a wrong one fails; the starting state fails);
  - the adaptive score;
  - full runs of both modes at 1280, 390 and 360 px;
  - the French leftover check.
- Build, then run all tests before saying it is done; no deploy without the user's word.

## Left to the builder

- The exact layout of the ribbon groups; commands not used by any question are drawn inactive.
- The wording of the questions and explanations, within the blueprints.
- The tuning of the score after simulated runs.

## Update, 25 October 2026: the Excel tasks open in Univer (the user's request)

- **Univer** (open-source spreadsheet, Apache-2.0, npm 1.0.4) replaces the built-in Excel for the tasks: its grid ribbon,
  the exercise's table pre-loaded. When the student validates, the page reads the workbook through Univer's API (a cell's
  value and formula with `getRange(row, column).getValue()` / `getFormula()`, the rest from its snapshot) and turns it into
  the x1 workbook, so every task keeps its checks.
- French: Univer knows English function names only. After each edit, a French formula is rewritten in English
  (=SOMME(C2:C7) → =SUM(C2:C7), ; → ,, decimal comma), so typing in French still works. Univer's menus are in French.
- Univer's free version has no charts, printing, cell styles or remove duplicates: the 7 tasks that needed them became
  "find the command" or multiple-choice questions (the user's choice). The bank: 42 tasks, 20 "find the command", 31 MCQs.
- "Find the command" keeps the copy of Excel's ribbon (the user's choice): it teaches where commands are in the real Excel.
- Word keeps the built-in emulator (the user's choice).
- Every task, find-the-command question, start page and the Overview say that the software is emulated: not Microsoft's,
  not every function, but everything the question needs (the user's request).
- The bundle is 13 MB (about 3 MB compressed), loaded only when a task shows.

## Update, 25 October 2026: Word

- Word keeps the built-in emulator (the user's choice): w1_model.js (the document model and the checks), w2_ui.js (the
  window: Home, Insert, Design, Layout, References, Mailings, Review, View, and the table tabs when there is a table),
  wd.css. The page is editable: every key goes through the model (typing, Enter, Backspace, pasting, Ctrl+Enter; phone
  keyboards are synced when they finish a word), so the checks read exactly what the student did.
- The bank (w3_bank.js): 90 questions from the TOSA Word 365 blueprint, 35 tasks, 27 "find the command", 28 MCQs; every
  task unsolved at the start and solved by its reference solution (tests/bs_wbank_test.js).
