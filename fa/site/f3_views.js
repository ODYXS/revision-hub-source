
/* ================= money helpers & case computations ================= */
const fmt = x => (Math.round((x + Number.EPSILON) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = x => '€' + fmt(x);
const paren = x => x < 0 ? '(' + fmt(-x) + ')' : fmt(x);
const near = (a, b) => Math.abs(a - b) < 0.011;
function jtable(lines, mark) {
  let td = 0, tc = 0;
  const tb = h('tbody');
  lines.forEach(([a, d, c]) => { td += d; tc += c; tb.append(h('tr', { class: (c && !d ? 'crline' : '') + (mark ? ' ' + mark([a, d, c]) : '') }, h('td', { class: 'acct', text: a }), h('td', { class: 'n d', text: d ? fmt(d) : '' }), h('td', { class: 'n c', text: c ? fmt(c) : '' }))); });
  tb.append(h('tr', { class: 'tot' }, h('td', { text: 'Total' }), h('td', { class: 'n d', text: fmt(td) }), h('td', { class: 'n c', text: fmt(tc) })));
  return h('div', { class: 'tw' }, h('table', { class: 'jt' }, h('thead', null, h('tr', null, h('th', { text: 'Account' }), h('th', { class: 'n', text: 'Debit (€)' }), h('th', { class: 'n', text: 'Credit (€)' }))), tb));
}
/* ---- plain-language helpers ---- */
const FR = { 'Cash': 'Trésorerie (banque)', 'Accounts Receivable': 'Créances clients', 'Property, Plant and Equipment': 'Immobilisations corporelles', 'Accumulated Depreciation': 'Amortissements cumulés',
  'Input VAT': 'TVA déductible', 'VAT Receivable': 'Crédit de TVA', 'Output VAT': 'TVA collectée', 'VAT Payable': 'TVA à décaisser', 'Accounts Payable': 'Dettes fournisseurs', 'Bank Loan': 'Emprunt bancaire',
  'Other Liabilities': 'Autres dettes (dont IS à payer)', 'Inventory': 'Stocks', 'Prepaid Expenses': 'Charges constatées d\'avance', 'Unearned Revenues': 'Produits constatés d\'avance', 'Cost of Goods Sold': 'Coût d\'achat des marchandises vendues', 'Capital': 'Capital social', 'Revenue': 'Chiffre d\'affaires', 'Advertising Expense': 'Publicité', 'Rent Expense': 'Loyers', 'Salary Expense': 'Salaires',
  'Utilities Expense': 'Énergie (chauffage, électricité)', 'Interest Expense': 'Charges d\'intérêts', 'Depreciation Expense': 'Dotation aux amortissements', 'Income Tax Expense': 'Impôt sur les sociétés' };
const CALC = { 1: '60,000 (cash) + 60,000 (land) = 120,000 of capital', 2: 'Nothing to compute: the full 50,000 is borrowed and received.', 3: 'No VAT on this land purchase: 45,000.',
  4: 'VAT = 8,000 × 20% = 1,600 → cash received = 8,000 + 1,600 = 9,600', 5: 'Excl. VAT = 2,400 ÷ 1.2 = 2,000 → VAT = 2,400 − 2,000 = 400', 6: 'VAT = 6,000 × 20% = 1,200 → cash = 7,200',
  7: 'VAT = 9,000 × 20% = 1,800 → amount owed by the customer = 10,800', 8: 'Excl. VAT = 3,600 ÷ 1.2 = 3,000 → VAT = 600', 9: 'VAT = 12,000 × 20% = 2,400 → owed = 14,400 = 4 instalments of 3,600',
  10: 'VAT = 35,000 × 20% = 7,000 → total 42,000 → still owed = 42,000 − 30,000 = 12,000', 11: 'The receivable from T7: 10,800 (VAT already included)', 12: 'The payable from T8: 3,600',
  13: 'Rent = 4 months × 2,500 = 10,000 → VAT 2,000 → paid 12,000', 14: 'No VAT on salaries: 2,000', 15: 'Excl. VAT = 800 ÷ 1.2 = 666.67 → VAT = 800 − 666.67 = 133.33',
  16: 'Interest = 50,000 × 6% × 4/12 = 1,000', 17: 'Principal = 50,000 ÷ 5 instalments = 10,000', 18: 'Instalment = 14,400 ÷ 4 = 3,600',
  19: '12,000 ÷ 3 years = 4,000 per year = 333.33 per month → × 2 months = 666.67',
  20: 'Output VAT: 1,600 + 1,200 + 1,800 + 7,000 = 11,600 · Input VAT: 400 + 600 + 2,400 + 2,000 + 133.33 = 5,533.33 · VAT to pay = 11,600 − 5,533.33 = 6,066.67',
  21: 'Profit before tax = 58,000 − 19,333.33 = 38,666.67 → tax = 25% × 38,666.67 = 9,666.67' };
function moveOf(a, d) { const t = ACCT[a]; return NORMAL[t] === 'Debit' ? !!d : !d; }
function reasonTable(lines) {
  return h('div', { class: 'tw' }, h('table', { class: 'jt reason' },
    h('thead', null, h('tr', null, h('th', { text: 'Account' }), h('th', { text: 'Type' }), h('th', { text: 'It…' }), h('th', { text: 'So we write' }))),
    h('tbody', null, lines.map(([a, d, c]) => { const up = moveOf(a, d);
      return h('tr', null, h('td', null, h('div', { text: a }), h('div', { class: 'fr', text: FR[a] || '' })), h('td', { text: TYPE_LABEL[ACCT[a]] }),
        h('td', { class: up ? 'up' : 'down', text: up ? '↑ increases' : '↓ decreases' }),
        h('td', { class: d ? 'dr' : 'cr' }, h('b', { text: d ? 'Debit ' : 'Credit ' }), h('span', { class: 'num', text: fmt(d || c) }))); }))));
}
function stepBlock(title, body) { return h('div', { class: 'stepblk' }, h('h4', { text: title }), body); }
const lkey = ([a, d, c]) => a + (d ? '|D|' : '|C|') + r2(d || c);
function solutionBlocks(t) {
  return [stepBlock('1 · Which accounts move, and in which direction?', reasonTable(t.lines)),
    stepBlock('2 · The calculation', h('div', { class: 'calc', text: CALC[t.n] || '' })),
    stepBlock('3 · The journal entry', jtable(t.lines)),
    h('div', { class: 'explain' }, h('b', { text: 'In plain words: ' }), t.explain),
    t.ok ? h('div', { class: 'row' }, h('span', { class: 'pill ok', text: 'Proposed solution: correct' })) : h('div', { class: 'trap' }, h('span', { class: 'pill err', text: 'Proposed solution: error' }), ' ', t.trap)];
}
const BAL = (() => { const b = {}; TXNS.forEach(t => t.lines.forEach(([a, d, c]) => b[a] = (b[a] || 0) + d - c)); return b; })();
const REV = -BAL['Revenue'];
const EXPS = Object.keys(ACCT).filter(a => ACCT[a] === 'expense' && a !== 'Income Tax Expense' && BAL[a]);
const TOTEXP = EXPS.reduce((s, a) => s + BAL[a], 0), PBT = REV - TOTEXP, TAX = BAL['Income Tax Expense'], NI = PBT - TAX;
const ASSETS = [['Property, Plant and Equipment', BAL['Property, Plant and Equipment']], ['Less: Accumulated Depreciation', BAL['Accumulated Depreciation']], ['Accounts Receivable', BAL['Accounts Receivable']], ['Cash', BAL['Cash']]];
const LIABEQ = [['Capital', -BAL['Capital']], ['Net Income', NI], ['Bank Loan', -BAL['Bank Loan']], ['Accounts Payable', -BAL['Accounts Payable']], ['Other Liabilities', -BAL['Other Liabilities']], ['VAT Payable', -BAL['VAT Payable']]];
const TOTA = ASSETS.reduce((s, x) => s + x[1], 0), EQUITY = -BAL['Capital'] + NI, LIAB = TOTA - EQUITY;
const entryText = lines => lines.map(([a, d, c]) => (d ? 'Dr ' : 'Cr ') + a + ' €' + fmt(d || c)).join(' / ');

/* ================= OVERVIEW ================= */
VIEWS.home = function () {
  const known = FC.filter(f => (S.fc[f.id] ?? -1) >= 2).length;
  const cases = FCASES.filter(C => S.fx && S.fx[C.id] && S.fx[C.id].best != null).length;
  let confirmBox = null;
  const resetBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('span', { class: 'confirm' }, 'Erase your progress on this device?',
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = { fc: {}, drills: {}, mcqBestPct: null, spotBest10: null, trained: 0, streak: 0, bestStreak: 0, caseShown: {}, theme: S.theme }; save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  const stat = (v, l) => h('span', null, h('b', { text: v }), ' ' + l);
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', null, 'Every ', h('em', { text: 'debit' }), ' has a ', h('b', { text: 'credit' }), '.'),
      h('p', { text: 'Learn the rules chapter by chapter, then practise on thirteen full cases and on the exam-format MCQ. Every exercise is scored, and your progress stays in this browser.' }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => go('full') }, 'Start a full case'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('learn') }, 'Learn the rules'))),
    h('div', { class: 'progress' },
      stat(`${cases} / ${FCASES.length}`, 'full cases completed'),
      stat(S.mcqBestPct != null ? `${S.mcqBestPct}%` : '—', 'best MCQ'),
      stat(`${known} / ${FC.length}`, 'flashcards known'),
      resetBtn));
};

function tile(l, v) { return h('div', { class: 'tile' }, h('span', { class: 'label', text: l }), h('span', { class: 'v', text: v })); }

