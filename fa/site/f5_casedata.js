
/* ---- Generated full case: a new company, new figures and a case number each time ----
   fxGenerate(seed, level) always gives the same case for the same seed and level (mulberry32).
   The level (1 Warm-up to 4 Exam level) decides which events appear:
     1 sales, loan, equipment bought for cash, a contribution, rent, salary, utilities, advertising, interest, depreciation, VAT, tax
     2 + an insurance policy paid in advance (prepaid), a part-paid sale
     3 + equipment on account, a contract paid in advance (unearned revenue), goods for resale (inventory)
     4 + a second job on credit, collected at year-end
   Every amount is a whole number of euros (or a multiple that keeps the VAT and the thirds whole), and the
   entries and explanations come from the fxCase helpers, so the answer key is consistent for every seed. */
const FX_CO = [['Northgate Consulting', 'Management consulting firm'], ['Bluebird Studio', 'Design studio'], ['Harbour Tutoring', 'Tutoring agency'],
  ['Mapleline Cafe', 'Coffee shop'], ['Quartz Fitness', 'Fitness coaching studio'], ['Ironbridge Repairs', 'Repair service'], ['Lumen Photography', 'Photography studio'],
  ['Cobalt Logistics', 'Delivery company'], ['Pinecrest Design', 'Interior design agency'], ['Velvet Bakery', 'Bakery and catering business'],
  ['Summit Coaching', 'Business coaching firm'], ['Riverside Cleaning', 'Cleaning company'], ['Arcadia Events', 'Event agency'], ['Brightwater Travel', 'Travel agency'],
  ['Fernhill Florist', 'Florist and decoration business'], ['Greenway Tech Support', 'IT support provider']];
