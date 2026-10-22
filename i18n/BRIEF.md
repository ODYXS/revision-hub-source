# Translating the interface of three revision websites

## The product
Free revision websites made by a student for classmates at EDHEC Business School (BBA1, first year, international students).
Three course sites plus a hub page:
- **CCS Revision Desk** — Composition & Communication Skills (academic English writing: thesis statements, paragraphs, connectors, punctuation, essays).
- **SGC Loop Lab** — Societal and Global Challenges (systems thinking: causal loop diagrams, reinforcing/balancing loops, planetary boundaries, poverty).
- **IT-4U Ledger Lab** — Financial Accounting (journal entries, VAT, depreciation, loans, income statement, balance sheet; "IT-4U" is the name of the course case company).
- **Revision Hub** — the landing page that links the three sites.

Features you will see in the strings: flashcards, quizzes, a timed mock MCQ, drills, an essay trainer, calculators, "Full cases" (a case sheet on one side, an answer sheet on the other, scored out of 100%), an "Ask AI" chat panel, public reviews with stars, a one-time price survey, a language menu, a theme button, a share dialog.

**Only the interface is translated.** The course content (questions, flashcards, chapters, case texts, account names) stays in English, because the courses and exams are in English. So your translated buttons, labels, hints and messages will sit next to English course material.

## Your files
- Input: `i18n/src/part1.json` … `part4.json` (in the scratchpad folder below). Each is a list of `{ "id", "en", "ctx", "plural_placeholders"? }`.
  `ctx` tells you where the string appears (a file/function name, or a short description). Use it to pick the right grammatical form (button vs. heading vs. sentence).
- Output: `i18n/out/<lang>/part1.json` … `part4.json`, each a JSON object `{ "<id>": "<translation>", ... }` covering **every id** of the matching input part.
- Check: `python3 i18n/merge.py <lang>` (run from the scratchpad folder). It merges your parts and validates. Fix everything it reports and run it again until it prints `0 problems` and exits with code 0.

Scratchpad folder: `/tmp/claude-0/-home-claude/37811d7a-f02b-5489-9d57-616d38d8b1be/scratchpad`

Write the JSON files with the Write tool (or a Python script with `json.dump(..., ensure_ascii=False)`). Make sure the JSON is valid (escape `"` and `\n` correctly).

## Rules
1. **Placeholders** `{0}`, `{1}`, `{2}`… are filled in at runtime (numbers, names, scores). Keep every one exactly once, you may move them to fit your grammar. Do not add new ones.
   **Plural placeholders** (listed in `plural_placeholders`, glued to an English word, e.g. `review{1}` = "review" or "reviews") are an English plural "s": leave them out and write a form that works for any number (e.g. French `{0} avis`, German `{0} Bewertung(en)` or a neutral noun).
2. **Leading and trailing spaces must be identical** to the English (a string like `" flips, "` is a fragment glued between other elements). The validator checks this.
3. **Fragments**: some strings are pieces of one sentence split around a keyboard key, a number, a link or a bold word (the `ctx` usually says so). You cannot reorder pieces, so choose a phrasing that reads naturally in the given order. Keep the punctuation that the English fragment has at its ends.
4. **Keep in English, unchanged**: the site and course names (CCS Revision Desk, SGC Loop Lab, IT-4U Ledger Lab, Revision Hub, CCS, SGC, IT-4U, EDHEC, BBA1), VAT (the course term), PIE, Dr / Cr, and the accounting **account names**: Cash, Accounts Receivable, Property, Plant and Equipment (PPE), Accumulated Depreciation, Input VAT, Output VAT, VAT Payable, VAT Receivable, Accounts Payable, Bank Loan, Income Tax Payable, Capital, Net Income, Revenue, Advertising Expense, Rent Expense, Salary Expense, Utilities Expense, Interest Expense, Depreciation Expense, Income Tax Expense, Insurance Expense. English words quoted as course examples (e.g. "which" / "that") stay in English. But if a hint quotes the name of a button on the site (e.g. Flashcards until everything is "Got it"), use the same translation you gave that button.
   "MCQ" may be translated to the usual local term (French QCM, Spanish/Portuguese/Italian test or quiz, etc.). Generic words like debit / credit / asset / liability may be translated in hints and headings when they are plain interface words.
5. "Ask AI" (the chat button) may be translated naturally, e.g. French "Demander à l’IA", as long as it stays short.
6. **No HTML, no Markdown.** Keep symbols as they are: → ← · … × ★ ✓ % € numbers, emoji.
7. **Length**: buttons and labels are small on phones — keep translations about as short as the English. The validator rejects anything longer than 3.5× the English (min. 40 chars).
8. **Tone**: friendly, clear and short, like a good student app. Address the reader informally where the language usually does so for this audience (see the language note). Be consistent: the same English term always gets the same translation (Flashcards, Start, Submit, Next, Score, Mock MCQ, Full cases, Drills…).
9. Translate the meaning naturally, not word for word. Use correct local punctuation and typography.

When you are done, reply with: the language, `0 problems` confirmation from merge.py, and a short list (max 10) of choices you made for recurring terms (e.g. Flashcards → Fiches).