/* ================= LEARN (chapters you open one at a time) ================= */
const TX = n => TXNS.find(t => t.n === n);
const CHAPTERS = [
{ id: 'eq', title: 'The accounting equation', key: 'Assets = Liabilities + Equity, after every single transaction.', body: [
  ['p', 'The balance sheet is a photo of the company at one date. On one side, what the company controls: its assets. On the other side, where the money for those assets came from: what it owes to others (liabilities) and what belongs to its owners (equity).'],
  ['table', ['Part', 'What it is', 'Examples'], [['Assets', 'What the company controls and will use', 'Cash, receivables, land, equipment, recoverable VAT'], ['Liabilities', 'What it owes to others', 'Bank loan, suppliers, VAT due, income tax due'], ['Equity', 'What belongs to the owners', 'Capital contributed + net income of the year']]],
  ['p', 'Every transaction changes at least two items, so both sides always stay equal. You can check your entries with this table:'],
  ['table', ['Transaction', 'Assets', 'Liabilities', 'Equity'], [['Partners contribute cash', '↑', '', '↑'], ['The company takes a bank loan', '↑', '↑', ''], ['It buys land for cash', '↑ and ↓', '', ''], ['It pays a supplier it owed', '↓', '↓', ''], ['It earns revenue', '↑', '', '↑'], ['It pays an expense', '↓', '', '↓']]],
  ['tip', 'Revenue and expenses are parts of equity: revenue increases it, expenses decrease it. At year-end their difference, the net income, is added to equity.'],
  ['example', 'IT-4U at 31 December 2026', 'Assets 215,533.33 = liabilities 66,533.33 + equity 149,000 (capital 120,000 + net income 29,000).']] },
{ id: 'dc', title: 'Debit and credit', key: 'DEA–LER: debits increase Expenses and Assets; credits increase Liabilities, Equity and Revenue.', body: [
  ['p', 'Every account has two columns: debit on the left, credit on the right. The words have no "good" or "bad" meaning: they only say on which side the amount goes. Whether a debit means "up" or "down" depends on the type of account.'],
  ['dc'],
  ['p', 'Why is an expense a debit? Because an expense reduces equity, and equity decreases on the debit side. Why is revenue a credit? Because it increases equity, which increases on the credit side.'],
  ['list', ['In every entry, total debits = total credits.', 'Cash comes in → debit Cash. Cash goes out → credit Cash.', 'Accumulated depreciation is a contra-asset: it is deducted from PPE, so it increases on the credit side.', 'A balance on the "wrong" side is a sign of an error (for example, a credit balance on Cash).']],
  ['mistakes', ['Thinking that "credit" means money received: receiving money is a debit to Cash.', 'Debiting revenue when a customer pays: revenue is always credited.', 'Forgetting that the two sides of an entry must balance.']]] },
{ id: 'je', title: 'Writing a journal entry, step by step', key: 'Read → name the accounts → up or down → debit or credit → check VAT → compute → balance.', body: [
  ['steps', [['Read', 'What happened? What came in, what went out, and with whom: a customer, a supplier, a lender, an owner or the State?'], ['Name the accounts', 'Choose each account and its type: asset, liability, equity, revenue or expense.'], ['Up or down', 'Does each account increase or decrease?'], ['Debit or credit', 'Apply DEA–LER to turn "up/down" into "debit/credit".'], ['Check VAT', 'Is the amount VAT excl. or incl.? Does VAT apply at all?'], ['Compute and balance', 'Work out each amount, then check that total debits = total credits.']]],
  ['example', 'IT-4U transaction 4', 'IT-4U does €8,000 of IT work (VAT excluded) and the customer pays at once.'],
  ['reason', 4],
  ['calc', CALC[4]],
  ['entry', 4],
  ['tip', 'Final check: the equation still holds. Assets +9,600 (cash) = liabilities +1,600 (VAT owed to the State) + equity +8,000 (revenue).']] },
{ id: 'vat', title: 'VAT at 20%', key: 'Excl. → incl.: × 1.2 · Incl. → excl.: ÷ 1.2 · VAT inside an incl. amount: ÷ 6.', body: [
  ['p', 'The company collects VAT on its sales on behalf of the State (Output VAT, a liability) and recovers the VAT it pays on its purchases (Input VAT, an asset). VAT never belongs to the company: it is never revenue and never an expense.'],
  ['table', ['You have…', 'You want…', 'Do this'], [['Amount VAT excl.', 'Amount VAT incl.', '× 1.2'], ['Amount VAT incl.', 'Amount VAT excl.', '÷ 1.2'], ['Amount VAT excl.', 'The VAT', '× 20%'], ['Amount VAT incl.', 'The VAT inside it', '÷ 6']]],
  ['example', 'A sale, VAT excluded (T4)', 'Services €8,000 excl. VAT, paid at once: the customer pays 9,600.'],
  ['entry', 4],
  ['example', 'A purchase, VAT included (T5)', 'Online marketing €2,400 incl. VAT, paid at once: 2,400 ÷ 1.2 = 2,000 expense, 2,400 ÷ 6 = 400 recoverable VAT.'],
  ['entry', 5],
  ['example', 'Year-end VAT position (T20)', 'Output VAT 11,600 − Input VAT 5,533.33 = 6,066.67 owed to the State. Both VAT accounts are closed; only VAT Payable remains on the balance sheet.'],
  ['entry', 20],
  ['list', ['Revenue and expenses are always recorded excluding VAT.', 'Receivables and payables include VAT: they are the full amount owed.', 'No VAT on salaries, loans, interest, loan repayments or capital contributions.', 'If Input VAT is bigger than Output VAT, the difference is a VAT receivable (the State owes the company).']],
  ['mistakes', ['Reading a VAT-incl. amount as VAT excl. (adding 20% again), or the reverse.', 'Swapping Input VAT and Output VAT.', 'Adding VAT to salaries.', 'Computing VAT on only part of the amount (one month of rent instead of all of them).']]] },
{ id: 'accr', title: 'Accrual basis: when to record', key: 'Record revenue when the work is done and expenses when they are incurred, not when cash moves.', body: [
  ['p', 'The date of the payment does not decide when something is recorded. Revenue belongs to the period in which the work is done; an expense belongs to the period in which the service is received or used. The cash can come later: it is then a receivable (the customer owes the company) or a payable (the company owes its supplier).'],
  ['table', ['Situation', 'What you record'], [['Work done, customer pays later', 'Dr Accounts Receivable (incl. VAT) / Cr Revenue / Cr Output VAT'], ['Later, the customer pays', 'Dr Cash / Cr Accounts Receivable: no new revenue, no new VAT'], ['Bill received, paid later', 'Dr Expense + Dr Input VAT / Cr Accounts Payable (incl. VAT)'], ['Later, the supplier is paid', 'Dr Accounts Payable / Cr Cash: no new expense']]],
  ['tip', 'The IT-4U case simplifies the rent: it is recorded only when it is paid on 31 December.'],
  ['mistakes', ['Recording revenue (and VAT) again when the customer pays.', 'Recording the expense again when the supplier is paid.', 'Waiting for the payment to record revenue or an expense.']]] },
{ id: 'ppe', title: 'Fixed assets and depreciation', key: 'Annual depreciation = (cost − residual value) ÷ useful life. Monthly = annual ÷ 12.', body: [
  ['p', 'Land, buildings and equipment that the company uses for several years are assets (Property, Plant and Equipment). They are recorded at cost, excluding recoverable VAT. Depreciation spreads that cost over the years of use: each year, part of the cost becomes an expense.'],
  ['example', 'IT-4U transaction 19', 'Equipment bought for 12,000 (excl. VAT) on 1 November, useful life 3 years, no residual value: 12,000 ÷ 3 = 4,000 per year = 333.33 per month. November and December = 2 months = 666.67.'],
  ['entry', 19],
  ['table', ['On the balance sheet', '€'], [['Property, Plant and Equipment (cost)', '117,000.00'], ['Less: accumulated depreciation', '(666.67)'], ['Net book value', '116,333.33']]],
  ['list', ['Land is not depreciated: it does not wear out.', 'Accumulated depreciation is a contra-asset: it grows on the credit side and is deducted from PPE.', 'Net book value = cost − accumulated depreciation.', 'Count the months from the purchase date to the year-end.']],
  ['mistakes', ['One month of depreciation instead of the number of months used.', 'Depreciating land.', 'Including the VAT in the cost of the asset.', 'Crediting PPE directly instead of Accumulated Depreciation.']]] },
{ id: 'loan', title: 'Loans: principal and interest', key: 'Interest = principal × annual rate × months ÷ 12 → an expense. Repaying principal → reduces the debt.', body: [
  ['p', 'Borrowing brings cash in and creates a liability: a loan is never revenue. Afterwards there are two different flows. Interest is the cost of borrowing: it is an expense. Repaying the principal only gives back what was borrowed: it reduces the Bank Loan and is not an expense.'],
  ['table', ['Event', 'Entry'], [['Receive the loan', 'Dr Cash / Cr Bank Loan'], ['Pay interest', 'Dr Interest Expense / Cr Cash'], ['Repay an instalment of principal', 'Dr Bank Loan / Cr Cash']]],
  ['example', 'IT-4U transactions 16 and 17', 'Loan 50,000 at 6% per year since 1 September: 50,000 × 6% × 4/12 = 1,000 of interest. First of 5 equal annual instalments: 50,000 ÷ 5 = 10,000, so 40,000 remains.'],
  ['entry', 16],
  ['entry', 17],
  ['list', ['After a repayment, interest is computed on the remaining principal.', 'A stricter balance sheet splits the loan: the part due within 12 months (10,000) is current, the rest (30,000) non-current.']],
  ['mistakes', ['Debiting interest to the Bank Loan account.', 'Treating the principal repayment as an expense.', 'Forgetting to prorate the annual rate (× months ÷ 12).']]] },
{ id: 'tax', title: 'Profit and income tax', key: 'Profit before tax = revenue − expenses · tax = 25% × profit before tax · net income = profit − tax.', body: [
  ['table', ['IT-4U income statement', '€'], [['Revenue', '58,000.00'], ['Expenses', '(19,333.33)'], ['Profit before tax', '38,666.67'], ['Income tax (25%)', '(9,666.67)'], ['Net income', '29,000.00']]],
  ['entry', 21],
  ['p', 'Income tax is computed last, once every other expense of the year is recorded, because it depends on the profit. It is usually paid the following year, so it is a liability. In this course it is recorded in the account Other Liabilities, not in a separate Income Tax Payable account.'],
  ['list', ['Not expenses: VAT, loan principal repayments, purchases of PPE (only their depreciation is), and payments of amounts already recorded.', 'Net income = 75% of profit before tax when the rate is 25%.']],
  ['mistakes', ['Booking the tax debt in Accounts Payable (that account is for suppliers): in this course it goes to Other Liabilities.', 'Giving profit before tax as the net income.']]] },
{ id: 'fs', title: 'The financial statements', key: 'Income statement = performance over the period. Balance sheet = position at one date.', body: [
  ['p', 'The income statement adds up the revenue and expenses of the period and gives the net income. The balance sheet lists, at the closing date, what the company has and how it is financed. The net income is the link between the two: it appears at the bottom of the income statement and in the equity of the balance sheet.'],
  ['table', ['IT-4U balance sheet at 31 December 2026 (Session 5 solution)', '€'], [['Assets (from least to most liquid)', ''], ['Property, Plant and Equipment', '117,000.00'], ['Less: Accumulated Depreciation', '(666.67)'], ['Accounts Receivable', '12,000.00'], ['Cash', '87,200.00'], ['Liabilities and Equity (from longest to shortest term)', ''], ['Capital', '120,000.00'], ['Net Income', '29,000.00'], ['Bank Loan', '40,000.00'], ['Accounts Payable', '10,800.00'], ['Other Liabilities', '9,666.67'], ['VAT Payable', '6,066.67'], ['Total Assets = Total Liabilities and Equity', '215,533.33']]],
  ['list', ['Assets are listed from the least to the most liquid: PPE first, cash last. Inventory, if there is some, and prepaid expenses sit between the fixed assets and the receivables.', 'Liabilities and equity go from the longest to the shortest term: equity, then the bank loan, then short-term debts (unearned revenues, if any, go with them).', 'Input and Output VAT are closed at year-end: only the net VAT Payable (or Receivable) appears.', 'Total assets must equal total liabilities and equity.']],
  ['tip', 'Note on VAT (Session 5): in this case the VAT position is calculated and recorded only at the end of the financial year, to simplify the exercise and reduce the number of journal entries. In practice, VAT is generally declared and settled monthly: at the end of each month, the company offsets Output VAT against Input VAT. The result is VAT Payable (if Output VAT exceeds Input VAT) or VAT Receivable (if Input VAT exceeds Output VAT).'],
  ['tip', 'Note on income tax (Session 5): corporate income tax is calculated on the taxable profit and recognised as an expense in the income statement. If it is still unpaid at year-end, the amount is also a liability on the balance sheet. In this course, the account Other Liabilities records the income tax payable, rather than a separate account named Income Tax Payable. This simplified classification does not affect net income or total liabilities.'],
  ['mistakes', ['Listing the balance sheet in the wrong order (the most liquid asset first).', 'Putting the income tax debt in Accounts Payable or in a separate account: here it is Other Liabilities.']]] },
{ id: 'prepaid', title: 'Prepaid expenses', key: 'Cash paid before the expense is used is first an asset (Prepaid Expenses), then an expense as the months go by.', body: [
  ['p', 'Prepaid expenses are advance cash payments that will ultimately become expenses. The cash leaves before the expense is recognised, so the payment is not an expense yet: it is an asset, because the company has paid for something it has not used yet.'],
  ['table', ['Cash is paid or received…', 'Expense side', 'Revenue side'], [['before the expense or revenue is recognised', 'Prepaid Expenses', 'Unearned Revenues'], ['after the expense or revenue is recognised', 'Accrued Expenses (not covered here)', 'Accrued Revenues (not covered here)']]],
  ['table', ['When', 'Entry'], [['The payment is made in advance', 'Dr Prepaid Expenses (+ Dr Input VAT if there is VAT) / Cr Cash'], ['At year-end (adjusting entry), for the months used', 'Dr the expense (Rent, Insurance, Advertising) / Cr Prepaid Expenses']]],
  ['example', 'Rent paid six months in advance', 'On 1 September, a shop pays six months of rent in advance: 6 × 1,000 = 6,000 (VAT excl.), so 7,200 with VAT.'],
  ['jt', [['Prepaid Expenses', 6000, 0], ['Input VAT', 1200, 0], ['Cash', 0, 7200]]],
  ['table', ['Month-by-month', 'Rent used', 'Still prepaid'], [['September', '1,000', '5,000'], ['October', '1,000', '4,000'], ['November', '1,000', '3,000'], ['December', '1,000', '2,000']]],
  ['p', 'On 31 December, four months have been used: 6,000 ÷ 6 × 4 = 4,000.'],
  ['jt', [['Rent Expense', 4000, 0], ['Prepaid Expenses', 0, 4000]]],
  ['p', 'No cash moves in the adjusting entry. 2,000 stays on the balance sheet as a current asset, Prepaid Expenses (two months of rent that belong to next year).'],
  ['tip', 'The slides define prepaid expenses but do not say how VAT is handled. In the exercises of this site, the VAT on a prepayment is recorded when the cash moves (Input VAT), like any invoice, and the adjusting entry has no VAT. Insurance carries no VAT.'],
  ['mistakes', ['Recording the whole payment as an expense at once.', 'Forgetting the adjusting entry: expenses are too low and assets too high.', 'Crediting Cash again in the adjusting entry: nothing is paid.', 'Adding VAT to the adjusting entry.']]] },
{ id: 'unearned', title: 'Unearned revenues', key: 'Cash received before the service is provided is first a liability (Unearned Revenues), then revenue as the service is given.', body: [
  ['p', 'Unearned revenues are cash received from customers before any services or goods are provided. The company has the cash but has not earned it yet: it still owes the service. So it is a liability, not revenue.'],
  ['table', ['When', 'Entry'], [['Cash is received in advance', 'Dr Cash / Cr Unearned Revenues / Cr Output VAT (if there is VAT)'], ['At year-end (adjusting entry), for the months served', 'Dr Unearned Revenues / Cr Revenue']]],
  ['example', 'A twelve-month membership paid in advance', 'On 1 December, members pay 2,400 (VAT excl.) for twelve months of service: 2,400 + 480 of VAT = 2,880 received.'],
  ['jt', [['Cash', 2880, 0], ['Unearned Revenues', 0, 2400], ['Output VAT', 0, 480]]],
  ['table', ['Month-by-month', 'Revenue earned', 'Still unearned'], [['December', '200', '2,200'], ['January', '200', '2,000'], ['February', '200', '1,800']]],
  ['p', 'On 31 December, one month has been served: 2,400 ÷ 12 × 1 = 200.'],
  ['jt', [['Unearned Revenues', 200, 0], ['Revenue', 0, 200]]],
  ['p', 'No cash moves in the adjusting entry. 2,200 stays on the balance sheet as a liability: the company still owes 11 months of service. If nothing has been delivered by the year-end, nothing is earned: there is no adjusting entry.'],
  ['tip', 'The slides define unearned revenues but do not say how VAT is handled. In the exercises of this site, the VAT charged is recorded when the cash comes in (Output VAT), and the adjusting entry has no VAT.'],
  ['mistakes', ['Recording the cash received in advance as revenue.', 'Forgetting the adjusting entry: revenue is too low and liabilities too high.', 'Debiting Cash in the adjusting entry: no cash comes in.', 'Recording the VAT again when the revenue is earned.']]] },
{ id: 'inv', title: 'Inventory and cost of goods sold', key: 'Inventory is a current asset: goods left at the end = goods at the start + purchases − goods sold (COGS).', body: [
  ['p', 'Inventory is made of the goods a company holds to be used or sold. It can be of four kinds: raw materials, work-in-progress, merchandises or finished products. It appears on the balance sheet as a current asset. A service company, like IT-4U, has no inventory on its balance sheet.'],
  ['table', ['Inventory and COGS', 'Where'], [['Beginning balance of inventory (goods left at the start of the period)', 'Balance sheet'], ['+ New purchases', ''], ['= Goods available for sale', ''], ['− Goods sold (COGS)', 'Income statement'], ['= Closing balance of inventory (goods left at the end of the period)', 'Balance sheet']]],
  ['example', 'A shop, first year', 'No beginning inventory. Purchases: 20,000. A stock count at year-end shows goods costing 7,500 still on the shelves. Goods available for sale = 0 + 20,000 = 20,000, so COGS = 20,000 − 7,500 = 12,500.'],
  ['jt', [['Cost of Goods Sold', 12500, 0], ['Inventory', 0, 12500]]],
  ['p', 'Closing inventory = 7,500, a current asset. COGS = 12,500, an expense of the income statement.'],
  ['tip', 'The slides give this flow, not the journal entries. In the exercises of this site, goods bought for resale are debited to Inventory at cost excluding VAT (with Input VAT), and at year-end the cost of the goods sold is Dr Cost of Goods Sold / Cr Inventory.'],
  ['mistakes', ['Recording goods bought for resale as an expense at once: they are an asset until sold.', 'Counting the selling price instead of the cost in Inventory and COGS.', 'Putting Inventory on the balance sheet of a service company.', 'Forgetting that COGS reduces Inventory: only the unsold goods stay.']]] },
{ id: 'close', title: 'Year-end checklist', key: 'Record everything of the year, then interest, repayment, depreciation, VAT position, and income tax last.', body: [
  ['steps', [['All invoices and bills', 'Every sale and purchase of the year is recorded, paid or not (accrual basis).'], ['Interest', 'Interest for the months elapsed.'], ['Loan instalment', 'Principal repaid during the year reduces the Bank Loan.'], ['Depreciation', 'For each asset, the months used this year. No depreciation on land.'], ['Prepaid expenses', 'The months used become an expense: Dr the expense / Cr Prepaid Expenses.'], ['Unearned revenues', 'The months served become revenue: Dr Unearned Revenues / Cr Revenue.'], ['Cost of goods sold', 'Goods available for sale − closing inventory: Dr Cost of Goods Sold / Cr Inventory.'], ['VAT position', 'Output VAT − Input VAT → VAT Payable (or Receivable).'], ['Income tax', '25% of profit before tax, recorded last.'], ['Statements', 'Build the income statement and the balance sheet, then check Assets = Liabilities + Equity.']]],
  ['tip', 'If the balance sheet does not balance, look first for an entry whose debits and credits differ, then for VAT recorded twice or a payment recorded as an expense.']] },
{ id: 'traps', title: 'The traps to avoid', key: 'Most errors come from VAT and from confusing a payment with an expense.', body: [
  ['p', 'These are the mistakes found in the proposed IT-4U solution. They are also the classic traps of the exam MCQ.'],
  ['table', ['Trap', 'Where in IT-4U'], [['VAT excl. read as incl., or the reverse', 'T4, T15'], ['Input VAT and Output VAT mixed up', 'T8'], ['VAT on salaries, or on only part of the amount', 'T14, T10, T13'], ['Revenue/VAT or expense recorded again when cash is collected or paid', 'T11, T12'], ['Interest charged to the loan', 'T16'], ['One month of depreciation instead of two', 'T19'], ['Tax debt booked in Accounts Payable', 'T21']]],
  ['tip', 'Train on these traps in Spot the error and in the full cases.']] },
{ id: 'tools', title: 'Calculators', key: 'VAT, depreciation and interest, computed for you.', body: [['tools']] },
{ id: 'gloss', title: 'English → French glossary', key: 'Every account of the course with its French name.', body: [['gloss']] }
];
VIEWS.learn = function () {
  const rows = [['Asset', 'Debit', 'Credit'], ['Expense', 'Debit', 'Credit'], ['Contra-asset (accum. depreciation)', 'Credit', 'Debit'], ['Liability', 'Credit', 'Debit'], ['Equity (capital)', 'Credit', 'Debit'], ['Revenue', 'Credit', 'Debit']];
  const dcTable = () => h('div', { class: 'tw' }, h('table', { class: 'dctable' }, h('thead', null, h('tr', null, h('th', { text: 'Account type' }), h('th', { text: 'Increase' }), h('th', { text: 'Decrease' }))),
    h('tbody', null, rows.map(r => h('tr', null, h('td', { style: 'text-align:left', text: r[0] }), ...r.slice(1).map(x => h('td', { class: x === 'Debit' ? 'dr' : 'cr', text: x })))))));
  function tools() {
    const vIn = h('input', { type: 'text', id: 'vatAmt', inputmode: 'decimal', value: '2400' });
    const vMode = h('select', { id: 'vatMode', 'aria-label': 'Amount type' }, h('option', { value: 'incl', text: 'VAT incl.' }), h('option', { value: 'excl', text: 'VAT excl.' }));
    const vOut = h('div', { class: 'calcout' });
    const vCalc = () => { const x = parseAmt(vIn.value); if (isNaN(x)) { vOut.textContent = 'Type an amount.'; return; } const ex = vMode.value === 'incl' ? x / 1.2 : x; vOut.textContent = `Excl. ${fmt(ex)} + VAT ${fmt(ex * 0.2)} = Incl. ${fmt(ex * 1.2)}`; };
    [vIn, vMode].forEach(e => e.addEventListener('input', vCalc)); vCalc();
    const dC = h('input', { type: 'text', id: 'depCost', inputmode: 'decimal', value: '12000' }), dY = h('input', { type: 'text', id: 'depYears', inputmode: 'decimal', value: '3' }), dM = h('input', { type: 'text', id: 'depMonths', inputmode: 'decimal', value: '2' });
    const dOut = h('div', { class: 'calcout' });
    const dCalc = () => { const c = parseAmt(dC.value), y = parseAmt(dY.value), m = parseAmt(dM.value); if ([c, y, m].some(isNaN) || !y) { dOut.textContent = 'Fill in all three.'; return; } dOut.textContent = `${fmt(c / y)} per year · ${fmt(c / y / 12)} per month · ${fmt(c / y / 12 * m)} for ${m} month${m === 1 ? '' : 's'}`; };
    [dC, dY, dM].forEach(e => e.addEventListener('input', dCalc)); dCalc();
    const iP = h('input', { type: 'text', id: 'intP', inputmode: 'decimal', value: '50000' }), iR = h('input', { type: 'text', id: 'intR', inputmode: 'decimal', value: '6' }), iM = h('input', { type: 'text', id: 'intM', inputmode: 'decimal', value: '4' });
    const iOut = h('div', { class: 'calcout' });
    const iCalc = () => { const p = parseAmt(iP.value), r = parseAmt(iR.value), m = parseAmt(iM.value); if ([p, r, m].some(isNaN)) { iOut.textContent = 'Fill in all three.'; return; } iOut.textContent = `${fmt(p)} × ${r}% × ${m}/12 = ${fmt(p * r / 100 * m / 12)}`; };
    [iP, iR, iM].forEach(e => e.addEventListener('input', iCalc)); iCalc();
    const fld = (id, label, el) => h('label', { for: id, class: 'stack', style: 'gap:4px;font-weight:600;font-size:.9rem' }, label, el);
    return h('div', { class: 'kgrid' },
      h('div', { class: 'stack' }, h('h4', { text: 'VAT 20%' }), h('div', { class: 'row' }, fld('vatAmt', 'Amount', vIn), fld('vatMode', 'Type', vMode)), vOut),
      h('div', { class: 'stack' }, h('h4', { text: 'Straight-line depreciation' }), h('div', { class: 'row' }, fld('depCost', 'Cost', dC), fld('depYears', 'Life (years)', dY), fld('depMonths', 'Months', dM)), dOut),
      h('div', { class: 'stack' }, h('h4', { text: 'Loan interest' }), h('div', { class: 'row' }, fld('intP', 'Principal', iP), fld('intR', 'Rate %', iR), fld('intM', 'Months', iM)), iOut));
  }
  const gloss = () => h('div', { class: 'tw' }, h('table', { class: 'jt' }, h('thead', null, h('tr', null, h('th', { text: 'English (course)' }), h('th', { text: 'Français' }))),
    h('tbody', null, [...Object.entries(FR), ['Debit / Credit', 'Débit / Crédit'], ['VAT excl. / VAT incl.', 'HT / TTC'], ['Journal entry', 'Écriture comptable'], ['Ledger (T-accounts)', 'Grand livre (comptes en T)'],
      ['Balance sheet', 'Bilan'], ['Income statement', 'Compte de résultat'], ['Net income', 'Résultat net'], ['Profit before tax', 'Résultat avant impôt']].map(([e, f]) => h('tr', null, h('td', { text: e, lang: 'en', 'data-noi18n': '' }), h('td', { text: f }))))));
  const table = (head, body) => h('div', { class: 'tw' }, h('table', { class: 'lt' }, h('thead', null, h('tr', null, head.map((x, i) => h('th', { class: i && head.length === 2 && /€/.test(head[1]) ? 'n' : i && head.length === 4 ? 'c' : null, text: x })))),
    h('tbody', null, body.map(r => h('tr', { class: /^Total|^Net income|^Profit before tax|^Net book value/.test(r[0]) ? 'em' : null }, r.map((x, i) => h('td', { class: i && head.length === 2 && /€/.test(head[1]) ? 'n' : i && head.length === 4 ? 'c' : null, text: x })))))));
  function block(b) {
    const [t, a, c] = b;
    if (t === 'p') return h('p', { class: 'lp', text: a });
    if (t === 'h') return h('h4', { class: 'lh', text: a });
    if (t === 'table') return table(a, c);
    if (t === 'list') return h('ul', { class: 'll' }, a.map(x => h('li', { text: x })));
    if (t === 'tip') return h('div', { class: 'ltip' }, h('b', { text: 'Good to know · ' }), a);
    if (t === 'mistakes') return h('div', { class: 'lwarn' }, h('b', { text: 'Common mistakes' }), h('ul', null, a.map(x => h('li', { text: x }))));
    if (t === 'example') return h('div', { class: 'lex' }, h('span', { class: 'label', text: 'Example · ' + a }), h('p', { text: c }));
    if (t === 'entry') return jtable(TX(a).lines);
    if (t === 'jt') return jtable(a);
    if (t === 'reason') return reasonTable(TX(a).lines);
    if (t === 'calc') return h('div', { class: 'calc', text: a });
    if (t === 'dc') return dcTable();
    if (t === 'steps') return h('ol', { class: 'lsteps' }, a.map(([x, y]) => h('li', null, h('b', { text: x }), h('span', { text: y }))));
    if (t === 'tools') return tools();
    if (t === 'gloss') return gloss();
    return null;
  }
  const open = new Set(Array.isArray(S.learnOpen) ? S.learnOpen : ['eq']);
  const keep = () => { S.learnOpen = [...open]; save(); };
  const chapters = CHAPTERS.map((c, i) => {
    const body = h('div', { class: 'cbody' }, h('div', { class: 'ckeybox' }, h('span', { class: 'label', text: 'In one sentence' }), h('p', { text: c.key })), ...c.body.map(block));
    const d = h('details', { class: 'chap', id: 'ch-' + c.id, open: open.has(c.id) ? true : null },
      h('summary', null, h('span', { class: 'cnum', text: String(i + 1) }), h('span', { class: 'ctext' }, h('span', { class: 'ctitle', text: c.title }), h('span', { class: 'ckey', text: c.key })), h('span', { class: 'chev', 'aria-hidden': 'true' })),
      body);
    d.addEventListener('toggle', () => { if (d.open) open.add(c.id); else open.delete(c.id); keep(); });
    return d;
  });
  const all = v => { chapters.forEach(d => { d.open = v; }); };
  return h('section', null,
    h('div', { class: 'stack' }, h('h2', { text: 'Learn the framework' }),
      h('p', { class: 'muted', text: 'Everything the course relies on, in chapters. Open one at a time: each starts with the rule in one sentence, then explains it with the IT-4U numbers, the entries and the common mistakes.' })),
    h('div', { class: 'ideas3' },
      [['1', 'Everything balances', 'What the company has (assets) is financed by what it owes (liabilities) or by its owners (equity).'],
       ['2', 'Two sides to every entry', 'Money comes from somewhere and goes somewhere: one debit, one credit, same total.'],
       ['3', 'The side depends on the account', 'Assets and expenses go up on the debit side; liabilities, equity and revenue on the credit side.']].map(([n, t, x]) =>
        h('div', { class: 'idea' }, h('span', { class: 'inum', text: n }), h('b', { text: t }), h('span', { class: 'muted', text: x })))),
    h('div', { class: 'row' }, h('span', { class: 'label grow', text: `${CHAPTERS.length} chapters` }),
      h('button', { class: 'btn small', type: 'button', onclick: () => all(true) }, 'Open all'), h('button', { class: 'btn small ghost', type: 'button', onclick: () => all(false) }, 'Close all')),
    h('div', { class: 'chapters' }, chapters));
};
function parseAmt(v) {
  v = String(v).trim().replace(/[\s€]/g, '');
  if (!v) return NaN;
  if (v.includes('.') && v.includes(',')) v = v.replace(/,/g, '');
  else if (v.includes(',')) { const parts = v.split(','); v = parts.length === 2 && parts[1].length !== 3 ? parts[0] + '.' + parts[1] : v.replace(/,/g, ''); }
  const n = Number(v); return isNaN(n) ? NaN : n;
}

