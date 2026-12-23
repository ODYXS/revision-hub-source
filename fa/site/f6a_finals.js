
/* ================= FINALS: a quarter that starts from opening balances =================
   The second format of the Exam tab (the first is the Midterms: the full cases). A made-up company starts the year with a trial balance
   of 1 January 2027 and 15 questions run from January to March. The student writes the journal entries on a worksheet (not graded) and
   fills in the four-column Balance of Accounts at 31 March 2027 (the answer sheet, graded). finGenerate(seed) always gives the same
   case for the same seed (mulberry32, as the full cases); amounts keep VAT and the monthly shares whole. The key comes from one ledger
   that every entry is posted to, so it is consistent for every seed. */
const FIN_ACCTS = ['Accounts Payable', 'Accounts Receivable', 'Accumulated Depreciation', 'Advertising Expense', 'Bank Loan', 'Capital', 'Cash', 'Cost of Goods Sold', 'Depreciation Expense',
  'External Expenses', 'Income Tax Expense', 'Input VAT', 'Insurance Expense', 'Interest Expense', 'Interest Revenue', 'Inventory', 'Maintenance Expense', 'Net Income', 'Other Liabilities',
  'Output VAT', 'Prepaid Expenses', 'Property, Plant and Equipment - Gross', 'Rent Expense', 'Retained Earnings', 'Revenue', 'Salary Expense', 'Training & Staff Development Expenses',
  'Unearned Revenue', 'Utilities Expense', 'VAT Payable', 'VAT Receivable'];
const FIN_IS = new Set(['Advertising Expense', 'Cost of Goods Sold', 'Depreciation Expense', 'External Expenses', 'Income Tax Expense', 'Insurance Expense', 'Interest Expense', 'Interest Revenue',
  'Maintenance Expense', 'Rent Expense', 'Revenue', 'Salary Expense', 'Training & Staff Development Expenses', 'Utilities Expense']);
const FIN_GROUPS = [
  ['Assets', ['Cash', 'Accounts Receivable', 'Inventory', 'Prepaid Expenses', 'Input VAT', 'VAT Receivable', 'Property, Plant and Equipment - Gross']],
  ['Contra-asset', ['Accumulated Depreciation']],
  ['Liabilities', ['Accounts Payable', 'Unearned Revenue', 'Bank Loan', 'Output VAT', 'VAT Payable', 'Other Liabilities']],
  ['Equity', ['Capital', 'Retained Earnings', 'Net Income']],
  ['Revenue', ['Revenue', 'Interest Revenue']],
  ['Expenses', ['Advertising Expense', 'Cost of Goods Sold', 'Depreciation Expense', 'External Expenses', 'Income Tax Expense', 'Insurance Expense', 'Interest Expense', 'Maintenance Expense', 'Rent Expense', 'Salary Expense', 'Training & Staff Development Expenses', 'Utilities Expense']]];
const FIN_COLS = [['dm', 'Dr. Mov.'], ['cm', 'Cr. Mov.'], ['db', 'Dr. Balance'], ['cb', 'Cr. Balance']];
const FIN_RULES = [
  'VAT is 20% and corporate income tax is 25%. Each amount says whether it is VAT excl. or VAT incl.',
  'The company uses a perpetual inventory system: every sale of merchandise also records its cost (Dr Cost of Goods Sold / Cr Inventory).',
  'VAT is settled monthly. At each month-end the VAT position is recorded: Output VAT and Input VAT are closed into VAT Payable (or VAT Receivable). The return for a month is filed in the following month, and that is when a VAT payable is paid.',
  'A VAT receivable is carried forward, never refunded: it stays on the books and is used first against the next VAT payable.',
  'No VAT on salaries, interest, insurance, capital or loans. Depreciation is straight-line by month; the month an asset starts being used counts as a full month.',
  'A payment that covers future months is a prepaid expense (excluding VAT) until the months are used. Cash received before delivery is an unearned revenue (excluding VAT) until the goods are delivered.',
  'Interest and income tax owed are recorded in Other Liabilities. Net Income is last year\'s profit, kept in its own account until the shareholders decide where it goes.',
  'Expense accounts: online advertising and campaigns go to Advertising Expense, outsourced services such as IT support to External Expenses, repairs and maintenance to Maintenance Expense, and rent to Rent Expense.',
  'Record each event as its own entry. The movement columns of the answer sheet total every debit and every credit posted to the account, the opening balance included.'];
const FIN_GOODS = ['professional computers', 'smart-office devices', 'networking equipment', 'security cameras', 'audio-visual equipment', 'office printers', 'conference screens', 'wireless access points'];
const FIN_KIT = ['AI computing servers', '3D printers', 'server racks', 'video-conference systems', 'laser cutters'];
const FIN_MONTHS = ['January', 'February', 'March'];

