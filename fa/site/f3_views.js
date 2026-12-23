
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
  let confirmBox = null;
  const prog = RH.learn.stats(S, CHAPTERS);
  const resetBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('span', { class: 'confirm' }, 'Erase your progress on this device?',
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = { fc: {}, drills: {}, mcqBestPct: null, spotBest10: null, trained: 0, streak: 0, bestStreak: 0, caseShown: {}, theme: S.theme, done: {}, pct: 0, weak: {} }; save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  return h('section', null,
    h('div', { class: 'rh-hero wide stack', id: 'hero' },
      h('h1', { text: 'Financial Accounting' }),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { if (prog.pct > 0) { S.chap = prog.next ? prog.next.chap : CHAPTERS[0].id; RH.learn.jump(prog.next ? prog.next.at : null); save(); } go('learn'); } },
          prog.pct > 0 ? `Continue learning · ${prog.pct}%` : 'Start learning'),
        h('button', { class: 'btn', type: 'button', onclick: () => go('exercises') }, 'Exercises')),
      ),
    h('div', { class: 'progress' }, resetBtn));
};

function tile(l, v) { return h('div', { class: 'tile' }, h('span', { class: 'label', text: l }), h('span', { class: 'v', text: v })); }

/* ================= LEARN (chapters you open one at a time) ================= */
const TX = n => TXNS.find(t => t.n === n);
const CHAPTERS = [
{ id: 'eq', title: 'The accounting equation', key: 'Assets = Liabilities + Equity, after every single transaction.', sections: [
  { t: 'What the balance sheet shows', b: [
    ['p', 'The balance sheet is a photo of the company at one date. On one side, what the company controls: its assets. On the other side, where the money for those assets came from: what it owes to others (liabilities) and what belongs to its owners (equity).'],
    ['table', ['Part', 'What it is', 'Examples'], [['Assets', 'What the company controls and will use', 'Cash, receivables, land, equipment, recoverable VAT'], ['Liabilities', 'What it owes to others', 'Bank loan, suppliers, VAT due, income tax due'], ['Equity', 'What belongs to the owners', 'Capital contributed + net income of the year']]]] },
  { t: 'Every transaction keeps it balanced', b: [
    ['p', 'Every transaction changes at least two items, so both sides always stay equal. You can check your entries with this table:'],
    ['table', ['Transaction', 'Assets', 'Liabilities', 'Equity'], [['Partners contribute cash', '↑', '', '↑'], ['The company takes a bank loan', '↑', '↑', ''], ['It buys land for cash', '↑ and ↓', '', ''], ['It pays a supplier it owed', '↓', '↓', ''], ['It earns revenue', '↑', '', '↑'], ['It pays an expense', '↓', '', '↓']]],
    ['tip', 'Revenue and expenses are parts of equity: revenue increases it, expenses decrease it. At year-end their difference, the net income, is added to equity.'],
    ['example', 'Case Co at 31 December 2026', 'Assets 215,533.33 = liabilities 66,533.33 + equity 149,000 (capital 120,000 + net income 29,000).']] }
] },
{ id: 'rec', title: 'Debit, credit and journal entries', key: 'DEA–LER: debits increase Expenses and Assets; credits increase Liabilities, Equity and Revenue. Then write each entry step by step.', sections: [
  { t: 'Two columns, two meanings', b: [
    ['p', 'Every account has two columns: debit on the left, credit on the right. The words have no "good" or "bad" meaning: they only say on which side the amount goes. Whether a debit means "up" or "down" depends on the type of account.'],
    ['dc'],
    ['p', 'Why is an expense a debit? Because an expense reduces equity, and equity decreases on the debit side. Why is revenue a credit? Because it increases equity, which increases on the credit side.']] },
  { t: 'Rules and mistakes', b: [
    ['list', ['In every entry, total debits = total credits.', 'Cash comes in → debit Cash. Cash goes out → credit Cash.', 'Accumulated depreciation is a contra-asset: it is deducted from PPE, so it increases on the credit side.', 'A balance on the "wrong" side is a sign of an error (for example, a credit balance on Cash).']],
    ['mistakes', ['Thinking that "credit" means money received: receiving money is a debit to Cash.', 'Debiting revenue when a customer pays: revenue is always credited.', 'Forgetting that the two sides of an entry must balance.']]] },
  { t: 'Six steps', b: [
    ['steps', [['Read', 'What happened? What came in, what went out, and with whom: a customer, a supplier, a lender, an owner or the State?'], ['Name the accounts', 'Choose each account and its type: asset, liability, equity, revenue or expense.'], ['Up or down', 'Does each account increase or decrease?'], ['Debit or credit', 'Apply DEA–LER to turn "up/down" into "debit/credit".'], ['Check VAT', 'Is the amount VAT excl. or incl.? Does VAT apply at all?'], ['Compute and balance', 'Work out each amount, then check that total debits = total credits.']]]] },
  { t: 'Worked example: transaction 4', b: [
    ['example', 'Case Co transaction 4', 'Case Co does €8,000 of IT work (VAT excluded) and the customer pays at once.'],
    ['reason', 4],
    ['calc', CALC[4]],
    ['entry', 4],
    ['tip', 'Final check: the equation still holds. Assets +9,600 (cash) = liabilities +1,600 (VAT owed to the State) + equity +8,000 (revenue).']] }
] },
{ id: 'vat', title: 'VAT at 20%', key: 'Excl. → incl.: × 1.2 · Incl. → excl.: ÷ 1.2 · VAT inside an incl. amount: ÷ 6.', sections: [
  { t: 'What VAT is in the accounts', b: [
    ['p', 'The company collects VAT on its sales on behalf of the State (Output VAT, a liability) and recovers the VAT it pays on its purchases (Input VAT, an asset). VAT never belongs to the company: it is never revenue and never an expense.'],
    ['table', ['You have…', 'You want…', 'Do this'], [['Amount VAT excl.', 'Amount VAT incl.', '× 1.2'], ['Amount VAT incl.', 'Amount VAT excl.', '÷ 1.2'], ['Amount VAT excl.', 'The VAT', '× 20%'], ['Amount VAT incl.', 'The VAT inside it', '÷ 6']]]] },
  { t: 'Recording VAT', b: [
    ['example', 'A sale, VAT excluded (T4)', 'Services €8,000 excl. VAT, paid at once: the customer pays 9,600.'],
    ['entry', 4],
    ['example', 'A purchase, VAT included (T5)', 'Online marketing €2,400 incl. VAT, paid at once: 2,400 ÷ 1.2 = 2,000 expense, 2,400 ÷ 6 = 400 recoverable VAT.'],
    ['entry', 5],
    ['example', 'Year-end VAT position (T20)', 'Output VAT 11,600 − Input VAT 5,533.33 = 6,066.67 owed to the State. Both VAT accounts are closed; only VAT Payable remains on the balance sheet.'],
    ['entry', 20]] },
  { t: 'Rules and mistakes', b: [
    ['list', ['Revenue and expenses are always recorded excluding VAT.', 'Receivables and payables include VAT: they are the full amount owed.', 'No VAT on salaries, loans, interest, loan repayments or capital contributions.', 'If Input VAT is bigger than Output VAT, the difference is a VAT receivable (the State owes the company).']],
    ['mistakes', ['Reading a VAT-incl. amount as VAT excl. (adding 20% again), or the reverse.', 'Swapping Input VAT and Output VAT.', 'Adding VAT to salaries.', 'Computing VAT on only part of the amount (one month of rent instead of all of them).']]] }
] },
{ id: 'ltd', title: 'Loans, fixed assets and depreciation', key: 'Interest = principal × annual rate × months ÷ 12 → an expense. Depreciation = (cost − residual value) ÷ useful life, monthly = annual ÷ 12.', sections: [
  { t: 'Borrowing and repaying', b: [
    ['p', 'Borrowing brings cash in and creates a liability: a loan is never revenue. Afterwards there are two different flows. Interest is the cost of borrowing: it is an expense. Repaying the principal only gives back what was borrowed: it reduces the Bank Loan and is not an expense.'],
    ['table', ['Event', 'Entry'], [['Receive the loan', 'Dr Cash / Cr Bank Loan'], ['Pay interest', 'Dr Interest Expense / Cr Cash'], ['Repay an instalment of principal', 'Dr Bank Loan / Cr Cash']]]] },
  { t: 'Worked example: transactions 16 and 17', b: [
    ['example', 'Case Co transactions 16 and 17', 'Loan 50,000 at 6% per year since 1 September: 50,000 × 6% × 4/12 = 1,000 of interest. First of 5 equal annual instalments: 50,000 ÷ 5 = 10,000, so 40,000 remains.'],
    ['entry', 16],
    ['entry', 17],
    ['list', ['After a repayment, interest is computed on the remaining principal.', 'A stricter balance sheet splits the loan: the part due within 12 months (10,000) is current, the rest (30,000) non-current.']],
    ['mistakes', ['Debiting interest to the Bank Loan account.', 'Treating the principal repayment as an expense.', 'Forgetting to prorate the annual rate (× months ÷ 12).']]] },
  { t: 'Cost and depreciation', b: [
    ['p', 'Land, buildings and equipment that the company uses for several years are assets (Property, Plant and Equipment). They are recorded at cost, excluding recoverable VAT. Depreciation spreads that cost over the years of use: each year, part of the cost becomes an expense.'],
    ['example', 'Case Co transaction 19', 'Equipment bought for 12,000 (excl. VAT) on 1 November, useful life 3 years, no residual value: 12,000 ÷ 3 = 4,000 per year = 333.33 per month. November and December = 2 months = 666.67.'],
    ['entry', 19]] },
  { t: 'On the balance sheet', b: [
    ['table', ['On the balance sheet', '€'], [['Property, Plant and Equipment (cost)', '117,000.00'], ['Less: accumulated depreciation', '(666.67)'], ['Net book value', '116,333.33']]],
    ['list', ['Land is not depreciated: it does not wear out.', 'Accumulated depreciation is a contra-asset: it grows on the credit side and is deducted from PPE.', 'Net book value = cost − accumulated depreciation.', 'Count the months from the purchase date to the year-end.']],
    ['mistakes', ['One month of depreciation instead of the number of months used.', 'Depreciating land.', 'Including the VAT in the cost of the asset.', 'Crediting PPE directly instead of Accumulated Depreciation.']]] }
] },
{ id: 'adj', title: 'Accruals and year-end adjustments', key: 'Record revenue when the work is done and expenses when incurred, not when cash moves. At year-end, prepaid and unearned items move to the income statement, and inventory to cost of goods sold.', sections: [
  { t: 'Record when the work is done', b: [
    ['p', 'The date of the payment does not decide when something is recorded. Revenue belongs to the period in which the work is done; an expense belongs to the period in which the service is received or used. The cash can come later: it is then a receivable (the customer owes the company) or a payable (the company owes its supplier).'],
    ['table', ['Situation', 'What you record'], [['Work done, customer pays later', 'Dr Accounts Receivable (incl. VAT) / Cr Revenue / Cr Output VAT'], ['Later, the customer pays', 'Dr Cash / Cr Accounts Receivable: no new revenue, no new VAT'], ['Bill received, paid later', 'Dr Expense + Dr Input VAT / Cr Accounts Payable (incl. VAT)'], ['Later, the supplier is paid', 'Dr Accounts Payable / Cr Cash: no new expense']]],
    ['tip', 'The case simplifies the rent: it is recorded only when it is paid on 31 December.'],
    ['mistakes', ['Recording revenue (and VAT) again when the customer pays.', 'Recording the expense again when the supplier is paid.', 'Waiting for the payment to record revenue or an expense.']]] },
  { t: 'Paid before it is used', b: [
    ['p', 'Prepaid expenses are advance cash payments that will ultimately become expenses. The cash leaves before the expense is recognised, so the payment is not an expense yet: it is an asset, because the company has paid for something it has not used yet.'],
    ['table', ['Cash is paid or received…', 'Expense side', 'Revenue side'], [['before the expense or revenue is recognised', 'Prepaid Expenses', 'Unearned Revenues'], ['after the expense or revenue is recognised', 'Accrued Expenses (not covered here)', 'Accrued Revenues (not covered here)']]],
    ['table', ['When', 'Entry'], [['The payment is made in advance', 'Dr Prepaid Expenses (+ Dr Input VAT if there is VAT) / Cr Cash'], ['At year-end (adjusting entry), for the months used', 'Dr the expense (Rent, Insurance, Advertising) / Cr Prepaid Expenses']]],
    ['example', 'Rent paid six months in advance', 'On 1 September, a shop pays six months of rent in advance: 6 × 1,000 = 6,000 (VAT excl.), so 7,200 with VAT.'],
    ['jt', [['Prepaid Expenses', 6000, 0], ['Input VAT', 1200, 0], ['Cash', 0, 7200]]]] },
  { t: 'Prepaid: month by month and the year-end entry', b: [
    ['table', ['Month-by-month', 'Rent used', 'Still prepaid'], [['September', '1,000', '5,000'], ['October', '1,000', '4,000'], ['November', '1,000', '3,000'], ['December', '1,000', '2,000']]],
    ['p', 'On 31 December, four months have been used: 6,000 ÷ 6 × 4 = 4,000.'],
    ['jt', [['Rent Expense', 4000, 0], ['Prepaid Expenses', 0, 4000]]],
    ['p', 'No cash moves in the adjusting entry. 2,000 stays on the balance sheet as a current asset, Prepaid Expenses (two months of rent that belong to next year).'],
    ['tip', 'The slides define prepaid expenses but do not say how VAT is handled. In the exercises of this site, the VAT on a prepayment is recorded when the cash moves (Input VAT), like any invoice, and the adjusting entry has no VAT. Insurance carries no VAT.'],
    ['mistakes', ['Recording the whole payment as an expense at once.', 'Forgetting the adjusting entry: expenses are too low and assets too high.', 'Crediting Cash again in the adjusting entry: nothing is paid.', 'Adding VAT to the adjusting entry.']]] },
  { t: 'Received before it is earned', b: [
    ['p', 'Unearned revenues are cash received from customers before any services or goods are provided. The company has the cash but has not earned it yet: it still owes the service. So it is a liability, not revenue.'],
    ['table', ['When', 'Entry'], [['Cash is received in advance', 'Dr Cash / Cr Unearned Revenues / Cr Output VAT (if there is VAT)'], ['At year-end (adjusting entry), for the months served', 'Dr Unearned Revenues / Cr Revenue']]],
    ['example', 'A twelve-month membership paid in advance', 'On 1 December, members pay 2,400 (VAT excl.) for twelve months of service: 2,400 + 480 of VAT = 2,880 received.'],
    ['jt', [['Cash', 2880, 0], ['Unearned Revenues', 0, 2400], ['Output VAT', 0, 480]]]] },
  { t: 'Unearned: month by month and the year-end entry', b: [
    ['table', ['Month-by-month', 'Revenue earned', 'Still unearned'], [['December', '200', '2,200'], ['January', '200', '2,000'], ['February', '200', '1,800']]],
    ['p', 'On 31 December, one month has been served: 2,400 ÷ 12 × 1 = 200.'],
    ['jt', [['Unearned Revenues', 200, 0], ['Revenue', 0, 200]]],
    ['p', 'No cash moves in the adjusting entry. 2,200 stays on the balance sheet as a liability: the company still owes 11 months of service. If nothing has been delivered by the year-end, nothing is earned: there is no adjusting entry.'],
    ['tip', 'The slides define unearned revenues but do not say how VAT is handled. In the exercises of this site, the VAT charged is recorded when the cash comes in (Output VAT), and the adjusting entry has no VAT.'],
    ['mistakes', ['Recording the cash received in advance as revenue.', 'Forgetting the adjusting entry: revenue is too low and liabilities too high.', 'Debiting Cash in the adjusting entry: no cash comes in.', 'Recording the VAT again when the revenue is earned.']]] },
  { t: 'What counts as inventory', b: [
    ['p', 'Inventory is made of the goods a company holds to be used or sold. It can be of four kinds: raw materials, work-in-progress, merchandises or finished products. It appears on the balance sheet as a current asset. A service company, like Case Co, has no inventory on its balance sheet.'],
    ['table', ['Inventory and COGS', 'Where'], [['Beginning balance of inventory (goods left at the start of the period)', 'Balance sheet'], ['+ New purchases', ''], ['= Goods available for sale', ''], ['− Goods sold (COGS)', 'Income statement'], ['= Closing balance of inventory (goods left at the end of the period)', 'Balance sheet']]],
    ['tip', 'The slides give this flow, not the journal entries. In the exercises of this site, goods bought for resale are debited to Inventory at cost excluding VAT (with Input VAT), and at year-end the cost of the goods sold is Dr Cost of Goods Sold / Cr Inventory.']] },
  { t: 'Worked example: a shop', b: [
    ['example', 'A shop, first year', 'No beginning inventory. Purchases: 20,000. A stock count at year-end shows goods costing 7,500 still on the shelves. Goods available for sale = 0 + 20,000 = 20,000, so COGS = 20,000 − 7,500 = 12,500.'],
    ['jt', [['Cost of Goods Sold', 12500, 0], ['Inventory', 0, 12500]]],
    ['p', 'Closing inventory = 7,500, a current asset. COGS = 12,500, an expense of the income statement.'],
    ['mistakes', ['Recording goods bought for resale as an expense at once: they are an asset until sold.', 'Counting the selling price instead of the cost in Inventory and COGS.', 'Putting Inventory on the balance sheet of a service company.', 'Forgetting that COGS reduces Inventory: only the unsold goods stay.']]] }
] },
{ id: 'fin', title: 'Year-end and the financial statements', key: 'Record everything of the year, then interest, depreciation, adjustments, VAT position and income tax last. Then build the income statement and the balance sheet.', sections: [
  { t: 'Work through the year in this order', b: [
    ['steps', [['All invoices and bills', 'Every sale and purchase of the year is recorded, paid or not (accrual basis).'], ['Interest', 'Interest for the months elapsed.'], ['Loan instalment', 'Principal repaid during the year reduces the Bank Loan.'], ['Depreciation', 'For each asset, the months used this year. No depreciation on land.'], ['Prepaid expenses', 'The months used become an expense: Dr the expense / Cr Prepaid Expenses.'], ['Unearned revenues', 'The months served become revenue: Dr Unearned Revenues / Cr Revenue.'], ['Cost of goods sold', 'Goods available for sale − closing inventory: Dr Cost of Goods Sold / Cr Inventory.'], ['VAT position', 'Output VAT − Input VAT → VAT Payable (or Receivable).'], ['Income tax', '25% of profit before tax, recorded last.'], ['Statements', 'Build the income statement and the balance sheet, then check Assets = Liabilities + Equity.']]],
    ['tip', 'If the balance sheet does not balance, look first for an entry whose debits and credits differ, then for VAT recorded twice or a payment recorded as an expense.']] },
  { t: 'Computed last', b: [
    ['table', ['Case Co income statement', '€'], [['Revenue', '58,000.00'], ['Expenses', '(19,333.33)'], ['Profit before tax', '38,666.67'], ['Income tax (25%)', '(9,666.67)'], ['Net income', '29,000.00']]],
    ['entry', 21],
    ['p', 'Income tax is computed last, once every other expense of the year is recorded, because it depends on the profit. It is usually paid the following year, so it is a liability. In this course it is recorded in the account Other Liabilities, not in a separate Income Tax Payable account.'],
    ['list', ['Not expenses: VAT, loan principal repayments, purchases of PPE (only their depreciation is), and payments of amounts already recorded.', 'Net income = 75% of profit before tax when the rate is 25%.']],
    ['mistakes', ['Booking the tax debt in Accounts Payable (that account is for suppliers): in this course it goes to Other Liabilities.', 'Giving profit before tax as the net income.']]] },
  { t: 'Two statements, one link', b: [
    ['p', 'The income statement adds up the revenue and expenses of the period and gives the net income. The balance sheet lists, at the closing date, what the company has and how it is financed. The net income is the link between the two: it appears at the bottom of the income statement and in the equity of the balance sheet.'],
    ['list', ['Assets are listed from the least to the most liquid: PPE first, cash last. Inventory, if there is some, and prepaid expenses sit between the fixed assets and the receivables.', 'Liabilities and equity go from the longest to the shortest term: equity, then the bank loan, then short-term debts (unearned revenues, if any, go with them).', 'Input and Output VAT are closed at year-end: only the net VAT Payable (or Receivable) appears.', 'Total assets must equal total liabilities and equity.']]] },
  { t: 'The Case Co balance sheet', b: [
    ['table', ['Case Co balance sheet at 31 December 2026 (Session 5 solution)', '€'], [['Assets (from least to most liquid)', ''], ['Property, Plant and Equipment', '117,000.00'], ['Less: Accumulated Depreciation', '(666.67)'], ['Accounts Receivable', '12,000.00'], ['Cash', '87,200.00'], ['Liabilities and Equity (from longest to shortest term)', ''], ['Capital', '120,000.00'], ['Net Income', '29,000.00'], ['Bank Loan', '40,000.00'], ['Accounts Payable', '10,800.00'], ['Other Liabilities', '9,666.67'], ['VAT Payable', '6,066.67'], ['Total Assets = Total Liabilities and Equity', '215,533.33']]]] },
  { t: 'Notes on the simplified course', b: [
    ['tip', 'Note on VAT (Session 5): in this case the VAT position is calculated and recorded only at the end of the financial year, to simplify the exercise and reduce the number of journal entries. In practice, VAT is generally declared and settled monthly: at the end of each month, the company offsets Output VAT against Input VAT. The result is VAT Payable (if Output VAT exceeds Input VAT) or VAT Receivable (if Input VAT exceeds Output VAT).'],
    ['tip', 'Note on income tax (Session 5): corporate income tax is calculated on the taxable profit and recognised as an expense in the income statement. If it is still unpaid at year-end, the amount is also a liability on the balance sheet. In this course, the account Other Liabilities records the income tax payable, rather than a separate account named Income Tax Payable. This simplified classification does not affect net income or total liabilities.'],
    ['mistakes', ['Listing the balance sheet in the wrong order (the most liquid asset first).', 'Putting the income tax debt in Accounts Payable or in a separate account: here it is Other Liabilities.']]] }
] },
{ id: 'traps', title: 'The traps to avoid', key: 'Most errors come from VAT and from confusing a payment with an expense.', sections: [
  { t: 'Where the errors come from', b: [
    ['p', 'These are the mistakes found in the proposed Case Co solution. They are also the classic traps of the exam MCQ.'],
    ['table', ['Trap', 'Where in Case Co'], [['VAT excl. read as incl., or the reverse', 'T4, T15'], ['Input VAT and Output VAT mixed up', 'T8'], ['VAT on salaries, or on only part of the amount', 'T14, T10, T13'], ['Revenue/VAT or expense recorded again when cash is collected or paid', 'T11, T12'], ['Interest charged to the loan', 'T16'], ['One month of depreciation instead of two', 'T19'], ['Tax debt booked in Accounts Payable', 'T21']]],
    ['tip', 'Train on these traps in Spot the error and in the full cases.']] }
] }
];
const ARROW = d => {   // the hub's chevrons
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', d); svg.append(path);
  return svg;
};
const RING = 3, STILL = matchMedia('(prefers-reduced-motion: reduce)');
let chapFrom = null;   // { n, off, focus }: the slide the redrawn strip finishes
// the cheat sheet of a chapter (RH.learn.sheet; f1b_sheet.js), also what tools/sheets/make.py prints as PDFs
const SHEET_OF = { id: 'fa', course: 'Financial Accounting', sub: 'key ideas, formulas and entries', chapters: CHAPTERS, title: c => c.title, lead: c => c.key, kicker: c => 'Chapter ' + (CHAPTERS.indexOf(c) + 1), of: c => SHEET[c.id] };
VIEWS.learn = function () {
  const rows = [['Asset', 'Debit', 'Credit'], ['Expense', 'Debit', 'Credit'], ['Contra-asset (accum. depreciation)', 'Credit', 'Debit'], ['Liability', 'Credit', 'Debit'], ['Equity (capital)', 'Credit', 'Debit'], ['Revenue', 'Credit', 'Debit']];
  const dcTable = () => h('div', { class: 'tw' }, h('table', { class: 'dctable' }, h('thead', null, h('tr', null, h('th', { text: 'Account type' }), h('th', { text: 'Increase' }), h('th', { text: 'Decrease' }))),
    h('tbody', null, rows.map(r => h('tr', null, h('td', { style: 'text-align:left', text: r[0] }), ...r.slice(1).map(x => h('td', { class: x === 'Debit' ? 'dr' : 'cr', text: x })))))));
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
    return null;
  }

  /* the chapters slide round without end, the open one in the middle (as Macroeconomics and Political Science) */
  const N = CHAPTERS.length, c = CHAPTERS.find(x => x.id === S.chap) || CHAPTERS[0], at = CHAPTERS.indexOf(c);
  const track = h('div', { class: 'chapnav' }, Array.from({ length: 2 * RING + 1 }, (_, k) => {
    const x = CHAPTERS[((at + k - RING) % N + N) % N];
    return h('button', { class: 'chapbtn', type: 'button', 'data-ch': x.id, 'aria-pressed': String(k === RING), inert: Math.abs(k - RING) > 1,
      onclick: () => slide(k - RING, k === RING ? null : 'mid') }, h('b', { text: x.title }));
  }));
  const view = h('div', { class: 'chapview', role: 'group', 'aria-label': 'Chapters' }, track);
  const mid = () => track.children[RING], step = () => mid().offsetWidth + 10;   // a card and the gap (--gap)
  function slide(n, focus) {   // n chapters on (back if negative); 0 brings a short drag back
    n = Math.max(1 - RING, Math.min(RING - 1, n));
    if (!n) { track.classList.add('sliding'); track.style.setProperty('--drag', '0px'); return; }
    const r = mid().getBoundingClientRect(), v = view.getBoundingClientRect();   // where the middle card stands now, off its place
    chapFrom = { n, off: r.left - v.left - (v.width - r.width) / 2, focus };
    S.chap = CHAPTERS[((at + n) % N + N) % N].id; save(); render();
  }
  track.style.setProperty('--shift', RING);
  if (chapFrom) {
    const f = chapFrom; chapFrom = null;
    if (!STILL.matches) {
      track.style.setProperty('--shift', RING - f.n); track.style.setProperty('--drag', f.off + 'px');
      queueMicrotask(() => {   // render() has put the view in the page by now: its first style is the old place
        void track.offsetWidth; track.classList.add('sliding');
        track.style.setProperty('--shift', RING); track.style.setProperty('--drag', '0px');
      });
    }
    if (f.focus) queueMicrotask(() => (f.focus === 'mid' ? mid() : nav.querySelector(f.focus)).focus({ preventScroll: true }));
  }
  track.addEventListener('transitionend', e => { if (e.target === track) track.classList.remove('sliding'); });
  let drag = null, dragged = false, wheelLast = 0, armed = true;
  view.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, v: 0, lx: e.clientX, lt: performance.now() };
  });
  view.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.moved = true; view.setPointerCapture(drag.id); view.classList.add('dragging'); track.classList.remove('sliding');
    }
    const now = performance.now(); drag.v = (e.clientX - drag.lx) / Math.max(now - drag.lt, 1); drag.lx = e.clientX; drag.lt = now;
    const lim = (RING - 1) * step();
    track.style.setProperty('--drag', Math.max(-lim, Math.min(lim, dx)) + 'px');
  });
  const endDrag = () => {
    const d = drag; drag = null;
    if (!d || !d.moved) return;
    dragged = true; setTimeout(() => dragged = false, 0); view.classList.remove('dragging');
    const v = performance.now() - d.lt > 90 ? 0 : d.v;   // a flick carries on one chapter at most (a hand that stopped does not)
    slide(-Math.round((parseFloat(track.style.getPropertyValue('--drag')) || 0) / step() + Math.max(-1, Math.min(1, v * 0.35))));
  };
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  view.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  view.addEventListener('wheel', e => {   // a sideways scroll (a trackpad swipe) moves one chapter; an up-and-down scroll is the page's
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now(); if (now - wheelLast > 220) armed = true; wheelLast = now;
    if (armed && Math.abs(e.deltaX) > 6) { armed = false; slide(Math.sign(e.deltaX)); }
  }, { passive: false });
  view.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); slide(d, 'mid'); }
  });
  const nav = h('div', { class: 'chapslide' }, view,
    h('div', { class: 'dock lg chapdock' },
      h('button', { class: 'chaparrow chapprev', type: 'button', 'aria-label': 'Previous chapter', onclick: () => slide(-1, '.chapprev') }, ARROW('M15 5l-7 7 7 7')),
      h('button', { class: 'chaparrow chapnext', type: 'button', 'aria-label': 'Next chapter', onclick: () => slide(1, '.chapnext') }, ARROW('M9 5l7 7-7 7'))));
  const sec = (s, k) => RH.learn.decorate(h('article', { class: 'sheet lsec' }, h('h3', { text: s.t }), s.b.map(block)), S, save, CHAPTERS, c, k, s.t);
  const i = CHAPTERS.indexOf(c);
  return RH.learn.land(h('section', null,
    nav,
    RH.voice.mount('fa', c.id),   // outside the card: a glass bar inside a blurred card makes the card's text vanish
    h('div', { class: 'sheet stack lhead' }, h('h2', { text: c.title }), h('p', { class: 'muted', text: c.key }), RH.learn.sheet(SHEET_OF, c)),
    c.sections.map(sec),
    h('div', { class: 'row center lnav' },
      h('button', { class: 'btn' + (i < N - 1 ? '' : ' primary'), type: 'button', onclick: () => go('exercises') }, 'Exercises'),
      i < N - 1 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { S.chap = CHAPTERS[i + 1].id; save(); render(); } }, 'Next chapter') : null)));
};
function parseAmt(v) {
  v = String(v).trim().replace(/[\s€]/g, '');
  if (!v) return NaN;
  if (v.includes('.') && v.includes(',')) v = v.replace(/,/g, '');
  else if (v.includes(',')) { const parts = v.split(','); v = parts.length === 2 && parts[1].length !== 3 ? parts[0] + '.' + parts[1] : v.replace(/,/g, ''); }
  const n = Number(v); return isNaN(n) ? NaN : n;
}