/* ================= JOURNAL TRAINER ================= */
const rnd = (a, b, step = 1) => a + step * Math.floor(Math.random() * (Math.floor((b - a) / step) + 1));
const n0 = x => x.toLocaleString('en-GB');
const EXP_TYPES = [['Advertising Expense', 'an online advertising campaign'], ['Utilities Expense', 'the heating and electricity bill'], ['Advertising Expense', 'a social-media marketing service']];
const GEN = [
  () => { const X = rnd(1000, 20000, 500); return { text: `The company provides IT services for €${n0(X)} (VAT excl.). The customer pays immediately.`, lines: [['Cash', X * 1.2, 0], ['Revenue', 0, X], ['Output VAT', 0, X * 0.2]], why: `VAT excluded: VAT = ${n0(X)} × 20% = ${fmt(X * .2)}; cash received = ${fmt(X * 1.2)}.` }; },
  () => { const X = rnd(2000, 30000, 500); return { text: `The company completes a project for €${n0(X)} (VAT excl.). The customer will pay in 30 days.`, lines: [['Accounts Receivable', X * 1.2, 0], ['Revenue', 0, X], ['Output VAT', 0, X * 0.2]], why: 'Accrual basis: revenue now, receivable for the VAT-inclusive amount.' }; },
  () => { const T = rnd(600, 15000, 50); return { text: `The company invoices services for €${n0(T)} (VAT incl.), paid immediately.`, lines: [['Cash', T, 0], ['Revenue', 0, T / 1.2], ['Output VAT', 0, T / 6]], why: `VAT included: revenue = ${n0(T)} ÷ 1.2 = ${fmt(T / 1.2)}; VAT = ${n0(T)} ÷ 6 = ${fmt(T / 6)}.` }; },
  () => { const X = rnd(5000, 40000, 1000); const C = rnd(1000, Math.floor(X * 1.2 * 0.8 / 1000) * 1000, 1000); return { text: `The company completes projects for €${n0(X)} (VAT excl.). It receives €${n0(C)} now; the rest will be paid next month.`, lines: [['Cash', C, 0], ['Accounts Receivable', X * 1.2 - C, 0], ['Revenue', 0, X], ['Output VAT', 0, X * 0.2]], why: `Total invoiced ${fmt(X * 1.2)}; still owed ${fmt(X * 1.2 - C)}.` }; },
  () => { const [acc, what] = pick(EXP_TYPES); const T = rnd(240, 6000, 60); return { text: `The company receives ${what} costing €${n0(T)} (VAT incl.) and pays immediately.`, lines: [[acc, T / 1.2, 0], ['Input VAT', T / 6, 0], ['Cash', 0, T]], why: `Expense excl. VAT = ${fmt(T / 1.2)}; Input VAT = ${fmt(T / 6)}.` }; },
  () => { const [acc, what] = pick(EXP_TYPES); const T = rnd(240, 6000, 60); return { text: `The company receives ${what} costing €${n0(T)} (VAT incl.). The supplier will be paid next month.`, lines: [[acc, T / 1.2, 0], ['Input VAT', T / 6, 0], ['Accounts Payable', 0, T]], why: 'Purchase on credit: Accounts Payable for the VAT-inclusive amount.' }; },
  () => { const R = rnd(800, 3000, 100), k = rnd(1, 6); return { text: `The company pays the office rent for ${k} month${k > 1 ? 's' : ''} at €${n0(R)} per month (VAT excl.).`, lines: [['Rent Expense', R * k, 0], ['Input VAT', R * k * .2, 0], ['Cash', 0, R * k * 1.2]], why: `${k} × ${n0(R)} = ${fmt(R * k)} excl. VAT; VAT ${fmt(R * k * .2)}.` }; },
  () => { const X = rnd(3000, 30000, 1000); return { text: `The company buys computer equipment for €${n0(X)} (VAT excl.), on account.`, lines: [['Property, Plant and Equipment', X, 0], ['Input VAT', X * .2, 0], ['Accounts Payable', 0, X * 1.2]], why: 'Equipment at cost excluding recoverable VAT.' }; },
  () => { const X = rnd(3000, 30000, 1000); return { text: `The company buys a server for €${n0(X)} (VAT excl.), paid immediately.`, lines: [['Property, Plant and Equipment', X, 0], ['Input VAT', X * .2, 0], ['Cash', 0, X * 1.2]], why: 'Asset at cost excl. VAT; cash out incl. VAT.' }; },
  () => { const Lnd = rnd(20000, 120000, 5000); return { text: `The company buys a plot of land for €${n0(Lnd)}, paid immediately (no VAT).`, lines: [['Property, Plant and Equipment', Lnd, 0], ['Cash', 0, Lnd]], why: 'One asset exchanged for another; equity unchanged.' }; },
  () => { const C = rnd(10000, 80000, 5000), Lnd = rnd(10000, 80000, 5000); return { text: `On creation, one partner contributes €${n0(C)} in cash and another contributes land valued at €${n0(Lnd)}.`, lines: [['Cash', C, 0], ['Property, Plant and Equipment', Lnd, 0], ['Capital', 0, C + Lnd]], why: 'Both contributions are assets; Capital = their total.' }; },
  () => { const P = rnd(10000, 100000, 5000); return { text: `The company obtains a €${n0(P)} bank loan; the money is credited to its account.`, lines: [['Cash', P, 0], ['Bank Loan', 0, P]], why: 'A loan is a liability, never revenue.' }; },
  () => { const P = rnd(10000, 100000, 5000), r = pick([3, 4, 5, 6]), m = rnd(1, 12); return { text: `The company pays the interest on a €${n0(P)} loan at ${r}% per year for ${m} month${m > 1 ? 's' : ''}.`, lines: [['Interest Expense', P * r / 100 * m / 12, 0], ['Cash', 0, P * r / 100 * m / 12]], why: `${n0(P)} × ${r}% × ${m}/12 = ${fmt(P * r / 100 * m / 12)}. Interest is an expense.` }; },
  () => { const n = rnd(2, 10), P = n * rnd(2000, 10000, 1000); return { text: `The company repays the first of ${n} equal annual instalments on a €${n0(P)} bank loan.`, lines: [['Bank Loan', P / n, 0], ['Cash', 0, P / n]], why: `${n0(P)} ÷ ${n} = ${fmt(P / n)}. Principal repayment reduces the liability; it is not an expense.` }; },
  () => { const T = rnd(1200, 24000, 120); return { text: `A customer pays the €${n0(T)} (VAT incl.) it owed from an invoice recorded last month.`, lines: [['Cash', T, 0], ['Accounts Receivable', 0, T]], why: 'Settles the receivable. Revenue and VAT were recorded at invoicing.' }; },
  () => { const T = rnd(600, 18000, 60); return { text: `The company pays a supplier the €${n0(T)} (VAT incl.) it owed for a service recorded last month.`, lines: [['Accounts Payable', T, 0], ['Cash', 0, T]], why: 'Settles the payable. The expense was recorded when the service was received.' }; },
  () => { const Sv = rnd(1500, 12000, 100); return { text: `The company pays this month's salaries: €${n0(Sv)}.`, lines: [['Salary Expense', Sv, 0], ['Cash', 0, Sv]], why: 'No VAT on salaries.' }; },
  () => { const C = rnd(3000, 60000, 1000), y = pick([3, 4, 5, 10]), m = rnd(1, 12); return { text: `Equipment bought for €${n0(C)} (excl. VAT) is depreciated straight-line over ${y} years. Record ${m} month${m > 1 ? 's' : ''} of depreciation.`, lines: [['Depreciation Expense', C / y / 12 * m, 0], ['Accumulated Depreciation', 0, C / y / 12 * m]], why: `${n0(C)} ÷ ${y} ÷ 12 × ${m} = ${fmt(C / y / 12 * m)}.` }; },
  () => { const O = rnd(2000, 30000, 100) + pick([0, 0, 1 / 3, 2 / 3]) * 100, I = rnd(1000, 30000, 100); const lines = O >= I ? [['Output VAT', O, 0], ['Input VAT', 0, I], ['VAT Payable', 0, O - I]] : [['Output VAT', O, 0], ['VAT Receivable', I - O, 0], ['Input VAT', 0, I]];
    return { text: `At year-end, Output VAT totals €${fmt(O)} and Input VAT totals €${fmt(I)}. Record the VAT position.`, lines, why: O >= I ? 'Output > input: the difference is owed to the State (VAT Payable).' : 'Input > output: the State owes the company (VAT Receivable).' }; },
  () => { const P = rnd(10000, 200000, 1000); return { text: `Profit before tax is €${n0(P)}. Corporate income tax is 25% and will be paid next year.`, lines: [['Income Tax Expense', P * .25, 0], ['Other Liabilities', 0, P * .25]], why: `25% × ${n0(P)} = ${fmt(P * .25)}, owed to the tax authority.` }; }
];
let trainSrc = 'random', trainIdx = 0;
/* ================= SPOT THE ERROR (short generated cases) ================= */
const SPOT = [
  () => { const X = rnd(1000, 20000, 500); return { text: `Services sold for €${n0(X)} (VAT excl.), paid in cash.`, lines: [['Cash', X * 1.2, 0], ['Revenue', 0, X], ['Output VAT', 0, X * .2]],
    ok: `VAT excl.: revenue ${n0(X)}, Output VAT 20% = ${fmt(X * .2)}, cash received = ${fmt(X * 1.2)}.`, wrongs: [
    { lines: [['Cash', X, 0], ['Revenue', 0, X / 1.2], ['Output VAT', 0, X / 6]], why: 'The price is VAT EXCLUDED, but VAT was taken out of it as if it were included.' },
    { lines: [['Cash', X * 1.2, 0], ['Revenue', 0, X], ['Input VAT', 0, X * .2]], why: 'VAT on a sale is OUTPUT VAT (owed to the State), not Input VAT.' },
    { lines: [['Cash', X, 0], ['Revenue', 0, X]], why: 'VAT is missing: the customer pays 20% on top, recorded in Output VAT.' }] }; },
  () => { const X = rnd(2000, 30000, 500); return { text: `A project of €${n0(X)} (VAT excl.) is invoiced; the customer will pay next month.`, lines: [['Accounts Receivable', X * 1.2, 0], ['Revenue', 0, X], ['Output VAT', 0, X * .2]],
    ok: 'Revenue is recorded when the work is done; the customer owes the VAT-inclusive amount.', wrongs: [
    { lines: [['Cash', X * 1.2, 0], ['Revenue', 0, X], ['Output VAT', 0, X * .2]], why: 'The customer has not paid yet: debit Accounts Receivable, not Cash.' },
    { lines: [['Accounts Receivable', X * 1.2, 0], ['Revenue', 0, X * 1.2]], why: 'Revenue must exclude VAT; the 20% is Output VAT.' }] }; },
  () => { const T = rnd(240, 6000, 60); return { text: `An advertising service of €${n0(T)} (VAT incl.) is paid in cash.`, lines: [['Advertising Expense', T / 1.2, 0], ['Input VAT', T / 6, 0], ['Cash', 0, T]],
    ok: `VAT incl.: expense = ${n0(T)} ÷ 1.2 = ${fmt(T / 1.2)}, Input VAT = ${fmt(T / 6)}.`, wrongs: [
    { lines: [['Advertising Expense', T, 0], ['Input VAT', T * .2, 0], ['Cash', 0, T * 1.2]], why: 'The amount already INCLUDES VAT: divide by 1.2 instead of adding 20%.' },
    { lines: [['Advertising Expense', T / 1.2, 0], ['Output VAT', T / 6, 0], ['Cash', 0, T]], why: 'VAT paid on a purchase is INPUT VAT (recoverable), not Output VAT.' },
    { lines: [['Advertising Expense', T, 0], ['Cash', 0, T]], why: 'The VAT part (÷ 6) is recoverable Input VAT, not part of the expense.' }] }; },
  () => { const T = rnd(240, 6000, 60); return { text: `The electricity bill of €${n0(T)} (VAT incl.) is received; it will be paid next month.`, lines: [['Utilities Expense', T / 1.2, 0], ['Input VAT', T / 6, 0], ['Accounts Payable', 0, T]],
    ok: 'Expense excl. VAT + Input VAT, owed to the supplier (Accounts Payable).', wrongs: [
    { lines: [['Utilities Expense', T / 1.2, 0], ['Input VAT', T / 6, 0], ['Cash', 0, T]], why: 'Nothing is paid yet: credit Accounts Payable, not Cash.' },
    { lines: [['Utilities Expense', T / 1.2, 0], ['Input VAT', T / 6, 0], ['Accounts Receivable', 0, T]], why: 'The company OWES the supplier: that is Accounts Payable, not Receivable.' }] }; },
  () => { const T = rnd(600, 18000, 60); return { text: `The company pays a supplier the €${n0(T)} it owed from last month.`, lines: [['Accounts Payable', T, 0], ['Cash', 0, T]],
    ok: 'Paying a debt clears Accounts Payable. The expense was recorded last month.', wrongs: [
    { lines: [['Advertising Expense', T, 0], ['Cash', 0, T]], why: 'The expense was already recorded when the service was received; paying only clears Accounts Payable.' },
    { lines: [['Cash', T, 0], ['Accounts Payable', 0, T]], why: 'Debit and credit are reversed: cash goes DOWN (credit) and the debt goes DOWN (debit).' }] }; },
  () => { const T = rnd(1200, 24000, 120); return { text: `A customer pays the €${n0(T)} it owed from last month's invoice.`, lines: [['Cash', T, 0], ['Accounts Receivable', 0, T]],
    ok: 'A collection only swaps one asset (receivable) for another (cash).', wrongs: [
    { lines: [['Cash', T, 0], ['Revenue', 0, T / 1.2], ['Output VAT', 0, T / 6]], why: 'Revenue and VAT were recorded when the invoice was issued; now you only clear the receivable.' },
    { lines: [['Cash', T, 0], ['Accounts Receivable', 0, T / 1.2], ['Output VAT', 0, T / 6]], why: 'VAT is not collected a second time: credit Accounts Receivable for the full amount.' }] }; },
  () => { const Sv = rnd(1500, 12000, 100); return { text: `Monthly salaries of €${n0(Sv)} are paid.`, lines: [['Salary Expense', Sv, 0], ['Cash', 0, Sv]],
    ok: 'Salaries carry no VAT: the whole amount is an expense.', wrongs: [
    { lines: [['Salary Expense', Sv / 1.2, 0], ['Input VAT', Sv / 6, 0], ['Cash', 0, Sv]], why: 'Salaries are not subject to VAT.' },
    { lines: [['Cash', Sv, 0], ['Salary Expense', 0, Sv]], why: 'Debit and credit are reversed: an expense is a debit, cash paid out is a credit.' }] }; },
  () => { const P = rnd(10000, 100000, 5000); return { text: `A €${n0(P)} bank loan is received.`, lines: [['Cash', P, 0], ['Bank Loan', 0, P]],
    ok: 'Cash goes up and so does a debt to the bank.', wrongs: [
    { lines: [['Cash', P, 0], ['Revenue', 0, P]], why: 'A loan must be repaid: it is a liability, not revenue.' },
    { lines: [['Cash', P, 0], ['Capital', 0, P]], why: 'The bank is a lender, not an owner: credit Bank Loan, not Capital.' }] }; },
  () => { const P = rnd(10000, 100000, 5000), r = pick([3, 4, 5, 6]), m = rnd(2, 11), I = P * r / 100 * m / 12; return { text: `Interest is paid on a €${n0(P)} loan at ${r}% per year, for ${m} months.`, lines: [['Interest Expense', I, 0], ['Cash', 0, I]],
    ok: `${n0(P)} × ${r}% × ${m}/12 = ${fmt(I)}, an expense.`, wrongs: [
    { lines: [['Bank Loan', I, 0], ['Cash', 0, I]], why: 'Interest is the cost of borrowing (Interest Expense); it does not reduce the loan.' },
    { lines: [['Interest Expense', P * r / 100, 0], ['Cash', 0, P * r / 100]], why: `The annual rate must be prorated: × ${m}/12.` }] }; },
  () => { const n = rnd(2, 10), P = n * rnd(2000, 10000, 1000); return { text: `The first of ${n} equal annual repayments on a €${n0(P)} loan is paid.`, lines: [['Bank Loan', P / n, 0], ['Cash', 0, P / n]],
    ok: `${n0(P)} ÷ ${n} = ${fmt(P / n)} reduces the debt.`, wrongs: [
    { lines: [['Interest Expense', P / n, 0], ['Cash', 0, P / n]], why: 'Repaying principal reduces the loan; it is not an expense.' },
    { lines: [['Bank Loan', P, 0], ['Cash', 0, P]], why: `Only one instalment is paid: ${n0(P)} ÷ ${n}.` }] }; },
  () => { const L = rnd(20000, 120000, 5000); return { text: `Land is bought for €${n0(L)} and paid immediately.`, lines: [['Property, Plant and Equipment', L, 0], ['Cash', 0, L]],
    ok: 'One asset (cash) is exchanged for another (land).', wrongs: [
    { lines: [['Property, Plant and Equipment', L, 0], ['Capital', 0, L]], why: 'The company paid for it: credit Cash. Capital only changes when owners contribute.' },
    { lines: [['Property, Plant and Equipment', L, 0], ['Accounts Payable', 0, L]], why: 'It was paid immediately: credit Cash, not Accounts Payable.' }] }; },
  () => { const X = rnd(3000, 30000, 1000); return { text: `Computers costing €${n0(X)} (VAT excl.) are bought on account.`, lines: [['Property, Plant and Equipment', X, 0], ['Input VAT', X * .2, 0], ['Accounts Payable', 0, X * 1.2]],
    ok: 'An asset at cost excl. VAT, recoverable VAT, and a debt for the total.', wrongs: [
    { lines: [['Property, Plant and Equipment', X * 1.2, 0], ['Accounts Payable', 0, X * 1.2]], why: 'Recoverable VAT is not part of the asset\'s cost: put it in Input VAT.' },
    { lines: [['Advertising Expense', X, 0], ['Input VAT', X * .2, 0], ['Accounts Payable', 0, X * 1.2]], why: 'Computers used for several years are an asset (PPE), not an expense.' }] }; },
  () => { const C = rnd(6000, 60000, 1200), y = pick([3, 4, 5]), m = rnd(2, 6), D = C / y / 12 * m; return { text: `Equipment costing €${n0(C)}, life ${y} years: record ${m} months of straight-line depreciation.`, lines: [['Depreciation Expense', D, 0], ['Accumulated Depreciation', 0, D]],
    ok: `${n0(C)} ÷ ${y} ÷ 12 × ${m} = ${fmt(D)}.`, wrongs: [
    { lines: [['Depreciation Expense', C / y / 12, 0], ['Accumulated Depreciation', 0, C / y / 12]], why: `Only one month was recorded; it should be ${m}.` },
    { lines: [['Depreciation Expense', C / y, 0], ['Accumulated Depreciation', 0, C / y]], why: `That is a full year: prorate with ÷ 12 × ${m}.` }] }; },
  () => { const O = rnd(5000, 30000, 100), I = rnd(1000, O - 1000, 100); return { text: `Year-end: Output VAT €${n0(O)}, Input VAT €${n0(I)}. Record the VAT position.`, lines: [['Output VAT', O, 0], ['Input VAT', 0, I], ['VAT Payable', 0, O - I]],
    ok: `Close both accounts; ${n0(O)} − ${n0(I)} = ${fmt(O - I)} is owed to the State.`, wrongs: [
    { lines: [['Output VAT', O, 0], ['Input VAT', I, 0], ['VAT Payable', 0, O + I]], why: 'Input VAT is recoverable: it is SUBTRACTED. The payable is the difference.' },
    { lines: [['Input VAT', I, 0], ['VAT Payable', O - I, 0], ['Output VAT', 0, O]], why: 'Reversed: Output VAT has a credit balance, so you DEBIT it to close it, and the payable is a credit.' }] }; },
  () => { const P = rnd(10000, 200000, 1000); return { text: `Profit before tax is €${n0(P)}; income tax (25%) is due next year.`, lines: [['Income Tax Expense', P * .25, 0], ['Other Liabilities', 0, P * .25]],
    ok: `25% × ${n0(P)} = ${fmt(P * .25)}, owed to the tax authority.`, wrongs: [
    { lines: [['Income Tax Expense', P * .25, 0], ['Accounts Payable', 0, P * .25]], why: 'A tax debt is Other Liabilities; Accounts Payable is for suppliers.' },
    { lines: [['Income Tax Expense', P * .2, 0], ['Other Liabilities', 0, P * .2]], why: 'The tax rate is 25% (20% is VAT).' }] }; },
  () => { const C = rnd(10000, 60000, 5000), L = rnd(10000, 60000, 5000); return { text: `Two partners found the company: €${n0(C)} in cash and land worth €${n0(L)}.`, lines: [['Cash', C, 0], ['Property, Plant and Equipment', L, 0], ['Capital', 0, C + L]],
    ok: 'Both contributions are assets; Capital is their total.', wrongs: [
    { lines: [['Cash', C, 0], ['Property, Plant and Equipment', L, 0], ['Capital', 0, C], ['Revenue', 0, L]], why: 'A contribution by an owner is Capital, never revenue.' },
    { lines: [['Cash', C, 0], ['Capital', 0, C]], why: 'The land is missing: it is an asset contributed by a partner.' }] }; },
  () => { const R = rnd(800, 3000, 100), k = rnd(2, 6); return { text: `Rent for ${k} months at €${n0(R)} per month (VAT excl.) is paid.`, lines: [['Rent Expense', R * k, 0], ['Input VAT', R * k * .2, 0], ['Cash', 0, R * k * 1.2]],
    ok: `${k} × ${n0(R)} = ${fmt(R * k)} + VAT ${fmt(R * k * .2)}.`, wrongs: [
    { lines: [['Rent Expense', R * k, 0], ['Input VAT', R * .2, 0], ['Cash', 0, R * k + R * .2]], why: 'VAT was computed on one month only.' },
    { lines: [['Rent Expense', R * k * 1.2, 0], ['Cash', 0, R * k * 1.2]], why: 'The expense excludes VAT; the 20% is recoverable Input VAT.' }] }; }
];
SPOT.push(
  () => { const R = rnd(600, 2000, 100), k = rnd(3, 12); return { text: `The company pays ${k} months of rent in advance: €${n0(R)} per month (VAT excl.). The months have not started yet.`, lines: [['Prepaid Expenses', R * k, 0], ['Input VAT', R * k * .2, 0], ['Cash', 0, R * k * 1.2]],
    ok: `${k} × ${n0(R)} = ${fmt(R * k)} excl. VAT: an asset (Prepaid Expenses) until the months are used; VAT ${fmt(R * k * .2)}.`, wrongs: [
    { lines: [['Rent Expense', R * k, 0], ['Input VAT', R * k * .2, 0], ['Cash', 0, R * k * 1.2]], why: 'The months have not been used yet, so this is not an expense yet: it is an asset, Prepaid Expenses.' },
    { lines: [['Prepaid Expenses', R * k * 1.2, 0], ['Cash', 0, R * k * 1.2]], why: 'Recoverable VAT is not part of the prepayment: put it in Input VAT.' }] }; },
  () => { const P = rnd(6, 18) * 120, m = rnd(2, 10), u = P / 12 * m; return { text: `Year-end: the company paid €${n0(P)} for twelve months of insurance (no VAT). ${m} months have been used. Record the adjustment.`, lines: [['Insurance Expense', u, 0], ['Prepaid Expenses', 0, u]],
    ok: `${n0(P)} ÷ 12 × ${m} = ${fmt(u)} moves from the asset to the expense. No cash moves.`, wrongs: [
    { lines: [['Insurance Expense', u, 0], ['Cash', 0, u]], why: 'The cash was paid earlier: the adjustment credits Prepaid Expenses, not Cash.' },
    { lines: [['Insurance Expense', P, 0], ['Prepaid Expenses', 0, P]], why: `Only ${m} of the 12 months have been used: ${n0(P)} ÷ 12 × ${m}.` },
    { lines: [['Prepaid Expenses', u, 0], ['Insurance Expense', 0, u]], why: 'Reversed: the expense is a debit and the asset falls with a credit.' }] }; },
  () => { const X = rnd(1200, 12000, 600); return { text: `A customer pays €${n0(X)} (VAT excl.) in advance for services that will be provided over the next twelve months.`, lines: [['Cash', X * 1.2, 0], ['Unearned Revenues', 0, X], ['Output VAT', 0, X * .2]],
    ok: `Cash ${fmt(X * 1.2)} received: ${n0(X)} is a liability (Unearned Revenues) until the service is given, and the VAT ${fmt(X * .2)} is owed to the State.`, wrongs: [
    { lines: [['Cash', X * 1.2, 0], ['Revenue', 0, X], ['Output VAT', 0, X * .2]], why: 'Nothing has been provided yet, so nothing is earned: the credit goes to Unearned Revenues, a liability, not to Revenue.' },
    { lines: [['Cash', X, 0], ['Unearned Revenues', 0, X]], why: 'The VAT is missing: the customer pays 20% on top, recorded in Output VAT.' }] }; },
  () => { const X = rnd(12, 36) * 100, m = rnd(2, 10), e = X / 12 * m; return { text: `Year-end: a customer paid €${n0(X)} for twelve months of service. ${m} months have been served. Record the adjustment.`, lines: [['Unearned Revenues', e, 0], ['Revenue', 0, e]],
    ok: `${n0(X)} ÷ 12 × ${m} = ${fmt(e)} is now earned: it moves from the liability to revenue. No cash moves.`, wrongs: [
    { lines: [['Cash', e, 0], ['Revenue', 0, e]], why: 'The cash came in earlier: the adjustment debits Unearned Revenues, not Cash.' },
    { lines: [['Unearned Revenues', X, 0], ['Revenue', 0, X]], why: `Only ${m} of the 12 months are earned: ${n0(X)} ÷ 12 × ${m}.` },
    { lines: [['Revenue', e, 0], ['Unearned Revenues', 0, e]], why: 'Reversed: the liability falls with a debit and revenue increases with a credit.' }] }; },
  () => { const X = rnd(5000, 40000, 1000); return { text: `The company buys goods to resell for €${n0(X)} (VAT excl.), on account.`, lines: [['Inventory', X, 0], ['Input VAT', X * .2, 0], ['Accounts Payable', 0, X * 1.2]],
    ok: 'Goods held for sale are an asset (Inventory) at cost excl. VAT; the supplier is owed the VAT-incl. amount.', wrongs: [
    { lines: [['Cost of Goods Sold', X, 0], ['Input VAT', X * .2, 0], ['Accounts Payable', 0, X * 1.2]], why: 'The goods are not sold yet: they are Inventory, an asset. Cost of Goods Sold comes only when they are sold.' },
    { lines: [['Inventory', X * 1.2, 0], ['Accounts Payable', 0, X * 1.2]], why: 'Recoverable VAT is not part of the cost of the goods: put it in Input VAT.' }] }; },
  () => { const B = rnd(10, 40) * 1000, L = rnd(2, Math.floor(B / 2000)) * 1000, c = B - L; return { text: `Year-end: goods available for sale cost €${n0(B)} and a stock count shows goods costing €${n0(L)} still in stock. Record the cost of the goods sold.`, lines: [['Cost of Goods Sold', c, 0], ['Inventory', 0, c]],
    ok: `COGS = ${n0(B)} − ${n0(L)} = ${fmt(c)}: it leaves Inventory and becomes an expense.`, wrongs: [
    { lines: [['Cost of Goods Sold', L, 0], ['Inventory', 0, L]], why: 'That is the stock still held: the goods sold are the goods available for sale minus the closing inventory.' },
    { lines: [['Inventory', c, 0], ['Cost of Goods Sold', 0, c]], why: 'Reversed: the cost of the goods sold is an expense (debit) and Inventory falls (credit).' }] }; }
);