function finGenerate(seed) {
  let F = null;
  for (let salt = 0; salt < 400; salt++) { F = finGen1(seed, salt); if (F.ok) break; }
  return F;
}
function finGen1(seed, salt) {
  const g = fxRng(salt ? seed + salt * 7919 : seed), N = fxN, R = fxR, E = v => (v < 0 ? '−' : '') + '€' + N(Math.abs(v));
  const [name, what] = g.pick(FX_CO);
  let goods = g.pick(FIN_GOODS), goods2 = g.pick(FIN_GOODS); if (goods2 === goods) goods2 = FIN_GOODS[(FIN_GOODS.indexOf(goods) + 3) % FIN_GOODS.length];
  const kit = g.pick(FIN_KIT);
  // ---- opening figures
  const life0 = g.pick([5, 6, 8, 10]), mo = g.pick([400, 500, 600, 700, 750, 800]), K = mo * 12 * life0, accDep0 = mo * 9;
  const Lb = g.pick([24000, 36000, 40000, 48000, 60000]), rate = g.pick([4, 5, 6]), Im = Lb * rate / 1200;
  const Iopen = Im * g.pick([3, 4, 5]), T0 = g.step(2000, 6000, 500), V0 = g.step(1000, 4000, 100);
  const AR1 = g.step(6000, 14000, 1000), AR2 = g.step(4000, 10000, 1000), AP1 = g.step(4000, 10000, 1000), AP2 = g.step(6000, 14000, 1000);
  const Inv0 = g.step(15000, 40000, 1000), Ins = g.step(1800, 4800, 300), Rm = g.step(1500, 3500, 500), NI0 = g.step(15000, 45000, 500);
  const Cap = g.step(15000, 50000, 1000);
  const OL0 = Iopen + T0, Pre0 = Ins + Rm, AR0 = AR1 + AR2, AP0 = AP1 + AP2;
  const Cash0 = (AP0 + accDep0 + Lb + Cap + OL0 + NI0 + V0) - (AR0 + Inv0 + Pre0 + K);
  const PPE = 'Property, Plant and Equipment - Gross', UR = 'Unearned Revenue';
  const open = [['Accounts Payable', 0, AP0], ['Accounts Receivable', AR0, 0], ['Accumulated Depreciation', 0, accDep0], ['Bank Loan', 0, Lb], ['Capital', 0, Cap], ['Cash', Cash0, 0], ['Inventory', Inv0, 0],
    ['Other Liabilities', 0, OL0], ['Prepaid Expenses', Pre0, 0], [PPE, K, 0], ['Net Income', 0, NI0], ['VAT Payable', 0, V0]];
  // ---- the quarter's figures
  const M1 = g.step(5000, 16000, 1000), yE = g.pick([3, 4, 5]), moN = g.pick([100, 125, 150, 200]), Eq = moN * 12 * yE;
  const C1 = g.step(5000, 14000, 500), S1 = g.step(8000, 22000, 1000), K1 = S1 * g.pick([40, 45, 50, 55, 60]) / 100;
  const Adv = R(g.step(1000, 3000, 500) * 1.2), Rn = g.step(1500, 4000, 500), Qt = g.step(8000, 20000, 2000), Sal = g.step(2500, 6000, 500);
  const M2 = g.step(4000, 10000, 500), D2 = g.step(4000, 9000, 500), K2 = D2 * g.pick([40, 50, 60]) / 100;
  const C3 = g.step(6000, 14000, 1000), S2 = g.step(5000, 12000, 500), K3 = S2 * g.pick([40, 50, 60]) / 100, Tit = g.step(2000, 5000, 500);
  const C2 = g.step(9000, 20000, 1000), P2 = R(C2 * 1.2 * g.pick([.4, .5, .6]));
  const S3 = g.step(6000, 16000, 1000), K4 = S3 * g.pick([40, 50, 60]) / 100, Mx = R(g.step(500, 1500, 100) * 1.2), MK = g.step(6000, 18000, 3000);
  // ---- the ledger every entry is posted to
  const L = {}; let bad = false;
  const mv = a => L[a] || (L[a] = { dr: 0, cr: 0 }), bal = a => L[a] ? R(L[a].dr - L[a].cr) : 0;
  const post = lines => { lines.forEach(([a, d, c]) => { const m = mv(a); m.dr = R(m.dr + d); m.cr = R(m.cr + c); }); if (bal('Cash') < -0.005 || bal('Inventory') < -0.005) bad = true; };
  post(open);
  const ent = (lines, why, calc) => { lines = lines.filter(l => l[1] || l[2]).map(([a, d, c]) => [a, R(d || 0), R(c || 0)]); post(lines); return { lines, why, calc: calc || '' }; };
  const part = (text, ...ents) => ({ text, ents });
  const salesEnts = (rev, how, cost, what2) => {   // revenue + Output VAT, the receipt, and the cost of the goods when merchandise is sold
    const tot = R(rev * 1.2), cashIn = how === 'cash' ? tot : typeof how === 'number' ? how : 0, onAcc = R(tot - cashIn);
    const out = [ent([['Cash', cashIn, 0], ['Accounts Receivable', onAcc, 0], ['Revenue', 0, rev], ['Output VAT', 0, R(rev * .2)]],
      `${what2 === 'service' ? 'The service is completed, so it is revenue now:' : 'The goods are delivered, so it is revenue now:'} ${E(rev)} excluding VAT. The VAT charged (${E(rev * .2)}) is owed to the State: Output VAT. ` + (onAcc ? (cashIn ? `${E(cashIn)} is received now and the customer still owes ${E(onAcc)} (Accounts Receivable).` : `Not paid yet: the customer owes ${E(tot)} (Accounts Receivable).`) : `The customer pays the full ${E(tot)} now.`),
      `VAT = ${E(rev)} × 20% = ${E(rev * .2)} → invoice ${E(tot)}`)];
    if (cost) out.push(ent([['Cost of Goods Sold', cost, 0], ['Inventory', 0, cost]], `Perpetual inventory: the goods leave the stock when they are sold, so their cost is an expense now (Cost of Goods Sold) and Inventory falls by ${E(cost)}. There is no VAT on this entry.`, `Cost of the goods sold: ${E(cost)}`));
    return out;
  };
  const buyEnt = (acct, base, how, whyWhat) => {   // purchase excl. VAT: asset or expense, Input VAT, and the payment
    const tot = R(base * 1.2);
    return ent([[acct, base, 0], ['Input VAT', R(base * .2), 0], ['Cash', 0, how === 'cash' ? tot : 0], ['Accounts Payable', 0, how === 'cash' ? 0 : tot]],
      `${whyWhat} It is recorded at ${E(base)} excluding VAT; the VAT paid (${E(base * .2)}) is recoverable: Input VAT. ` + (how === 'cash' ? `Paid now: Cash falls by ${E(tot)}.` : `Not paid yet: the company owes ${E(tot)} to the supplier (Accounts Payable).`),
      `VAT = ${E(base)} × 20% = ${E(base * .2)} → total ${E(tot)}`);
  };
  const inclEnt = (acct, incl, whyWhat) => {   // purchase paid, VAT included
    const base = R(incl / 1.2), v = R(incl - base);
    return ent([[acct, base, 0], ['Input VAT', v, 0], ['Cash', 0, incl]], `${whyWhat} VAT included: expense = ${E(incl)} ÷ 1.2 = ${E(base)}; the VAT (${E(v)}) is recoverable: Input VAT. Paid now: Cash falls by ${E(incl)}.`, `${E(incl)} ÷ 1.2 = ${E(base)} → VAT ${E(incl)} − ${E(base)} = ${E(v)}`);
  };
  const vatReturn = mon => {
    const text = `The company files its ${mon} VAT return and takes the appropriate accounting action.`, p = -bal('VAT Payable');
    return p > 0.005 ? part(text, ent([['VAT Payable', p, 0], ['Cash', 0, p]], `The ${mon} VAT position was recorded at the end of ${mon} and left a VAT payable of ${E(p)}. Filing the return means paying it: VAT Payable ↓ and Cash ↓. It is not an expense.`, `VAT payable brought forward: ${E(p)}`))
      : part(text, ent([], `At the end of ${mon} the VAT position was a VAT receivable (the State owes the company). It is not refunded: it is carried forward and used against the next VAT payable. So nothing is paid and there is no entry.`, 'No VAT payable: no payment, no entry'));
  };
  const vatPos = (mon, due) => {
    const O = -bal('Output VAT'), I = bal('Input VAT'), Rc = bal('VAT Receivable'), d = R(O - I), lines = [['Output VAT', O, 0], ['Input VAT', 0, I]];
    let why, used = 0, pay = 0;
    if (d >= 0) { used = Math.min(Rc, d); pay = R(d - used); lines.push(['VAT Receivable', 0, used], ['VAT Payable', 0, pay]);
      why = `Both VAT accounts are closed. Output VAT (${E(O)}) is more than Input VAT (${E(I)}), so the company owes ${E(d)} to the State. ` + (used ? `${E(Rc)} of VAT receivable is carried forward from last month, so it is used first (VAT Receivable ↓ by ${E(used)}). ` : '') + (pay ? (used ? `What is left, ${E(pay)}, is VAT Payable.` : `The whole ${E(pay)} is VAT Payable.`) : 'Nothing is left to pay.') + (pay ? (due ? ' The corresponding VAT return and any payment will be due in April.' : ' It is paid when the return is filed next month.') : ''); }
    else { lines.push(['VAT Receivable', -d, 0]); why = `Both VAT accounts are closed. Output VAT (${E(O)}) is less than Input VAT (${E(I)}), so the State owes the company ${E(-d)}: VAT Receivable (an asset). ` + (Rc ? `It is added to the ${E(Rc)} already carried forward. ` : '') + 'It is carried forward, not refunded.'; }
    return part(`The company determines and records its VAT position for ${mon}.` + (due ? ' The corresponding return and any payment will be due in April.' : ''),
      ent(lines, why, `Output VAT ${E(O)} − Input VAT ${E(I)} = ${E(d)}` + (Rc ? ` · VAT receivable b/f ${E(Rc)}` : '')));
  };
  const usePre = (mon, rent, ins, ext) => part(`At month-end, the company records the ${mon} rent and insurance expenses` + (ext ? ' and the outsourced IT support relating to March' : '') + '.',
    ent([['Rent Expense', rent, 0], ['Insurance Expense', ins, 0], ['External Expenses', ext || 0, 0], ['Prepaid Expenses', 0, R(rent + ins + (ext || 0))]],
      `The ${mon} share of what was paid in advance is used up: it moves from the asset Prepaid Expenses to expenses. No cash moves and there is no VAT on this adjustment. Rent ${E(rent)}, insurance ${E(Ins)} ÷ 3 = ${E(ins)}` + (ext ? `, IT support ${E(Tit)} ÷ 2 = ${E(ext)}.` : '.'),
      `${E(rent)} + ${E(ins)}` + (ext ? ` + ${E(ext)}` : '') + ` = ${E(rent + ins + (ext || 0))}`));
  // ---- the 15 questions
  const Q = [];
  const q = (m, title, ...parts) => Q.push({ n: Q.length + 1, m, title, parts });
  q('January', 'December VAT return and amounts due', vatReturn('December'),
    part(`On 20 January, the company collects the customer invoices due that day.`, ent([['Cash', AR1, 0], ['Accounts Receivable', 0, AR1]], `The customer settles what it owed: Cash ↑ and Accounts Receivable ↓ by ${E(AR1)}. The revenue and the VAT were recorded in 2026, so they are not recorded again.`, `Invoice due on 20 January: ${E(AR1)}`)),
    part(`On 25 January, the company settles the supplier invoices due that day.`, ent([['Accounts Payable', AP1, 0], ['Cash', 0, AP1]], `Paying a supplier only clears the debt: Accounts Payable ↓ and Cash ↓ by ${E(AP1)}. The purchase was recorded in 2026; paying is not a new expense.`, `Invoice due on 25 January: ${E(AP1)}`)),
    part(`On 31 January, the company settles the interest and income tax liabilities inherited from 2026.`, ent([['Other Liabilities', OL0, 0], ['Cash', 0, OL0]], `Both debts were recorded in 2026 (in Other Liabilities): ${E(Iopen)} of interest and ${E(T0)} of income tax. Paying them clears the liability: Other Liabilities ↓ and Cash ↓. They are not expenses of 2027.`, `${E(Iopen)} + ${E(T0)} = ${E(OL0)}`)));
  q('January', 'Merchandise and equipment', part(`The company receives ${goods} costing ${E(M1)} (VAT excl.). The supplier allows payment in February.`, buyEnt('Inventory', M1, 'credit', 'Goods bought to be resold are not an expense yet: they are an asset, Inventory.')),
    part(`The company purchases ${kit} for ${E(Eq)} (VAT excl.), pays immediately and puts the equipment into use in January. It is depreciated over ${yE} years on a straight-line basis, with a full month of depreciation from January.`, buyEnt(PPE, Eq, 'cash', 'A fixed asset is recorded at cost, not as an expense. The depreciation is recorded at the end of the quarter.')));
  q('January', 'Consulting and a sale on account', part(`The company completes a consulting assignment for ${E(C1)} (VAT excl.). The customer pays immediately.`, ...salesEnts(C1, 'cash', 0, 'service')),
    part(`The company sells ${goods} for ${E(S1)} (VAT excl.) on account, payable in February. The customer receives the merchandise immediately. Its original cost was ${E(K1)}.`, ...salesEnts(S1, 'credit', K1, 'sale')));
  q('January', 'Advertising, rent and a quotation', part(`The company receives an online advertising service costing ${E(Adv)} (VAT incl.). The invoice is paid immediately.`, inclEnt('Advertising Expense', Adv, 'Advertising is used up at once, so it is an expense.')),
    part(`The company receives an invoice for office rent covering February and March, amounting to ${E(Rn * 2)} (VAT excl.). The invoice is paid immediately.`, ent([['Prepaid Expenses', Rn * 2, 0], ['Input VAT', R(Rn * .4), 0], ['Cash', 0, R(Rn * 2.4)]], `The rent is for February and March, months that have not started, so it is not an expense yet: it is an asset, Prepaid Expenses, of ${E(Rn * 2)} excluding VAT. The VAT paid (${E(Rn * .4)}) is recoverable: Input VAT. Paid now: Cash falls by ${E(Rn * 2.4)}.`, `VAT = ${E(Rn * 2)} × 20% = ${E(Rn * .4)} → total ${E(Rn * 2.4)}`)),
    part(`The company receives a quotation of ${E(Qt)} (VAT excl.) for renovating its offices. The company finds the price attractive and considers proceeding.`, ent([], 'A quotation is only an offer: nothing has been exchanged, so there is nothing to record. No entry.', 'No entry: nothing has been exchanged yet')));
  q('January', 'End of January', part(`The company pays ${E(Sal)} in January salaries and records ${E(Im)} in January loan interest, payable in February.`,
      ent([['Salary Expense', Sal, 0], ['Cash', 0, Sal]], `Salaries are an expense with no VAT, paid now: Cash falls by ${E(Sal)}.`, ''), ent([['Interest Expense', Im, 0], ['Other Liabilities', 0, Im]], `The January interest is an expense of January that is paid in February, so it is owed: Other Liabilities ↑. No VAT on interest.`, `${E(Lb)} × ${rate}% ÷ 12 = ${E(Im)}`)),
    vatPos('January'), usePre('January', Rm, Ins / 3));
  q('February', 'January VAT return and amounts due', vatReturn('January'),
    part(`The company collects the outstanding invoice for the ${goods} sold on credit in January. The company also collects the ${E(AR2)} customer invoice due on 15 February.`, ent([['Cash', R(S1 * 1.2 + AR2), 0], ['Accounts Receivable', 0, R(S1 * 1.2 + AR2)]], `The customers settle what they owed: Cash ↑ and Accounts Receivable ↓. The revenue and VAT were recorded when the invoices were issued, so they are not recorded again.`, `${E(S1)} × 1.2 = ${E(S1 * 1.2)} (January sale) + ${E(AR2)} = ${E(S1 * 1.2 + AR2)}`)),
    part(`The company settles the supplier invoices due on 20 February. The company also pays the January merchandise purchase invoice (see question 2).`, ent([['Accounts Payable', R(AP2 + M1 * 1.2), 0], ['Cash', 0, R(AP2 + M1 * 1.2)]], `Paying suppliers only clears debts: Accounts Payable ↓ and Cash ↓. The purchases were recorded when the invoices arrived.`, `${E(AP2)} + ${E(M1)} × 1.2 = ${E(AP2 + M1 * 1.2)}`)));
  q('February', 'Merchandise bought and a customer order', part(`The company receives ${goods2} costing ${E(M2)} (VAT excl.), payable in March.`, buyEnt('Inventory', M2, 'credit', 'Goods bought to be resold are an asset, Inventory.')),
    part(`A customer orders ${goods2} worth ${E(D2)} (VAT excl.) for delivery in March and pays the full invoice immediately.`, ent([['Cash', R(D2 * 1.2), 0], [UR, 0, D2], ['Output VAT', 0, R(D2 * .2)]], `The customer pays before receiving anything, so the company has not earned the money yet: it is a liability, Unearned Revenue, of ${E(D2)} excluding VAT, not revenue. The VAT charged (${E(D2 * .2)}) is owed to the State when the cash is received: Output VAT. The customer pays ${E(D2 * 1.2)}.`, `VAT = ${E(D2)} × 20% = ${E(D2 * .2)} → cash ${E(D2 * 1.2)}`)));
  q('February', 'Sales and IT support', part(`The company completes a consulting project for ${E(C3)} (VAT excl.), payable in March.`, ...salesEnts(C3, 'credit', 0, 'service')),
    part(`The company sells ${goods} for ${E(S2)} (VAT excl.). The customer pays immediately and receives the merchandise, which originally cost ${E(K3)}.`, ...salesEnts(S2, 'cash', K3, 'sale')),
    part(`The company receives an invoice for outsourced IT support covering March and April, costing ${E(Tit)} (VAT excl.). The invoice is paid immediately.`, ent([['Prepaid Expenses', Tit, 0], ['Input VAT', R(Tit * .2), 0], ['Cash', 0, R(Tit * 1.2)]], `The support covers March and April, which have not started: it is a prepaid expense of ${E(Tit)} excluding VAT, not an expense yet. The VAT paid (${E(Tit * .2)}) is recoverable: Input VAT. Paid now: Cash falls by ${E(Tit * 1.2)}.`, `VAT = ${E(Tit)} × 20% = ${E(Tit * .2)} → total ${E(Tit * 1.2)}`)));
  q('February', 'End of February', part(`On 28 February, the company pays ${E(Sal)} in salaries and the interest due from January. It records ${E(Im)} in February loan interest, payable in March.`,
      ent([['Salary Expense', Sal, 0], ['Other Liabilities', Im, 0], ['Cash', 0, R(Sal + Im)]], `Salaries are an expense (no VAT). The January interest was already recorded as owed, so paying it clears Other Liabilities: it is not an expense again. Cash falls by ${E(Sal + Im)}.`, `${E(Sal)} + ${E(Im)} = ${E(Sal + Im)}`),
      ent([['Interest Expense', Im, 0], ['Other Liabilities', 0, Im]], 'The February interest is an expense of February that is paid in March, so it is owed: Other Liabilities ↑.', `${E(Lb)} × ${rate}% ÷ 12 = ${E(Im)}`)),
    vatPos('February'), usePre('February', Rn, Ins / 3));
  q('March', 'February VAT return and the AGM', vatReturn('February'),
    part(`The company holds its Annual General Meeting (AGM). The shareholders approve the financial statements for 2026 and decide to transfer the entire net income for that year to retained earnings, without distributing any dividends.`, ent([['Net Income', NI0, 0], ['Retained Earnings', 0, NI0]], `The 2026 profit (Net Income) becomes retained earnings: Net Income ↓ and Retained Earnings ↑ by ${E(NI0)}. Total equity does not change, no cash moves and there is no VAT.`, `Net Income 2026: ${E(NI0)}`)));
  q('March', 'Consulting and a delivery', part(`The company completes a consulting assignment for ${E(C2)} (VAT excl.). The customer pays ${E(P2)} immediately, and the remaining invoice balance is payable in April.`, ...salesEnts(C2, P2, 0, 'service')),
    part(`The company delivers the ${goods2} fully paid for in February (question 7). The merchandise originally cost ${E(K2)}.`, ent([[UR, D2, 0], ['Revenue', 0, D2]], `The goods are delivered, so the money received in February is now earned: Unearned Revenue ↓ and Revenue ↑ by ${E(D2)}. The VAT was recorded when the cash came in, so there is none here.`, `Advance received in February: ${E(D2)}`),
      ent([['Cost of Goods Sold', K2, 0], ['Inventory', 0, K2]], `Perpetual inventory: the goods leave the stock, so their cost is an expense (Cost of Goods Sold) and Inventory falls by ${E(K2)}.`, `Cost of the goods delivered: ${E(K2)}`)));
  q('March', 'A sale and maintenance', part(`The company sells ${goods} for ${E(S3)} (VAT excl.) on account, payable in April. The customer receives the merchandise, which originally cost ${E(K4)}.`, ...salesEnts(S3, 'credit', K4, 'sale')),
    part(`The company receives a maintenance service costing ${E(Mx)} (VAT incl.). The invoice is paid immediately.`, inclEnt('Maintenance Expense', Mx, 'Maintenance is used up at once, so it is an expense.')));
  q('March', 'Marketing, a collection and a payment', part(`The company receives an invoice for a marketing campaign covering April to June, costing ${E(MK)} (VAT excl.). The invoice is paid immediately.`, ent([['Prepaid Expenses', MK, 0], ['Input VAT', R(MK * .2), 0], ['Cash', 0, R(MK * 1.2)]], `The campaign runs from April to June, after the quarter: it is a prepaid expense of ${E(MK)} excluding VAT, not an expense of this quarter. The VAT paid (${E(MK * .2)}) is recoverable: Input VAT. Paid now: Cash falls by ${E(MK * 1.2)}.`, `VAT = ${E(MK)} × 20% = ${E(MK * .2)} → total ${E(MK * 1.2)}`)),
    part(`The company collects the consulting invoice due in March (see question 8).`, ent([['Cash', R(C3 * 1.2), 0], ['Accounts Receivable', 0, R(C3 * 1.2)]], `The customer settles what it owed: Cash ↑ and Accounts Receivable ↓ by ${E(C3 * 1.2)}. Revenue and VAT were recorded in February.`, `${E(C3)} × 1.2 = ${E(C3 * 1.2)}`)),
    part(`The company pays the outstanding supplier invoice for the ${goods2} purchased in February (see question 7).`, ent([['Accounts Payable', R(M2 * 1.2), 0], ['Cash', 0, R(M2 * 1.2)]], `Paying the supplier clears the debt: Accounts Payable ↓ and Cash ↓ by ${E(M2 * 1.2)}. The purchase was recorded in February.`, `${E(M2)} × 1.2 = ${E(M2 * 1.2)}`)));
  const dep3 = R(3 * mo + 3 * moN);
  q('March', 'End of March', part(`On 31 March, the company pays ${E(Sal)} in salaries and the interest due from February. It records ${E(Im)} in March loan interest, payable in April.`,
      ent([['Salary Expense', Sal, 0], ['Other Liabilities', Im, 0], ['Cash', 0, R(Sal + Im)]], `Salaries are an expense (no VAT). The February interest was already owed, so paying it clears Other Liabilities. Cash falls by ${E(Sal + Im)}.`, `${E(Sal)} + ${E(Im)} = ${E(Sal + Im)}`),
      ent([['Interest Expense', Im, 0], ['Other Liabilities', 0, Im]], 'The March interest is an expense of March that is paid in April, so it is owed: Other Liabilities ↑.', `${E(Lb)} × ${rate}% ÷ 12 = ${E(Im)}`)),
    usePre('March', Rn, Ins / 3, Tit / 2),
    part('The company records depreciation for the first quarter of 2027.', ent([['Depreciation Expense', dep3, 0], ['Accumulated Depreciation', 0, dep3]], `Depreciation is an expense credited to Accumulated Depreciation, never to the asset. Old equipment: the opening accumulated depreciation ${E(accDep0)} covers April to December 2026 (9 months), so the monthly rate is ${E(mo)}. New equipment: ${E(Eq)} ÷ ${yE} years ÷ 12 = ${E(moN)} a month, a full month from January. Both for 3 months.`,
      `(${E(accDep0)} ÷ 9 + ${E(Eq)} ÷ ${yE} ÷ 12) × 3 = ${E(dep3)}`)));
  const vatLast = vatPos('March', 'The corresponding VAT return and any payment will be due in April.');
  let pbt = 0; FIN_ACCTS.filter(a => FIN_IS.has(a) && a !== 'Income Tax Expense').forEach(a => { pbt -= bal(a); }); pbt = R(pbt);
  const tax = R(pbt * .25);
  q('March', 'VAT position and income tax', vatLast,
    part('The company determines and records corporate income tax for the first quarter. The tax remains payable after quarter-end.', ent([['Income Tax Expense', tax, 0], ['Other Liabilities', 0, tax]], `Tax is 25% of the profit before tax of the quarter, an expense owed to the tax authority (Other Liabilities). The profit before tax is revenue less all the other expenses recorded so far, ${E(pbt)}.`, `25% × ${E(pbt)} = ${E(tax)}`)));
  // ---- the key: movements (opening balance included) and balances, one row per account of the answer sheet, and the two totals
  const key = {}, tot = { BS: { dm: 0, cm: 0, db: 0, cb: 0 }, IS: { dm: 0, cm: 0, db: 0, cb: 0 } };
  FIN_ACCTS.forEach(a => {
    const m = L[a] || { dr: 0, cr: 0 }, net = R(m.dr - m.cr), r = { dm: R(m.dr), cm: R(m.cr), db: net > 0 ? net : 0, cb: net < 0 ? -net : 0 }, t = tot[FIN_IS.has(a) ? 'IS' : 'BS'];
    key[a] = r; FIN_COLS.forEach(([c]) => { t[c] = R(t[c] + r[c]); });
  });
  Object.keys(L).forEach(a => { if (!FIN_ACCTS.includes(a)) bad = true; });   // an account that the answer sheet does not have
  const cells = []; FIN_ACCTS.forEach(a => FIN_COLS.forEach(([c]) => cells.push([a + '|' + c, key[a][c]]))); ['BS', 'IS'].forEach(k => FIN_COLS.forEach(([c]) => cells.push([k + '|' + c, tot[k][c]])));
  const points = cells.filter(c => c[1] !== 0).length;
  const notes = [`Accounts Receivable: ${E(AR1)} due on 20 January 2027; ${E(AR2)} due on 15 February 2027. All invoices were issued in 2026.`,
    `Accounts Payable: ${E(AP1)} due on 25 January 2027; ${E(AP2)} due on 20 February 2027. All invoices relate to 2026 purchases.`,
    `Accumulated Depreciation: relates to equipment acquired and put into use on 1 April 2026. The equipment is depreciated on a straight-line basis at an unchanged monthly rate.`,
    `Other Liabilities: ${E(Iopen)} in interest payable and ${E(T0)} in corporate income tax payable, both due on 31 January 2027 and relating to 2026.`,
    `Prepaid Expenses: ${E(Ins)} for insurance covering 1 January to 31 March 2027 and ${E(Rm)} for office rent covering January 2027.`,
    `VAT Payable: the VAT for December 2026. Bank Loan: ${E(Lb)} at ${rate}% a year, interest paid monthly one month later. Net Income: the profit of 2026, not yet transferred to retained earnings.`];
  const ok = !bad && Cash0 >= 8000 && Cash0 <= 70000 && pbt >= 4000 && tax > 0;
  return { ok, id: `fin-${seed}`, seed, name, what, minutes: 90, intro: `The company provides consulting services and sells ${goods} and ${goods2} to business customers. It was established in 2026 and enters 2027 with both consulting assignments and merchandise orders.`,
    open, notes, Q, key, tot, points, pbt, tax, nParts: Q.reduce((s, x) => s + x.parts.length, 0) };
}

