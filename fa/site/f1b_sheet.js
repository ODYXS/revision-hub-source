/* Financial Accounting: the cheat sheet, chapter by chapter (RH.learn.sheet; the PDFs of tools/sheets/make.py). Condensed from the Learn chapters (f3_views.js),
   nothing added. pts: the key points; rows: the table; look: which points become boxes in the PDF, by their place. French lines: i18n/fr/20_fa_learn.txt. */
const SHEET = {
  eq: { pts: [
    'Assets: what the company controls. Liabilities: what it owes to others. Equity: what belongs to the owners.',
    'Every transaction changes at least two items, so both sides always stay equal.',
    'Revenue increases equity, an expense decreases it.',
    'At year-end the net income (revenue − expenses) is added to equity.',
  ], look: [{ h: 'The three parts', tiles: 0 }], label: 'What each transaction changes', head: ['Transaction', 'Effect'], rows: [
    ['Partners contribute cash', 'Assets ↑ · Equity ↑'], ['The company takes a bank loan', 'Assets ↑ · Liabilities ↑'], ['It buys land for cash', 'Assets ↑ · Assets ↓'],
    ['It pays a supplier it owed', 'Assets ↓ · Liabilities ↓'], ['It earns revenue', 'Assets ↑ · Equity ↑'], ['It pays an expense', 'Assets ↓ · Equity ↓']] },
  rec: { pts: [
    'Debit: the left column; it increases expenses and assets. Credit: the right column; it increases liabilities, equity and revenue.',
    'In every entry, total debits = total credits.',
    'Cash comes in → debit Cash. Cash goes out → credit Cash.',
    'Accumulated depreciation is a contra-asset: it is deducted from PPE, so it increases on the credit side.',
    'Six steps: read, name the accounts, up or down, debit or credit, check VAT, compute and balance.',
  ], look: [{ h: 'Do not mix up', split: [0] }], label: 'Which side increases it', head: ['Account type', 'Increase'], rows: [
    ['Asset', 'Debit'], ['Expense', 'Debit'], ['Liability', 'Credit'], ['Equity (capital)', 'Credit'], ['Revenue', 'Credit'], ['Contra-asset (accum. depreciation)', 'Credit']] },
  vat: { pts: [
    'Output VAT: the VAT on sales, owed to the State, so a liability. Input VAT: the VAT on purchases, recovered from the State, so an asset.',
    'VAT never belongs to the company: it is never revenue and never an expense.',
    'Revenue and expenses are always recorded excluding VAT.',
    'Receivables and payables include VAT: they are the full amount owed.',
    'No VAT on salaries, loans, interest, loan repayments or capital contributions.',
  ], look: [{ h: 'Do not mix up', split: [0] }], label: 'VAT at 20%', head: ['To get', 'Do this'], rows: [
    ['VAT excl. → VAT incl.', '× 1.2'], ['VAT incl. → VAT excl.', '÷ 1.2'], ['The VAT on an amount excl.', '× 20%'], ['The VAT inside an amount incl.', '÷ 6'],
    ['VAT at year-end', 'Output VAT − Input VAT'], ['Above zero', 'VAT Payable'], ['Below zero', 'VAT Receivable']] },
  ltd: { pts: [
    'Interest: the cost of borrowing, so an expense. Principal: what was borrowed; repaying it reduces the Bank Loan and is not an expense.',
    'Borrowing creates a liability: a loan is never revenue.',
    'After a repayment, interest is computed on the remaining principal.',
    'Depreciation spreads the cost of an asset, excluding VAT, over its years of use.',
    'Land is not depreciated: it does not wear out.',
    'Count the months from the purchase date to the year-end.',
  ], look: [{ h: 'Do not mix up', split: [0] }], label: 'Formulas and entries', head: ['Name', 'Formula or entry'], rows: [
    ['Interest', 'principal × annual rate × months ÷ 12'], ['Yearly depreciation', '(cost − residual value) ÷ useful life'], ['Monthly depreciation', 'yearly depreciation ÷ 12'], ['Net book value', 'cost − accumulated depreciation'],
    ['Receive the loan', 'Dr Cash / Cr Bank Loan'], ['Pay interest', 'Dr Interest Expense / Cr Cash'], ['Repay an instalment of principal', 'Dr Bank Loan / Cr Cash'], ['Depreciation', 'Dr Depreciation Expense / Cr Accumulated Depreciation']] },
  adj: { pts: [
    'Prepaid expenses: paid before they are used, so an asset. Unearned revenues: received before they are earned, so a liability.',
    'Record revenue when the work is done and an expense when the service is used, not when cash moves.',
    'When the customer pays later, there is no new revenue and no new VAT.',
    'An adjusting entry moves no cash: it records only the months used or served.',
    'Goods stay in Inventory, an asset, until they are sold: their cost then becomes an expense (COGS).',
  ], look: [{ h: 'Do not mix up', split: [0] }], label: 'Entries', head: ['Situation', 'Entry'], rows: [
    ['Work done, customer pays later', 'Dr Accounts Receivable (incl. VAT) / Cr Revenue / Cr Output VAT'], ['Bill received, paid later', 'Dr Expense + Dr Input VAT / Cr Accounts Payable (incl. VAT)'],
    ['Prepaid expense, months used', 'Dr Expense / Cr Prepaid Expenses'], ['Unearned revenue, months served', 'Dr Unearned Revenues / Cr Revenue'],
    ['Goods sold', 'Dr Cost of Goods Sold / Cr Inventory'], ['Cost of goods sold', 'goods available for sale − closing inventory']] },
  fin: { pts: [
    'Income statement: the revenue and expenses of the period, down to the net income. Balance sheet: what the company has and how it is financed, at one date.',
    'Year-end order: all invoices and bills, interest, loan instalment, depreciation, prepaid and unearned items, cost of goods sold, VAT position, income tax.',
    'The net income is the link: it ends the income statement and appears in the equity of the balance sheet.',
    'Assets go from the least to the most liquid; equity and liabilities from the longest to the shortest term.',
    'Not expenses: VAT, loan principal, purchases of PPE and payments of amounts already recorded.',
    'Income tax depends on the profit, so it comes last. It is recorded in Other Liabilities.',
  ], look: [{ h: 'Do not mix up', split: [0] }], label: 'Formulas', head: ['Name', 'Formula'], rows: [
    ['Income tax', '25% × profit before tax'], ['Net income', 'profit before tax − income tax'], ['VAT position', 'Output VAT − Input VAT'], ['Final check', 'Total Assets = Total Liabilities and Equity']] },
  traps: { pts: [
    'VAT excl. read as incl., or the reverse', 'Input VAT and Output VAT mixed up', 'VAT on salaries, or on only part of the amount', 'Revenue/VAT or expense recorded again when cash is collected or paid',
    'Interest charged to the loan', 'One month of depreciation instead of two', 'Tax debt booked in Accounts Payable'] },
};