/* ================= SIDE CALCULATOR ================= */
function calcEval(src) {
  let s = String(src).replace(/\s+/g, '').replace(/[×xX*]/g, '*').replace(/[÷:\/]/g, '/').replace(/[−–]/g, '-');
  s = s.replace(/(^|[^\d.])0,(\d)/g, '$10.$2').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/,/g, '.');
  if (!s) return null;
  const open = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
  if (open > 0) s += ')'.repeat(open);
  let p = 0;
  const peek = () => s[p];
  function primary() {
    if (peek() === '(') { p++; const v = expr(); if (peek() !== ')') throw 0; p++; return v; }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(p)); if (!m) throw 0; p += m[0].length; return parseFloat(m[0]);
  }
  function factor() {
    if (peek() === '-') { p++; return -factor(); }
    if (peek() === '+') { p++; return factor(); }
    let v = primary(); while (peek() === '%') { p++; v /= 100; } return v;
  }
  function term() { let v = factor(); while (peek() === '*' || peek() === '/') { const o = s[p++]; const w = factor(); v = o === '*' ? v * w : v / w; } return v; }
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const o = s[p++]; const w = term(); v = o === '+' ? v + w : v - w; } return v; }
  try { const v = expr(); return p === s.length && isFinite(v) ? v : NaN; } catch (e) { return NaN; }
}
const cfmt = v => Math.abs(v) >= 1e12 ? v.toExponential(4) : ((Math.round(v * 100) / 100) || 0).toLocaleString('en-GB', { maximumFractionDigits: 2 });
const cnum = v => String(+v.toPrecision(12));
const CALC_FX = { '×1.2': v => v * 1.2, '÷1.2': v => v / 1.2, '÷6': v => v / 6, '÷12': v => v / 12 };
const CALC_TIP = { '×1.2': 'Add 20% VAT (VAT excl. → VAT incl.)', '÷1.2': 'Remove VAT (VAT incl. → VAT excl.)', '÷6': 'The VAT inside a VAT-incl. amount', '÷12': 'One month of a yearly amount',
  'C': 'Clear', 'Del': 'Delete last character', '=': 'Calculate (Enter)', '%': 'Percent: 5% = 0.05' };
const CALC_KEYS = [['×1.2', 'fx'], ['÷1.2', 'fx'], ['÷6', 'fx'], ['÷12', 'fx'], ['C', 'clr'],
  ['7'], ['8'], ['9'], ['÷', 'op'], ['Del', 'del'],
  ['4'], ['5'], ['6'], ['×', 'op'], ['(', 'op'],
  ['1'], ['2'], ['3'], ['−', 'op'], [')', 'op'],
  ['0'], ['.'], ['%', 'op'], ['+', 'op'], ['=', 'eq']];
const calcIcon = () => s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('rect', { x: 5, y: 2.5, width: 14, height: 19, rx: 2.5 }), s('path', { d: 'M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5' }));

function makeCalc(onClose) {
  let expr = '', fresh = false, hist = [];
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const input = h('input', { class: 'kc-in', type: 'text', placeholder: '0', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Calculation (you can type it)', inputmode: 'decimal' });
  if (coarse) input.readOnly = true;
  const res = h('div', { class: 'kc-res', 'aria-live': 'polite', text: '0' });
  const histBox = h('div', { class: 'kc-hist' });
  function sync(setInput = true) {
    if (setInput) input.value = expr;
    const v = calcEval(expr);
    res.classList.remove('err');
    res.textContent = v == null ? '0' : isNaN(v) ? '…' : cfmt(v);
  }
  function push(e, v) {
    hist.unshift({ e, v }); hist = hist.slice(0, 5);
    histBox.replaceChildren(h('span', { class: 'label', text: 'Recent · tap to reuse' }), ...hist.map(x => h('button', { type: 'button', title: 'Reuse this result', onclick: () => { expr = (fresh || !expr) ? cnum(x.v) : expr + cnum(x.v); fresh = false; sync(); refocus(); } },
      h('span', { text: x.e.replace(/\d+\.\d{3,}/g, m => (+m).toFixed(2)) + ' =' }), h('b', { text: cfmt(x.v) }))));
  }
  const wrapE = e => /[+\-−×÷*\/%()]/.test(e.slice(1)) ? `(${e})` : e;
  function error() { res.textContent = 'Error'; res.classList.add('err'); }
  function equals() {
    const v = calcEval(expr); if (v == null) return; if (isNaN(v)) return error();
    push(expr, v); expr = cnum(v); fresh = true; sync();
  }
  function press(k, kind) {
    if (kind === 'clr') { expr = ''; fresh = false; }
    else if (kind === 'del') { expr = fresh ? '' : expr.slice(0, -1); fresh = false; }
    else if (kind === 'eq') return equals();
    else if (kind === 'fx') {
      const v = calcEval(expr); if (v == null) return; if (isNaN(v)) return error();
      const r = CALC_FX[k](v); push(`${wrapE(expr)} ${k}`, r); expr = cnum(r); fresh = true;
    } else {
      if (fresh && (/[\d.(]/.test(k))) expr = '';
      expr += k; fresh = false;
    }
    sync();
  }
  function refocus() { if (!coarse) input.focus({ preventScroll: true }); }
  input.addEventListener('input', () => { expr = input.value; fresh = false; sync(false); });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); }
    else if (e.key === 'Escape') { e.preventDefault(); expr = ''; fresh = false; sync(); }
  });
  const el = h('aside', { class: 'kcalc', 'aria-label': 'Calculator' },
    h('div', { class: 'kc-head' }, h('span', { class: 'label', text: 'Calculator' }),
      h('button', { class: 'kc-x', type: 'button', 'aria-label': 'Close calculator', title: 'Close', onclick: onClose }, '×')),
    h('div', { class: 'kc-screen' }, input, res),
    h('div', { class: 'kc-keys' }, CALC_KEYS.map(([k, kind = 'num']) => h('button', { class: 'kc-k ' + kind, type: 'button', title: CALC_TIP[k] || null, 'aria-label': CALC_TIP[k] || null, onclick: () => { press(k, kind); refocus(); } }, k))),
    h('p', { class: 'kc-legend lg-long' }, h('b', { text: '×1.2' }), ' add VAT · ', h('b', { text: '÷1.2' }), ' remove VAT · ', h('b', { text: '÷6' }), ' VAT inside an incl. price · ', h('b', { text: '÷12' }), ' one month'),
    h('p', { class: 'kc-legend lg-short' }, h('b', { text: '×1.2' }), ' +VAT · ', h('b', { text: '÷1.2' }), ' −VAT · ', h('b', { text: '÷6' }), ' VAT part · ', h('b', { text: '÷12' }), ' 1 month'),
    histBox);
  const measure = () => {
    if (el.hidden) return;
    const top = document.querySelector('.top');
    el.style.setProperty('--kc-top', ((top && top.offsetHeight) || 110) + 16 + 'px');
    document.body.style.setProperty('--kc-h', el.offsetHeight + 'px');
  };
  let ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(measure); ro.observe(el); }
  window.addEventListener('resize', measure);
  cleanup.push(() => { if (ro) ro.disconnect(); window.removeEventListener('resize', measure); document.body.classList.remove('calc-open'); document.body.style.removeProperty('--kc-h'); });
  return { el, measure };
}

const ROUND = 10;
VIEWS.spot = function () {
  const wrap = h('section', null);
  let items, i, score, answered, missed;
  const host = h('div', { class: 'spothost' });
  const calc = makeCalc(() => setCalc(false));
  const grid = h('div', { class: 'spotgrid' }, host, calc.el);
  const tbtn = h('button', { class: 'btn small calcbtn', type: 'button', 'aria-controls': 'spotCalc', onclick: () => setCalc(calc.el.hidden) });
  calc.el.id = 'spotCalc';
  function setCalc(v) {
    S.calcOpen = v; save();
    calc.el.hidden = !v; grid.classList.toggle('with-calc', v); document.body.classList.toggle('calc-open', v);
    tbtn.setAttribute('aria-expanded', String(v)); tbtn.replaceChildren(calcIcon(), v ? 'Hide calculator' : 'Calculator');
    if (v) requestAnimationFrame(calc.measure);
  }
  wrap.append(h('div', { class: 'stack' },
    h('div', { class: 'row', style: 'align-items:center' }, h('h2', { class: 'grow', text: 'Spot the error' }), tbtn),
    h('p', { class: 'muted', text: 'Short cases with a journal entry. Is it right? Think of the correct entry first, then decide. New cases every round.' })), grid);
  setCalc(!!S.calcOpen);
  function newRound() {
    items = shuffle(SPOT).slice(0, ROUND).map(f => { const c = f(); if (Math.random() < .6) { const w = pick(c.wrongs); return { text: c.text, correct: c.lines, shown: w.lines, ok: false, why: w.why }; } return { text: c.text, correct: c.lines, shown: c.lines, ok: true, why: c.ok }; });
    i = 0; score = 0; answered = null; missed = []; draw();
  }
  function next() { i++; answered = null; draw(); window.scrollTo(0, 0); }
  function draw() {
    keyHandler = null;
    if (i >= items.length) return end();
    const t = items[i];
    const choose = v => { if (answered != null) return; answered = v; if ((v === 'ok') === t.ok) score++; else missed.push(t); draw(); };
    let fb = null;
    if (answered != null) {
      const right = (answered === 'ok') === t.ok;
      fb = h('div', { class: 'stack' },
        h('div', { class: 'feedback ' + (right ? 'ok' : 'no') }, h('b', { text: right ? 'Right. ' : 'Not quite. ' }), t.ok ? 'The entry is correct: ' : 'The error: ', t.why),
        t.ok ? null : h('div', { class: 'stack', style: 'gap:6px' }, h('span', { class: 'label', text: 'Correct entry (green = fixed lines)' }), jtable(t.correct, l => t.shown.some(p => lkey(p) === lkey(l)) ? '' : 'newrow')),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: next }, i === items.length - 1 ? 'See results' : 'Next case')));
    }
    onKeys(e => { if (answered == null && e.key === '1') choose('ok'); else if (answered == null && e.key === '2') choose('err'); else if (answered != null && e.key === 'Enter') next(); });
    host.replaceChildren(
      h('div', { class: 'runner stack' },
        h('div', { class: 'row' }, h('span', { class: 'label grow', text: `Case ${i + 1} of ${items.length}` }), h('span', { class: 'label', text: `Score ${score} / ${i + (answered != null ? 1 : 0)}` })),
        h('div', { class: 'bar' }, h('i', { style: `width:${pct(i, items.length)}%` })),
        h('div', { class: 'sheet stack' }, h('p', { class: 'prompt', text: t.text }),
          h('span', { class: 'label', text: answered != null && !t.ok ? 'Proposed entry (red = wrong lines)' : 'Proposed entry' }),
          jtable(t.shown, answered != null && !t.ok ? (l => t.correct.some(c => lkey(c) === lkey(l)) ? '' : 'badrow') : null)),
        h('div', { class: 'row' },
          h('button', { class: 'opt' + (answered === 'ok' ? (t.ok ? ' right' : ' wrong') : ''), style: 'width:auto;flex:1 1 200px', type: 'button', disabled: answered != null, onclick: () => choose('ok') }, h('span', { class: 'k', text: '1' }), 'Correct'),
          h('button', { class: 'opt' + (answered === 'err' ? (!t.ok ? ' right' : ' wrong') : ''), style: 'width:auto;flex:1 1 200px', type: 'button', disabled: answered != null, onclick: () => choose('err') }, h('span', { class: 'k', text: '2' }), 'Contains an error')),
        fb));
  }
  function end() {
    if (S.spotBest10 == null || score > S.spotBest10) { S.spotBest10 = score; save(); }
    host.replaceChildren(h('div', { class: 'runner stack' },
      h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Spot the error · result' }), h('span', { class: 'score', text: `${score} / ${items.length}` }),
        h('p', { class: 'muted', text: `Best round: ${S.spotBest10} / ${ROUND}` }),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { newRound(); window.scrollTo(0, 0); } }, 'New round'), h('button', { class: 'btn', type: 'button', onclick: () => go('full') }, 'Write entries in a full case'))),
      missed.length ? h('h3', { text: 'To review' }) : null,
      h('div', { class: 'review' }, missed.map(t => h('div', { class: 'rv' }, h('b', { text: t.text + ' ' }), t.ok ? 'The entry was correct: ' + t.why : t.why)))));
  }
  newRound();
  return wrap;
};


