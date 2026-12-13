
/* ================= FULL CASES: 13 made-up cases in the Case Co format =================
   Each case is written like the worksheet (company, dated transactions, year-end work).
   The entries are computed by the helpers below, so every amount is consistent. */
const fxR = v => Math.round((v + Number.EPSILON) * 100) / 100;
const fxN = v => { v = fxR(v); return Number.isInteger(v) ? v.toLocaleString('en-GB') : v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
const FX_RULES = [
  'VAT rate: 20%. Each amount says whether it is VAT excl. or VAT incl.',
  'No VAT on capital contributions, loans, loan repayments, interest, salaries, insurance or land.',
  'Fixed assets are recorded at cost excluding recoverable VAT.',
  'Depreciation: straight-line, calculated by month; the month an asset starts being used counts as a full month. Land is never depreciated.',
  'Interest = principal × annual rate × number of months ÷ 12.',
  'On 31 December, close Output VAT and Input VAT into VAT Payable (or VAT Receivable).',
  'Corporate income tax: 25% of profit before tax, recorded on 31 December and paid next year.',
  'Prepaid expenses: a payment made in advance is an asset (Prepaid Expenses, excluding VAT) until it is used. At year-end, the part used up becomes an expense: Dr the expense / Cr Prepaid Expenses.',
  'Unearned revenues: cash received before the service is a liability (Unearned Revenues, excluding VAT). At year-end, the part earned becomes revenue: Dr Unearned Revenues / Cr Revenue.',
  'Inventory: goods bought for resale are recorded in Inventory at cost excluding VAT. At year-end, cost of goods sold = goods available for sale − closing inventory: Dr Cost of Goods Sold / Cr Inventory.',
  'In these cases, the VAT on a prepayment or on cash received in advance is recorded when the cash moves, like any other invoice. Insurance carries no VAT.',
  'Which expense account? Rent: renting offices, venues or equipment. Advertising: ads, campaigns, flyers and fair stands. Utilities: electricity, heating, water and internet.'
];
const FX_TAGS = { capital: 'Capital', loan: 'Loan & interest', ppe: 'Fixed assets & depreciation', sale: 'Sales & VAT', receivable: 'Receivables', payable: 'Payables', expense: 'Expenses & VAT',
  noentry: '"No entry" events', vatrec: 'VAT receivable', vat: 'VAT position', tax: 'Income tax', prepaid: 'Prepaid expenses', unearned: 'Unearned revenues', inventory: 'Inventory & cost of goods sold' };

function fxCase(meta, build) {
  const T = []; let month = '';
  const E = (lines, why, calc, need, tags) => ({ lines: lines.filter(l => l && (l[1] || l[2])).map(([a, d, c]) => [a, d || 0, c || 0]), why, calc: calc || '', need: need || [], tags: tags || [] });
  const payTo = (total, pay, who) => pay === 'cash' ? [['Cash', 0, total]] : pay === 'credit' ? [[who, 0, total]] : [['Cash', 0, pay.cash], [who, 0, total - pay.cash]];
  const payFrom = (total, pay) => pay === 'cash' ? [['Cash', total, 0]] : pay === 'credit' ? [['Accounts Receivable', total, 0]] : [['Cash', pay.cash, 0], ['Accounts Receivable', total - pay.cash, 0]];
  const paidTxt = (total, pay) => pay === 'cash' ? `Paid now: Cash falls by ${fxN(total)}.` : pay === 'credit' ? `Not paid yet: the company owes ${fxN(total)} to the supplier (Accounts Payable).`
    : `${fxN(pay.cash)} is paid now (Cash); the remaining ${fxN(total - pay.cash)} is owed to the supplier (Accounts Payable).`;
  const sum = (acct, side) => T.reduce((s, t) => s + t.lines.filter(l => l[0] === acct).reduce((u, l) => u + l[side], 0), 0);
  const terms = (acct, side) => T.flatMap(t => t.lines.filter(l => l[0] === acct && l[side]).map(l => `${fxN(l[side])} (T${t.n})`));
  const x = {
    m(name) { month = name; },
    t(title, text, e, o = {}) { T.push({ n: T.length + 1, m: month, title, text, lines: e.lines, why: o.why || e.why, calc: o.calc != null ? o.calc : e.calc, need: o.need || e.need, tags: e.tags, ref: e.ref, kind: e.kind }); return T.length; },
    contrib(items) {
      const tot = items.reduce((s, i) => s + i[1], 0);
      return E([...items.map(([a, v]) => [a, v, 0]), ['Capital', 0, tot]],
        `Everything the partners bring becomes an asset of the company (${items.map(i => i[2]).join(' and ')}), recorded at its agreed value. Equity (Capital) rises by the total value contributed. There is no VAT on a capital contribution.`,
        `${items.map(i => fxN(i[1])).join(' + ')} = ${fxN(tot)} of capital`, items.map(i => i[1]), ['capital']);
    },
    loan(P) {
      return E([['Cash', P, 0], ['Bank Loan', 0, P]], 'Borrowing brings cash in (asset ↑) and creates a debt to the bank (liability ↑). A loan is never revenue, and there is no VAT on it. Interest and repayments are recorded later, when they happen.',
        `Nothing to compute: ${fxN(P)} is received and ${fxN(P)} is owed.`, [P], ['loan']);
    },
    asset(X, pay, o = {}) {
      const vat = o.vat !== false, v = vat ? X * .2 : 0, tot = X + v;
      return E([['Property, Plant and Equipment', X, 0], ['Input VAT', v, 0], ...payTo(tot, pay, 'Accounts Payable')],
        `This purchase is a fixed asset (PPE), recorded at its cost excluding recoverable VAT: ${fxN(X)}. ` + (vat ? `The VAT (${fxN(v)}) is recoverable from the State, so it goes to Input VAT. ` : 'There is no VAT on this purchase. ') + paidTxt(tot, pay),
        (vat ? `VAT = ${fxN(X)} × 20% = ${fxN(v)} → total ${fxN(tot)}` : `No VAT: ${fxN(X)}`) + (typeof pay === 'object' ? ` → still owed ${fxN(tot)} − ${fxN(pay.cash)} = ${fxN(tot - pay.cash)}` : ''),
        [X], ['ppe', pay === 'cash' ? '' : 'payable']);
    },
    sale(X, pay, o = {}) {
      const rev = o.incl ? X / 1.2 : X, v = o.incl ? X / 6 : X * .2, tot = rev + v;
      const p = pay === 'cash' ? `The customer pays the full ${fxN(tot)} now.` : pay === 'credit' ? `Not paid yet: the customer owes ${fxN(tot)}, VAT included (Accounts Receivable).`
        : `${fxN(pay.cash)} is received now; the customer still owes ${fxN(tot)} − ${fxN(pay.cash)} = ${fxN(tot - pay.cash)} (Accounts Receivable).`;
      return E([...payFrom(tot, pay), ['Revenue', 0, rev], ['Output VAT', 0, v]],
        `The service is done, so it is revenue now (accrual basis): ${fxN(rev)} excluding VAT. The VAT charged to the customer (${fxN(v)}) is owed to the State: Output VAT. ${p}`,
        (o.incl ? `VAT incl.: revenue = ${fxN(X)} ÷ 1.2 = ${fxN(rev)} → VAT = ${fxN(X)} − ${fxN(rev)} = ${fxN(v)}` : `VAT = ${fxN(X)} × 20% = ${fxN(v)} → total ${fxN(tot)}`) + (typeof pay === 'object' ? ` → still owed ${fxN(tot)} − ${fxN(pay.cash)} = ${fxN(tot - pay.cash)}` : ''),
        [X], ['sale', pay === 'cash' ? '' : 'receivable']);
    },
    buy(acct, X, pay, o = {}) {
      const items = Array.isArray(acct) ? acct : [[acct, X]];
      const base = items.reduce((s, i) => s + i[1], 0);
      const vat = o.vat !== false, exp = vat && o.incl ? base / 1.2 : base, v = vat ? (o.incl ? base / 6 : base * .2) : 0, tot = exp + v;
      const names = items.map(i => i[0]).join(' and ');
      const why = (vat ? `This cost is used up in this period, so it is an expense (${names}) of ${fxN(exp)} excluding VAT. The VAT paid (${fxN(v)}) is recoverable: Input VAT. `
        : names === 'Salary Expense' ? `Salaries are an expense with no VAT: the whole ${fxN(exp)} goes to Salary Expense. ` : `This cost is an expense (${names}) with no VAT: the whole ${fxN(exp)}. `) + paidTxt(tot, pay);
      const calc = (o.pre || '') + (vat ? (o.incl ? `VAT incl.: expense = ${fxN(base)} ÷ 1.2 = ${fxN(exp)} → VAT = ${fxN(base)} − ${fxN(exp)} = ${fxN(v)}` : `VAT = ${fxN(base)} × 20% = ${fxN(v)} → total ${fxN(tot)}`) : `No VAT: ${fxN(base)}`);
      return E([...items.map(([a, b]) => [a, vat && o.incl ? b / 1.2 : b, 0]), ['Input VAT', v, 0], ...payTo(tot, pay, 'Accounts Payable')], why, calc, items.length > 1 ? items.map(i => i[1]) : [X], ['expense', pay === 'cash' ? '' : 'payable']);
    },
    collect(X, ref, calc) {
      return Object.assign(E([['Cash', X, 0], ['Accounts Receivable', 0, X]], `The customer settles what it owed: Cash ↑ and Accounts Receivable ↓ by ${fxN(X)}. Revenue and VAT were already recorded at invoicing (transaction ${ref}), so they are not recorded again.`,
        calc || `Amount owed from transaction ${ref}: ${fxN(X)} (VAT included)`, [], ['receivable']), { ref, kind: 'collect' });
    },
    settle(X, ref, calc) {
      return Object.assign(E([['Accounts Payable', X, 0], ['Cash', 0, X]], `Paying a supplier only clears the debt: Accounts Payable ↓ and Cash ↓ by ${fxN(X)}. The cost was already recorded in transaction ${ref}; paying it is not a new expense.`,
        calc || `Amount owed from transaction ${ref}: ${fxN(X)} (VAT included)`, [], ['payable']), { ref, kind: 'settle' });
    },
    prepay(acct, X, pay, o = {}) {
      const vat = o.vat !== false, v = vat ? X * .2 : 0, tot = X + v;
      return E([['Prepaid Expenses', X, 0], ['Input VAT', v, 0], ...payTo(tot, pay, 'Accounts Payable')],
        `The payment is made in advance, for months that have not been used yet, so it is not an expense yet: it is an asset, Prepaid Expenses, of ${fxN(X)} excluding VAT. ` + (vat ? `The VAT paid (${fxN(v)}) is recoverable: Input VAT. ` : 'There is no VAT on this payment. ') + paidTxt(tot, pay),
        vat ? `VAT = ${fxN(X)} × 20% = ${fxN(v)} → total ${fxN(tot)}` : `No VAT: ${fxN(X)}`, [X], ['prepaid', pay === 'cash' ? '' : 'payable']);
    },
    use(acct, X, of, m) {
      const u = X / of * m;
      return E([[acct, u, 0], ['Prepaid Expenses', 0, u]], `The months used so far (${m} of ${of}) are now an expense of this year (${acct}) and leave the asset Prepaid Expenses. No cash moves and there is no VAT on this adjustment. Still prepaid after it: ${fxN(X - u)}.`,
        `${fxN(X)} ÷ ${of} months × ${m} month${m > 1 ? 's' : ''} = ${fxN(u)}`, [], ['prepaid']);
    },
    advance(X, o = {}) {
      const rev = o.incl ? X / 1.2 : X, v = o.incl ? X / 6 : X * .2, tot = rev + v;
      return E([['Cash', tot, 0], ['Unearned Revenues', 0, rev], ['Output VAT', 0, v]],
        `The customer pays before any service is provided, so the company has not earned this money yet: it is a liability (Unearned Revenues) of ${fxN(rev)} excluding VAT, not revenue. The VAT charged (${fxN(v)}) is owed to the State: Output VAT. The customer pays ${fxN(tot)}.`,
        o.incl ? `VAT incl.: ${fxN(X)} ÷ 1.2 = ${fxN(rev)} → VAT = ${fxN(X)} − ${fxN(rev)} = ${fxN(v)}` : `VAT = ${fxN(X)} × 20% = ${fxN(v)} → cash received = ${fxN(tot)}`, [X], ['unearned']);
    },
    earn(X, of, m) {
      const u = X / of * m;
      return E([['Unearned Revenues', u, 0], ['Revenue', 0, u]], `The months served so far (${m} of ${of}) are now earned: that part moves from the liability Unearned Revenues to Revenue. No cash moves and there is no VAT on this adjustment (the VAT was recorded when the cash came in). Still unearned after it: ${fxN(X - u)}.`,
        `${fxN(X)} ÷ ${of} months × ${m} month${m > 1 ? 's' : ''} = ${fxN(u)}`, [], ['unearned']);
    },
    stock(X, pay, o = {}) {
      const exp = o.incl ? X / 1.2 : X, v = o.incl ? X / 6 : X * .2, tot = exp + v;
      return E([['Inventory', exp, 0], ['Input VAT', v, 0], ...payTo(tot, pay, 'Accounts Payable')],
        `Goods bought to be resold are not an expense yet: they are an asset, Inventory, at cost excluding VAT (${fxN(exp)}). The VAT paid (${fxN(v)}) is recoverable: Input VAT. ` + paidTxt(tot, pay),
        o.incl ? `VAT incl.: ${fxN(X)} ÷ 1.2 = ${fxN(exp)} → VAT = ${fxN(X)} − ${fxN(exp)} = ${fxN(v)}` : `VAT = ${fxN(X)} × 20% = ${fxN(v)} → total ${fxN(tot)}`, [X], ['inventory', pay === 'cash' ? '' : 'payable']);
    },
    cogs(left) {
      const avail = sum('Inventory', 1) - sum('Inventory', 2), c = avail - left;
      return E([['Cost of Goods Sold', c, 0], ['Inventory', 0, c]], `Goods available for sale (beginning inventory + purchases) minus the goods still in stock at year-end give the goods sold. Their cost is an expense, Cost of Goods Sold, and leaves Inventory, which falls to ${fxN(left)}.`,
        `Goods available for sale ${terms('Inventory', 1).join(' + ')} = ${fxN(avail)} − closing inventory ${fxN(left)} = ${fxN(c)}`, [left], ['inventory']);
    },
    interest(P, r, mths) {
      const I = P * r / 100 * mths / 12;
      return E([['Interest Expense', I, 0], ['Cash', 0, I]], 'Interest is the cost of borrowing: an expense. It does not reduce the loan, and there is no VAT on it.',
        `${fxN(P)} × ${r}% × ${mths}/12 = ${fxN(I)}`, [], ['loan']);
    },
    repay(P, n) {
      return E([['Bank Loan', P / n, 0], ['Cash', 0, P / n]], `Repaying principal reduces the debt (liability ↓) and cash. It is not an expense: only interest is. Loan still owed after this payment: ${fxN(P - P / n)}.`,
        `${fxN(P)} ÷ ${n} instalments = ${fxN(P / n)}`, [], ['loan']);
    },
    depr(list) {
      const parts = list.map(([c, y, m, l]) => [c / y / 12 * m, `${l}: ${fxN(c)} ÷ ${y} years ÷ 12 × ${m} month${m > 1 ? 's' : ''} = ${fxN(c / y / 12 * m)}`]);
      const tot = parts.reduce((s, p) => s + p[0], 0);
      return E([['Depreciation Expense', tot, 0], ['Accumulated Depreciation', 0, tot]],
        'Depreciation spreads the cost of an asset over its useful life. This year\'s share is an expense, credited to Accumulated Depreciation (a contra-asset that reduces PPE on the balance sheet), never to PPE itself. Land is not depreciated.',
        parts.map(p => p[1]).join(' · ') + (list.length > 1 ? ` → total ${fxN(tot)}` : ''), [], ['ppe']);
    },
    vat() {
      const O = sum('Output VAT', 2), I = sum('Input VAT', 1), d = O - I;
      const calc = `Output VAT: ${terms('Output VAT', 2).join(' + ')} = ${fxN(O)} · Input VAT: ${terms('Input VAT', 1).join(' + ')} = ${fxN(I)} · ${d >= 0 ? `VAT Payable = ${fxN(O)} − ${fxN(I)} = ${fxN(d)}` : `VAT Receivable = ${fxN(I)} − ${fxN(O)} = ${fxN(-d)}`}`;
      return d >= 0 ? E([['Output VAT', O, 0], ['Input VAT', 0, I], ['VAT Payable', 0, d]], 'Both VAT accounts are closed. Output VAT (collected on sales) is more than Input VAT (paid on purchases), so the company owes the difference to the State: VAT Payable, a liability.', calc, [], ['vat'])
        : E([['Output VAT', O, 0], ['VAT Receivable', -d, 0], ['Input VAT', 0, I]], 'Both VAT accounts are closed. This time Input VAT (paid on purchases) is more than Output VAT (collected on sales), so the State owes the company the difference: VAT Receivable, an asset.', calc, [], ['vat', 'vatrec']);
    },
    tax() {
      const rev = sum('Revenue', 2) - sum('Revenue', 1);
      const exps = Object.keys(ACCT).filter(a => ACCT[a] === 'expense' && a !== 'Income Tax Expense');
      const exp = exps.reduce((s, a) => s + sum(a, 1) - sum(a, 2), 0), pbt = rev - exp, tx = pbt * .25;
      return E([['Income Tax Expense', tx, 0], ['Other Liabilities', 0, tx]], 'Tax is 25% of profit before tax. It is an expense of this year, owed to the tax authority and paid next year. In this course the account for it is Other Liabilities (not Accounts Payable, which is for suppliers).',
        `Profit before tax = revenue ${fxN(rev)} − expenses ${fxN(exp)} = ${fxN(pbt)} → tax = 25% × ${fxN(pbt)} = ${fxN(tx)}`, [], ['tax']);
    },
    none(why) { return E([], why, 'No entry: nothing has been exchanged yet.', [], ['noentry']); },
    custom(lines, why, calc, need, tags) { return E(lines, why, calc, need, tags); }
  };
  build(x);
  const C = Object.assign({}, meta, { T });
  C.st = fxStatements(C);
  C.tags = [...new Set(T.flatMap(t => t.tags).filter(Boolean))];
  C.lineCount = T.reduce((s, t) => s + Math.max(1, t.lines.length), 0);
  C.points = C.lineCount + C.st.items.length;
  C.minutes = C.level === 5 ? 90 : Math.min(60, Math.max(30, Math.round((C.lineCount * .7 + C.st.items.length * .6 + 4) / 5) * 5));
  return C;
}
function fxStatements(C) {
  const B = {}, used = new Set();
  C.T.forEach(t => t.lines.forEach(([a, d, c]) => { B[a] = (B[a] || 0) + d - c; used.add(a); }));
  const b = a => B[a] || 0;
  const rev = -b('Revenue');
  const exps = Object.keys(ACCT).filter(a => ACCT[a] === 'expense' && a !== 'Income Tax Expense' && used.has(a)).map(a => [a, b(a)]);
  const totExp = exps.reduce((s, e) => s + e[1], 0), pbt = rev - totExp, tax = b('Income Tax Expense'), ni = pbt - tax;
  const A = [['Property, Plant and Equipment', 'Property, Plant and Equipment (gross)', b('Property, Plant and Equipment')], ['Accumulated Depreciation', 'Less: Accumulated Depreciation', -b('Accumulated Depreciation')],
    ['Inventory', 'Inventory', b('Inventory')], ['Prepaid Expenses', 'Prepaid Expenses', b('Prepaid Expenses')], ['Accounts Receivable', 'Accounts Receivable', b('Accounts Receivable')], ['VAT Receivable', 'VAT Receivable', b('VAT Receivable')], ['Cash', 'Cash', b('Cash')]].filter(r => used.has(r[0]));
  const L = [['Capital', 'Capital', -b('Capital')], ['Bank Loan', 'Bank Loan', -b('Bank Loan')], ['Accounts Payable', 'Accounts Payable', -b('Accounts Payable')], ['Unearned Revenues', 'Unearned Revenues', -b('Unearned Revenues')],
    ['Other Liabilities', 'Other Liabilities', -b('Other Liabilities')], ['VAT Payable', 'VAT Payable', -b('VAT Payable')]].filter(r => used.has(r[0]));
  const TA = A.reduce((s, r) => s + (r[0] === 'Accumulated Depreciation' ? -r[2] : r[2]), 0);
  const TL = L.reduce((s, r) => s + r[2], 0) + ni;
  const items = [
    { k: 'is:rev', grp: 'is', label: 'Revenue', v: rev },
    { k: 'is:exp', grp: 'is', label: 'Total expenses (before income tax)', v: totExp },
    { k: 'is:pbt', grp: 'is', label: 'Profit before tax', v: pbt },
    { k: 'is:tax', grp: 'is', label: 'Income tax expense', v: tax },
    { k: 'is:ni', grp: 'is', label: 'Net income', v: ni },
    ...A.map(r => ({ k: 'bs:' + r[0], grp: 'bs', label: r[1], v: r[2], side: 'a' })),
    { k: 'bs:TA', grp: 'bs', label: 'Total assets', v: TA, side: 'a', total: true },
    ...L.map(r => ({ k: 'bs:' + r[0], grp: 'bs', label: r[1], v: r[2], side: 'l' }))];
  let run = 0, minCash = Infinity; C.T.forEach(t => t.lines.forEach(([a, d, c]) => { if (a === 'Cash') { run += d - c; minCash = Math.min(minCash, run); } }));
  return { B, rev, exps, totExp, pbt, tax, ni, A, L, TA, TL, items, minCash };
}
const FX_LEVELS = ['', 'Warm-up', 'Standard', 'Advanced', 'Exam level', 'Exam'];
const FCASES = [];