/* ---------- the run screen ---------- */
/* a text as one span per sentence, so the French dictionary can match each sentence on its own (the case texts are built from figures and names) */
const finSent = t => String(t).split(/(?<=[.?])\s+(?=[A-Z(€])/).flatMap((x, i) => i ? [' ', h('span', { text: x })] : [h('span', { text: x })]);
const FIN = { stop() {} };
function finState(F) { if (!S.fin || S.fin.id !== F.id) S.fin = { id: F.id, vals: {}, ws: {}, shown: {}, sec: 0 }; return S.fin; }
function finGrade(F, vals) {
  let pts = 0; const marks = {}, num = k => { const v = String(vals[k] == null ? '' : vals[k]).trim(); return v ? parseAmt(v) : 0; };
  const want = []; FIN_ACCTS.forEach(a => FIN_COLS.forEach(([c]) => want.push([a + '|' + c, F.key[a][c]]))); ['BS', 'IS'].forEach(k => FIN_COLS.forEach(([c]) => want.push([k + '|' + c, F.tot[k][c]])));
  want.forEach(([k, v]) => {
    const got = num(k), typed = String(vals[k] == null ? '' : vals[k]).trim() !== '';
    if (v) { const okc = !isNaN(got) && fxClose(got, v); marks[k] = okc; if (okc) pts++; }
    else { const zero = !typed || (!isNaN(got) && Math.abs(got) < 0.005); marks[k] = zero; if (!zero) pts--; }   // a figure typed where nothing is expected costs a point
  });
  return { pts: Math.max(0, pts), max: F.points, pct: Math.round(100 * Math.max(0, pts) / F.points), marks, want };
}
function finRun(wrap, F, back) {
  FIN.stop(); fxMode = 'finrun'; document.body.classList.add('fx-wide');
  const st = finState(F); S.finLast = { mode: 'run' }; S.fxFormat = 'fin';
  if (!st.startedAt) { st.startedAt = Date.now(); window.trackEvent && window.trackEvent('fa-finals-start', 'Started: finals'); }
  save();
  const setTop = () => { const t = $('.top'); document.documentElement.style.setProperty('--toph', (t ? t.offsetHeight : 100) + 'px'); }, onSize = RH.frame(setTop);
  setTop(); window.addEventListener('resize', onSize); window.scrollTo(0, 0);
  let timer = null;
  FIN.stop = () => { if (timer) clearInterval(timer); timer = null; document.body.classList.remove('fx-wide'); window.removeEventListener('resize', onSize); FIN.stop = () => {}; };
  cleanup.push(() => { FIN.stop(); save(); });
  const clock = rhTimer(F.minutes * 60000), showClock = () => clock.set(F.minutes * 60000 - (st.sec || 0) * 1000); showClock();
  const T = s => (window.uiT ? window.uiT(s) : s);
  const bar = h('div', { class: 'fx-bar' }, h('button', { class: 'btn ghost small', type: 'button', onclick: () => { FIN.stop(); back(); } }, 'New exam'),
    h('div', { class: 'grow fx-bt' }, h('b', { text: F.name }), h('span', { class: 'fx-meta' }, ' · ', h('span', { text: 'Finals' }), ' · ', h('span', { text: `Case ${F.seed}` }))));
  const swSheet = h('button', { class: 'fx-sw', type: 'button', onclick: () => setPane('sheet') }, 'Case sheet'), swAns = h('button', { class: 'fx-sw', type: 'button', onclick: () => setPane('ans') }, 'Answers');
  const switcher = h('div', { class: 'fx-switch' }, swSheet, swAns);
  /* the case sheet: opening balances, notes, rules, the questions */
  const openT = h('table', { class: 'jt' }, h('thead', null, h('tr', null, h('th', { text: 'Account' }), h('th', { class: 'n', text: 'Debit (€)' }), h('th', { class: 'n', text: 'Credit (€)' }))),
    h('tbody', null, F.open.map(([a, d, c]) => h('tr', null, h('td', { class: 'acct', text: a }), h('td', { class: 'n d', text: d ? fmt(d) : '' }), h('td', { class: 'n c', text: c ? fmt(c) : '' }))),
      h('tr', { class: 'tot' }, h('td', { text: 'TOTAL' }), h('td', { class: 'n d', text: fmt(F.open.reduce((s, l) => s + l[1], 0)) }), h('td', { class: 'n c', text: fmt(F.open.reduce((s, l) => s + l[2], 0)) }))));
  const sheetTx = {}, cards = {};
  const sheet = h('aside', { class: 'fx-sheet', 'aria-label': 'Case sheet' }, h('span', { class: 'label', text: 'Case sheet' }), h('h2', { class: 'fx-sname', text: F.name }), h('p', { class: 'fx-intro' }, ...finSent(F.intro)),
    h('h3', { class: 'fx-month', text: 'Balances at 1 January 2027' }), h('div', { class: 'tw' }, openT), h('ul', { class: 'fin-notes' }, F.notes.map(n => h('li', null, ...finSent(n)))),
    h('details', { class: 'fx-rules', open: true }, h('summary', null, 'Rules for this case'), h('ul', null, FIN_RULES.map(r => h('li', null, ...finSent(r))))));
  let mon = '';
  F.Q.forEach(x => {
    if (x.m !== mon) { mon = x.m; sheet.append(h('h3', { class: 'fx-month', text: mon })); }
    const el = h('div', { class: 'fx-tx', role: 'button', tabindex: '0', 'aria-label': `Go to the worksheet for question ${x.n}`, onclick: () => goCard(x.n), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goCard(x.n); } } },
      h('span', { class: 'fx-txn', text: String(x.n) }), h('div', null, ...x.parts.map((p, i) => h('p', null, x.parts.length > 1 ? `(${'abcdef'[i]}) ` : '', ...finSent(p.text)))));
    sheetTx[x.n] = el; sheet.append(el);
  });
  sheet.append(h('h3', { class: 'fx-month', text: 'Required work' }), h('ol', { class: 'fin-req' },
    h('li', null, h('b', { text: 'Worksheet: ' }), 'record the journal entries for each question. It is not graded, but it is mandatory: it must support your answers on the answer sheet.'),
    h('li', null, h('b', { text: 'Answer sheet: ' }), 'complete the four-column Balance of Accounts as at 31 March 2027. Include the opening balances in the debit and credit movement columns.'),
    h('li', null, h('b', { text: 'Important: ' }), 'on the real exam, an answer sheet handed in without the corresponding worksheet gets zero, whatever the answers.')));
  /* the worksheet: one card per question, a journal editor that is not graded, and the correct entries on request */
  const ans = h('div', { class: 'fx-ans' });
  const scoreBox = h('div', { class: 'fx-score', 'aria-live': 'polite' });
  ans.append(scoreBox, h('div', { class: 'fx-card fin-intro' }, h('h3', { class: 'fin-h', text: 'Worksheet' }), h('p', { class: 'muted fin-help', text: 'Write your entries here. They are not graded and nothing is checked. Press “Show the correct entries” on a question when you want to compare.' })));
  F.Q.forEach(x => { cards[x.n] = wsCard(x); ans.append(cards[x.n]); });
  const sheetSlot = h('div'), finalSlot = h('div'); ans.append(sheetSlot, finalSlot);
  const split = h('div', { class: 'fx-split' }, sheet, ans);
  function setPane(p) { split.dataset.pane = p; swSheet.setAttribute('aria-pressed', String(p === 'sheet')); swAns.setAttribute('aria-pressed', String(p === 'ans')); window.scrollTo(0, 0); }
  const fxPh = () => window.matchMedia('(max-width: 979px)').matches;
  let on = null;
  function setOn(k) { if (on === k) return; if (on != null && sheetTx[on]) sheetTx[on].classList.remove('on'); on = k; if (sheetTx[k]) sheetTx[k].classList.add('on'); }
  function goCard(n) { if (fxPh()) setPane('ans'); const c = cards[n]; if (!c) return; setOn(n); c.scrollIntoView({ block: 'start', behavior: fxPh() ? 'auto' : 'smooth' }); const f = c.querySelector('input:not([disabled])'); if (f) f.focus({ preventScroll: true }); }
  function wsCard(x) {
    const rows = st.ws[x.n] || (st.ws[x.n] = [['', '', ''], ['', '', ''], ['', '', '']]);
    const el = h('article', { class: 'fx-card', id: 'fin-q' + x.n, 'data-key': String(x.n) });
    el.addEventListener('focusin', () => setOn(x.n));
    const box = h('div', { class: 'fx-rows' }, h('div', { class: 'fx-row hdr' }, h('span', { text: 'Account' }), h('span', { text: 'Debit (€)' }), h('span', { text: 'Credit (€)' }), h('span')));
    let saveT = null; const changed = () => { clearTimeout(saveT); saveT = setTimeout(save, 400); };
    function addRow(r) {
      const sel = fxSelect(r[0], FIN_GROUPS), di = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Debit', 'aria-label': 'Debit amount', autocomplete: 'off' }), ci = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Credit', 'aria-label': 'Credit amount', autocomplete: 'off' });
      di.value = r[1] || ''; ci.value = r[2] || '';
      const row = h('div', { class: 'fx-row' }, sel, di, ci, h('button', { class: 'xbtn', type: 'button', 'aria-label': 'Remove this line', onclick: () => { const k = rows.indexOf(r); if (k >= 0) rows.splice(k, 1); row.remove(); changed(); } }, '×'));
      const sync = () => { r[0] = sel.value; r[1] = di.value; r[2] = ci.value; changed(); };
      sel.addEventListener('change', sync); di.addEventListener('input', sync); ci.addEventListener('input', sync); box.append(row);
    }
    rows.forEach(addRow);
    const reveal = h('div'), showBtn = h('button', { class: 'btn small ghost', type: 'button', 'aria-expanded': String(!!st.shown[x.n]) }, st.shown[x.n] ? 'Hide the correct entries' : 'Show the correct entries');
    const paint = () => {
      showBtn.textContent = T(st.shown[x.n] ? 'Hide the correct entries' : 'Show the correct entries'); showBtn.setAttribute('aria-expanded', String(!!st.shown[x.n]));
      if (!st.shown[x.n]) { reveal.replaceChildren(); return; }
      reveal.replaceChildren(h('div', { class: 'stack fin-key', style: 'gap:10px' }, ...x.parts.flatMap((p, i) => [x.parts.length > 1 ? h('span', { class: 'label', text: `(${'abcdef'[i]})` }) : null,
        ...p.ents.map(e => h('div', { class: 'stack', style: 'gap:6px' }, e.lines.length ? jtable(e.lines) : h('p', { class: 'fx-noentry', text: 'Correct answer: no journal entry.' }), h('div', { class: 'explain' }, h('b', { text: 'Why: ' }), ...finSent(e.why)), e.calc ? h('div', { class: 'calc', text: e.calc }) : null))])));
    };
    showBtn.addEventListener('click', () => { st.shown[x.n] = !st.shown[x.n]; save(); paint(); });
    el.append(h('div', { class: 'fx-chead' }, h('span', { class: 'fx-txn', text: String(x.n) }), h('div', { class: 'grow' }, h('b', { text: x.title }), h('span', { class: 'fx-cm' }, ' · ', h('span', { text: x.m })))),
      h('div', { class: 'fin-qtext' }, x.parts.map((p, i) => h('p', null, x.parts.length > 1 ? `(${'abcdef'[i]}) ` : '', ...finSent(p.text)))), box,
      h('div', { class: 'row fx-acts' }, h('button', { class: 'btn small fx-add', type: 'button', onclick: () => { const r = ['', '', '']; rows.push(r); addRow(r); changed(); box.lastElementChild.querySelector('.fxcb-in').focus(); } }, '+ Add a line'), h('span', { class: 'grow' }), showBtn), reveal);
    paint(); return el;
  }
  /* the answer sheet */
  let msg = null, confirmed = false, saveV = null;
  function sheetCard() {
    const done = !!st.done, G = done ? finGrade(F, st.vals) : null;
    const el = h('article', { class: 'fx-card fin-sheet' + (done ? ' done' : ''), id: 'fin-ans' });
    el.addEventListener('focusin', () => setOn('ans'));
    const head = h('div', { class: 'fx-chead' }, h('span', { class: 'fx-txn wide', text: 'AS' }), h('div', { class: 'grow' }, h('b', { text: 'Answer sheet' }), h('span', { class: 'fx-cm' }, ' · ', h('span', { text: 'Balance of Accounts at 31 March 2027' }))));
    if (done) head.append(h('span', { class: 'pill ' + (G.pct >= 70 ? 'ok' : G.pct >= 40 ? 'part' : 'err'), text: `${G.pts}/${G.max}` }));
    const grid = h('div', { class: 'fin-grid', role: 'table', 'aria-label': 'Balance of Accounts at 31 March 2027' },
      h('div', { class: 'fin-row hdr', role: 'row' }, h('span', { role: 'columnheader', text: 'Account' }), ...FIN_COLS.map(c => h('span', { role: 'columnheader', text: c[1] }))));
    const rowFor = (label, p, cls) => {
      const row = h('div', { class: 'fin-row' + (cls ? ' ' + cls : ''), role: 'row' }, h('span', { class: 'fin-acct', role: 'rowheader', text: label }));
      FIN_COLS.forEach(([c, cl]) => {
        const k = p + '|' + c;
        if (done) {
          const want = (p === 'BS' || p === 'IS') ? F.tot[p][c] : F.key[p][c], good = G.marks[k], typed = String(st.vals[k] == null ? '' : st.vals[k]).trim();
          row.append(h('span', { class: 'fin-cell ' + (!good ? 'bad' : want ? 'good' : ''), role: 'cell', 'data-l': cl }, h('b', { text: typed ? fmt(parseAmt(typed) || 0) : '' }), good ? null : h('small', { text: want ? fmt(want) : '0.00' })));
        } else {
          const inp = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'fin-in', 'aria-label': `${label} · ${cl}`, placeholder: cl }); inp.value = st.vals[k] || '';
          inp.addEventListener('input', () => { st.vals[k] = inp.value; confirmed = false; clearTimeout(saveV); saveV = setTimeout(save, 400); });
          row.append(h('span', { class: 'fin-cell', role: 'cell' }, inp));
        }
      });
      return row;
    };
    FIN_ACCTS.forEach(a => grid.append(rowFor(a, a)));
    grid.append(rowFor('TOTAL – Balance Sheet Accounts', 'BS', 'tot'), rowFor('TOTAL – Income Statement Accounts', 'IS', 'tot'));
    el.append(head, h('p', { class: 'muted fin-help', text: done ? 'Green: right. Red: wrong or missing, with the correct figure under it. A figure typed where nothing is expected costs a point.' : 'Debit and credit movements include the opening balances. Leave an empty box for zero. Each right figure is 1 point; a figure typed where nothing is expected costs 1.' }), h('div', { class: 'tw' }, grid));
    if (!done) {
      msg = h('div', { 'aria-live': 'polite' });
      el.append(h('div', { class: 'row' }, h('span', { class: 'grow' }), h('button', { class: 'btn primary', type: 'button', onclick: submit }, 'Submit the answer sheet')), msg);
    }
    return el;
  }
  function submit() {
    const filled = Object.values(st.vals).filter(v => String(v || '').trim()).length, wsUsed = Object.values(st.ws).some(r => r.some(l => l[0] && (String(l[1] || '').trim() || String(l[2] || '').trim())));
    if (!confirmed && (filled < 20 || !wsUsed)) {
      confirmed = true;
      msg.replaceChildren(h('div', { class: 'feedback no' }, !wsUsed ? 'Your worksheet is empty. On the real exam, an answer sheet without its worksheet gets zero; here your score is shown anyway. Press Submit again to hand it in.' : `Only ${filled} boxes are filled in. Press Submit again to hand it in as it is.`));
      return;
    }
    const G = finGrade(F, st.vals); Object.assign(st, { done: true, pts: G.pts, pct: G.pct, time: st.sec, best: Math.max(st.best || 0, G.pct) });
    S.fxHist = [{ date: Date.now(), name: F.name, level: 5, pct: G.pct, fmt: 'fin' }].concat(S.fxHist || []).slice(0, 30);
    save(); window.trackEvent && window.trackEvent('fa-finals', 'Finished: finals'); window.RH && RH.progress && RH.progress.record({ course: 'fa', mode: 'exam', score: G.pct, max: 100, dur: (st.sec || 0) * 1000 });
    F.Q.forEach(x => { st.shown[x.n] = true; }); save();
    draw(); const c = sheetSlot.firstChild; if (c) c.scrollIntoView({ block: 'start' });
  }
  function upd() {
    const G = st.done ? finGrade(F, st.vals) : null, filled = Object.values(st.vals).filter(v => String(v || '').trim()).length;
    scoreBox.replaceChildren(h('div', { class: 'fx-sbig' }, h('b', { text: st.done ? G.pct + '%' : '–' }), h('span', { text: st.done ? 'of 100%' : 'not submitted' })),
      h('div', { class: 'fx-sright' }, h('div', { class: 'bar' }, h('i', { style: `width:${st.done ? G.pct : 0}%` })), h('span', { class: 'fx-meta', text: st.done ? `${G.pts} of ${G.max} points` : `${filled} of ${FIN_ACCTS.length * 4 + 8} boxes filled in` })));
  }
  function finalCard(G) {
    const msgTxt = G.pct >= 90 ? 'Excellent: you are ready for this kind of exam.' : G.pct >= 70 ? 'Good work. Compare the red boxes with the correct entries, then try another quarter.' : G.pct >= 50 ? 'Halfway there. Read the correct entries of the worksheet, then try another quarter.' : 'Keep going: read every correct entry, then start a new quarter.';
    return h('div', { class: 'sheet stack fx-final' }, h('span', { class: 'label', text: 'Exam complete' }), h('div', { class: 'fx-sbig big' }, h('b', { text: G.pct + '%' }), h('span', { text: 'out of 100' })), h('p', { text: msgTxt }),
      h('div', { class: 'fx-facts' }, h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: 'Points' }), h('b', { text: `${G.pts} / ${G.max}` })), h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: 'Best score' }), h('b', { text: `${st.best ?? G.pct}%` })), h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: 'Time' }), h('b', { text: fxTime(st.time || st.sec) }))),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { FIN.stop(); back(); } }, 'New exam'),
        h('button', { class: 'btn', type: 'button', onclick: () => { const best = st.best; S.fin = { id: F.id, vals: {}, ws: {}, shown: {}, sec: 0, best }; save(); finRun(wrap, F, back); } }, 'Start this exam again')));
  }
  function draw() { upd(); sheetSlot.replaceChildren(sheetCard()); finalSlot.replaceChildren(st.done ? finalCard(finGrade(F, st.vals)) : null); }
  wrap.replaceChildren(bar, switcher, split, clock.el);
  setPane('sheet'); draw();
  let tick = 0;
  timer = setInterval(() => { if (document.visibilityState !== 'visible' || st.done) return; st.sec = (st.sec || 0) + 1; showClock(); upd(); if (++tick % 15 === 0) save(); }, 1000);
}