/* ================= DRILLS ================= */
const TYPES6 = ['Asset', 'Contra-asset', 'Liability', 'Equity', 'Revenue', 'Expense'];
function numOpts(right, wrongs) { const set = [right]; wrongs.forEach(w => { if (!set.some(x => near(x, w)) && w > 0) set.push(w); }); while (set.length < 4) { const w = right * (0.5 + Math.random()); if (!set.some(x => near(x, w))) set.push(Math.round(w)); } return shuffle(set.slice(0, 4)).map(x => '€' + fmt(x)); }
const DRILLS = [
{ id: 'dc', title: 'Debit or credit?', desc: 'Which side records the change?', gen: n => Array.from({ length: n }, () => {
  const a = pick(Object.keys(ACCT)), t = ACCT[a], up = Math.random() < .65, side = up ? NORMAL[t] : (NORMAL[t] === 'Debit' ? 'Credit' : 'Debit');
  return { prompt: `${a} ${up ? 'increases' : 'decreases'}. Debit or credit?`, a: side, opts: ['Debit', 'Credit'], ex: `${a} is ${/^[AE]/.test(TYPE_LABEL[t]) ? 'an' : 'a'} ${TYPE_LABEL[t].toLowerCase()}: it increases on the ${NORMAL[t].toLowerCase()} side.`, src: 'Debit / credit' }; }) },
{ id: 'type', title: 'What type of account?', desc: 'Asset, liability, equity, revenue, expense — or contra-asset.', gen: n => shuffle(Object.keys(ACCT)).slice(0, n).map(a => ({ prompt: `${a} is…`, a: TYPE_LABEL[ACCT[a]], opts: TYPES6.slice(), ex: { 'Input VAT': 'VAT paid on purchases is recoverable from the State.', 'Output VAT': 'VAT collected from customers is owed to the State.', 'Accumulated Depreciation': 'It reduces PPE on the balance sheet.', 'VAT Receivable': 'The State owes it to the company.' }[a] || '', src: 'Account types' })) },
{ id: 'vat', title: 'VAT maths (20%)', desc: '× 1.2, ÷ 1.2 or ÷ 6?', gen: n => Array.from({ length: n }, () => {
  const k = rnd(0, 3);
  if (k === 0) { const x = rnd(500, 20000, 50); return { prompt: `A service costs €${n0(x)} VAT excl. What is the VAT-inclusive price?`, a: '€' + fmt(x * 1.2), opts: numOpts(x * 1.2, [x / 1.2, x * .8, x * 1.02]), ex: `${n0(x)} × 1.2 = ${fmt(x * 1.2)}.`, src: 'VAT' }; }
  if (k === 1) { const x = rnd(240, 24000, 60); return { prompt: `An invoice shows €${n0(x)} VAT incl. What amount goes to the expense (VAT excl.)?`, a: '€' + fmt(x / 1.2), opts: numOpts(x / 1.2, [x * .8, x * 1.2, x - x * .2 + 1]), ex: `${n0(x)} ÷ 1.2 = ${fmt(x / 1.2)} (not × 0.8!).`, src: 'VAT' }; }
  if (k === 2) { const x = rnd(240, 24000, 60); return { prompt: `How much VAT is included in €${n0(x)} (VAT incl.)?`, a: '€' + fmt(x / 6), opts: numOpts(x / 6, [x * .2, x / 5, x / 1.2]), ex: `${n0(x)} ÷ 6 = ${fmt(x / 6)} (20/120 of the total).`, src: 'VAT' }; }
  const x = rnd(500, 20000, 50); return { prompt: `Revenue of €${n0(x)} VAT excl.: how much Output VAT?`, a: '€' + fmt(x * .2), opts: numOpts(x * .2, [x / 6, x * 1.2, x * .25]), ex: `${n0(x)} × 20% = ${fmt(x * .2)}.`, src: 'VAT' }; }) },
{ id: 'depint', title: 'Depreciation and interest', desc: 'Annual ÷ 12 × months; principal × rate × months/12.', gen: n => Array.from({ length: n }, () => {
  if (Math.random() < .5) { const C = rnd(3000, 60000, 1000), y = pick([3, 4, 5, 10]), m = rnd(1, 12), v = C / y / 12 * m; return { prompt: `Equipment costing €${n0(C)}, useful life ${y} years, straight-line. Depreciation for ${m} month${m > 1 ? 's' : ''}?`, a: '€' + fmt(v), opts: numOpts(v, [C / y, C / y / 12, C / 12 * m, v * 2]), ex: `${n0(C)} ÷ ${y} ÷ 12 × ${m} = ${fmt(v)}.`, src: 'Depreciation' }; }
  const P = rnd(10000, 100000, 5000), r = pick([3, 4, 5, 6]), m = rnd(1, 12), v = P * r / 100 * m / 12; return { prompt: `Interest on a €${n0(P)} loan at ${r}% per year for ${m} month${m > 1 ? 's' : ''}?`, a: '€' + fmt(v), opts: numOpts(v, [P * r / 100, P * r / 100 / 12, v * 12 / m * (m + 1) / 12]), ex: `${n0(P)} × ${r}% × ${m}/12 = ${fmt(v)}.`, src: 'Interest' }; }) },
{ id: 'expense', title: 'Expense or not?', desc: 'The classic trap: paying cash is not always an expense.', opts: ['Expense', 'Not an expense'], items: [
  ['Paying interest on the bank loan', 'Expense', 'Interest is the cost of borrowing.'], ['Repaying €10,000 of loan principal', 'Not an expense', 'It reduces the liability.'],
  ['Buying land for €45,000', 'Not an expense', 'An asset (PPE).'], ['Recording two months of depreciation', 'Expense', 'Depreciation expense, with no cash movement.'],
  ['Paying a supplier invoice already recorded last month', 'Not an expense', 'It settles Accounts Payable; the expense was recorded before.'],
  ['The VAT part of a marketing invoice', 'Not an expense', 'Input VAT is recoverable — an asset.'], ['Paying December salaries', 'Expense', 'Salary expense, no VAT.'],
  ['Corporate income tax for the year', 'Expense', 'Income tax expense, even if paid next year.'], ['Buying computers for €12,000', 'Not an expense', 'An asset, depreciated over 3 years.'],
  ['Rent for September to December', 'Expense', 'Rent expense (excluding VAT).']] },
{ id: 'equation', title: 'Effect on A = L + E', desc: 'What does each transaction do to the accounting equation?', opts: ['Assets ↑ · Equity ↑', 'Assets ↑ · Liabilities ↑', 'Assets ↑ and ↓ (total unchanged)', 'Assets ↓ · Liabilities ↓', 'Assets ↓ · Equity ↓', 'Liabilities ↑ · Equity ↓'], items: [
  ['Partners contribute cash and land (T1)', 'Assets ↑ · Equity ↑', ''], ['Bank loan received (T2)', 'Assets ↑ · Liabilities ↑', ''], ['Land bought for cash (T3)', 'Assets ↑ and ↓ (total unchanged)', ''],
  ['Customer pays its November invoice (T11)', 'Assets ↑ and ↓ (total unchanged)', 'Cash up, receivable down.'], ['Supplier paid (T12)', 'Assets ↓ · Liabilities ↓', ''],
  ['Loan principal repaid (T17)', 'Assets ↓ · Liabilities ↓', ''], ['Salaries paid (T14)', 'Assets ↓ · Equity ↓', 'An expense reduces equity through net income.'],
  ['Depreciation recorded (T19)', 'Assets ↓ · Equity ↓', 'Accumulated depreciation lowers net assets.'], ['Income tax recorded, not paid (T21)', 'Liabilities ↑ · Equity ↓', ''],
  ['Equipment bought on account, ignoring VAT (T9)', 'Assets ↑ · Liabilities ↑', '']] },
{ id: 'where', title: 'Where does it appear at year-end?', desc: 'Balance sheet, income statement, or closed?', opts: ['Balance sheet · asset', 'Balance sheet · deducted from assets', 'Balance sheet · liability', 'Balance sheet · equity', 'Income statement', 'Closed at year-end'], items: [
  ['Cash', 'Balance sheet · asset', ''], ['Accounts Receivable', 'Balance sheet · asset', ''], ['Property, Plant and Equipment', 'Balance sheet · asset', ''], ['Accumulated Depreciation', 'Balance sheet · deducted from assets', ''],
  ['Bank Loan', 'Balance sheet · liability', ''], ['VAT Payable', 'Balance sheet · liability', ''], ['Other Liabilities', 'Balance sheet · liability', ''], ['Capital', 'Balance sheet · equity', ''],
  ['Net income', 'Balance sheet · equity', 'Net income belongs to the owners until distributed.'], ['Rent Expense', 'Income statement', ''], ['Revenue', 'Income statement', ''],
  ['Output VAT', 'Closed at year-end', 'Cleared by the VAT settlement (T20).'], ['Input VAT', 'Closed at year-end', 'Cleared by the VAT settlement (T20).']] }
];