const FX_ASSETS = ['a delivery van', 'computer equipment', 'a professional printer', 'office furniture', 'a commercial oven', 'a photocopier'];
const FX_JOBS = ['a client project', 'a workshop', 'a service contract', 'a rush order', 'a consulting mission', 'a one-off job'];
function fxRng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { pick: l => l[Math.floor(r() * l.length)], step: (lo, hi, s) => lo + s * Math.floor(r() * ((hi - lo) / s + 1)) };
}
/* some figure sets give a loss (a tax on a negative profit, a question with no sense): those take the next variant, so a case number still always gives the same case */
function fxGenerate(seed, level = 2) {
  let C = null;
  for (let salt = 0; salt < 60; salt++) { C = fxGen1(seed, level, salt); if (C.st.pbt > 0 && C.st.minCash >= 0) break; }
  return C;
}
function fxGen1(seed, level, salt) {
  // level 5 is the Exam: the events of level 3 without the easy ones (a plain cash sale, advertising, the utilities bill, the salary, the rent, the contract with no entry), so about 17 entries that all need thought
  const EX = level === 5, g = fxRng(salt ? seed + salt * 7919 : seed), N = fxN, L = EX ? 3 : level;
  const [name, what] = g.pick(FX_CO), asset = g.pick(FX_ASSETS), life = g.pick([3, 5]), job = () => g.pick(FX_JOBS);
  const cash = g.step(20000, 60000, 1000), P = g.step(20000, 90000, 1000), rate = g.pick([4, 5, 6, 7]), yrs = g.pick([3, 5]);
  const X = g.step(3000, 15000, 500), assetPay = g.pick(['cash', 'credit']);
  const s1 = g.step(2000, 12000, 500), s2 = g.step(2000, 12000, 500), s3 = g.step(2000, 12000, 500), s4 = g.step(2000, 12000, 500);
  const A = g.step(600, 3000, 120), Y = g.step(1200, 6000, 400), I = g.step(1200, 4800, 300), G = g.step(3000, 9000, 1000);
  const U = g.step(200, 800, 20), S = g.step(1500, 4000, 100), R = g.step(500, 1500, 100);
  const tot2 = s2 * 1.2, half3 = s3 * 1.2 / 2;
  const payAsset = L >= 3 ? assetPay : 'cash', partial = L >= 2;
  const aTxt = payAsset === 'cash' ? 'It is paid immediately.' : 'The supplier is paid later.';
  return fxCase({ id: `gen-${seed}-${level}`, seed, name, what, level, period: '1 September – 31 December 2026',
    intro: `On 1 September 2026, two partners create ${name}, ${/^[aeiou]/i.test(what) ? 'an' : 'a'} ${what.toLowerCase()}.` }, x => {
    x.m('September');
    x.t("Partners' contributions", `The two partners pay in €${N(cash * 2)} in cash, deposited in the company bank account. Each receives 50% of ${name}.`,
      x.contrib([['Cash', cash * 2, 'cash']]), { need: [cash * 2] });
    x.t('Bank loan', `On 1 September, ${name} obtains a €${N(P)} bank loan at ${rate}% per year. Interest for September to December is paid on 31 December. The principal is repaid in ${yrs} equal annual instalments, the first on 31 December 2026.`, x.loan(P));
    x.t(`${asset[0].toUpperCase()}${asset.slice(1)}`, `${name} buys ${asset} for €${N(X)} (VAT excl.) and uses it from 1 September. It is depreciated straight-line over ${life} years. ${aTxt}`, x.asset(X, payAsset));
    if (L >= 2) x.t('Insurance paid in advance', `${name} pays a 12-month insurance policy for September 2026 to August 2027 in advance: €${N(I)}. Insurance carries no VAT.`, x.prepay(null, I, 'cash', { vat: false }));
    if (!EX) x.t(`First job, paid at once`, `${name} completes ${job()} for €${N(s1)} (VAT excl.). The customer pays immediately.`, x.sale(s1, 'cash'));
    x.m('October');
    const inv = x.t('Job on credit', `${name} completes ${job()} for €${N(s2)} (VAT excl.). The customer will pay in November.`, x.sale(s2, 'credit'));
    if (!EX) x.t('Advertising campaign', `${name} pays for an advertising campaign: €${N(A)} (VAT incl.).`, x.buy('Advertising Expense', A, 'cash', { incl: true }));
    if (L >= 3) x.t('Contract paid in advance', `A client pays €${N(Y * 1.2)} (VAT incl.) before any work, for a 12-month contract that starts on 1 October. The service is delivered over the next months.`, x.advance(Y), { need: [Y * 1.2] });
    x.m('November');
    x.t('The customer pays', `The customer pays the invoice from transaction ${inv}.`, x.collect(tot2, inv));
    if (partial) x.t('Job, partly paid', `${name} completes ${job()} for €${N(s3)} (VAT excl.). The customer pays €${N(half3)} now; the rest is due in January 2027.`, x.sale(s3, { cash: half3 }), { need: [s3, half3] });
    else x.t('Job, paid at once', `${name} completes ${job()} for €${N(s3)} (VAT excl.). The customer pays immediately.`, x.sale(s3, 'cash'));
    const bill = EX ? null : x.t('Utilities bill', `The electricity and internet bill for September to November arrives: €${N(U)} (VAT incl.), to be paid on 15 December.`, x.buy('Utilities Expense', U, 'credit', { incl: true }));
    if (L >= 3) x.t('Goods for resale', `${name} buys goods to resell for €${N(G)} (VAT excl.), paid immediately.`, x.stock(G, 'cash'));
    x.m('December');
    if (!EX) x.t('Paying the bill', `${name} pays the bill from transaction ${bill}.`, x.settle(U, bill));
    if (!EX) x.t('Salary', `${name} pays the December salary of its employee: €${N(S)}.`, x.buy('Salary Expense', S, 'cash', { vat: false }));
    const inv4 = L >= 4 ? x.t('Second job on credit', `${name} completes ${job()} for €${N(s4)} (VAT excl.). The customer will pay on 31 December.`, x.sale(s4, 'credit')) : null;
    if (!EX) x.t('No entry yet', `${name} signs a contract for next year's work. No money changes hands and no service is delivered yet.`, x.none('Signing a contract is not an event to record yet: no cash moves and no revenue or cost exists.'));
    x.m('31 December');
    if (L >= 4) x.t('The second customer pays', `The customer pays the invoice from transaction ${inv4}.`, x.collect(s4 * 1.2, inv4));
    if (!EX) x.t('Office rent', `${name} pays the office rent for September to December: €${N(R)} per month (VAT excl.).`, x.buy('Rent Expense', R * 4, 'cash', { pre: `4 months × ${N(R)} = ${N(R * 4)} → ` }), { need: [R] });
    if (L >= 2) x.t('Insurance used up', 'The first 4 months of the insurance policy (September to December) are now used up.', x.use('Insurance Expense', I, 12, 4));
    if (L >= 3) x.t('Contract revenue earned', 'The contract of the first 3 months (October to December) has been served, so that part is now earned.', x.earn(Y, 12, 3));
    if (L >= 3) x.t('Closing inventory', `${name} counts €${N(G * 0.3)} of goods (at cost) still in stock on 31 December. The rest has been sold.`, x.cogs(G * 0.3), { need: [G * 0.3] });
    x.t('Loan interest', `${name} pays the interest on the bank loan for September to December.`, x.interest(P, rate, 4));
    x.t('First loan instalment', `${name} repays the first of its ${yrs} equal instalments of the loan principal.`, x.repay(P, yrs));
    x.t('Depreciation', `Record the depreciation of ${asset} for September to December.`, x.depr([[X, life, 4, asset]]));
    x.t('VAT position', `${name} determines and records its VAT position at year-end.`, x.vat());
    x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
  });
}
/* the case on screen: one generated case, kept in S.fxSeed (the case number) and S.fxLevel */
function fxSetCase(seed, level) { FCASES.length = 0; FCASES.push(fxGenerate(seed, level || 2)); }