/* ---------- the Midterms / Finals slider of the Exam start page: click, arrow keys, or slide the thumb ---------- */
function fmtSwitch(cur, onChange) {
  const names = [['mid', 'Midterms', 'full cases'], ['fin', 'Finals', 'a full quarter']];
  let hush = false;
  const el = h('div', { class: 'mcq-len two fmt-sw', role: 'radiogroup', 'aria-label': 'Exam format' });
  const btns = names.map(([k, l, d]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), onclick: () => { if (!hush) set(k); } }, h('b', { text: l }), h('small', { text: d })));
  el.append(...btns);
  function set(k) {
    if (k === cur) return; cur = k;
    btns.forEach((b, i) => b.setAttribute('aria-checked', String(names[i][0] === k))); onChange(k);
  }
  el.addEventListener('keydown', e => {
    const k = e.key === 'ArrowLeft' ? 'mid' : e.key === 'ArrowRight' ? 'fin' : null;
    if (k) { e.preventDefault(); set(k); btns[k === 'mid' ? 0 : 1].focus(); }
  });
  el.addEventListener('pointerdown', e => {   // slide across to the other side
    if (e.button) return;
    const sx = e.clientX; let moved = false;
    const mv = ev => { if (Math.abs(ev.clientX - sx) > 6) moved = true; if (moved) { const r = el.getBoundingClientRect(); set(ev.clientX < r.left + r.width / 2 ? 'mid' : 'fin'); } };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (moved) { hush = true; setTimeout(() => { hush = false; }, 0); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  return el;
}