/* ================= MCQ (short example cases, exam format) ================= */
const NONE = 'None of the given answers';
const MT = { vat: 'VAT', sales: 'Sales & receivables', buy: 'Purchases & payables', loan: 'Loans & interest', ppe: 'Assets & depreciation', ye: 'Year-end & tax', fs: 'Statements & accounts' };
const money = v => '€' + (Math.abs(v - Math.round(v)) < 0.005 ? n0(Math.round(v)) : fmt(v));
const uniqKeys = (arr, skip) => { const out = []; for (const v of arr) { if (!isFinite(v) || v < 0) continue; const k = money(v); if (!skip.has(k)) { skip.add(k); out.push([k, v]); } } return out; };
function numQ(prompt, val, traps, ex) {
  const right = money(val), seen = new Set([right]);
  const t = uniqKeys(traps, seen), g = uniqKeys([val * 2, val / 2, val * 1.5, val * 0.9], seen);
  const none = Math.random() < 0.2;
  const wrongs = [...shuffle(t), ...shuffle(g)].slice(0, none ? 4 : 3);
  const opts = (none ? wrongs : [[right, val], ...wrongs]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  return { prompt, opts: [...opts, NONE], a: none ? NONE : right, ex: (none ? `The right amount, ${right}, is not in the list. ` : '') + ex };
}
function txtQ(prompt, right, wrongs, ex, allowNone = true) {
  const none = allowNone && Math.random() < 0.15;
  const w = shuffle(wrongs).slice(0, none ? 4 : 3);
  const opts = shuffle(none ? w : [right, ...w]);
  if (allowNone) opts.push(NONE);
  return { prompt, opts, a: none ? NONE : right, ex: (none ? `The right answer, ${right}, is not in the list. ` : '') + ex };
}
const CLASSES = ['Balance sheet · asset', 'Balance sheet · deducted from an asset', 'Balance sheet · liability', 'Balance sheet · equity', 'Income statement · revenue', 'Income statement · expense'];
const KIND = { asset: 'an asset', contra: 'a contra-asset', liability: 'a liability', equity: 'part of equity', revenue: 'a revenue account', expense: 'an expense' };
const CLASS_OF = { asset: 0, contra: 1, liability: 2, equity: 3, revenue: 4, expense: 5 };
const MCQ_GEN = [
  /* ---- VAT ---- */
  ['vat', () => { const X = rnd(1000, 40000, 500); return numQ(`Services are sold for €${n0(X)} (VAT excl.) and paid in cash. How much is credited to Output VAT?`, X * .2, [X / 6, X * 1.2, X, X * .25],
    `VAT excl. → VAT = 20% × ${n0(X)} = ${money(X * .2)}.`); }],
  ['vat', () => { const X = rnd(1000, 40000, 500); return numQ(`Services are sold for €${n0(X)} (VAT excl.) and paid in cash. How much is debited to Cash?`, X * 1.2, [X, X / 1.2, X * .2, X * .8],
    `The customer pays the price plus 20% VAT: ${n0(X)} × 1.2 = ${money(X * 1.2)}.`); }],
  ['vat', () => { const T = rnd(1200, 36000, 120); return numQ(`Goods are sold for €${n0(T)} (VAT incl.). How much revenue is recorded?`, T / 1.2, [T, T * .8, T / 6, T * 1.2],
    `VAT incl. → revenue = ${n0(T)} ÷ 1.2 = ${money(T / 1.2)}. The rest (${money(T / 6)}) is Output VAT.`); }],
  ['vat', () => { const T = rnd(240, 12000, 60); return numQ(`An advertising service of €${n0(T)} (VAT incl.) is paid. How much Input VAT is recorded?`, T / 6, [T * .2, T / 1.2, T / 5, T * .25],
    `The VAT inside a VAT-incl. amount is ÷ 6: ${n0(T)} ÷ 6 = ${money(T / 6)} (same as ${n0(T)} − ${n0(T)} ÷ 1.2).`); }],
  ['vat', () => { const T = rnd(240, 12000, 60); return numQ(`An advertising service of €${n0(T)} (VAT incl.) is paid. How much Advertising Expense is recorded?`, T / 1.2, [T, T * .8, T / 6, T * 1.2],
    `The expense excludes the recoverable VAT: ${n0(T)} ÷ 1.2 = ${money(T / 1.2)}.`); }],
  ['vat', () => { const O = rnd(6000, 30000, 100), I = rnd(1000, O - 1000, 100); return numQ(`At year-end, Output VAT is €${n0(O)} and Input VAT is €${n0(I)}. How much VAT does the company owe the State?`, O - I, [O + I, O, I, (O - I) * 1.2],
    `VAT payable = Output VAT − Input VAT = ${n0(O)} − ${n0(I)} = ${money(O - I)}.`); }],
  ['vat', () => { const I = rnd(6000, 30000, 100), O = rnd(1000, I - 1000, 100), d = money(I - O), s = money(O + I);
    return txtQ(`Output VAT is €${n0(O)} and Input VAT is €${n0(I)}. What does the company record at year-end?`, `VAT Receivable of ${d}`, [`VAT Payable of ${d}`, `VAT Payable of ${s}`, `VAT Receivable of ${s}`],
      `More VAT was paid than collected, so the State owes the company ${d}: VAT Receivable (an asset).`, false); }],
  ['vat', () => txtQ('VAT paid to a supplier on a purchase is recorded in…', 'Input VAT (an asset)', ['Output VAT (a liability)', 'The expense account', 'Revenue', 'Capital'],
    'It can be recovered from the State, so it is an asset: Input VAT.', false)],
  /* ---- Sales & receivables ---- */
  ['sales', () => { const X = rnd(2000, 30000, 500); return txtQ(`An invoice of €${n0(X)} (VAT excl.) is sent; the customer will pay next month. Which account is debited?`, 'Accounts Receivable', ['Cash', 'Revenue', 'Accounts Payable', 'Output VAT'],
    `The customer owes the money: Accounts Receivable goes up by ${money(X * 1.2)} (price + VAT).`); }],
  ['sales', () => { const X = rnd(2000, 30000, 500); return numQ(`An invoice of €${n0(X)} (VAT excl.) is sent; the customer will pay next month. How much is debited to Accounts Receivable?`, X * 1.2, [X, X * .2, X / 1.2, X * .8],
    `The customer owes the price plus VAT: ${n0(X)} × 1.2 = ${money(X * 1.2)}.`); }],
  ['sales', () => { const T = rnd(1200, 24000, 120); return numQ(`A customer pays the €${n0(T)} it owed from last month's invoice. How much revenue is recorded today?`, 0, [T / 1.2, T, T / 6, T * 1.2],
    'Revenue was recorded when the invoice was issued. Today only Cash ↑ and Accounts Receivable ↓: revenue €0.'); }],
  ['sales', () => txtQ('Work is done and invoiced in December (year 1); the customer pays in January (year 2). When is the revenue recorded?', 'December, year 1 (when the work is done)',
    ['January, year 2 (when the cash arrives)', 'Half in each year', 'When the VAT is paid to the State'], 'Accrual basis: revenue is recorded when it is earned, not when the cash moves.', false)],
  ['sales', () => { const A = rnd(20000, 90000, 1200), B = rnd(5000, A - 2400, 1200); return numQ(`During the year, invoices of €${n0(A)} (VAT incl.) were sent and customers paid €${n0(B)}. What is Accounts Receivable at year-end?`, A - B, [A, B, A + B, (A - B) / 1.2],
    `Still owed by customers: ${n0(A)} − ${n0(B)} = ${money(A - B)} (VAT included, because the customer owes the full amount).`); }],
  /* ---- Purchases & payables ---- */
  ['buy', () => { const T = rnd(240, 6000, 60); return txtQ(`An electricity bill of €${n0(T)} (VAT incl.) is received and will be paid next month. Which account is credited?`, 'Accounts Payable', ['Cash', 'Accounts Receivable', 'Utilities Expense', 'Input VAT'],
    'Nothing is paid yet: the company owes the supplier, so Accounts Payable (liability) goes up.'); }],
  ['buy', () => { const T = rnd(600, 18000, 60); return txtQ(`The company pays a supplier the €${n0(T)} it owed from last month. Which entry is correct?`, 'Dr Accounts Payable / Cr Cash',
    ['Dr Utilities Expense / Cr Cash', 'Dr Cash / Cr Accounts Payable', 'Dr Accounts Payable / Cr Revenue', 'Dr Advertising Expense / Cr Accounts Payable'],
    'The expense was recorded when the bill arrived. Paying it only clears the debt (Accounts Payable ↓) and reduces cash.', false); }],
  ['buy', () => { const Sv = rnd(1500, 12000, 100); return numQ(`Monthly salaries of €${n0(Sv)} are paid. How much Salary Expense is recorded?`, Sv, [Sv / 1.2, Sv * 1.2, Sv / 6, Sv * .8],
    `Salaries carry no VAT: the whole ${money(Sv)} is an expense.`); }],
  ['buy', () => { const R = rnd(800, 3000, 100), k = rnd(2, 6); return numQ(`Rent for ${k} months at €${n0(R)} per month (VAT excl.) is paid. How much cash goes out?`, R * k * 1.2, [R * k, R * 1.2, R * k * .2, R * k + R * .2],
    `${k} × ${n0(R)} = ${money(R * k)}, plus 20% VAT = ${money(R * k * 1.2)}.`); }],
  ['buy', () => { const A = rnd(10000, 60000, 600), B = rnd(2000, A - 1200, 600); return numQ(`Supplier invoices received during the year: €${n0(A)}. Amount paid: €${n0(B)}. What is Accounts Payable at year-end?`, A - B, [A, B, A + B, (A - B) / 1.2],
    `Still owed to suppliers: ${n0(A)} − ${n0(B)} = ${money(A - B)}.`); }],
  /* ---- Loans & interest ---- */
  ['loan', () => { const P = rnd(10000, 100000, 5000), r = pick([3, 4, 5, 6]), m = rnd(2, 11), I = P * r / 100 * m / 12;
    return numQ(`A €${n0(P)} loan at ${r}% per year has been outstanding for ${m} months. How much interest expense is recorded?`, I, [P * r / 100, P * r / 100 / 12, P * r / 100 * m, P * r / 100 * (m + 1) / 12],
      `${n0(P)} × ${r}% × ${m}/12 = ${money(I)}.`); }],
  ['loan', () => { const P = rnd(10000, 100000, 5000); return txtQ(`A €${n0(P)} bank loan is received. Which account is credited?`, 'Bank Loan', ['Revenue', 'Capital', 'Accounts Payable', 'Cash'],
    'Cash goes up (debit) and the company owes the bank: Bank Loan (liability) is credited. A loan is never revenue.'); }],
  ['loan', () => { const n = rnd(2, 10), P = n * rnd(2000, 10000, 1000); return numQ(`A €${n0(P)} loan is repaid in ${n} equal annual instalments. By how much does the first instalment reduce the Bank Loan?`, P / n, [P, P * .05, P / n * 1.2, P / (n + 1)],
    `${n0(P)} ÷ ${n} = ${money(P / n)}.`); }],
  ['loan', () => { const n = rnd(2, 10), P = n * rnd(2000, 10000, 1000); return numQ(`A €${n0(P)} loan is repaid in ${n} equal annual instalments; the first one has been paid. What is the Bank Loan on the balance sheet?`, P - P / n, [P, P / n, P - P / n - P * .05, P + P / n],
    `${n0(P)} − ${n0(P / n)} = ${money(P - P / n)}. Interest never changes the loan balance.`); }],
  ['loan', () => txtQ('Paying loan interest…', 'Is an expense and does not change the loan balance', ['Reduces the Bank Loan', 'Reduces Capital directly', 'Is recorded as an asset'],
    'Interest is the cost of borrowing: Dr Interest Expense / Cr Cash. Only principal repayments reduce the loan.', false)],
  /* ---- Assets & depreciation ---- */
  ['ppe', () => { const C = rnd(6000, 60000, 1200), y = pick([3, 4, 5]), m = rnd(2, 6), D = C / y / 12 * m;
    return numQ(`Equipment costing €${n0(C)} with a ${y}-year life was bought ${m} months before year-end. How much depreciation is recorded (straight-line)?`, D, [C / y, C / y / 12, C * m / 12, C / y / 12 * (m + 1)],
      `${n0(C)} ÷ ${y} years ÷ 12 × ${m} months = ${money(D)}.`); }],
  ['ppe', () => { const X = rnd(3000, 30000, 1000); return numQ(`Computers are bought for €${n0(X)} (VAT excl.) on credit. How much is recorded in Property, Plant and Equipment?`, X, [X * 1.2, X * .2, X / 1.2, X * .8],
    `The asset is recorded at cost excluding recoverable VAT: ${money(X)}. The VAT goes to Input VAT.`); }],
  ['ppe', () => { const L = rnd(20000, 120000, 5000); return numQ(`Land is bought for €${n0(L)}. How much depreciation is recorded for the first year?`, 0, [L / 5, L / 10, L / 20, L / 12],
    'Land is not depreciated (it does not wear out): €0.'); }],
  ['ppe', () => { const C = rnd(6000, 60000, 1200), D = rnd(600, C - 1200, 600); return numQ(`Equipment: cost €${n0(C)}, accumulated depreciation €${n0(D)}. What is its net value on the balance sheet?`, C - D, [C, D, C + D, C - D / 2],
    `Net book value = cost − accumulated depreciation = ${n0(C)} − ${n0(D)} = ${money(C - D)}.`); }],
  ['ppe', () => txtQ('Accumulated Depreciation is…', 'A contra-asset deducted from PPE', ['A liability', 'An expense on the income statement', 'Part of equity'],
    'It collects all depreciation so far and is shown as a deduction from Property, Plant and Equipment.', false)],
  /* ---- Year-end & tax ---- */
  ['ye', () => { const P = rnd(10000, 200000, 1000); return numQ(`Profit before tax is €${n0(P)} and the tax rate is 25%. How much income tax expense is recorded?`, P * .25, [P * .2, P * .75, P * .3, P / 1.25],
    `25% × ${n0(P)} = ${money(P * .25)}.`); }],
  ['ye', () => { const P = rnd(10000, 200000, 1000); return numQ(`Profit before tax is €${n0(P)} and the tax rate is 25%. What is the net income?`, P * .75, [P, P * .25, P * .8, P * 1.25],
    `Net income = profit before tax − tax = ${n0(P)} − ${money(P * .25)} = ${money(P * .75)}.`); }],
  ['ye', () => txtQ('Income tax for the year will be paid next year. Which account is credited at year-end?', 'Other Liabilities', ['Accounts Payable', 'Cash', 'Income Tax Expense', 'Capital'],
    'The tax is owed to the tax authority: Dr Income Tax Expense / Cr Other Liabilities.')],
  ['ye', () => { const R = rnd(40000, 150000, 1000), E = rnd(10000, R - 8000, 1000); return numQ(`Revenue €${n0(R)}, total expenses €${n0(E)}, tax 25%. What is the net income?`, (R - E) * .75, [R - E, (R - E) * .25, R * .75 - E, (R - E) * .8],
    `Profit before tax = ${n0(R)} − ${n0(E)} = ${n0(R - E)}; minus 25% tax = ${money((R - E) * .75)}.`); }],
  /* ---- Statements & accounts ---- */
  ['fs', () => { const A = rnd(50000, 300000, 1000), L = rnd(10000, A - 10000, 1000); return numQ(`Total assets are €${n0(A)} and total liabilities €${n0(L)}. What is total equity?`, A - L, [A + L, A, L, (A + L) / 2],
    `Assets = Liabilities + Equity, so Equity = ${n0(A)} − ${n0(L)} = ${money(A - L)}.`); }],
  ['fs', () => { const a = pick(Object.keys(ACCT)), t = ACCT[a];
    return { prompt: `Where does "${a}" appear?`, opts: CLASSES.slice(), a: CLASSES[CLASS_OF[t]], ex: `${a} is ${KIND[t]}: ${CLASSES[CLASS_OF[t]]}.` }; }],
  ['fs', () => { const cr = Object.keys(ACCT).filter(a => NORMAL[ACCT[a]] === 'Credit' && ACCT[a] !== 'contra'), dr = Object.keys(ACCT).filter(a => NORMAL[ACCT[a]] === 'Debit'); const credit = Math.random() < .5;
    const right = pick(credit ? cr : dr); return txtQ(`Which account increases with a ${credit ? 'CREDIT' : 'DEBIT'}?`, right, shuffle(credit ? dr : cr).slice(0, 4),
      `${right} is ${KIND[ACCT[right]]}. Assets and expenses increase with a debit; liabilities, equity and revenue increase with a credit.`, false); }],
  ['fs', () => txtQ('Which transaction reduces profit?', 'Paying loan interest', ['Repaying loan principal', 'Buying land for cash', 'Collecting a customer receivable', 'Partners contributing cash'],
    'Only expenses reduce profit. Interest is an expense; the others only move money between balance-sheet accounts.', false)],
  ['fs', () => txtQ('Which transaction does NOT change cash?', 'Receiving a supplier invoice to pay next month', ['Paying salaries', 'Collecting from a customer', 'Receiving a bank loan', 'Repaying a loan instalment'],
    'Receiving an invoice creates an expense and a debt (Accounts Payable); cash moves only when it is paid.', false)],
  ['fs', () => { const C = rnd(10000, 60000, 5000), L = rnd(10000, 60000, 5000); return numQ(`Two partners create a company: one brings €${n0(C)} in cash, the other land worth €${n0(L)}. What is Capital?`, C + L, [C, L, Math.abs(C - L), (C + L) / 2],
    `Both contributions are assets brought by owners: Capital = ${n0(C)} + ${n0(L)} = ${money(C + L)}.`); }]
];
function buildMcq(n, topic) {
  const gens = MCQ_GEN.filter(g => !topic || g[0] === topic), out = [];
  let bag = [];
  while (out.length < n) { if (!bag.length) bag = shuffle(gens); out.push(bag.pop()); }
  return shuffle(out).map(([t, f]) => ({ ...f(), src: MT[t] }));
}


/* ================= MORE PRACTICE (added) ================= */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
Object.assign(FR, { 'Insurance Expense': 'Primes d\'assurance' });
GEN.push(
  () => { const T = rnd(1200, 24000, 120); return { text: `The company invoices services for €${n0(T)} (VAT incl.). The customer will pay next month.`, lines: [['Accounts Receivable', T, 0], ['Revenue', 0, T / 1.2], ['Output VAT', 0, T / 6]], why: `VAT included: revenue = ${n0(T)} ÷ 1.2 = ${fmt(T / 1.2)}; VAT = ${n0(T)} ÷ 6 = ${fmt(T / 6)}; the customer owes the full ${n0(T)}.` }; },
  () => { const V = rnd(1000, 20000, 100); return { text: `The company pays the State the €${n0(V)} of VAT Payable recorded at the last year-end.`, lines: [['VAT Payable', V, 0], ['Cash', 0, V]], why: 'Paying a debt: VAT is never an expense for the company.' }; },
  () => { const Tx = rnd(2000, 50000, 250); return { text: `The company pays the €${n0(Tx)} of income tax recorded as Other Liabilities at the last year-end.`, lines: [['Other Liabilities', Tx, 0], ['Cash', 0, Tx]], why: 'The tax expense was recorded at year-end; paying clears the liability.' }; },
  () => { const E = rnd(5000, 40000, 1000); return { text: `A partner contributes computer equipment valued at €${n0(E)} to the company's capital (no VAT).`, lines: [['Property, Plant and Equipment', E, 0], ['Capital', 0, E]], why: 'A contribution by an owner: the asset goes up and so does Capital.' }; },
  () => { const X = rnd(5000, 30000, 1000), C = rnd(1000, Math.floor(X * .6 / 1000) * 1000, 1000); return { text: `The company buys equipment for €${n0(X)} (VAT excl.). It pays €${n0(C)} now and owes the rest to the supplier.`, lines: [['Property, Plant and Equipment', X, 0], ['Input VAT', X * .2, 0], ['Cash', 0, C], ['Accounts Payable', 0, X * 1.2 - C]], why: `Total due ${fmt(X * 1.2)} (VAT incl.): ${n0(C)} paid, ${fmt(X * 1.2 - C)} still owed.` }; }
);
SPOT.push(
  () => { const V = rnd(1000, 20000, 100); return { text: `The company pays the €${n0(V)} of VAT Payable to the State.`, lines: [['VAT Payable', V, 0], ['Cash', 0, V]],
    ok: 'Paying a debt to the State.', wrongs: [
    { lines: [['Income Tax Expense', V, 0], ['Cash', 0, V]], why: 'VAT is not an expense: the company only passes it on to the State.' },
    { lines: [['Cash', V, 0], ['VAT Payable', 0, V]], why: 'Reversed: cash goes down (credit) and the debt goes down (debit).' }] }; },
  () => { const Tx = rnd(2000, 50000, 250); return { text: `The company pays the €${n0(Tx)} of income tax recorded at the last year-end.`, lines: [['Other Liabilities', Tx, 0], ['Cash', 0, Tx]],
    ok: 'The expense was recorded at year-end; paying clears Other Liabilities.', wrongs: [
    { lines: [['Income Tax Expense', Tx, 0], ['Cash', 0, Tx]], why: 'The tax expense was already recorded at year-end: recording it again counts it twice.' }] }; },
  () => { const T = rnd(1200, 24000, 120); return { text: `Services are invoiced for €${n0(T)} (VAT incl.); the customer will pay next month.`, lines: [['Accounts Receivable', T, 0], ['Revenue', 0, T / 1.2], ['Output VAT', 0, T / 6]],
    ok: `Revenue ${fmt(T / 1.2)} + Output VAT ${fmt(T / 6)}; the customer owes ${n0(T)}.`, wrongs: [
    { lines: [['Accounts Receivable', T * 1.2, 0], ['Revenue', 0, T], ['Output VAT', 0, T * .2]], why: 'The price already includes VAT: divide by 1.2 instead of adding 20%.' },
    { lines: [['Accounts Receivable', T, 0], ['Revenue', 0, T]], why: 'Revenue excludes VAT: the VAT part (÷ 6) is Output VAT.' }] }; },
  () => { const E = rnd(5000, 40000, 1000); return { text: `A partner contributes equipment worth €${n0(E)} to the company (no VAT).`, lines: [['Property, Plant and Equipment', E, 0], ['Capital', 0, E]],
    ok: 'An owner\'s contribution increases Capital.', wrongs: [
    { lines: [['Property, Plant and Equipment', E, 0], ['Revenue', 0, E]], why: 'A contribution by an owner is Capital, never revenue.' },
    { lines: [['Property, Plant and Equipment', E, 0], ['Bank Loan', 0, E]], why: 'The partner is an owner, not a lender: credit Capital.' }] }; }
);
MCQ_GEN.push(
  /* VAT */
  ['vat', () => { const T = rnd(1200, 36000, 120); return numQ(`Services are sold for €${n0(T)} (VAT incl.). How much Output VAT is recorded?`, T / 6, [T * .2, T / 1.2, T / 5, T * .25], `VAT inside a VAT-incl. amount = ÷ 6: ${n0(T)} ÷ 6 = ${money(T / 6)}.`); }],
  ['vat', () => { const X = rnd(2000, 30000, 1000); return numQ(`Equipment costing €${n0(X)} (VAT excl.) is bought and paid immediately. How much cash goes out?`, X * 1.2, [X, X * .2, X / 1.2, X * .8], `${n0(X)} × 1.2 = ${money(X * 1.2)} (the VAT is paid now and recovered later as Input VAT).`); }],
  ['vat', () => { const A = rnd(240, 6000, 60), B = rnd(1000, 20000, 500); return numQ(`The company pays an advertising invoice of €${n0(A)} (VAT incl.) and buys equipment for €${n0(B)} (VAT excl.). Total Input VAT?`, A / 6 + B * .2, [A * .2 + B * .2, A / 6 + B / 6, (A + B) / 6, A * .2 + B / 6], `${n0(A)} ÷ 6 = ${money(A / 6)} plus ${n0(B)} × 20% = ${money(B * .2)}: ${money(A / 6 + B * .2)}.`); }],
  ['vat', () => { const S = rnd(20000, 90000, 1000), P = rnd(5000, S - 5000, 1000); return numQ(`During the year, sales were €${n0(S)} and purchases €${n0(P)} (both VAT excl., all subject to 20% VAT). How much VAT is owed to the State?`, (S - P) * .2, [S * .2, P * .2, S - P, (S + P) * .2], `Output VAT ${money(S * .2)} − Input VAT ${money(P * .2)} = ${money((S - P) * .2)}.`); }],
  /* Sales */
  ['sales', () => { const X = rnd(2000, 30000, 1000); return numQ(`An invoice of €${n0(X)} (VAT excl.) is issued; the customer pays half of the total immediately. How much is still in Accounts Receivable?`, X * .6, [X * .5, X * 1.2, X, X * .4], `Total due ${money(X * 1.2)}; half paid, so ${money(X * .6)} remains.`); }],
  ['sales', () => { const a = rnd(2000, 15000, 500), b = rnd(2000, 15000, 500), c = rnd(2000, 15000, 500); return numQ(`Three projects are invoiced this year for €${n0(a)}, €${n0(b)} and €${n0(c)} (VAT excl.). Only the first has been paid by 31 December. What is the revenue for the year?`, a + b + c, [a, (a + b + c) * 1.2, b + c, a * 1.2], `Accrual basis: revenue = work done this year, paid or not: ${money(a + b + c)}.`); }],
  ['sales', () => txtQ('Which entry records services sold on credit (price VAT excl.)?', 'Dr Accounts Receivable / Cr Revenue / Cr Output VAT', ['Dr Cash / Cr Revenue / Cr Output VAT', 'Dr Revenue / Cr Accounts Receivable', 'Dr Accounts Receivable / Cr Revenue / Cr Input VAT'],
    'The customer owes the VAT-incl. amount (AR); revenue excl. VAT; VAT collected = Output VAT.', false)],
  ['sales', () => txtQ('A customer pays an invoice it owed. What happens to the company\'s total assets?', 'No change: Cash goes up and Accounts Receivable goes down by the same amount', ['They increase', 'They decrease', 'Equity increases'],
    'Collecting a receivable swaps one asset for another.', false)],
  /* Purchases */
  ['buy', () => { const X = rnd(500, 8000, 100); return numQ(`An advertising invoice of €${n0(X)} (VAT excl.) is received; it will be paid next month. How much is credited to Accounts Payable?`, X * 1.2, [X, X * .2, X / 1.2, X * .8], `The supplier is owed the VAT-incl. amount: ${n0(X)} × 1.2 = ${money(X * 1.2)}.`); }],
  ['buy', () => { const R = rnd(800, 3000, 100), k = rnd(2, 6), Sv = rnd(2000, 12000, 500), T = rnd(240, 4800, 60); return numQ(`This year: rent ${k} months × €${n0(R)} (VAT excl.), salaries €${n0(Sv)}, advertising €${n0(T)} (VAT incl.). Total expenses?`, R * k + Sv + T / 1.2, [R * k * 1.2 + Sv + T, R * k + Sv + T, R * k + Sv / 1.2 + T / 1.2, R * k * 1.2 + Sv + T / 1.2],
    `Expenses excl. VAT: ${money(R * k)} + ${money(Sv)} (no VAT on salaries) + ${n0(T)} ÷ 1.2 = ${money(T / 1.2)} → ${money(R * k + Sv + T / 1.2)}.`); }],
  ['buy', () => { const T = rnd(600, 12000, 60); return numQ(`The company pays a supplier the €${n0(T)} it owed for last month's service. By how much do this month's expenses change?`, 0, [T, T / 1.2, T / 6, T * 1.2], 'The expense was recorded when the service was received: paying changes Cash and Accounts Payable only, €0 of expense.'); }],
  ['buy', () => txtQ('A service received in December is paid in January. When is the expense recorded?', 'In December, when the service is received', ['In January, when it is paid', 'Half in each month', 'Never: only the VAT is recorded'],
    'Accrual basis: expenses follow the service, not the payment.', false)],
  /* Loans */
  ['loan', () => { const P = rnd(10000, 100000, 5000), r = pick([3, 4, 5, 6]); return numQ(`A €${n0(P)} loan at ${r}% per year is outstanding for the whole year. Interest expense for the year?`, P * r / 100, [P * r / 1200, P * r / 100 * 1.2, P * r / 100 / 2, P * (1 + r / 100)], `${n0(P)} × ${r}% = ${money(P * r / 100)}.`); }],
  ['loan', () => { const n = pick([2, 4, 5, 10]), P = n * rnd(2000, 10000, 1000), r = pick([4, 5, 6]); return numQ(`A €${n0(P)} loan at ${r}% is repaid in ${n} equal annual instalments. After the first instalment, what is the interest for the next full year?`, (P - P / n) * r / 100, [P * r / 100, P / n * r / 100, (P - P / n) * r / 1200, (P + P / n) * r / 100],
    `Interest is on the remaining principal: (${n0(P)} − ${n0(P / n)}) × ${r}% = ${money((P - P / n) * r / 100)}.`); }],
  ['loan', () => { const n = pick([2, 4, 5, 10]), P = n * rnd(2000, 10000, 1000), r = pick([3, 6]), m = pick([3, 4, 6]), I = P * r / 100 * m / 12; return numQ(`On 31 December the company pays ${m} months of interest at ${r}% on a €${n0(P)} loan, plus the first of ${n} equal annual instalments. Total cash paid?`, I + P / n, [I, P / n, P * r / 100 + P / n, P / n - I],
    `Interest ${money(I)} (expense) + principal ${money(P / n)} (reduces the loan) = ${money(I + P / n)}.`); }],
  ['loan', () => txtQ('In a loan repayment, which part is an expense?', 'Only the interest', ['Only the principal', 'Both the interest and the principal', 'Neither'], 'Interest is the cost of borrowing; principal only reduces the debt.', false)],
  /* Assets & depreciation */
  ['ppe', () => { const y = pick([3, 4, 5, 8, 10]), C = y * rnd(1000, 8000, 500); return numQ(`Equipment costing €${n0(C)} (VAT excl.) is depreciated straight-line over ${y} years. Annual depreciation?`, C / y, [C / y / 12, C / (y + 1), C / y * 1.2, C * y / 100], `${n0(C)} ÷ ${y} = ${money(C / y)} per year.`); }],
  ['ppe', () => { const y = pick([4, 5, 8, 10]), C = y * rnd(1000, 8000, 500), k = rnd(2, y - 1); return numQ(`Equipment costing €${n0(C)}, life ${y} years, was bought ${k} full years ago. Accumulated depreciation now?`, C / y * k, [C / y, C - C / y * k, C / y * (k + 1), C], `${n0(C)} ÷ ${y} × ${k} years = ${money(C / y * k)}.`); }],
  ['ppe', () => { const y = pick([3, 4, 5]), T = y * rnd(1200, 9600, 1200); return numQ(`A machine is bought for €${n0(T)} (VAT incl.), life ${y} years. Annual straight-line depreciation?`, T / 1.2 / y, [T / y, T / 6 / y, T / 1.2, T * 1.2 / y], `Cost excl. VAT ${money(T / 1.2)} ÷ ${y} = ${money(T / 1.2 / y)}.`); }],
  ['ppe', () => { const y = rnd(4, 8), D = rnd(1000, 6000, 500), C = y * D; return txtQ(`Equipment costing €${n0(C)} is depreciated by €${n0(D)} a year (straight-line). What is its useful life?`, `${y} years`, [`${y + 1} years`, `${y - 1} years`, `${y * 12} years`], `${n0(C)} ÷ ${n0(D)} = ${y} years.`); }],
  ['ppe', () => { const L = rnd(20000, 100000, 5000), y = pick([10, 20, 25]), B = y * rnd(2000, 8000, 1000); return numQ(`A plot of land (€${n0(L)}) and a building on it (€${n0(B)}, life ${y} years) are bought. Annual depreciation?`, B / y, [(L + B) / y, L / y, 0, (L + B) / y / 2], `Only the building is depreciated: ${n0(B)} ÷ ${y} = ${money(B / y)}. Land is not depreciated.`); }],
  /* Year-end & tax */
  ['ye', () => { const R = rnd(40000, 150000, 1000), E = rnd(10000, R - 5000, 1000); return numQ(`Revenue is €${n0(R)} and total expenses (before tax) €${n0(E)}. Profit before tax?`, R - E, [R, E, (R - E) * .75, R + E], `${n0(R)} − ${n0(E)} = ${money(R - E)}.`); }],
  ['ye', () => { const k = rnd(4, 60), N = 3000 * k; return numQ(`Net income is €${n0(N)} after 25% income tax. What was profit before tax?`, N / .75, [N * 1.25, N * .75, N * 1.2, N / .8], `Net income = 75% of profit before tax, so ${n0(N)} ÷ 0.75 = ${money(N / .75)}.`); }],
  ['ye', () => txtQ('Which of these is NOT an expense?', 'Repaying the loan principal', ['Paying interest on the loan', 'Depreciation of equipment', 'Corporate income tax'], 'Principal repayments only reduce the Bank Loan liability.', false)],
  ['ye', () => { const C = rnd(20000, 150000, 5000), N = rnd(5000, 60000, 500); return numQ(`At the end of its first year, a company has Capital of €${n0(C)} and a net income of €${n0(N)} (no dividends). Total equity?`, C + N, [C, N, C + N / .75, C - N], `Equity = Capital + net income of the year = ${money(C + N)}.`); }],
  /* Statements & accounts */
  ['fs', () => { const a = rnd(10000, 90000, 100), b = rnd(2000, 20000, 100), c = rnd(20000, 150000, 1000), d = rnd(500, 8000, 50); return numQ(`Cash €${n0(a)}, Accounts Receivable €${n0(b)}, PPE €${n0(c)}, Accumulated Depreciation €${n0(d)}. Total assets?`, a + b + c - d, [a + b + c + d, a + b + c, a + c - d, a + b - d], `Accumulated depreciation is deducted: ${n0(a)} + ${n0(b)} + ${n0(c)} − ${n0(d)} = ${money(a + b + c - d)}.`); }],
  ['fs', () => { const a = rnd(10000, 60000, 1000), b = rnd(1000, 15000, 100), c = rnd(500, 8000, 100), d = rnd(1000, 15000, 100), e = rnd(20000, 120000, 5000); return numQ(`Bank Loan €${n0(a)}, Accounts Payable €${n0(b)}, VAT Payable €${n0(c)}, Other Liabilities €${n0(d)}, Capital €${n0(e)}. Total liabilities?`, a + b + c + d, [a + b + c + d + e, a + b, a + b + c, e], `Capital is equity, not a liability: ${money(a + b + c + d)}.`); }],
  ['fs', () => txtQ('Equipment is bought on credit. Effect on the accounting equation?', 'Assets ↑ and liabilities ↑', ['Assets ↑ and equity ↑', 'Assets ↓ and liabilities ↓', 'No change at all'], 'PPE (and Input VAT) up, Accounts Payable up.', false)],
  ['fs', () => txtQ('Salaries are paid. Effect on the accounting equation?', 'Assets ↓ and equity ↓ (through the expense)', ['Assets ↓ and liabilities ↓', 'Assets ↑ and equity ↓', 'No effect on equity'], 'Cash goes down; the expense reduces profit, hence equity.', false)],
  ['fs', () => txtQ('Services are sold on credit (VAT excl. price + 20% VAT). Effect on the equation?', 'Assets ↑, liabilities ↑ (Output VAT) and equity ↑ (revenue)', ['Assets ↑ and equity ↑ only', 'Assets ↑ and liabilities ↑ only', 'Liabilities ↓ and equity ↑'], 'AR up by the VAT-incl. amount = Output VAT (liability) + revenue (equity).', false)],
  ['fs', () => { const X = rnd(5000, 30000, 1000), C = rnd(1000, X, 1000); return numQ(`Entry: Dr Cash €${n0(C)}, Dr Accounts Receivable ?, Cr Revenue €${n0(X)}, Cr Output VAT €${n0(X * .2)}. What is the missing amount?`, X * 1.2 - C, [X - C, X * 1.2, C, X * .2], `Debits must equal credits: ${money(X * 1.2)} − ${n0(C)} = ${money(X * 1.2 - C)}.`); }],
  ['fs', () => { const rev = Object.keys(ACCT).filter(a => ACCT[a] === 'revenue' || ACCT[a] === 'expense'), bs = Object.keys(ACCT).filter(a => !['revenue', 'expense'].includes(ACCT[a]));
    return txtQ('Which account appears on the income statement?', pick(rev), shuffle(bs).slice(0, 4), 'The income statement shows revenue and expenses; the others are balance-sheet accounts.', false); }],
  ['sales', () => txtQ('Work is done in December but invoiced in January. Which year does the revenue belong to?', 'This year (December, when the work is done)', ['Next year (January, when it is invoiced)', 'No year until it is paid', 'Half in each year'], 'Accrual basis: revenue follows the work done, not the invoice or the payment.', false)],
);


/* ================= EXAM FORMAT: "transaction N – account X" ================= */
const NO_ENTRY = 'No entry for this account';
const TEMPT = ['Cash', 'Accounts Receivable', 'Accounts Payable', 'Input VAT', 'Output VAT', 'Revenue', 'Bank Loan', 'Capital', 'Interest Expense', 'Property, Plant and Equipment', 'Prepaid Expenses', 'Unearned Revenues'];
const sideTxt = (side, v) => `${side} ${money(v)}`;
function examQ(text, lines, opt = {}) {
  const inEntry = lines.map(l => l[0]);
  const a = opt.acct || (Math.random() < .22 ? pick(TEMPT.filter(x => !inEntry.includes(x))) : pick(inEntry));
  const line = lines.find(l => l[0] === a), amounts = lines.map(l => l[1] || l[2]), base = amounts[0];
  let right, cand;
  if (line) {
    const side = line[1] ? 'Debit' : 'Credit', other = side === 'Debit' ? 'Credit' : 'Debit', v = line[1] || line[2];
    right = sideTxt(side, v);
    cand = [sideTxt(other, v), ...shuffle([...[v * 1.2, v / 1.2, v * .2, v / 6].map(x => sideTxt(side, x)), ...amounts.map(x => sideTxt(side, x)), ...amounts.map(x => sideTxt(other, x)), NO_ENTRY])];
  } else {
    right = NO_ENTRY;
    cand = shuffle([...amounts.map(x => sideTxt('Debit', x)), ...amounts.map(x => sideTxt('Credit', x))]);
  }
  cand.push(...[base * 1.2, base / 1.2, base / 2].map(x => sideTxt(pick(['Debit', 'Credit']), x)));
  const seen = new Set([right]), W = [];
  for (const w of cand) if (!seen.has(w) && !/€0(\.00)?$/.test(w)) { seen.add(w); W.push(w); }
  const none = Math.random() < .15;
  const opts = shuffle(none ? W.slice(0, 4) : [right, ...W.slice(0, 3)]);
  opts.push(NONE);
  const ex = (line ? `${a}: ${line[1] ? 'debit' : 'credit'} ${money(line[1] || line[2])}.` : `${a} does not appear in this entry.`) + ` Full entry: ${entryText(lines)}.`;
  return { prompt: `${text}\nAccount: ${a}`, opts, a: none ? NONE : right, ex: (none ? `The right answer, ${right}, is not in the list. ` : '') + ex, src: opt.src, label: opt.label };
}
MT.exam = 'Exam format (entries)';
{ const order = ['exam', ...Object.keys(MT).filter(k => k !== 'exam')], copy = { ...MT }; Object.keys(MT).forEach(k => delete MT[k]); order.forEach(k => MT[k] = copy[k]); }
for (let i = 0; i < 10; i++) MCQ_GEN.push(['exam', () => { const c = pick(GEN)(); return examQ(c.text, c.lines); }]);

/* ================= MINI-CASES: a new company each time ================= */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function withSeed(seed, fn) { const old = Math.random; Math.random = mulberry32(seed); try { return fn(); } finally { Math.random = old; } }
const CO_NAMES = ['DataNest', 'CloudPeak', 'PixelForge', 'NetWise', 'CodeHarbor', 'ByteLine', 'SmartDesk', 'WebOrbit', 'AppSquare', 'LogicLeaf', 'SoftHarbor', 'BrightStack'];
function buildCase() {
  const name = pick(CO_NAMES), s = pick([7, 8, 9, 10]), M = 13 - s, mon = k => MONTHS[Math.min(11, s - 1 + k)];
  const T = []; const add = (m, text, lines) => { T.push({ n: T.length + 1, m, text, lines }); return T.length; };
  const C1 = rnd(40, 100, 5) * 1000, L1 = rnd(20, 80, 5) * 1000;
  add(mon(0), `Two partners create ${name}, an IT services company. One contributes €${n0(C1)} in cash (deposited in the bank), the other a plot of land valued at €${n0(L1)}.`, [['Cash', C1, 0], ['Property, Plant and Equipment', L1, 0], ['Capital', 0, C1 + L1]]);
  const n = pick([4, 5, 8, 10]), P = n * rnd(4, 10) * 1000, r = pick([3, 4, 5, 6]);
  add(mon(0), `${name} obtains a €${n0(P)} bank loan at ${r}% per year on the 1st of the month. Interest is paid on 31 December; the principal is repaid in ${n} equal annual instalments, the first on 31 December.`, [['Cash', P, 0], ['Bank Loan', 0, P]]);
  let L2 = 0;
  if (Math.random() < .6) { L2 = rnd(10, 40, 5) * 1000; add(mon(0), `${name} buys an adjoining plot of land for €${n0(L2)}, paid immediately (no VAT).`, [['Property, Plant and Equipment', L2, 0], ['Cash', 0, L2]]); }
  const X1 = rnd(5000, 20000, 500);
  add(mon(1), `${name} provides IT services for €${n0(X1)} (VAT excl.), paid immediately by the customers.`, [['Cash', X1 * 1.2, 0], ['Revenue', 0, X1], ['Output VAT', 0, X1 * .2]]);
  const A1 = rnd(600, 3600, 120);
  add(mon(1), `${name} pays an online advertising campaign: €${n0(A1)} (VAT incl.).`, [['Advertising Expense', A1 / 1.2, 0], ['Input VAT', A1 / 6, 0], ['Cash', 0, A1]]);
  const X2 = rnd(5000, 30000, 500);
  const t6 = add(mon(1), `${name} completes a project for €${n0(X2)} (VAT excl.). The customer will pay next month.`, [['Accounts Receivable', X2 * 1.2, 0], ['Revenue', 0, X2], ['Output VAT', 0, X2 * .2]]);
  const y = pick([3, 4, 5]), E = rnd(5, 20) * 1200, q = pick([2, 3, 4]);
  const t7 = add(mon(1), `On the 1st, ${name} buys computer equipment for €${n0(E)} (VAT excl.), payable in ${q} equal monthly instalments. It will be depreciated straight-line over ${y} years.`, [['Property, Plant and Equipment', E, 0], ['Input VAT', E * .2, 0], ['Accounts Payable', 0, E * 1.2]]);
  // sessions 6 and 7: a payment made in advance (prepaid) and cash received in advance (unearned), at least one of them
  let hasPre = Math.random() < .7; const hasUn = !hasPre || Math.random() < .7;
  const preIns = Math.random() < .5, PP = hasPre ? (preIns ? rnd(6, 18) * 120 : rnd(6, 18) * 240) : 0, Un = hasUn ? rnd(6, 24) * 600 : 0, kM = M - 1;
  if (hasPre) add(mon(1), preIns ? `On the 1st, ${name} pays €${n0(PP)} for twelve months of insurance (no VAT).` : `On the 1st, ${name} pays €${n0(PP)} (VAT excl.) for a twelve-month online advertising package.`,
    preIns ? [['Prepaid Expenses', PP, 0], ['Cash', 0, PP]] : [['Prepaid Expenses', PP, 0], ['Input VAT', PP * .2, 0], ['Cash', 0, PP * 1.2]]);
  if (hasUn) add(mon(1), `On the 1st, a customer pays €${n0(Un)} (VAT excl.) in advance for twelve months of IT support, starting that day.`, [['Cash', Un * 1.2, 0], ['Unearned Revenues', 0, Un], ['Output VAT', 0, Un * .2]]);
  const half = Math.random() < .4, got = half ? X2 * .6 : X2 * 1.2;
  add(mon(2), `The customer from transaction ${t6} pays ${half ? 'half of its invoice' : 'its invoice in full'} (${money(got)}).`, [['Cash', got, 0], ['Accounts Receivable', 0, got]]);
  const Q = E * 1.2 / q;
  add(mon(2), `${name} pays the first instalment for the equipment of transaction ${t7}.`, [['Accounts Payable', Q, 0], ['Cash', 0, Q]]);
  const U = rnd(240, 1200, 60);
  add(mon(2), `The electricity bill arrives: €${n0(U)} (VAT incl.), to be paid next month.`, [['Utilities Expense', U / 1.2, 0], ['Input VAT', U / 6, 0], ['Accounts Payable', 0, U]]);
  const X3 = rnd(3000, 20000, 500);
  add('December', `${name} invoices a new project for €${n0(X3)} (VAT excl.). Payment is due in January.`, [['Accounts Receivable', X3 * 1.2, 0], ['Revenue', 0, X3], ['Output VAT', 0, X3 * .2]]);
  const Sv = rnd(15, 60) * 100;
  add('December', `${name} pays salaries of €${n0(Sv)}.`, [['Salary Expense', Sv, 0], ['Cash', 0, Sv]]);
  const R = rnd(8, 25) * 100;
  add('31 December', `${name} pays the office rent for its ${M} months of activity at €${n0(R)} per month (VAT excl.).`, [['Rent Expense', R * M, 0], ['Input VAT', R * M * .2, 0], ['Cash', 0, R * M * 1.2]]);
  const I = P * r / 100 * M / 12;
  add('31 December', `${name} pays the loan interest for ${M} months.`, [['Interest Expense', I, 0], ['Cash', 0, I]]);
  add('31 December', `${name} repays the first loan instalment.`, [['Bank Loan', P / n, 0], ['Cash', 0, P / n]]);
  const D = E / y / 12 * kM;
  add('31 December', `Record this year's depreciation of the equipment of transaction ${t7}.`, [['Depreciation Expense', D, 0], ['Accumulated Depreciation', 0, D]]);
  const PU = PP / 12 * kM, UE = Un / 12 * kM;
  if (hasPre) add('31 December', `Record the ${preIns ? 'insurance' : 'advertising'} used up this year (${kM} of the twelve months paid in advance).`, [[preIns ? 'Insurance Expense' : 'Advertising Expense', PU, 0], ['Prepaid Expenses', 0, PU]]);
  if (hasUn) add('31 December', `Record the IT support revenue earned this year (${kM} of the twelve months paid in advance).`, [['Unearned Revenues', UE, 0], ['Revenue', 0, UE]]);
  const O = X1 * .2 + X2 * .2 + X3 * .2 + Un * .2, Iv = A1 / 6 + E * .2 + U / 6 + R * M * .2 + (hasPre && !preIns ? PP * .2 : 0);
  add('31 December', 'Record the VAT position: Output VAT against Input VAT.', O >= Iv ? [['Output VAT', O, 0], ['Input VAT', 0, Iv], ['VAT Payable', 0, O - Iv]] : [['Output VAT', O, 0], ['VAT Receivable', Iv - O, 0], ['Input VAT', 0, Iv]]);
  const rev = X1 + X2 + X3 + UE, exp = A1 / 1.2 + U / 1.2 + Sv + R * M + I + D + PU, PBT = rev - exp;
  if (PBT < 2000) return null;
  const Tx = PBT * .25, NI = PBT - Tx;
  add('31 December', 'Record corporate income tax: 25% of profit before tax, payable next year.', [['Income Tax Expense', Tx, 0], ['Other Liabilities', 0, Tx]]);
  const B = {}; let run = 0, minCash = Infinity;
  T.forEach(t => t.lines.forEach(([a, d, c]) => { B[a] = (B[a] || 0) + d - c; if (a === 'Cash') { run += d - c; minCash = Math.min(minCash, run); } }));
  if (minCash < 0) return null;
  return { name, s, M, T, n, P, r, E, y, q, kM, D, hasPre, preIns, PP, PU, Un, UE, X1, X2, X3, half, got, Q, U, Sv, R, I, C1, L1, L2, A1, O, Iv, Tx, PBT, NI, rev, exp, B };
}
function makeCase(seed) { return withSeed(seed, () => { for (let k = 0; k < 200; k++) { const c = buildCase(); if (c) return c; } return null; }); }
function caseSheet(C) {
  const b = a => C.B[a] || 0;
  const assets = [['Property, Plant and Equipment', b('Property, Plant and Equipment')], ['Less: Accumulated Depreciation', b('Accumulated Depreciation')]];
  if (b('Prepaid Expenses')) assets.push(['Prepaid Expenses', b('Prepaid Expenses')]);
  assets.push(['Accounts Receivable', b('Accounts Receivable')]);
  if (b('VAT Receivable')) assets.push(['VAT Receivable', b('VAT Receivable')]);
  assets.push(['Cash', b('Cash')]);
  const liab = [['Capital', -b('Capital')], ['Net Income', C.NI], ['Bank Loan', -b('Bank Loan')], ['Accounts Payable', -b('Accounts Payable')]];
  if (b('Unearned Revenues')) liab.push(['Unearned Revenues', -b('Unearned Revenues')]);
  liab.push(['Other Liabilities', -b('Other Liabilities')]);
  if (b('VAT Payable')) liab.push(['VAT Payable', -b('VAT Payable')]);
  return { assets, liab, TA: assets.reduce((x, y) => x + y[1], 0), TL: liab.reduce((x, y) => x + y[1], 0) };
}
function caseQuestions(C) {
  const qs = [];
  C.T.forEach(t => {
    const head = `T${t.n} · ${t.m}: ${t.text}`, used = new Set();
    for (let j = 0; j < 2; j++) {
      const inEntry = t.lines.map(l => l[0]).filter(a => !used.has(a));
      const acct = (j === 1 && Math.random() < .3) || !inEntry.length ? pick(TEMPT.filter(x => !t.lines.some(l => l[0] === x) && !used.has(x))) : pick(inEntry);
      used.add(acct); qs.push({ ...examQ(head, t.lines, { acct, src: 'Journal entries' }), tn: t.n });
    }
  });
  const b = a => C.B[a] || 0, cash = b('Cash'), ar = b('Accounts Receivable'), ppe = b('Property, Plant and Equipment'), ap = -b('Accounts Payable'), vat = Math.abs(C.O - C.Iv);
  const bs = (item, val, traps, ex) => { const q = numQ(`Balance sheet at 31 December · ${item}`, val, traps, ex); q.src = 'Balance sheet'; q.tn = 'bs'; q.item = item; return q; };
  qs.push(
    bs('Cash', cash, [cash + C.P / C.n, cash + C.I, cash - C.got, cash + C.Q, cash + C.R * C.M * .2], `Sum of every cash movement (see the cash lines of the solution): ${money(cash)}.`),
    bs('Accounts Receivable', ar, [C.X2 * 1.2 + C.X3 * 1.2, C.X3, ar / 1.2, C.X3 * 1.2 + C.X2], `Invoices still unpaid, VAT included: ${money(ar)}.`),
    bs('Property, Plant and Equipment (gross)', ppe, [ppe + C.E * .2, ppe - C.L1, ppe - C.D, C.L1 + C.E], `Land ${n0(C.L1)}${C.L2 ? ' + land ' + n0(C.L2) : ''} + equipment ${n0(C.E)} (VAT excl.) = ${money(ppe)}.`),
    bs('Accumulated Depreciation', C.D, [C.E / C.y, C.E / C.y / 12, C.E / C.y / 12 * (C.kM + 1), C.E * 1.2 / C.y / 12 * C.kM], `${n0(C.E)} ÷ ${C.y} ÷ 12 × ${C.kM} months = ${money(C.D)} (land is not depreciated).`),
    bs(C.O >= C.Iv ? 'VAT Payable' : 'VAT Receivable', vat, [C.O + C.Iv, C.O, C.Iv, vat * 1.2], `Output VAT ${money(C.O)} − Input VAT ${money(C.Iv)}.`),
    bs('Accounts Payable', ap, [C.E * 1.2 + C.U, C.E * 1.2 - C.Q, C.E - C.Q / 1.2 + C.U / 1.2, C.U], `Equipment ${money(C.E * 1.2)} − instalment paid ${money(C.Q)} + electricity bill ${money(C.U)} = ${money(ap)}.`),
    bs('Bank Loan', C.P - C.P / C.n, [C.P, C.P - C.P / C.n - C.I, C.P / C.n, C.P + C.I], `${n0(C.P)} − ${money(C.P / C.n)} repaid. Interest does not change the loan.`),
    bs('Capital', C.C1 + C.L1, [C.C1, C.C1 + C.L1 + C.L2, C.C1 + C.L1 + C.NI, C.L1], `Cash ${n0(C.C1)} + land ${n0(C.L1)} contributed by the partners${C.L2 ? '; the land bought later does not change Capital' : ''}.`),
    bs('Net Income', C.NI, [C.PBT, (C.PBT + C.D) * .75, (C.PBT + C.I) * .75, C.rev * .75], `Revenue ${money(C.rev)} − expenses ${money(C.exp)} = profit before tax ${money(C.PBT)}; minus 25% tax = ${money(C.NI)}.`),
    ...(C.hasPre ? [bs('Prepaid Expenses', C.PP - C.PU, [C.PP, C.PU, C.PP * 1.2 - C.PU, C.PP - C.PU * 2], `${money(C.PP)} paid in advance − ${money(C.PU)} used up (${C.kM} of 12 months) = ${money(C.PP - C.PU)} still prepaid, an asset.`)] : []),
    ...(C.Un ? [bs('Unearned Revenues', C.Un - C.UE, [C.Un, C.UE, C.Un * 1.2 - C.UE, C.Un - C.UE * 2], `${money(C.Un)} received in advance − ${money(C.UE)} earned (${C.kM} of 12 months) = ${money(C.Un - C.UE)} still unearned, a liability (the service is still owed).`)] : []),
    bs('Other Liabilities', C.Tx, [C.PBT * .2, C.NI * .25, C.PBT * .75, (C.PBT + C.D) * .25], `25% × ${money(C.PBT)} = ${money(C.Tx)}.`));
  return qs;
}
function caseSolution(C) {
  const out = [h('h3', { text: 'Solution' })];
  C.T.forEach(t => out.push(h('div', { class: 'sheet stack', style: 'gap:8px' }, h('span', { class: 'label', text: `T${t.n} · ${t.m}` }), h('p', { style: 'margin:0', text: t.text }), jtable(t.lines))));
  const exps = Object.keys(ACCT).filter(a => ACCT[a] === 'expense' && a !== 'Income Tax Expense' && C.B[a]);
  const isT = h('tbody', null,
    h('tr', null, h('td', { class: 'acct', text: 'Revenue' }), h('td', { class: 'n', text: fmt(C.rev) })),
    ...exps.map(a => h('tr', null, h('td', { class: 'acct', text: a }), h('td', { class: 'n', text: paren(-C.B[a]) }))),
    h('tr', { class: 'sub' }, h('td', { text: 'Profit before tax' }), h('td', { class: 'n', text: fmt(C.PBT) })),
    h('tr', null, h('td', { text: 'Income tax expense (25%)' }), h('td', { class: 'n', text: paren(-C.Tx) })),
    h('tr', { class: 'tot' }, h('td', { text: 'Net income' }), h('td', { class: 'n', text: fmt(C.NI) })));
  const sh = caseSheet(C);
  const bsT = h('tbody', null,
    h('tr', { class: 'head' }, h('td', { text: 'Assets' }), h('td')), ...sh.assets.map(([l, v]) => h('tr', null, h('td', { class: 'acct', text: l }), h('td', { class: 'n', text: paren(v) }))),
    h('tr', { class: 'tot' }, h('td', { text: 'Total assets' }), h('td', { class: 'n', text: fmt(sh.TA) })),
    h('tr', { class: 'head' }, h('td', { text: 'Liabilities and equity' }), h('td')), ...sh.liab.map(([l, v]) => h('tr', null, h('td', { class: 'acct', text: l }), h('td', { class: 'n', text: paren(v) }))),
    h('tr', { class: 'tot' }, h('td', { text: 'Total liabilities and equity' }), h('td', { class: 'n', text: fmt(sh.TL) })));
  const tbl = (head, tb) => h('div', { class: 'tw' }, h('table', { class: 'jt' }, h('thead', null, h('tr', null, h('th', { text: head }), h('th', { class: 'n', text: '€' }))), tb));
  out.push(h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: `Income statement · 1 ${MONTHS[C.s - 1]} – 31 December` }), tbl('Item', isT)),
    h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Balance sheet · 31 December' }), tbl('Item', bsT),
      h('p', { class: 'muted', text: `Check: total assets ${fmt(sh.TA)} = total liabilities and equity ${fmt(sh.TL)}.` })));
  return out;
}