const rnd = (a, b, step = 1) => a + step * Math.floor(Math.random() * (Math.floor((b - a) / step) + 1));
const n0 = x => x.toLocaleString('en-GB');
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
  const onMeasure = RH.frame(measure); window.addEventListener('resize', onMeasure, { passive: true });
  cleanup.push(() => { if (ro) ro.disconnect(); window.removeEventListener('resize', onMeasure); document.body.classList.remove('calc-open'); document.body.style.removeProperty('--kc-h'); });
  return { el, measure };
}

const ROUND = 10, SPOT_LENS = [5, 10, 15, 20];
const spotLen = () => (SPOT_LENS.includes(S.spotLen) ? S.spotLen : ROUND);
let exRun = null;   // 'spot' while a round is on (the MCQ's run is in S.mcqx, saved)
let spotWeak = false;   // the round on now drills the kinds of case that were missed
// Weak spots: a case of Spot the error is made by one of the SPOT generators, so the kind of case missed is kept (n = 0) and leaves the list after two right answers in a row
const weakNote = (key, ok) => { const w = S.weak || (S.weak = {}); if (!ok) w[key] = { n: 0 }; else if (w[key] && ++w[key].n >= 2) delete w[key]; };
const weakGens = () => SPOT.filter((_, k) => S.weak && S.weak['s' + k]);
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
  const leave = h('button', { class: 'btn ghost small lg leave', type: 'button', onclick: () => { exRun = null; render(); } }, 'Leave this test');
  wrap.append(h('div', { class: 'stack spothead' },
    h('div', { class: 'row', style: 'align-items:center' }, h('h2', { class: 'grow', text: 'Spot the error' }), leave, tbtn),
    h('p', { class: 'muted', text: 'Short cases with a journal entry. Is it right? Think of the correct entry first, then decide. New cases every round.' })), grid);
  setCalc(!!S.calcOpen);
  function newRound() {
    const gens = spotWeak && weakGens().length ? Array.from({ length: spotLen() }, (_, k) => shuffle(weakGens())[k % weakGens().length]) : shuffle(SPOT).slice(0, spotLen());
    items = gens.map(f => { const c = f(), g = SPOT.indexOf(f); if (Math.random() < .6) { const w = pick(c.wrongs); return { g, text: c.text, correct: c.lines, shown: w.lines, ok: false, why: w.why }; } return { g, text: c.text, correct: c.lines, shown: c.lines, ok: true, why: c.ok }; });
    i = 0; score = 0; answered = null; missed = []; draw();
  }
  function next() { i++; answered = null; draw(); window.scrollTo(0, 0); }
  function draw() {
    keyHandler = null;
    if (i >= items.length) return end();
    const t = items[i];
    const choose = v => { if (answered != null) return; answered = v; weakNote('s' + t.g, (v === 'ok') === t.ok); if ((v === 'ok') === t.ok) score++; else missed.push(t); draw(); };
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
    const bk = 'spotBest' + items.length;   // one best per round length (spotBest10 is the first one)
    if (!spotWeak && (S[bk] == null || score > S[bk])) S[bk] = score;   // a weak-spots round does not count in the best round
    save();
    host.replaceChildren(h('div', { class: 'runner stack' },
      h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Spot the error · result' }), h('span', { class: 'score', text: `${score} / ${items.length}` }),
        spotWeak ? null : h('p', { class: 'muted', text: `Best round: ${S[bk]} / ${items.length}` }),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { newRound(); window.scrollTo(0, 0); } }, 'New round'), h('button', { class: 'btn', type: 'button', onclick: () => go('full') }, 'Write entries in a full case'))),
      missed.length ? h('h3', { text: 'To review' }) : null,
      h('div', { class: 'review' }, missed.map(t => h('div', { class: 'rv' }, h('b', { text: t.text + ' ' }), t.ok ? 'The entry was correct: ' + t.why : t.why)))));
  }
  newRound();
  return wrap;
};


