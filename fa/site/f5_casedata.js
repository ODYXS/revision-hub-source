
/* ---- Case 1 ---- */
FCASES.push(fxCase({ id: 'brightpixel', name: 'BrightPixel Studio', what: 'Web design agency', level: 1, period: '1 September – 31 December 2026',
  intro: 'On 1 September 2026, two web designers create BrightPixel Studio to build websites and brand identities for small businesses.' }, x => {
  x.m('September');
  x.t('Partners\' contributions', 'Each of the two partners contributes €25,000 in cash, deposited in the company\'s bank account. Each receives 50% of the company.', x.contrib([['Cash', 50000, 'cash']]), { need: [25000], calc: '2 partners × 25,000 = 50,000 of capital' });
  x.t('Bank loan', 'On 1 September, BrightPixel obtains a €30,000 bank loan at 5% per year. Interest for September to December is paid on 31 December. The principal is repaid in three equal annual instalments, the first on 31 December 2026.', x.loan(30000));
  x.t('Computers and screens', 'BrightPixel buys computers and screens for €9,000 (VAT excl.), paid immediately. They are used from 1 September and depreciated straight-line over 3 years.', x.asset(9000, 'cash'));
  x.m('October');
  x.t('Website for a bakery', 'BrightPixel designs a website for a bakery for €4,500 (VAT excl.). The customer pays immediately.', x.sale(4500, 'cash'));
  x.t('Advertising campaign', 'BrightPixel pays for a social-media advertising campaign: €1,200 (VAT incl.).', x.buy('Advertising Expense', 1200, 'cash', { incl: true }));
  const law = x.t('Website for a law firm', 'BrightPixel completes a website for a law firm for €7,000 (VAT excl.). The law firm will pay in November.', x.sale(7000, 'credit'));
  x.t('Flyers', 'BrightPixel pays for printed flyers to promote the studio: €360 (VAT incl.).', x.buy('Advertising Expense', 360, 'cash', { incl: true }));
  x.m('November');
  x.t('The law firm pays', `The law firm pays the invoice from transaction ${law}.`, x.collect(8400, law));
  x.t('Online shop, partly paid', 'BrightPixel delivers an online shop for €12,000 (VAT excl.). The customer pays €6,000 immediately; the rest is due in January 2027.', x.sale(12000, { cash: 6000 }), { need: [12000, 6000] });
  const bill = x.t('Electricity and internet bill', 'The electricity and internet bill for September to November arrives: €480 (VAT incl.), to be paid on 15 December.', x.buy('Utilities Expense', 480, 'credit', { incl: true }));
  x.m('December');
  x.t('Paying the bill', `BrightPixel pays the bill from transaction ${bill}.`, x.settle(480, bill));
  x.t('Logo and brand guide', 'BrightPixel designs a logo and brand guide for a start-up for €2,500 (VAT excl.), paid immediately.', x.sale(2500, 'cash'));
  x.m('31 December');
  x.t('Office rent', 'BrightPixel pays the office rent for September to December: €1,000 per month (VAT excl.).', x.buy('Rent Expense', 4000, 'cash', { pre: '4 months × 1,000 = 4,000 → ' }), { need: [1000] });
  x.t('Intern\'s salary', 'BrightPixel pays the December salary of its intern: €1,800.', x.buy('Salary Expense', 1800, 'cash', { vat: false }));
  x.t('Loan interest', 'BrightPixel pays the interest on the bank loan for September to December.', x.interest(30000, 5, 4));
  x.t('First loan instalment', 'BrightPixel repays the first loan instalment.', x.repay(30000, 3));
  x.t('Depreciation', 'Record the depreciation of the computer equipment for September to December.', x.depr([[9000, 3, 4, 'Computers']]));
  x.t('VAT position', 'BrightPixel determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 2 ---- */
FCASES.push(fxCase({ id: 'lingualink', name: 'LinguaLink', what: 'Translation agency', level: 1, period: '1 October – 31 December 2026',
  intro: 'On 1 October 2026, two translators create LinguaLink, a translation and interpreting agency for companies.' }, x => {
  x.m('October');
  x.t('Partners\' contributions', 'Partner 1 contributes €20,000 in cash (deposited in the bank). Partner 2 contributes computer equipment valued at €6,000. The equipment is used from 1 October and depreciated straight-line over 3 years.', x.contrib([['Cash', 20000, 'cash'], ['Property, Plant and Equipment', 6000, 'equipment']]));
  x.t('Bank loan', 'On 1 October, LinguaLink borrows €18,000 from its bank at 4% per year. Interest for the first three months is paid on 31 December 2026. The principal is repaid in six equal annual instalments starting on 31 December 2027.', x.loan(18000));
  x.t('Three months of rent', 'LinguaLink pays the office rent for October, November and December in one go: €900 per month (VAT excl.).', x.buy('Rent Expense', 2700, 'cash', { pre: '3 months × 900 = 2,700 → ' }),
    { need: [900], why: 'All three months belong to this accounting period, so the whole rent is an expense of the year (Rent Expense, 2,700 excl. VAT). The VAT paid (540) is recoverable: Input VAT. Paid now: Cash falls by 3,240.' });
  x.t('Technical manual', 'LinguaLink translates a technical manual for €3,200 (VAT excl.). The customer pays immediately.', x.sale(3200, 'cash'));
  x.t('Interpreting booths', 'LinguaLink rents interpreting booths and headsets for a trade show: €1,500 (VAT excl.), paid immediately.', x.buy('Rent Expense', 1500, 'cash'));
  const show = x.t('Interpreters at a trade show', 'LinguaLink provides interpreters at a car maker\'s trade show for €5,000 (VAT excl.). The car maker will pay in December.', x.sale(5000, 'credit'));
  x.m('November');
  x.t('Hotel website', 'LinguaLink translates a hotel chain\'s website. The customer pays €4,800 (VAT incl.) immediately.', x.sale(4800, 'cash', { incl: true }));
  x.t('Magazine advertisement', 'LinguaLink places an advertisement in a trade magazine for €600 (VAT excl.). The magazine will be paid in January 2027.', x.buy('Advertising Expense', 600, 'credit'));
  x.t('Laptop', 'LinguaLink buys a laptop for €1,500 (VAT excl.), paid immediately. It is used from 1 November and depreciated straight-line over 3 years.', x.asset(1500, 'cash'));
  x.m('December');
  x.t('The car maker pays', `The car maker pays the invoice from transaction ${show}.`, x.collect(6000, show));
  x.t('Sworn translations', 'LinguaLink completes sworn translations for €2,500 (VAT excl.). The customer pays half of the amount due now and the other half in January 2027.', x.sale(2500, { cash: 1500 }),
    { calc: 'VAT = 2,500 × 20% = 500 → total 3,000 → half paid now = 1,500 → still owed 1,500' });
  x.t('Electricity bill', 'LinguaLink pays the electricity bill for October to December: €360 (VAT incl.).', x.buy('Utilities Expense', 360, 'cash', { incl: true }));
  x.m('31 December');
  x.t('Assistant\'s salary', 'LinguaLink pays its assistant\'s December salary: €2,200.', x.buy('Salary Expense', 2200, 'cash', { vat: false }));
  const intr = x.t('Loan interest', 'LinguaLink pays the loan interest for October to December.', x.interest(18000, 4, 3));
  x.t('Loan principal?', 'The first loan instalment is due on 31 December 2027. Record what is needed for the loan principal on 31 December 2026.',
    x.none(`No repayment is due this year, so there is nothing to record for the principal. The loan stays at 18,000 on the balance sheet. (The interest was recorded in transaction ${intr}.)`), { calc: 'No entry: the first repayment is in 2027.' });
  x.t('Depreciation', 'Record depreciation for the year on the contributed equipment (used since 1 October) and on the laptop (used since 1 November).', x.depr([[6000, 3, 3, 'Contributed equipment'], [1500, 3, 2, 'Laptop']]));
  x.t('VAT position', 'LinguaLink determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 3 ---- */
FCASES.push(fxCase({ id: 'northwind', name: 'Northwind Consulting', what: 'Management consulting', level: 2, period: '1 July – 31 December 2026',
  intro: 'On 1 July 2026, two former bank managers create Northwind Consulting to advise small and medium-sized companies.' }, x => {
  x.m('July');
  x.t('Partners\' contributions', 'Partner 1 contributes €50,000 in cash. Partner 2 contributes a small office building valued at €80,000: €30,000 for the land and €50,000 for the building. The building is used from 1 July and depreciated straight-line over 20 years.', x.contrib([['Cash', 50000, 'cash'], ['Property, Plant and Equipment', 80000, 'land and building']]));
  x.t('Bank loan', 'On 1 July, Northwind borrows €40,000 at 6% per year. Interest for July to December is paid on 31 December. The principal is repaid in four equal annual instalments, the first on 31 December 2026.', x.loan(40000));
  const study = x.t('Cost-reduction study', 'Northwind completes a cost-reduction study for a retailer for €15,000 (VAT excl.). The retailer will pay in September.', x.sale(15000, 'credit'));
  x.m('August');
  const furn = x.t('Office furniture on credit', 'On 1 August, Northwind buys office furniture for €6,000 (VAT excl.), payable in three equal monthly instalments starting on 31 October. It is used from 1 August and depreciated straight-line over 5 years.', x.asset(6000, 'credit'));
  x.t('Contract signed', 'Northwind signs a €30,000 contract with a bank for a mission that will start in January 2027. Nothing is invoiced or paid yet.',
    x.none('Signing a contract is a promise, not a transaction: no service has been provided, nothing is invoiced and no cash has moved. The revenue will be recorded in 2027 when the work is done.'));
  x.t('Business fair', 'Northwind pays for a stand at a business fair: €1,800 (VAT incl.).', x.buy('Advertising Expense', 1800, 'cash', { incl: true }));
  x.m('September');
  x.t('The retailer pays', `The retailer pays the invoice from transaction ${study}.`, x.collect(18000, study));
  x.t('Management workshop', 'Northwind runs a two-day management workshop for €8,000 (VAT excl.), paid immediately.', x.sale(8000, 'cash'));
  x.m('October');
  x.t('First furniture instalment', 'Northwind pays the first furniture instalment.', x.settle(2400, furn, '7,200 ÷ 3 instalments = 2,400'));
  x.t('Strategy review', 'Northwind completes a strategy review for €22,000 (VAT excl.). The client pays €14,400 now; the rest is due in February 2027.', x.sale(22000, { cash: 14400 }), { need: [22000, 14400] });
  x.m('November');
  x.t('Second furniture instalment', 'Northwind pays the second furniture instalment.', x.settle(2400, furn, '7,200 ÷ 3 instalments = 2,400'));
  x.t('LinkedIn campaign', 'Northwind pays for a LinkedIn advertising campaign: €1,440 (VAT incl.).', x.buy('Advertising Expense', 1440, 'cash', { incl: true }));
  x.m('December');
  x.t('Third furniture instalment', 'Northwind pays the third furniture instalment.', x.settle(2400, furn, '7,200 ÷ 3 instalments = 2,400 → nothing left to pay'));
  x.m('31 December');
  x.t('Assistant\'s salaries', 'Northwind pays its assistant\'s salaries for July to December: €2,000 per month.', x.buy('Salary Expense', 12000, 'cash', { vat: false, pre: '6 months × 2,000 = 12,000 → ' }), { need: [2000] });
  x.t('Office insurance', 'Northwind pays its office insurance for July to December: €1,200.', x.buy('Insurance Expense', 1200, 'cash', { vat: false }));
  x.t('Electricity bills', 'Northwind pays the electricity bills for July to December: €1,080 (VAT incl.).', x.buy('Utilities Expense', 1080, 'cash', { incl: true }));
  x.t('Loan interest', 'Northwind pays the interest on the loan for July to December.', x.interest(40000, 6, 6));
  x.t('First loan instalment', 'Northwind repays the first loan instalment.', x.repay(40000, 4));
  x.t('Depreciation', 'Record depreciation for the year on the building (used since 1 July) and the furniture (used since 1 August).', x.depr([[50000, 20, 6, 'Building'], [6000, 5, 5, 'Furniture']]));
  x.t('VAT position', 'Northwind determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 4 ---- */
FCASES.push(fxCase({ id: 'pixelpulse', name: 'PixelPulse Media', what: 'Video production', level: 2, period: '1 September – 31 December 2026',
  intro: 'On 1 September 2026, two film-makers create PixelPulse Media to produce videos for companies and events.' }, x => {
  x.m('September');
  x.t('Partners\' contributions', 'Partner 1 contributes €30,000 in cash. Partner 2 contributes professional camera equipment valued at €12,000, used from 1 September and depreciated straight-line over 4 years.', x.contrib([['Cash', 30000, 'cash'], ['Property, Plant and Equipment', 12000, 'camera equipment']]));
  const van = x.t('Delivery van, partly paid', 'PixelPulse buys a delivery van for €18,000 (VAT excl.; the VAT on this van is recoverable). It pays €6,000 immediately and the rest on 31 December. The van is used from 1 October and depreciated straight-line over 5 years.', x.asset(18000, { cash: 6000 }), { need: [18000, 6000] });
  x.t('Wedding film', 'PixelPulse films a wedding. The couple pays €2,880 (VAT incl.) immediately.', x.sale(2880, 'cash', { incl: true }));
  x.m('October');
  x.t('Bank loan', 'On 1 October, PixelPulse borrows €20,000 at 3% per year. Interest for October to December is paid on 31 December. The principal is repaid in four equal annual instalments starting on 30 September 2027.', x.loan(20000));
  const film = x.t('Corporate film', 'PixelPulse produces a corporate film for an insurance company for €9,500 (VAT excl.). The client will pay in November.', x.sale(9500, 'credit'));
  x.t('Editing studio', 'PixelPulse rents time in a post-production studio to edit the film: €2,000 (VAT excl.), paid immediately.', x.buy('Rent Expense', 2000, 'cash'));
  x.t('Online advertising', 'PixelPulse pays for online advertising: €720 (VAT incl.).', x.buy('Advertising Expense', 720, 'cash', { incl: true }));
  x.m('November');
  x.t('Part payment', `The insurance company pays only €6,000 of the amount it owes (transaction ${film}); it promises to pay the rest in January 2027.`, x.collect(6000, film, 'Owed: 9,500 × 1.2 = 11,400 → paid 6,000 → still owed 5,400'), { need: [6000] });
  x.t('Music festival', 'PixelPulse films a music festival for €14,000 (VAT excl.), paid immediately.', x.sale(14000, 'cash'));
  const light = x.t('Lighting rental', 'PixelPulse rents extra lighting equipment for the festival: €1,500 (VAT excl.), to be paid in December.', x.buy('Rent Expense', 1500, 'credit'));
  x.m('December');
  x.t('Paying the rental', `PixelPulse pays the lighting rental from transaction ${light}.`, x.settle(1800, light));
  x.t('Product videos', 'PixelPulse produces three product videos for an online shop for €6,600 (VAT incl.). The shop will pay in January 2027.', x.sale(6600, 'credit', { incl: true }));
  x.m('31 December');
  x.t('Balance on the van', `PixelPulse pays the balance due on the van (transaction ${van}).`, x.settle(15600, van, 'Van total 21,600 − 6,000 paid = 15,600'));
  x.t('Studio rent', 'PixelPulse pays the studio rent for September to December: €800 per month (VAT excl.).', x.buy('Rent Expense', 3200, 'cash', { pre: '4 months × 800 = 3,200 → ' }), { need: [800] });
  x.t('December salaries', 'PixelPulse pays its two employees\' December salaries: €3,600 in total.', x.buy('Salary Expense', 3600, 'cash', { vat: false }));
  x.t('Loan interest', 'PixelPulse pays the interest on the loan for October to December.', x.interest(20000, 3, 3));
  x.t('Depreciation', 'Record depreciation for the year on the camera equipment (used since 1 September) and the van (used since 1 October).', x.depr([[12000, 4, 4, 'Camera equipment'], [18000, 5, 3, 'Van']]));
  x.t('VAT position', 'PixelPulse determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 5 ---- */
FCASES.push(fxCase({ id: 'fitlab', name: 'FitLab Coaching', what: 'Fitness coaching studio', level: 2, period: '1 August – 31 December 2026',
  intro: 'On 1 August 2026, two sports coaches create FitLab Coaching, a studio offering personal training and wellness programmes for companies.' }, x => {
  x.m('August');
  x.t('Partners\' contributions', 'Each of the two partners contributes €20,000 in cash.', x.contrib([['Cash', 40000, 'cash']]), { need: [20000], calc: '2 partners × 20,000 = 40,000 of capital' });
  const mach = x.t('Fitness machines on credit', 'On 1 August, FitLab buys fitness machines for €15,000 (VAT excl.), payable in three equal monthly instalments on 31 August, 30 September and 31 October. The machines are used from 1 August and depreciated straight-line over 5 years.', x.asset(15000, 'credit'));
  x.t('August sessions', 'Personal-training sessions in August: €4,000 (VAT excl.), paid immediately by the clients.', x.sale(4000, 'cash'));
  x.t('First machine instalment', 'On 31 August, FitLab pays the first machine instalment.', x.settle(6000, mach, '18,000 ÷ 3 instalments = 6,000'));
  x.m('September');
  x.t('Second machine instalment', 'On 30 September, FitLab pays the second machine instalment.', x.settle(6000, mach, '18,000 ÷ 3 instalments = 6,000'));
  const well = x.t('Company wellness programme', 'FitLab runs a wellness programme for a software company: €6,500 (VAT excl.), payable in October.', x.sale(6500, 'credit'));
  x.t('Flyers and online ads', 'FitLab pays for flyers and online ads: €900 (VAT incl.).', x.buy('Advertising Expense', 900, 'cash', { incl: true }));
  x.m('October');
  x.t('Third machine instalment', 'On 31 October, FitLab pays the third machine instalment.', x.settle(6000, mach, '18,000 ÷ 3 instalments = 6,000 → nothing left to pay'));
  x.t('The software company pays', `The software company pays the invoice from transaction ${well}.`, x.collect(7800, well));
  x.t('September–October sessions', 'Personal-training sessions in September and October: €9,000 (VAT excl.), paid immediately.', x.sale(9000, 'cash'));
  x.m('November');
  x.t('Rowing machine and weights', 'On 1 November, FitLab buys a rowing machine and weights for €2,400 (VAT excl.), paid immediately. They are used from 1 November and depreciated straight-line over 4 years.', x.asset(2400, 'cash'));
  const nov = x.t('November sessions', 'Personal-training sessions in November: €5,200 (VAT excl.). Clients pay €4,000 now; the rest is due in December.', x.sale(5200, { cash: 4000 }), { need: [5200, 4000] });
  x.m('December');
  x.t('Programme booked for 2027', 'A bank books a wellness programme that FitLab will run in February 2027. It will be invoiced then; nothing is paid yet.',
    x.none('Booking a future service is not a transaction yet: the work is not done, nothing is invoiced and no cash has moved. The revenue will be recorded in February 2027.'));
  x.t('Balance of November', `Clients pay the €2,240 still owed from transaction ${nov}.`, x.collect(2240, nov, '6,240 invoiced − 4,000 paid = 2,240'), { need: [2240] });
  x.t('December sessions', 'Personal-training sessions in December: €4,500 (VAT excl.), paid immediately.', x.sale(4500, 'cash'));
  x.m('31 December');
  x.t('Studio rent', 'FitLab pays the studio rent for August to December: €1,500 per month (VAT excl.).', x.buy('Rent Expense', 7500, 'cash', { pre: '5 months × 1,500 = 7,500 → ' }), { need: [1500] });
  x.t('December salaries', 'FitLab pays the coaches\' December salaries: €3,000 in total.', x.buy('Salary Expense', 3000, 'cash', { vat: false }));
  x.t('Liability insurance', 'FitLab pays its liability insurance for August to December: €750.', x.buy('Insurance Expense', 750, 'cash', { vat: false }));
  x.t('Depreciation', 'Record depreciation for the year on the fitness machines (used since 1 August) and on the rowing machine and weights (used since 1 November).', x.depr([[15000, 5, 5, 'Fitness machines'], [2400, 4, 2, 'Rowing machine and weights']]));
  x.t('VAT position', 'FitLab determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 6 ---- */
FCASES.push(fxCase({ id: 'ateliernova', name: 'Atelier Nova', what: 'Architecture firm', level: 3, period: '1 July – 31 December 2026',
  intro: 'On 1 July 2026, two architects create Atelier Nova, an architecture firm that designs houses, offices and public buildings.' }, x => {
  x.m('July');
  x.t('Partners\' contributions', 'Partner 1 contributes €60,000 in cash. Partner 2 contributes a plot of land valued at €40,000, on which the firm may build later.', x.contrib([['Cash', 60000, 'cash'], ['Property, Plant and Equipment', 40000, 'land']]));
  x.t('Bank loan', 'On 1 July, Atelier Nova borrows €100,000 at 4% per year to buy its offices. Interest is paid every six months, on 31 December and 30 June. The principal is repaid in ten equal annual instalments, the first on 30 June 2027.', x.loan(100000));
  x.t('Office building', 'On 1 July, Atelier Nova buys an office building for €120,000: €40,000 for the land and €80,000 for the building. There is no VAT on this purchase, which is paid immediately. The building is used from 1 July and depreciated straight-line over 20 years.', x.asset(120000, 'cash', { vat: false }));
  const villa = x.t('Plans for a villa', 'Atelier Nova designs the plans for a villa for €18,000 (VAT excl.). The client pays 50% of the amount due immediately; the rest is due in September.', x.sale(18000, { cash: 10800 }),
    { calc: 'VAT = 18,000 × 20% = 3,600 → total 21,600 → 50% now = 10,800 → still owed 10,800' });
  x.m('August');
  const prn = x.t('3D printer rental', 'Atelier Nova rents a 3D printer for model-making in August: €3,000 (VAT excl.). The rental company will be paid in September.', x.buy('Rent Expense', 3000, 'credit'));
  x.t('Hiring for 2027', 'The partners hire a junior architect who will start on 1 February 2027 at €3,200 per month. Nothing is paid yet.',
    x.none('Hiring someone is not a transaction yet: no work has been done and nothing is owed. Salaries will be recorded from February 2027, month by month, as the work is done.'));
  x.m('September');
  x.t('Computers and printer', 'On 1 September, Atelier Nova buys computers and a large-format printer for €7,200 (VAT excl.), paid immediately. They are used from 1 September and depreciated straight-line over 3 years.', x.asset(7200, 'cash'));
  x.t('The villa client pays', `The villa client pays the balance from transaction ${villa}.`, x.collect(10800, villa, '21,600 − 10,800 already paid = 10,800'));
  x.t('Paying the rental', `Atelier Nova pays the 3D printer rental (transaction ${prn}).`, x.settle(3600, prn));
  x.m('October');
  x.t('Office renovation', 'Atelier Nova designs an office renovation for €26,000 (VAT excl.). The client will pay in January 2027.', x.sale(26000, 'credit'));
  x.t('Magazine advertisement', 'Atelier Nova pays for an advertisement in an architecture magazine: €1,560 (VAT incl.).', x.buy('Advertising Expense', 1560, 'cash', { incl: true }));
  x.m('November');
  x.t('School extension', 'Atelier Nova designs a school extension for €30,000 (VAT excl.). The town pays €24,000 now; the rest is due in March 2027.', x.sale(30000, { cash: 24000 }), { need: [30000, 24000] });
  x.t('Property fair', 'Atelier Nova pays for a stand at a property fair: €2,400 (VAT excl.).', x.buy('Advertising Expense', 2400, 'cash'));
  x.m('December');
  x.t('Electricity and heating', 'Atelier Nova pays the electricity and heating bills for July to December: €1,440 (VAT incl.).', x.buy('Utilities Expense', 1440, 'cash', { incl: true }));
  x.m('31 December');
  x.t('Assistant\'s salaries', 'Atelier Nova pays its assistant\'s salaries for July to December: €2,500 per month.', x.buy('Salary Expense', 15000, 'cash', { vat: false, pre: '6 months × 2,500 = 15,000 → ' }), { need: [2500] });
  x.t('Loan interest', 'Atelier Nova pays the interest on the loan for July to December.', x.interest(100000, 4, 6));
  x.t('Depreciation', 'Record depreciation for the year on the building (used since 1 July) and on the computers and printer (used since 1 September).', x.depr([[80000, 20, 6, 'Building (not the land)'], [7200, 3, 4, 'Computers and printer']]));
  x.t('VAT position', 'Atelier Nova determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 7 ---- */
FCASES.push(fxCase({ id: 'cleanspark', name: 'CleanSpark Services', what: 'Office cleaning company', level: 3, period: '1 September – 31 December 2026',
  intro: 'On 1 September 2026, two entrepreneurs create CleanSpark Services, a company that cleans offices and shops under monthly contracts.' }, x => {
  x.m('September');
  x.t('Partners\' contributions', 'Partner 1 contributes €15,000 in cash. Partner 2 contributes a utility van valued at €16,000, used from 1 September and depreciated straight-line over 4 years.', x.contrib([['Cash', 15000, 'cash'], ['Property, Plant and Equipment', 16000, 'a van']]));
  x.t('Bank loan', 'On 1 September, CleanSpark borrows €24,000 at 5% per year. Interest is paid every two months (31 October, 31 December, and so on). The principal is repaid in four equal annual instalments starting on 31 August 2027.', x.loan(24000));
  const mach = x.t('Cleaning machines on credit', 'CleanSpark buys professional cleaning machines for €8,400 (VAT excl.), payable on 31 October. They are used from 1 September and depreciated straight-line over 4 years.', x.asset(8400, 'credit'));
  x.t('Website and flyers', 'CleanSpark pays for a small website and flyers to find its first customers: €1,200 (VAT incl.).', x.buy('Advertising Expense', 1200, 'cash', { incl: true }));
  x.m('October');
  const sep = x.t('September contracts invoiced', 'CleanSpark invoices its September cleaning contracts: €9,000 (VAT excl.). Customers will pay within 30 days.', x.sale(9000, 'credit'));
  x.t('Customers pay', `Customers pay the September invoices (transaction ${sep}).`, x.collect(10800, sep));
  x.t('Floor-scrubbing robot', 'On 1 October, CleanSpark buys a floor-scrubbing robot for €3,600 (VAT excl.), paid immediately. It is used from 1 October and depreciated straight-line over 3 years.', x.asset(3600, 'cash'));
  x.t('Paying the machines', `On 31 October, CleanSpark pays for the machines (transaction ${mach}).`, x.settle(10080, mach));
  x.t('September–October salaries', 'CleanSpark pays the September and October salaries of its cleaning staff: €7,000 in total.', x.buy('Salary Expense', 7000, 'cash', { vat: false }));
  x.t('Interest, first payment', 'On 31 October, CleanSpark pays the loan interest for September and October.', x.interest(24000, 5, 2));
  x.m('November');
  const oct = x.t('October contracts invoiced', 'CleanSpark invoices its October contracts: €11,500 (VAT excl.). Customers pay €9,000 immediately; the rest in December.', x.sale(11500, { cash: 9000 }), { need: [11500, 9000] });
  x.t('Storage unit bills', 'CleanSpark receives the electricity and water bills of its storage unit: €360 (VAT incl.), payable in January 2027.', x.buy('Utilities Expense', 360, 'credit', { incl: true }));
  x.t('November salaries', 'CleanSpark pays the November salaries: €4,000.', x.buy('Salary Expense', 4000, 'cash', { vat: false }));
  x.m('December');
  x.t('Balance of October', `Customers pay the balance from transaction ${oct}.`, x.collect(4800, oct, '13,800 invoiced − 9,000 paid = 4,800'));
  x.t('November–December contracts', 'CleanSpark invoices its November and December contracts: €24,000 (VAT excl.), payable in January 2027.', x.sale(24000, 'credit'));
  x.m('31 December');
  x.t('Storage unit rent', 'CleanSpark pays the rent of its storage unit for September to December: €400 per month (VAT excl.).', x.buy('Rent Expense', 1600, 'cash', { pre: '4 months × 400 = 1,600 → ' }), { need: [400] });
  x.t('December salaries', 'CleanSpark pays the December salaries: €4,500.', x.buy('Salary Expense', 4500, 'cash', { vat: false }));
  x.t('Interest, second payment', 'CleanSpark pays the loan interest for November and December.', x.interest(24000, 5, 2));
  x.t('Depreciation', 'Record depreciation for the year on the van and the machines (both used since 1 September) and on the robot (used since 1 October).', x.depr([[16000, 4, 4, 'Van'], [8400, 4, 4, 'Machines'], [3600, 3, 3, 'Robot']]));
  x.t('VAT position', 'CleanSpark determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 8 ---- */
FCASES.push(fxCase({ id: 'eventhorizon', name: 'EventHorizon', what: 'Event planning agency', level: 3, period: '1 September – 31 December 2026',
  intro: 'On 1 September 2026, two event planners create EventHorizon to organise corporate events, conferences and weddings.' }, x => {
  x.m('September');
  x.t('Partners\' contributions', 'Partner 1 contributes €25,000 in cash. Partner 2 contributes €15,000 in cash and sound and lighting equipment valued at €9,000, used from 1 September and depreciated straight-line over 3 years.',
    x.contrib([['Cash', 40000, 'cash'], ['Property, Plant and Equipment', 9000, 'equipment']]), { need: [25000, 15000, 9000], calc: '25,000 + 15,000 = 40,000 of cash + 9,000 of equipment = 49,000 of capital' });
  x.t('Bank loan', 'On 1 September, EventHorizon borrows €30,000 at 6% per year. Interest for September to December is paid on 31 December. The principal is repaid in five equal annual instalments, the first on 31 December 2026.', x.loan(30000));
  x.t('Product launch', 'EventHorizon organises a product launch for a cosmetics brand for €12,000 (VAT excl.). The client pays immediately.', x.sale(12000, 'cash'));
  x.t('Venue and promotion', 'For the product launch, EventHorizon pays the venue rental, €2,500 (VAT excl.), and a social-media campaign promoting the event, €3,500 (VAT excl.).',
    x.buy([['Rent Expense', 2500], ['Advertising Expense', 3500]], 0, 'cash'),
    { why: 'Both costs are used up for the launch: the venue is Rent Expense (2,500) and the campaign is Advertising Expense (3,500). VAT on both, 20% × 6,000 = 1,200, is recoverable: Input VAT. Paid now: Cash falls by 7,200.' });
  x.m('October');
  const party = x.t('Christmas party booked', 'A company books its Christmas party with EventHorizon for 15 December, for a total price of €14,000 (VAT excl.). Nothing is invoiced or paid yet.',
    x.none('A booking is a promise, not a transaction: the party has not taken place, nothing is invoiced and no cash has moved. Revenue will be recorded on 15 December, when the party is organised.'));
  x.t('Online advertising', 'EventHorizon pays for online advertising: €1,800 (VAT incl.).', x.buy('Advertising Expense', 1800, 'cash', { incl: true }));
  const conf = x.t('Conference', 'EventHorizon organises a conference for a pharmaceutical group for €20,000 (VAT excl.). The client will pay in November.', x.sale(20000, 'credit'));
  x.m('November');
  x.t('The pharmaceutical group pays', `The pharmaceutical group pays the invoice from transaction ${conf}.`, x.collect(24000, conf));
  x.t('Stage lighting and screens', 'EventHorizon rents stage lighting and screens for the conference: €4,000 (VAT excl.), paid immediately.', x.buy('Rent Expense', 4000, 'cash'));
  x.t('More sound equipment', 'On 1 November, EventHorizon buys a second set of sound equipment for €6,000 (VAT excl.), payable in January 2027. It is used from 1 November and depreciated straight-line over 3 years.', x.asset(6000, 'credit'));
  x.m('December');
  x.t('The Christmas party', `On 15 December, EventHorizon organises the Christmas party booked in transaction ${party} (€14,000, VAT excl.). The client pays €8,000 immediately; the rest, VAT included, is due in January 2027.`,
    x.sale(14000, { cash: 8000 }), { need: [14000, 8000] });
  x.t('Party venue', 'EventHorizon receives the invoice for the party venue: €5,000 (VAT excl.), payable in January 2027.', x.buy('Rent Expense', 5000, 'credit'));
  x.m('31 December');
  x.t('Office rent', 'EventHorizon pays the office rent for September to December: €1,200 per month (VAT excl.).', x.buy('Rent Expense', 4800, 'cash', { pre: '4 months × 1,200 = 4,800 → ' }), { need: [1200] });
  x.t('Salaries', 'EventHorizon pays its employees\' salaries for September to December: €10,000 in total.', x.buy('Salary Expense', 10000, 'cash', { vat: false }));
  x.t('Event insurance', 'EventHorizon pays its event insurance for September to December: €1,200.', x.buy('Insurance Expense', 1200, 'cash', { vat: false }));
  x.t('Loan interest', 'EventHorizon pays the loan interest for September to December.', x.interest(30000, 6, 4));
  x.t('First loan instalment', 'EventHorizon repays the first loan instalment.', x.repay(30000, 5));
  x.t('Depreciation', 'Record depreciation for the year on the first sound and lighting equipment (used since 1 September) and on the second set (used since 1 November).', x.depr([[9000, 3, 4, 'First equipment'], [6000, 3, 2, 'Second set']]));
  x.t('VAT position', 'EventHorizon determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 9 ---- */
FCASES.push(fxCase({ id: 'codecamp', name: 'CodeCamp Academy', what: 'Coding school for companies', level: 4, period: '1 September – 31 December 2026',
  intro: 'On 1 September 2026, two software engineers create CodeCamp Academy to run intensive coding courses for companies.' }, x => {
  x.m('September');
  x.t('Partners\' contributions', 'Each of the two partners contributes €30,000 in cash.', x.contrib([['Cash', 60000, 'cash']]), { need: [30000], calc: '2 partners × 30,000 = 60,000 of capital' });
  x.t('Bank loan', 'On 1 September, CodeCamp borrows €36,000 at 5% per year. Interest is paid every four months (31 December, 30 April, 31 August). The principal is repaid in three equal annual instalments starting on 31 August 2027.', x.loan(36000));
  const lap = x.t('Laptops, half paid', 'CodeCamp buys 20 laptops for its students for €24,000 (VAT excl.). It pays half of the total amount due immediately and the other half on 15 November. The laptops are used from 1 September and depreciated straight-line over 3 years.', x.asset(24000, { cash: 14400 }),
    { calc: 'VAT = 24,000 × 20% = 4,800 → total 28,800 → half now = 14,400 → still owed 14,400' });
  x.t('Four months of rent', 'On 1 September, CodeCamp pays the rent for September to December in one go: €1,500 per month (VAT excl.).', x.buy('Rent Expense', 6000, 'cash', { pre: '4 months × 1,500 = 6,000 → ' }),
    { need: [1500], why: 'All four months belong to this accounting period, so the whole rent is an expense of the year (Rent Expense, 6,000 excl. VAT). The VAT paid (1,200) is recoverable: Input VAT. Paid now: Cash falls by 7,200.' });
  x.t('Python course', 'CodeCamp runs a one-week Python course for a bank: €7,500 (VAT excl.), paid immediately.', x.sale(7500, 'cash'));
  x.m('October');
  const boot = x.t('Web-development bootcamp', 'CodeCamp runs a web-development bootcamp for a retailer: €16,000 (VAT excl.). The retailer pays €9,600 now and the rest in December.', x.sale(16000, { cash: 9600 }), { need: [16000, 9600] });
  x.t('Training room', 'CodeCamp rents a training room in a coworking space for the bootcamp: €3,500 (VAT excl.), paid immediately.', x.buy('Rent Expense', 3500, 'cash'));
  x.t('Job fair stand', 'CodeCamp pays for a stand at a tech job fair: €1,200 (VAT incl.).', x.buy('Advertising Expense', 1200, 'cash', { incl: true }));
  x.m('November');
  x.t('Data-science course', 'CodeCamp runs a data-science course for an insurance company. The client pays €9,000 (VAT incl.) immediately.', x.sale(9000, 'cash', { incl: true }));
  x.t('Second half of the laptops', `On 15 November, CodeCamp pays the second half of the laptop price (transaction ${lap}).`, x.settle(14400, lap, '28,800 − 14,400 already paid = 14,400'));
  x.t('Cybersecurity workshop', 'CodeCamp runs a cybersecurity workshop for a hospital: €5,000 (VAT excl.), payable in January 2027.', x.sale(5000, 'credit'));
  x.m('December');
  x.t('The retailer pays', `The retailer pays the balance from transaction ${boot}.`, x.collect(9600, boot, '19,200 invoiced − 9,600 paid = 9,600'));
  x.t('Electricity and internet', 'CodeCamp pays the electricity and internet bills for September to December: €1,200 (VAT incl.).', x.buy('Utilities Expense', 1200, 'cash', { incl: true }));
  x.m('31 December');
  x.t('Staff salaries', 'CodeCamp pays the staff salaries for September to December: €14,000 in total.', x.buy('Salary Expense', 14000, 'cash', { vat: false }));
  x.t('Course signed for 2027', 'The insurance company signs up for a second course that CodeCamp will run in March 2027 for €12,000 (VAT excl.). Nothing is invoiced or paid yet.',
    x.none('A signed order is not a transaction yet: the course has not been taught, nothing is invoiced and no cash has moved. The revenue will be recorded in March 2027.'));
  x.t('Loan interest', 'CodeCamp pays the interest on the loan for September to December.', x.interest(36000, 5, 4));
  x.t('Loan principal?', 'The first loan instalment is due on 31 August 2027. Record what is needed for the loan principal on 31 December 2026.',
    x.none('No repayment is due this year, so there is nothing to record for the principal. The loan stays at 36,000 on the balance sheet.'), { calc: 'No entry: the first repayment is in 2027.' });
  x.t('Depreciation', 'Record the depreciation of the laptops for September to December.', x.depr([[24000, 3, 4, 'Laptops']]));
  x.t('VAT position', 'CodeCamp determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 10 ---- */
FCASES.push(fxCase({ id: 'skylens', name: 'SkyLens Drones', what: 'Drone surveying company', level: 4, period: '1 June – 31 December 2026',
  intro: 'On 1 June 2026, two engineers create SkyLens Drones, a company that surveys roofs, farmland and building sites with drones.' }, x => {
  x.m('June');
  x.t('Partners\' contributions', 'Partner 1 contributes €40,000 in cash. Partner 2 contributes a 4×4 vehicle valued at €20,000, used from 1 June and depreciated straight-line over 5 years.', x.contrib([['Cash', 40000, 'cash'], ['Property, Plant and Equipment', 20000, 'a vehicle']]));
  x.t('Bank loan', 'On 1 June, SkyLens borrows €60,000 at 4% per year. Interest is paid every 31 December. The principal is repaid in five equal annual instalments, the first on 31 May 2027.', x.loan(60000));
  const dr = x.t('Drones and sensors', 'On 1 June, SkyLens buys two survey drones and their sensors for €48,000 (VAT excl.). It pays €27,600 immediately; the rest is payable on 30 September. The equipment is used from 1 June and depreciated straight-line over 4 years.', x.asset(48000, { cash: 27600 }), { need: [48000, 27600] });
  x.m('July');
  x.t('Roof survey', 'SkyLens surveys the roofs of a housing estate for €9,000 (VAT excl.), paid immediately.', x.sale(9000, 'cash'));
  x.t('Thermal camera rental', 'SkyLens rents a thermal camera for a month: €1,500 (VAT excl.), paid immediately.', x.buy('Rent Expense', 1500, 'cash'));
  x.m('August');
  const farm = x.t('Farmland mapping', 'SkyLens maps farmland for an agricultural cooperative for €12,500 (VAT excl.). The cooperative will pay in October.', x.sale(12500, 'credit'));
  x.t('Framework contract', 'SkyLens signs a framework contract with a motorway operator for surveys in 2027. Nothing is invoiced or paid yet.',
    x.none('A signed contract is not a transaction: no survey has been done, nothing is invoiced and no cash has moved. Revenue will be recorded in 2027, survey by survey.'));
  x.m('September');
  x.t('Balance on the drones', `On 30 September, SkyLens pays the balance due on the drones (transaction ${dr}).`, x.settle(30000, dr, '57,600 − 27,600 already paid = 30,000'));
  x.t('Building-site monitoring', 'SkyLens monitors a building site for a construction group for €16,000 (VAT excl.). The group pays €9,600 now; the rest is due in January 2027.', x.sale(16000, { cash: 9600 }), { need: [16000, 9600] });
  x.m('October');
  x.t('The cooperative pays', `The cooperative pays the invoice from transaction ${farm}.`, x.collect(15000, farm));
  x.t('Magazine advertising', 'SkyLens advertises in farming magazines: €1,920 (VAT incl.).', x.buy('Advertising Expense', 1920, 'cash', { incl: true }));
  x.m('November');
  x.t('Inspections ordered for 2027', 'A solar-panel installer orders inspections that SkyLens will carry out in March 2027 for €7,200 (VAT excl.). Nothing is invoiced or paid yet.',
    x.none('An order for future work is not a transaction yet: nothing has been done, invoiced or paid. The revenue will be recorded in March 2027, when the inspections are carried out.'));
  x.t('Wind-farm inspection', 'SkyLens inspects a wind farm for €11,000 (VAT excl.), paid immediately.', x.sale(11000, 'cash'));
  x.m('December');
  x.t('Office rent', 'SkyLens pays the office rent for June to December: €700 per month (VAT excl.).', x.buy('Rent Expense', 4900, 'cash', { pre: '7 months × 700 = 4,900 → ' }), { need: [700] });
  x.t('Salaries', 'SkyLens pays the salaries for June to December: €14,500 in total.', x.buy('Salary Expense', 14500, 'cash', { vat: false }));
  x.m('31 December');
  x.t('Drone insurance', 'SkyLens pays its drone insurance for June to December: €1,400.', x.buy('Insurance Expense', 1400, 'cash', { vat: false }));
  x.t('Loan interest', 'SkyLens pays the interest on the loan for June to December.', x.interest(60000, 4, 7));
  x.t('Depreciation', 'Record depreciation for the year on the vehicle and on the drone equipment (both used since 1 June).', x.depr([[20000, 5, 7, 'Vehicle'], [48000, 4, 7, 'Drone equipment']]));
  x.t('VAT position', 'SkyLens determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 11: inventory, prepaid rent and insurance, unearned membership fees (sessions 5 to 7) ---- */
FCASES.push(fxCase({ id: 'pageturn', name: 'PageTurn Books', what: 'Independent bookshop', level: 3, period: '1 September – 31 December 2026',
  intro: 'On 1 September 2026, two friends create PageTurn Books, an independent bookshop with a small book club.' }, x => {
  x.m('September');
  x.t('Partners\' contributions', 'Each of the two partners contributes €30,000 in cash, deposited in the company\'s bank account.', x.contrib([['Cash', 60000, 'cash']]), { need: [30000], calc: '2 partners × 30,000 = 60,000 of capital' });
  x.t('Bank loan', 'On 1 September, PageTurn obtains a €24,000 bank loan at 5% per year. Interest for September to December is paid on 31 December. The principal is repaid in four equal annual instalments, the first on 31 December 2026.', x.loan(24000));
  x.t('Shelves and counter', 'PageTurn buys shelves and a counter for €6,000 (VAT excl.), paid immediately. They are used from 1 September and depreciated straight-line over 5 years.', x.asset(6000, 'cash'));
  const books = x.t('First books', 'PageTurn buys its first books from publishers for €15,000 (VAT excl.). The publishers will be paid in October.', x.stock(15000, 'credit'));
  x.t('Six months of rent in advance', 'PageTurn pays the shop rent for the six months from 1 September to 28 February in advance: €1,000 per month (VAT excl.).', x.prepay('Rent Expense', 6000, 'cash'),
    { need: [1000], calc: '6 months × 1,000 = 6,000 → VAT = 6,000 × 20% = 1,200 → total 7,200' });
  x.m('October');
  x.t('Paying the publishers', `PageTurn pays the publishers the invoice from transaction ${books}.`, x.settle(18000, books));
  x.t('Shop insurance', 'On 1 October, PageTurn pays €1,800 for twelve months of shop insurance (no VAT).', x.prepay('Insurance Expense', 1800, 'cash', { vat: false }));
  x.t('Book sales in October', 'During October, PageTurn sells books for €12,000 (VAT excl.), all paid at the till.', x.sale(12000, 'cash'));
  x.m('November');
  const school = x.t('Textbooks for a school', 'PageTurn sells textbooks to a school for €6,000 (VAT excl.). The school will pay in December.', x.sale(6000, 'credit'));
  x.t('More books', 'PageTurn buys more books for €5,000 (VAT excl.), paid immediately.', x.stock(5000, 'cash'));
  x.m('December');
  x.t('The school pays', `The school pays the invoice from transaction ${school}.`, x.collect(7200, school));
  x.t('Book club', 'On 1 December, twelve members join the book club. Each pays €200 (VAT excl.) for twelve months of monthly books and events: PageTurn receives €2,400 (VAT excl.) in cash.', x.advance(2400));
  x.t('Christmas sales', 'During December, PageTurn sells books for €12,000 (VAT incl.), all paid at the till.', x.sale(12000, 'cash', { incl: true }));
  x.t('Local advertising', 'PageTurn pays for a local advertising campaign: €600 (VAT incl.).', x.buy('Advertising Expense', 600, 'cash', { incl: true }));
  x.m('31 December');
  x.t('Bookseller\'s salary', 'PageTurn pays the December salary of its bookseller: €2,000.', x.buy('Salary Expense', 2000, 'cash', { vat: false }));
  x.t('Loan interest', 'PageTurn pays the interest on the bank loan for September to December.', x.interest(24000, 5, 4));
  x.t('First loan instalment', 'PageTurn repays the first loan instalment.', x.repay(24000, 4));
  x.t('Depreciation', 'Record the depreciation of the shelves and counter for September to December.', x.depr([[6000, 5, 4, 'Shelves and counter']]));
  x.t('Rent used', 'Record the rent used up from 1 September to 31 December (four of the six months paid in advance).', x.use('Rent Expense', 6000, 6, 4));
  x.t('Insurance used', 'Record the insurance used up from 1 October to 31 December (three of the twelve months paid in advance).', x.use('Insurance Expense', 1800, 12, 3));
  x.t('Book club fees earned', 'Record the book club fees earned in December (one of the twelve months paid by the members).', x.earn(2400, 12, 1));
  x.t('Stock count', 'A stock count on 31 December shows books that cost €7,500 still on the shelves. Record the cost of the books sold during the year.', x.cogs(7500));
  x.t('VAT position', 'PageTurn determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 12: prepaid expenses and unearned revenues (sessions 6 and 7) ---- */
FCASES.push(fxCase({ id: 'peaklearn', name: 'PeakLearn Online', what: 'Online language courses', level: 4, period: '1 July – 31 December 2026',
  intro: 'On 1 July 2026, two teachers create PeakLearn Online to sell online language courses to companies and to individuals.' }, x => {
  x.m('July');
  x.t('Partners\' contributions', 'Partner 1 contributes €50,000 in cash (deposited in the bank). Partner 2 contributes recording equipment and laptops valued at €9,000. The equipment is used from 1 July and depreciated straight-line over 3 years.', x.contrib([['Cash', 50000, 'cash'], ['Property, Plant and Equipment', 9000, 'equipment']]));
  x.t('Bank loan', 'On 1 July, PeakLearn borrows €36,000 from its bank at 6% per year. Interest for July to December is paid on 31 December. The principal is repaid in three equal annual instalments, the first on 31 December 2026.', x.loan(36000));
  x.t('Advertising package', 'On 1 July, PeakLearn pays for a twelve-month search-engine advertising package: €3,600 (VAT excl.).', x.prepay('Advertising Expense', 3600, 'cash'));
  x.t('Professional insurance', 'On 1 July, PeakLearn pays €2,400 for twelve months of professional insurance (no VAT).', x.prepay('Insurance Expense', 2400, 'cash', { vat: false }));
  x.m('August');
  x.t('Annual access paid in advance', 'On 1 August, several companies pay €18,000 (VAT excl.) in advance for twelve months of access to the courses, starting that day.', x.advance(18000));
  x.m('September');
  const ws = x.t('In-company workshop', 'PeakLearn runs an in-company workshop for €12,000 (VAT excl.). The client will pay in November.', x.sale(12000, 'credit'));
  x.m('October');
  x.t('Studio rent in advance', 'On 1 October, PeakLearn pays the rent of its recording studio for six months in advance: €800 per month (VAT excl.).', x.prepay('Rent Expense', 4800, 'cash'),
    { need: [800], calc: '6 months × 800 = 4,800 → VAT = 4,800 × 20% = 960 → total 5,760' });
  x.t('Six-month access paid in advance', 'On 1 October, a company pays €6,000 (VAT excl.) in advance for six months of access to the courses, starting on 1 November.', x.advance(6000));
  x.m('November');
  x.t('The client pays', `The client pays the invoice from transaction ${ws}.`, x.collect(14400, ws));
  x.t('Internet and electricity', 'PeakLearn pays the internet and electricity bill for July to November: €720 (VAT incl.).', x.buy('Utilities Expense', 720, 'cash', { incl: true }));
  x.m('December');
  x.t('Individual customers', 'During December, individual customers buy courses for €9,600 (VAT incl.), paid immediately.', x.sale(9600, 'cash', { incl: true }));
  x.m('31 December');
  x.t('Teachers\' salaries', 'PeakLearn pays the salaries of its two teachers for July to December: €9,000 in total.', x.buy('Salary Expense', 9000, 'cash', { vat: false }));
  x.t('Loan interest', 'PeakLearn pays the interest on the bank loan for July to December.', x.interest(36000, 6, 6));
  x.t('First loan instalment', 'PeakLearn repays the first loan instalment.', x.repay(36000, 3));
  x.t('Depreciation', 'Record the depreciation of the contributed equipment for July to December.', x.depr([[9000, 3, 6, 'Equipment']]));
  x.t('Advertising used', 'Record the advertising used up from 1 July to 31 December (six of the twelve months paid in advance).', x.use('Advertising Expense', 3600, 12, 6));
  x.t('Insurance used', 'Record the insurance used up from 1 July to 31 December (six of the twelve months paid in advance).', x.use('Insurance Expense', 2400, 12, 6));
  x.t('Studio rent used', 'Record the studio rent used up from 1 October to 31 December (three of the six months paid in advance).', x.use('Rent Expense', 4800, 6, 3));
  x.t('Annual access earned', 'Record the revenue earned on the annual access paid on 1 August (five of the twelve months served).', x.earn(18000, 12, 5));
  x.t('Six-month access earned', 'Record the revenue earned on the six-month access paid on 1 October (November and December served).', x.earn(6000, 6, 2));
  x.t('VAT position', 'PeakLearn determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* ---- Case 13: inventory, prepaid expenses and unearned revenues together (sessions 5 to 7) ---- */
FCASES.push(fxCase({ id: 'greencrate', name: 'GreenCrate Meals', what: 'Organic meal-box delivery', level: 4, period: '1 August – 31 December 2026',
  intro: 'On 1 August 2026, two cooks create GreenCrate Meals to deliver boxes of organic ingredients and recipes to households.' }, x => {
  x.m('August');
  x.t('Partners\' contributions', 'Partner 1 contributes €70,000 in cash (deposited in the bank). Partner 2 contributes a delivery van valued at €15,000. The van is used from 1 August and depreciated straight-line over 5 years.', x.contrib([['Cash', 70000, 'cash'], ['Property, Plant and Equipment', 15000, 'van']]));
  x.t('Bank loan', 'On 1 August, GreenCrate borrows €40,000 from its bank at 6% per year. Interest for August to December is paid on 31 December. The principal is repaid in four equal annual instalments, the first on 31 December 2026.', x.loan(40000));
  x.t('Kitchen rent in advance', 'On 1 August, GreenCrate pays the rent of its kitchen for twelve months in advance: €1,500 per month (VAT excl.).', x.prepay('Rent Expense', 18000, 'cash'),
    { need: [1500], calc: '12 months × 1,500 = 18,000 → VAT = 18,000 × 20% = 3,600 → total 21,600' });
  x.t('Insurance', 'On 1 August, GreenCrate pays €3,000 for twelve months of insurance (no VAT).', x.prepay('Insurance Expense', 3000, 'cash', { vat: false }));
  const first = x.t('First stock', 'GreenCrate buys its first stock of ingredients and packaging for €30,000 (VAT excl.). The supplier will be paid in September.', x.stock(30000, 'credit'));
  x.m('September');
  x.t('Paying the supplier', `GreenCrate pays the supplier the invoice from transaction ${first}.`, x.settle(36000, first));
  x.m('October');
  x.t('Meal plans paid in advance', 'On 1 October, customers pay €12,000 (VAT excl.) in advance for six-month meal plans, starting that day.', x.advance(12000));
  x.t('October deliveries', 'During October, GreenCrate delivers meal boxes for €25,000 (VAT excl.), paid immediately by customers.', x.sale(25000, 'cash'));
  x.t('More ingredients', 'GreenCrate buys more ingredients for €24,000 (VAT excl.), paid immediately.', x.stock(24000, 'cash'));
  x.m('November');
  const canteen = x.t('Company canteen', 'GreenCrate delivers meals to a company canteen for €20,000 (VAT excl.). The company will pay in December.', x.sale(20000, 'credit'));
  x.t('Electricity and internet', 'GreenCrate pays the electricity and internet bill for August to November: €1,200 (VAT incl.).', x.buy('Utilities Expense', 1200, 'cash', { incl: true }));
  x.m('December');
  x.t('The canteen pays', `The company pays the invoice from transaction ${canteen}.`, x.collect(24000, canteen));
  x.t('Gift boxes', 'In December, customers buy gift boxes for €2,400 (VAT incl.), paid immediately. The boxes will be delivered in January 2027.', x.advance(2400, { incl: true }));
  x.t('December deliveries', 'During December, GreenCrate delivers meal boxes for €36,000 (VAT incl.), paid immediately by customers.', x.sale(36000, 'cash', { incl: true }));
  x.t('Social-media campaign', 'GreenCrate pays for a social-media advertising campaign: €1,800 (VAT incl.).', x.buy('Advertising Expense', 1800, 'cash', { incl: true }));
  x.m('31 December');
  x.t('Salaries', 'GreenCrate pays the salaries of its cooks and drivers for August to December: €12,000 in total.', x.buy('Salary Expense', 12000, 'cash', { vat: false }));
  x.t('Loan interest', 'GreenCrate pays the interest on the bank loan for August to December.', x.interest(40000, 6, 5));
  x.t('First loan instalment', 'GreenCrate repays the first loan instalment.', x.repay(40000, 4));
  x.t('Depreciation', 'Record the depreciation of the delivery van for August to December.', x.depr([[15000, 5, 5, 'Delivery van']]));
  x.t('Rent used', 'Record the kitchen rent used up from 1 August to 31 December (five of the twelve months paid in advance).', x.use('Rent Expense', 18000, 12, 5));
  x.t('Insurance used', 'Record the insurance used up from 1 August to 31 December (five of the twelve months paid in advance).', x.use('Insurance Expense', 3000, 12, 5));
  x.t('Meal plans earned', 'Record the revenue earned on the meal plans paid on 1 October (October, November and December served).', x.earn(12000, 6, 3));
  x.t('Gift boxes: revenue?', 'Record what is needed for the gift boxes on 31 December 2026, knowing that they will be delivered in January 2027.',
    x.none('The gift boxes have not been delivered yet, so nothing is earned: the amount stays in Unearned Revenues on the balance sheet. There is nothing to record.'), { calc: 'No entry: the delivery is in January 2027.' });
  x.t('Stock count', 'A stock count on 31 December shows ingredients and packaging that cost €9,000 still in stock. Record the cost of the goods sold during the year.', x.cogs(9000));
  x.t('VAT position', 'GreenCrate determines and records its VAT position at year-end.', x.vat());
  x.t('Corporate income tax', 'Record corporate income tax: 25% of profit before tax, to be paid in 2027.', x.tax());
}));

/* the new cases are placed by level so that the list still gets harder as you go (a stable sort) */
FCASES.sort((a, b) => a.level - b.level);