/* ================= MCQ: the exam exercise, laid out like a full case ================= */
// A new company each time: its transactions on the case sheet, every question beside it. No score while answering;
// Submit gives the mark, the corrections and the full solution. The case and its questions come from one seed, so an
// exam in progress (S.mcqx: seed, answers, time) survives a reload. MCQ_V marks the generator: raise it whenever makeCase,
// caseQuestions, examQ or numQ change, or a saved exam would come back with other questions under its answers.
const MCQ_V = 2;
function mcqExam(seed) { const C = makeCase(seed); return { C, qs: withSeed(seed + 7, () => caseQuestions(C)) }; }
VIEWS.mcq = function () {
  const wrap = h('section', null);
  let timer = null;
  const setTop = () => { const t = $('.top'); document.documentElement.style.setProperty('--toph', (t ? t.offsetHeight : 100) + 'px'); };
  window.addEventListener('resize', setTop);
  cleanup.push(() => { clearInterval(timer); window.removeEventListener('resize', setTop); save(); });
  const fresh = () => { S.mcqx = { v: MCQ_V, seed: Math.floor(Math.random() * 1e9), ans: {}, sec: 0, done: false }; save(); };
  if (!S.mcqx || S.mcqx.seed == null || S.mcqx.v !== MCQ_V) fresh();
  // a new case: back to the top, keyboard focus on the exercise's heading
  const restart = () => { fresh(); draw(); window.scrollTo(0, 0); const t = wrap.querySelector('.fx-bar h2'); if (t) t.focus({ preventScroll: true }); };

  function draw() {
    clearInterval(timer);
    const st = S.mcqx, { C, qs } = mcqExam(st.seed), N = qs.length, done = !!st.done;
    const answered = () => Object.keys(st.ans).filter(k => st.ans[k] != null).length;
    const clock = h('span', { class: 'fx-clock' });
    const showClock = () => { clock.textContent = '⏱ ' + fxTime(st.sec); };
    showClock();
    if (!done) {
      let tick = 0;
      timer = setInterval(() => { if (document.visibilityState !== 'visible') return; st.sec++; showClock(); if (++tick % 15 === 0) save(); }, 1000);
    }
    let ask = null;
    const newCase = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
      if (done || !answered()) { restart(); return; }
      if (ask) return;
      ask = h('span', { class: 'confirm' }, 'Start a new case? Your answers will be lost.',
        h('button', { class: 'btn small', type: 'button', onclick: restart }, 'New case'),
        h('button', { class: 'btn small ghost', type: 'button', onclick: () => { ask.remove(); ask = null; } }, 'Cancel'));
      newCase.after(ask);
    } }, 'New case');

    /* ---- case sheet ---- */
    const sheetTx = {};
    const sheet = h('aside', { class: 'fx-sheet', 'aria-label': 'Case sheet' },
      h('span', { class: 'label', text: 'Case sheet' }),
      h('h3', { class: 'fx-sname', text: C.name }),
      h('p', { class: 'fx-intro', text: `${C.name} starts its activity on 1 ${MONTHS[C.s - 1]}. VAT rate: 20%. The year ends on 31 December. Corporate income tax: 25% of profit before tax.` }),
      C.T.flatMap((t, i) => [i && C.T[i - 1].m === t.m ? null : h('div', { class: 'fx-month', text: t.m }),
        sheetTx[t.n] = h('div', { class: 'fx-tx', role: 'button', tabindex: '0', 'data-k': t.n, 'aria-label': `Go to the questions on transaction ${t.n}`,
          onclick: () => goTx(t.n), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTx(t.n); } } },
          h('span', { class: 'fx-txn', text: String(t.n) }), h('p', { text: t.text }))]));

    /* ---- questions ---- */
    const isRight = k => st.ans[k] === qs[k].a;
    const cards = qs.map((q, k) => {
      const bs = q.tn === 'bs', what = bs ? q.item : q.prompt.split('\nAccount: ')[1];
      const head = bs ? 'Balance sheet at 31 December' : `Transaction ${q.tn} · ${C.T[q.tn - 1].m}`;
      const mine = st.ans[k], state = !done ? '' : mine == null ? ' skip' : isRight(k) ? ' ok' : ' no';
      const id = 'mq-' + k, opts = h('div', { class: 'opts', role: 'group', 'aria-labelledby': `${id}-n ${id}-r ${id}-q` }, q.opts.map((o, j) => {
        const b = h('button', { class: 'opt', type: 'button', 'data-o': o, 'aria-pressed': String(mine === o), disabled: done, onclick: () => choose(k, o, opts) },
          h('span', { class: 'k', text: 'ABCDE'[j] }), h('span', { class: 'grow', text: o }));
        if (!done) { if (mine === o) b.classList.add('picked'); }
        else if (o === q.a) { b.classList.add('right'); b.append(h('span', { class: 'tag-ok', text: mine === o ? '✓ Your answer' : '✓ Right answer' })); }
        else if (o === mine) { b.classList.add('wrong'); b.append(h('span', { class: 'tag-no', text: '✗ Your answer' })); }
        else b.classList.add('dim');
        return b;
      }));
      // on phones and tablets the case sheet is a separate pane: the first question on a transaction repeats its text
      const first = !bs && (!k || qs[k - 1].tn !== q.tn);
      return h('article', { class: 'mq' + state, id, 'data-tn': q.tn },
        h('div', { class: 'mq-head' }, h('span', { class: 'mq-n', id: id + '-n', text: String(k + 1) }), h('span', { class: 'mq-ref', id: id + '-r', text: head })),
        first ? h('p', { class: 'fx-ctext', text: C.T[q.tn - 1].text }) : null,
        h('p', { class: 'mq-q', id: id + '-q' }, bs ? 'Amount of ' : 'Entry for ', h('b', { text: what }), bs ? '' : ' in this transaction'),
        opts,
        done ? h('p', { class: 'mq-ex', text: q.ex }) : null);
    });
    const count = h('span', { class: 'mq-count' });
    const showCount = () => { count.textContent = `${answered()} / ${N} answered`; };
    function choose(k, o, opts) {
      if (st.done) return;
      st.ans[k] = o; save();
      // the option's own value, not its text (the text may be shown in French)
      opts.querySelectorAll('.opt').forEach(b => { const on = b.dataset.o === o; b.classList.toggle('picked', on); b.setAttribute('aria-pressed', String(on)); });
      showCount();
    }
    const foot = h('div', { class: 'mq-foot' });
    function drawFoot(confirming) {
      const left = N - answered();
      if (confirming && left) {
        foot.replaceChildren(h('span', { class: 'grow' }, `${left} question${left > 1 ? 's are' : ' is'} not answered.`),
          h('button', { class: 'btn small', type: 'button', onclick: () => drawFoot(false) }, 'Keep answering'),
          h('button', { class: 'btn primary small', type: 'button', onclick: submit }, 'Submit anyway'));
        return;
      }
      showCount();
      foot.replaceChildren(count, h('span', { class: 'grow' }), h('button', { class: 'btn primary', type: 'button', onclick: () => N - answered() ? drawFoot(true) : submit() }, 'Submit'));
    }
    function submit() {
      const correct = qs.filter((q, k) => isRight(k)).length, p = pct(correct, N);
      st.done = true; st.score = correct;
      if (S.mcqBestPct == null || p > S.mcqBestPct) S.mcqBestPct = p;
      save();
      window.trackEvent && window.trackEvent('fa-mcq', 'Finished: fa-mcq');
      window.RH && RH.progress && RH.progress.record({ course: 'fa', mode: 'mcq', score: correct, max: N });   // for the account dashboard
      draw(); window.scrollTo(0, 0);
      const res = wrap.querySelector('.mq-result'); if (res) res.focus({ preventScroll: true });   // the mark is read out first
    }

    /* ---- result (after Submit) ---- */
    let result = null;
    if (done) {
      const correct = qs.filter((q, k) => isRight(k)).length, skipped = N - answered(), wrong = N - correct - skipped;
      const sol = h('div', { class: 'stack' }); let shown = false;
      const solBtn = h('button', { class: 'btn', type: 'button', onclick: () => { shown = !shown; solBtn.textContent = shown ? 'Hide the solution' : 'Show the solution'; sol.replaceChildren(...(shown ? caseSolution(C) : [])); } }, 'Show the solution');
      result = h('div', { class: 'sheet stack mq-result', tabindex: '-1' },
        h('span', { class: 'label', text: `MCQ · ${C.name} · result` }),
        h('div', { class: 'row' }, h('span', { class: 'score', text: `${correct} / ${N}` }), h('span', { class: 'muted', text: `${pct(correct, N)}% · ${fxTime(st.sec)}` })),
        h('div', { class: 'row' }, h('span', { class: 'pill-ok big', text: `✓ ${correct} right` }), h('span', { class: 'pill-no big', text: `✗ ${wrong} wrong` }),
          skipped ? h('span', { class: 'pill-skip big', text: `– ${skipped} not answered` }) : null),
        h('p', { class: 'muted', text: `Best: ${S.mcqBestPct}%` }),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: restart }, 'New case'), solBtn),
        sol);
    }

    /* ---- layout: case sheet | questions, a switch between them on phones ---- */
    const ans = h('div', { class: 'fx-ans mq-list' }, result, cards, done ? null : foot);
    const swSheet = h('button', { class: 'fx-sw', type: 'button', onclick: () => setPane('sheet') }, 'Case sheet');
    const swAns = h('button', { class: 'fx-sw', type: 'button', onclick: () => setPane('ans') }, done ? 'Corrections' : `Questions (${N})`);
    const split = h('div', { class: 'fx-split' }, sheet, ans);
    function setPane(p) { split.dataset.pane = p; swSheet.setAttribute('aria-pressed', String(p === 'sheet')); swAns.setAttribute('aria-pressed', String(p === 'ans')); }
    setPane(done ? 'ans' : 'sheet');
    function goTx(n) {
      if (fxPhone()) setPane('ans');
      Object.values(sheetTx).forEach(e => e.classList.toggle('on', e === sheetTx[n]));
      const c = ans.querySelector(`.mq[data-tn="${n}"]`); if (c) c.scrollIntoView({ block: 'start' });
    }
    if (!done) drawFoot(false);
    wrap.replaceChildren(
      h('div', { class: 'stack' },
        h('div', { class: 'fx-bar' }, h('h2', { class: 'grow', text: 'MCQ', tabindex: '-1' }), clock, newCase),
        h('p', { class: 'muted', text: `The exam exercise: a new company, its transactions on the case sheet and ${N} questions on the entries and the balance sheet. Answers and score only after Submit, like the exam.` })),
      h('div', { class: 'fx-switch' }, swSheet, swAns),
      split);
    requestAnimationFrame(setTop);
  }
  draw();
  return wrap;
};