/* helpers for the company MCQ: amounts and the entry questions */
const NONE = 'None of the given answers';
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

/* extra Spot the error cases */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
Object.assign(FR, { 'Insurance Expense': 'Primes d\'assurance' });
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

/* ================= MINI-CASES: a new company each time ================= */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function withSeed(seed, fn) { const old = Math.random; Math.random = mulberry32(seed); try { return fn(); } finally { Math.random = old; } }
const CO_NAMES = ['DataNest', 'CloudPeak', 'PixelForge', 'NetWise', 'CodeHarbor', 'ByteLine', 'SmartDesk', 'WebOrbit', 'AppSquare', 'LogicLeaf', 'SoftHarbor', 'BrightStack'];
function buildCase(level = 2) {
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
  // difficulty: Warm-up (1) has no prepayment and no unearned revenue; Advanced and Exam (3, 4) always have both
  const preR = Math.random() < .7; let hasPre = level === 1 ? false : level >= 3 ? true : preR; const hasUn = level === 1 ? false : level >= 3 ? true : (!hasPre || Math.random() < .7);
  const preIns = Math.random() < .5, PP = hasPre ? (preIns ? rnd(6, 18) * 120 : rnd(6, 18) * 240) : 0, Un = hasUn ? rnd(6, 24) * 600 : 0, kM = M - 1;
  if (hasPre) add(mon(1), preIns ? `On the 1st, ${name} pays €${n0(PP)} for twelve months of insurance (no VAT).` : `On the 1st, ${name} pays €${n0(PP)} (VAT excl.) for a twelve-month online advertising package.`,
    preIns ? [['Prepaid Expenses', PP, 0], ['Cash', 0, PP]] : [['Prepaid Expenses', PP, 0], ['Input VAT', PP * .2, 0], ['Cash', 0, PP * 1.2]]);
  if (hasUn) add(mon(1), `On the 1st, a customer pays €${n0(Un)} (VAT excl.) in advance for twelve months of IT support, starting that day.`, [['Cash', Un * 1.2, 0], ['Unearned Revenues', 0, Un], ['Output VAT', 0, Un * .2]]);
  const halfR = Math.random() < .4, half = level === 1 ? false : level >= 3 ? true : halfR, got = half ? X2 * .6 : X2 * 1.2;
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
  return { level, name, s, M, T, n, P, r, E, y, q, kM, D, hasPre, preIns, PP, PU, Un, UE, X1, X2, X3, half, got, Q, U, Sv, R, I, C1, L1, L2, A1, O, Iv, Tx, PBT, NI, rev, exp, B };
}
function makeCase(seed, level = 2) { return withSeed(seed, () => { for (let k = 0; k < 200; k++) { const c = buildCase(level); if (c) return c; } return null; }); }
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
const MCQ_V = 4;   // 4: at most 25 questions, a countdown clock
const MCQ_MAX = 25, MCQ_MS = 60 * 60 * 1000;   // one hour, counted down like the Macroeconomics exam (its clock is 2 hours)
function mcqExam(seed, level) {
  const C = makeCase(seed, level), all = withSeed(seed + 7, () => caseQuestions(C));
  if (all.length <= MCQ_MAX) return { C, qs: all };
  const keep = new Set(withSeed(seed + 9, () => shuffle(all.map((_, i) => i))).slice(0, MCQ_MAX));
  return { C, qs: all.filter((_, i) => keep.has(i)) };
}
const MCQ_LV = [1, 2, 3, 4], MCQ_HINT = ['simplest', 'mixed', 'harder', 'full exam'];
// a new exam: a new seed, the chosen difficulty, and the case with its questions
function mcqBegin(level) {
  S.mcqx = { v: MCQ_V, seed: Math.floor(Math.random() * 1e9), level, ans: {}, sec: 0, start: Date.now(), done: false }; save(); render(); window.scrollTo(0, 0);
}
VIEWS.mcq = function () {
  const wrap = h('section', null);
  let timer = null;
  const setTop = () => { const t = $('.top'); document.documentElement.style.setProperty('--toph', (t ? t.offsetHeight : 100) + 'px'); }, onSize = RH.frame(setTop);
  window.addEventListener('resize', onSize);
  cleanup.push(() => { clearInterval(timer); window.removeEventListener('resize', onSize); save(); });
  // back to the Exercises start page (a new case is chosen after Start)
  const restart = () => { clearInterval(timer); S.mcqx = null; save(); render(); window.scrollTo(0, 0); };
  draw();   // VIEWS.exercises only calls this while a run is saved

  function draw() {
    clearInterval(timer);
    const st = S.mcqx, { C, qs } = mcqExam(st.seed, st.level), N = qs.length, done = !!st.done;
    const answered = () => Object.keys(st.ans).filter(k => st.ans[k] != null).length;
    const clock = rhTimer(MCQ_MS);   // the timer pill, bottom left (Ask AI is hidden meanwhile)
    if (!st.start) st.start = Date.now() - (st.sec || 0) * 1000;   // wall clock: it runs on while the page is hidden, as in the exam
    const showClock = () => clock.set(st.start + MCQ_MS - Date.now());
    showClock();
    if (!done) {
      let tick = 0;
      timer = setInterval(() => {
        st.sec = Math.min(MCQ_MS / 1000, Math.round((Date.now() - st.start) / 1000)); showClock();
        if (++tick % 15 === 0) save();
        if (st.start + MCQ_MS - Date.now() <= 0 && !st.done) submit();   // time is up: the exam is marked
      }, 1000);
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
      // the question on this transaction, or the next one that has a question
      const qs = [...ans.querySelectorAll('.mq[data-tn]')], c = qs.find(q => +q.dataset.tn >= n) || qs[qs.length - 1];
      if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    if (!done) drawFoot(false);
    wrap.replaceChildren(
      h('div', { class: 'stack' },
        h('div', { class: 'fx-bar' }, h('h2', { class: 'grow', text: 'MCQ', tabindex: '-1' }), newCase)),   // no paragraph over the picture: the start page says what the MCQ is
      h('div', { class: 'fx-switch' }, swSheet, swAns),
      split, done ? null : clock.el);
    requestAnimationFrame(setTop);
  }
  return wrap;
};

/* ================= EXERCISES: Spot the error and the MCQ behind one start page (as Political Science's Exercises) =================
   The kind is the address (#spot, #mcq; #exercises opens the last one). A run in progress opens straight on its own view. */
VIEWS.exercises = function () {
  let type = EX_TYPES.includes(S.exType) ? S.exType : 'mcq';
  if (type === 'mcq' && S.mcqx && S.mcqx.seed != null && S.mcqx.v === MCQ_V) return VIEWS.mcq();
  if (type === 'weak' && !weakGens().length) type = 'spot';   // nothing left to review
  if (type !== 'mcq' && exRun === 'spot') return VIEWS.spot();
  const wrap = h('section', null);
  const wn = weakGens().length;
  const KINDS = [['mcq', 'MCQ', 'exam format'], ['spot', 'Spot the error', 'short cases'], ['weak', 'Weak spots', wn ? `${wn} to review` : 'none yet']];
  const lens = () => (type === 'mcq' ? MCQ_LV.map((l, k) => [l, FX_LEVELS[l], MCQ_HINT[k]]) : SPOT_LENS.map(n => [n, String(n), `about ${Math.ceil(n / 2)} min`]));
  const cur = () => (type === 'mcq' ? (S.mcqLevel || 2) : spotLen());
  const typeBtns = KINDS.map(([id, t, hint]) => h('button', { type: 'button', role: 'radio', disabled: id === 'weak' && !wn ? true : null, 'aria-checked': String(type === id),
    onclick: () => { type = id; S.exType = id; save(); paint(); } }, h('b', { text: t }), h('small', { text: hint })));
  const lenBox = h('div', { class: 'mcq-len mcq-lens', role: 'radiogroup', 'aria-label': 'Difficulty' }, [0, 1, 2, 3].map(() => h('button', { type: 'button', role: 'radio',
    onclick: e => { const k = [...lenBox.children].indexOf(e.currentTarget), v = lens()[k][0]; if (type === 'mcq') S.mcqLevel = v; else S.spotLen = v; save(); paint(); } }, h('b'), h('small'))));
  const label = h('span', { class: 'mcq-label' });
  const go1 = h('button', { class: 'btn primary mcq-go', type: 'button', onclick: () => { if (type === 'mcq') mcqBegin(cur()); else { spotWeak = type === 'weak'; exRun = 'spot'; render(); window.scrollTo(0, 0); } } });
  const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
  const facts = h('div', { class: 'facts' });
  const paint = () => {   // the choice changes in place: no redraw, so nothing jumps
    typeBtns.forEach((b, k) => b.setAttribute('aria-checked', String(KINDS[k][0] === type)));
    label.textContent = type === 'mcq' ? 'Difficulty' : 'Length';
    lens().forEach(([v, t, hint], k) => { const b = lenBox.children[k]; b.setAttribute('aria-checked', String(v === cur())); b.firstChild.textContent = t; b.lastChild.textContent = hint; });
    go1.textContent = type === 'mcq' ? 'Start the MCQ' : 'Start the round';
    const n = spotLen(), bs = S['spotBest' + n];   // the facts follow the type: what a run is, and the best so far
    facts.replaceChildren(...(type === 'mcq'
      ? [fact(String(MCQ_MAX), 'questions'), fact('1 h', 'time limit'), S.mcqBestPct != null ? fact(`${S.mcqBestPct}%`, 'best score') : null]
      : [fact(String(n), 'cases'), fact(`${Math.ceil(n / 2)} min`, 'about'), bs != null ? fact(`${bs} / ${n}`, 'best round') : null]).filter(Boolean));
  };
  wrap.append(h('div', { class: 'mcq-start', id: 'hero' },
    h('div', { class: 'mcq-intro' }, h('h1', { text: 'Exercises' }), h('p', { text: 'Pick a type, then start.' }), facts),
    h('div', { class: 'mcq-set' },
      h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Type' }), h('div', { class: 'mcq-len mcq-type', role: 'radiogroup', 'aria-label': 'Type' }, typeBtns)),
      h('div', { class: 'mcq-field' }, label, lenBox), go1)));
  paint();
  return wrap;
};
