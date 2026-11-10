/* ================= Macroeconomics: the cases =================
   Each case draws one of several stories (an industry, a country, a household, an investment), new numbers, and a set of
   questions that changes from one try to the next. Answers are a number (any of 1,250.5 · 1 250,5 · 1250.5 is fine; % and
   € can be typed or not) or an option. Every answer comes with its working. A text with numbers is a template (fill), so
   the French dictionary can translate it; the stories and labels are fixed sentences. */
const rint = (a, b, step = 1) => a + step * Math.floor(Math.random() * (Math.floor((b - a) / step) + 1));
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const someOf = (a, n) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const n0 = (x, dp = 2) => (Math.round(x * 10 ** dp) / 10 ** dp).toLocaleString('en-GB', { maximumFractionDigits: dp });
const eur = (x, dp = 0) => (x < 0 ? '−€' : '€') + n0(Math.abs(x), dp);
const bn = x => (x < 0 ? '−€' : '€') + n0(Math.abs(x)) + ' bn';
const fill = (t, ...v) => v.reduce((s, x, i) => s.replace('{' + i + '}', x), t);
// a number question: q, the answer, its decimals, the unit shown next to the box, the working; a choice: q, options (right first), the working
const num = (q, ans, dp, unit, why) => ({ kind: 'num', q, ans, dp, unit, why });
const choice = (q, opts, why) => ({ kind: 'choice', q, opts, why });

/* ---------- GDP, three ways: a production chain from the first firm to the household ---------- */
const CHAINS = [
  { story: ['A mining company extracts gold without buying any input, and sells it to a jeweller.', 'The jeweller turns the gold into jewellery and sells it to households. There is no State and no foreign trade.'],
    sales: ['Sale of the gold to the jeweller', 'Sale of the jewellery to households'], va: ['Value added of the mining company', 'Value added of the jeweller'],
    wages: ['Wages paid by the mining company', 'Wages paid by the jeweller'], final: 'the households\' purchase of the jewellery' },
  { story: ['A farmer grows wheat without buying any input and sells it to a miller. The miller makes flour and sells it to a baker.', 'The baker sells bread to households. There is no State and no foreign trade.'],
    sales: ['Sale of the wheat to the miller', 'Sale of the flour to the baker', 'Sale of the bread to households'], va: ['Value added of the farmer', 'Value added of the miller', 'Value added of the baker'],
    wages: ['Wages paid by the farmer', 'Wages paid by the miller', 'Wages paid by the baker'], final: 'the households\' purchase of the bread' },
  { story: ['A cotton farm sells its cotton to a weaving mill without buying any input. The mill weaves it into fabric and sells the fabric to a clothing maker.', 'The clothing maker sells shirts to households. There is no State and no foreign trade.'],
    sales: ['Sale of the cotton to the weaving mill', 'Sale of the fabric to the clothing maker', 'Sale of the shirts to households'], va: ['Value added of the cotton farm', 'Value added of the weaving mill', 'Value added of the clothing maker'],
    wages: ['Wages paid by the cotton farm', 'Wages paid by the weaving mill', 'Wages paid by the clothing maker'], final: 'the households\' purchase of the shirts' },
  { story: ['A forestry company cuts timber without buying any input and sells it to a sawmill. The sawmill turns it into planks and sells them to a furniture maker.', 'The furniture maker sells tables to households. There is no State and no foreign trade.'],
    sales: ['Sale of the timber to the sawmill', 'Sale of the planks to the furniture maker', 'Sale of the tables to households'], va: ['Value added of the forestry company', 'Value added of the sawmill', 'Value added of the furniture maker'],
    wages: ['Wages paid by the forestry company', 'Wages paid by the sawmill', 'Wages paid by the furniture maker'], final: 'the households\' purchase of the tables' },
  { story: ['A cocoa grower sells its beans to a chocolate maker without buying any input.', 'The chocolate maker sells chocolate bars to households. There is no State and no foreign trade.'],
    sales: ['Sale of the cocoa beans to the chocolate maker', 'Sale of the chocolate to households'], va: ['Value added of the cocoa grower', 'Value added of the chocolate maker'],
    wages: ['Wages paid by the cocoa grower', 'Wages paid by the chocolate maker'], final: 'the households\' purchase of the chocolate' },
];
function gdpCase() {
  const ch = pickOne(CHAINS), n = ch.sales.length, P = [];
  for (let k = 0; k < n; k++) P.push((k ? P[k - 1] : 0) + rint(k ? 30 : 60, k ? 140 : 160, 10) * 1000);
  const VA = P.map((p, k) => p - (k ? P[k - 1] : 0)), GDP = P[n - 1];
  const withWages = Math.random() < .6, W = VA.map(v => Math.round(v * rint(2, 7) / 10 / 1000) * 1000), Wt = W.reduce((a, b) => a + b, 0);
  const data = ch.sales.map((l, k) => [l, eur(P[k])]).concat(withWages ? ch.wages.slice(0, n).map((l, k) => [l, eur(W[k])]) : []);
  const qs = VA.map((v, k) => num(ch.va[k], v, 0, '€', k === 0 ? fill('It buys no input: VA = {0} − €0 = {1}.', eur(P[0]), eur(P[0])) : fill('Value added = sales − inputs = {0}.', `${eur(P[k])} − ${eur(P[k - 1])} = ${eur(v)}`)));
  qs.push(num('GDP by the production approach', GDP, 0, '€', fill('GDP = the sum of value added = {0}.', `${VA.map(v => eur(v)).join(' + ')} = ${eur(GDP)}`)));
  const extra = [];
  if (withWages) extra.push(
    [num('Total profits in the economy', GDP - Wt, 0, '€', fill('Income approach: GDP = wages + profits, so profits = {0}.', `${eur(GDP)} − ${eur(Wt)} = ${eur(GDP - Wt)}`)),
      num('Share of wages in GDP', Wt / GDP * 100, 1, '%', fill('Wages / GDP = {0}.', `${eur(Wt)} / ${eur(GDP)} = ${n0(Wt / GDP * 100, 1)}%`))]);
  extra.push([num('The total of all sales, adding everything', P.reduce((a, b) => a + b, 0), 0, '€', fill('All sales = {0}: more than GDP.', `${P.map(p => eur(p)).join(' + ')} = ${eur(P.reduce((a, b) => a + b, 0))}`)),
    choice('Why is GDP not the total of all sales?', ['The inputs would be counted again at every stage', 'Households do not produce', 'The last firm pays no tax', 'Only services count in GDP'],
      'Each input is already inside the next product: GDP adds up value added, which comes to the value of the final good.')]);
  extra.push([choice('By the expenditure approach, GDP is…', [ch.final, 'the sum of all the sales', 'the first sale', 'the wages paid'], fill('Only final purchases count: C = {0}; I, G and X − M are zero here.', eur(GDP)))]);
  return { story: ch.story, data, qs: qs.concat(...someOf(extra, 2)) };
}

/* ---------- the accounting identity and the circular flow ---------- */
const COUNTRIES = [
  'A country\'s national accounts for one year, in billions of euros. All income goes to households, who pay the taxes (net of transfers), consume and save the rest.',
  'An island economy that trades a lot with its neighbours, in billions of euros. Households receive all the income, pay the taxes (net of transfers), consume and save the rest.',
  'A large economy for one year, in billions of euros. Its households receive all the income, pay the taxes (net of transfers), consume and save the rest.',
];
function flowCase() {
  let C, I, G, X, M, T, Y, S;
  do { C = rint(500, 700, 10); I = rint(150, 260, 10); G = rint(200, 300, 10); X = rint(240, 400, 10); M = rint(240, 400, 10); T = rint(200, 320, 10); Y = C + I + G + X - M; S = Y - T - C; } while (X === M || T === G || S < 40 || S > 220);
  const hide = pickOne(['Y', 'M', 'I', 'X']);
  const all = { C: ['Household consumption C', bn(C)], I: ['Investment I', bn(I)], G: ['Public spending G', bn(G)], X: ['Exports X', bn(X)], M: ['Imports M', bn(M)], T: ['Taxes T', bn(T)], Y: ['GDP (Y)', bn(Y)] };
  const data = ['Y', 'C', 'I', 'G', 'X', 'M', 'T'].filter(k => k !== hide && (k !== 'Y' || hide !== 'Y')).map(k => all[k]);
  const find = {
    Y: num('GDP (Y)', Y, 0, '€ bn', fill('Y = C + I + G + (X − M) = {0}.', `${C} + ${I} + ${G} + (${X} − ${M}) = ${Y}`)),
    M: num('Imports M', M, 0, '€ bn', fill('From Y = C + I + G + (X − M): M = C + I + G + X − Y = {0}.', `${C} + ${I} + ${G} + ${X} − ${Y} = ${M}`)),
    I: num('Investment I', I, 0, '€ bn', fill('From Y = C + I + G + (X − M): I = Y − C − G − (X − M) = {0}.', `${Y} − ${C} − ${G} − (${X} − ${M}) = ${I}`)),
    X: num('Exports X', X, 0, '€ bn', fill('From Y = C + I + G + (X − M): X = Y − C − I − G + M = {0}.', `${Y} − ${C} − ${I} − ${G} + ${M} = ${X}`)) }[hide];
  const pool = [
    num('Domestic demand', C + I + G, 0, '€ bn', fill('C + I + G = {0}.', `${C} + ${I} + ${G} = ${C + I + G}`)),
    num('Net foreign demand', X - M, 0, '€ bn', fill('X − M = {0}.', `${X} − ${M} = ${X - M}`)),
    choice('The trade balance is…', X > M ? ['a surplus', 'a deficit', 'balanced'] : ['a deficit', 'a surplus', 'balanced'], X > M ? 'X > M: the country sells more abroad than it buys.' : 'X < M: the country buys more abroad than it sells.'),
    num('Household saving S', S, 0, '€ bn', fill('Disposable income Y − T is consumed or saved: S = Y − T − C = {0}.', `${Y} − ${T} − ${C} = ${S}`)),
    num('Leakages W', S + T + M, 0, '€ bn', fill('W = S + T + M = {0}.', `${S} + ${T} + ${M} = ${S + T + M}`)),
    num('Injections J', I + G + X, 0, '€ bn', fill('J = I + G + X = {0}: overall, leakages equal injections.', `${I} + ${G} + ${X} = ${I + G + X}`)),
    choice('The government\'s budget shows…', G > T ? ['a deficit (G > T)', 'a surplus (G < T)', 'a balance (G = T)'] : ['a surplus (G < T)', 'a deficit (G > T)', 'a balance (G = T)'], fill('G = {0} and T = {1}.', G, T)),
    choice('Here, household saving and investment are…', S === I ? ['exactly the same', 'different from each other'] : ['different from each other', 'exactly the same'], fill('S = {0} and I = {1}: they depend on separate decisions, so they rarely match.', S, I))];
  return { story: [pickOne(COUNTRIES)], data, qs: [find].concat(someOf(pool, 6)) };
}

/* ---------- Keynes' consumption function ---------- */
const HOUSEHOLDS = ['A household\'s consumption follows Keynes\' consumption function.', 'A young couple\'s spending follows Keynes\' consumption function.', 'A retired household\'s consumption follows Keynes\' consumption function.'];
function keynesCase() {
  const c = pickOne([0.6, 0.7, 0.75, 0.8, 0.9]), s = Math.round((1 - c) * 100) / 100, C0 = rint(2, 6) * 500, YR = C0 / s;
  const Y1 = Math.ceil(YR * rint(15, 25) / 10 / 1000) * 1000, Y2 = Math.max(500, Math.floor(YR / 2 / 500) * 500), dY = pickOne([500, 1000, 2000]);
  const Cy = C0 + c * Y1, Sy = Y1 - Cy, S2 = s * Y2 - C0, way = pickOne(['given', 'mps', 'observed']);
  let data, first = [];
  if (way === 'given') data = [['Autonomous consumption C₀', eur(C0)], ['Marginal propensity to consume c', n0(c)], ['Disposable income this year', eur(Y1)]];
  else if (way === 'mps') { data = [['Autonomous consumption C₀', eur(C0)], ['Marginal propensity to save s', n0(s)], ['Disposable income this year', eur(Y1)]];
    first = [num('Marginal propensity to consume c', c, 2, '', fill('c = 1 − s = {0}.', `1 − ${n0(s)} = ${n0(c)}`))]; }
  else { const Ya = Y1 - 2000, Ca = C0 + c * Ya;
    data = [['Disposable income last year', eur(Ya)], ['Consumption last year', eur(Ca)], ['Disposable income this year', eur(Y1)], ['Consumption this year', eur(Cy)]];
    first = [num('Marginal propensity to consume c', c, 2, '', fill('c = ΔC / ΔYd = {0}.', `${n0(Cy - Ca)} / ${n0(Y1 - Ya)} = ${n0(c)}`)),
      num('Autonomous consumption C₀', C0, 0, '€', fill('C₀ = C − c·Yd = {0}.', `${n0(Cy)} − ${n0(c)} × ${n0(Y1)} = ${eur(C0)}`))]; }
  const pool = [
    way !== 'observed' ? num('Consumption this year', Cy, 0, '€', fill('C = C₀ + c·Yd = {0}.', `${n0(C0)} + ${n0(c)} × ${n0(Y1)} = ${eur(Cy)}`)) : null,
    num('Saving this year', Sy, 0, '€', fill('S = Yd − C = {0}.', `${n0(Y1)} − ${n0(Cy)} = ${eur(Sy)}`)),
    num('Average propensity to consume', Cy / Y1, 2, '', fill('APC = C / Yd = {0}.', `${n0(Cy)} / ${n0(Y1)} = ${n0(Cy / Y1)}`)),
    num('Average propensity to save', Sy / Y1, 2, '', fill('APS = S / Yd = 1 − APC = {0}.', `${n0(Sy)} / ${n0(Y1)} = ${n0(Sy / Y1)}`)),
    way !== 'mps' ? num('Marginal propensity to save s', s, 2, '', fill('s = 1 − c = {0}.', `1 − ${n0(c)} = ${n0(s)}`)) : null,
    num('Break-even income Y_R', YR, 0, '€', fill('Y_R = C₀ / (1 − c) = {0}.', `${n0(C0)} / ${n0(s)} = ${eur(YR)}`)),
    num(fill('Saving if disposable income were {0}', eur(Y2)), S2, 0, '€', fill('S = s·Yd − C₀ = {0}.', `${n0(s)} × ${n0(Y2)} − ${n0(C0)} = ${eur(S2)}`)),
    choice(fill('With a disposable income of {0}, the household…', eur(Y2)), ['dissaves: it consumes more than its income', 'saves part of its income', 'consumes nothing'], fill('{0} is below the break-even income {1}: saving is negative.', eur(Y2), eur(YR))),
    num(fill('Extra consumption if disposable income rises by {0}', eur(dY)), c * dY, 0, '€', fill('ΔC = c × ΔYd = {0}.', `${n0(c)} × ${n0(dY)} = ${eur(c * dY)}`))].filter(Boolean);
  return { story: [pickOne(HOUSEHOLDS)], data, qs: first.concat(someOf(pool, 6 - first.length)) };
}

/* ---------- the Keynesian multiplier ---------- */
const PLANS = ['A car maker builds a new factory next year.', 'Firms plan to invest in robots and software next year.', 'A wave of new office buildings starts next year.', 'Energy companies invest in new wind farms next year.'];
function multCase() {
  const c = pickOne([0.5, 0.6, 0.75, 0.8, 0.9]), s = Math.round((1 - c) * 100) / 100, k = 1 / s, dI = rint(2, 20), target = Math.round(k * rint(5, 30)), way = pickOne(['c', 's', 'observed']);
  let data, first;
  if (way === 'observed') {
    data = [['Extra investment ΔI', bn(dI)], ['Rise in national income ΔY', bn(k * dI)]];
    first = [num('The multiplier k', k, 2, '', fill('k = ΔY / ΔI = {0}.', `${n0(k * dI)} / ${dI} = ${n0(k)}`)),
      num('Marginal propensity to save s', s, 2, '', fill('k = 1 / s, so s = 1 / k = {0}.', `1 / ${n0(k)} = ${n0(s)}`)),
      num('Marginal propensity to consume c', c, 2, '', fill('c = 1 − s = {0}.', `1 − ${n0(s)} = ${n0(c)}`))];
  } else {
    data = [[way === 'c' ? 'Marginal propensity to consume c' : 'Marginal propensity to save s', n0(way === 'c' ? c : s)], ['Extra investment ΔI', bn(dI)]];
    first = [way === 'c' ? num('Marginal propensity to save s', s, 2, '', fill('s = 1 − c = {0}.', `1 − ${n0(c)} = ${n0(s)}`)) : num('Marginal propensity to consume c', c, 2, '', fill('c = 1 − s = {0}.', `1 − ${n0(s)} = ${n0(c)}`)),
      num('The multiplier k', k, 2, '', fill('k = 1 / (1 − c) = 1 / s = {0}.', `1 / ${n0(s)} = ${n0(k)}`)),
      num('The rise in national income ΔY', k * dI, 1, '€ bn', fill('ΔY = k × ΔI = {0}.', `${n0(k)} × ${dI} = ${n0(k * dI, 1)}`))];
  }
  const pool = [
    num(fill('Extra investment needed to raise income by {0}', bn(target)), target / k, 1, '€ bn', fill('ΔI = ΔY / k = {0}.', `${target} / ${n0(k)} = ${n0(target / k, 1)}`)),
    choice('If households decided to save a larger share of each extra euro, the multiplier would…', ['fall', 'rise', 'stay the same'], 'k = 1 / s: a higher propensity to save means a smaller multiplier.'),
    choice('In a very open economy that imports a lot, the effect on national income is…', ['weaker', 'stronger', 'the same'], 'Imports are a leakage: part of the extra spending goes abroad.'),
    choice('The multiplier effect is strongest when the economy has…', ['unemployment and spare capacity', 'full employment', 'very high imports'], 'With idle workers and machines, the extra demand turns into extra production.')];
  return { story: [pickOne(PLANS), 'Households spend a fixed share of every extra euro of income.'], data, qs: first.concat(someOf(pool, 2)) };
}

/* ---------- nominal and real growth ---------- */
const GOODS = [
  { story: 'A small economy produces only bikes and meals. Year 1 is the base year.', a: ['Bikes, year 1', 'Bikes, year 2'], b: ['Meals, year 1', 'Meals, year 2'], pa: [60, 200], pb: [8, 20] },
  { story: 'A small economy produces only phones and haircuts. Year 1 is the base year.', a: ['Phones, year 1', 'Phones, year 2'], b: ['Haircuts, year 1', 'Haircuts, year 2'], pa: [150, 400], pb: [15, 30] },
  { story: 'A small economy produces only cars and concert tickets. Year 1 is the base year.', a: ['Cars, year 1', 'Cars, year 2'], b: ['Concert tickets, year 1', 'Concert tickets, year 2'], pa: [8000, 20000], pb: [30, 90] },
  { story: 'A small economy produces only bread and books. Year 1 is the base year.', a: ['Bread, year 1', 'Bread, year 2'], b: ['Books, year 1', 'Books, year 2'], pa: [1, 4], pb: [10, 25] },
];
function growthCase() {
  const g = pickOne(GOODS), step = x => x >= 1000 ? 500 : x >= 100 ? 10 : 1;
  const qa1 = rint(100, 200, 10), qb1 = rint(200, 400, 20), pa1 = rint(g.pa[0], g.pa[1], step(g.pa[0])), pb1 = rint(g.pb[0], g.pb[1], step(g.pb[0]));
  const fall = Math.random() < .3;   // sometimes a price falls: then real growth beats nominal growth
  const qa2 = Math.round(qa1 * (1 + rint(1, 10) / 100)), qb2 = Math.round(qb1 * (1 + rint(-4, 8) / 100));
  const pa2 = fall ? Math.max(step(pa1), pa1 - step(pa1) * rint(1, 2)) : pa1 + step(pa1) * rint(1, 4), pb2 = fall ? Math.max(step(pb1), pb1 - step(pb1)) : pb1 + step(pb1) * rint(1, 2);
  const N1 = qa1 * pa1 + qb1 * pb1, N2 = qa2 * pa2 + qb2 * pb2, R2 = qa2 * pa1 + qb2 * pb1;
  const qs = [num('Nominal GDP, year 1', N1, 0, '€', fill('{0}.', `${qa1} × ${n0(pa1)} + ${qb1} × ${n0(pb1)} = ${eur(N1)}`)),
    num('Nominal GDP, year 2', N2, 0, '€', fill('At year-2 prices: {0}.', `${qa2} × ${n0(pa2)} + ${qb2} × ${n0(pb2)} = ${eur(N2)}`)),
    num('Real GDP, year 2, at year-1 prices', R2, 0, '€', fill('Year-2 quantities at base-year prices: {0}.', `${qa2} × ${n0(pa1)} + ${qb2} × ${n0(pb1)} = ${eur(R2)}`))];
  const pool = [
    num('Nominal growth rate', (N2 - N1) / N1 * 100, 1, '%', fill('(GDP₂ − GDP₁) / GDP₁ × 100 = {0}.', `(${n0(N2)} − ${n0(N1)}) / ${n0(N1)} × 100 = ${n0((N2 - N1) / N1 * 100, 1)}%`)),
    num('Real growth rate', (R2 - N1) / N1 * 100, 1, '%', fill('(real GDP₂ − GDP₁) / GDP₁ × 100 = {0}.', `(${n0(R2)} − ${n0(N1)}) / ${n0(N1)} × 100 = ${n0((R2 - N1) / N1 * 100, 1)}%`)),
    fall ? choice('Why is real growth higher than nominal growth here?', ['Prices fell between the two years', 'More goods were imported', 'Real GDP counts intermediate goods', 'Nominal GDP leaves out services'], 'Prices fell, so current prices understate the rise in production; real GDP keeps the base-year prices.')
      : choice('Why is nominal growth higher than real growth?', ['Prices rose between the two years', 'Fewer goods were produced', 'Real GDP counts intermediate goods', 'Nominal GDP leaves out services'], 'Nominal GDP mixes the rise in prices with the rise in quantities; real GDP keeps the base-year prices.'),
    choice('To compare growth over time, the better measure is…', ['real GDP', 'nominal GDP', 'the total of all sales'], 'Real GDP removes the change in prices: it shows the change in the quantities produced.')];
  return { story: [g.story], data: [[g.a[0], fill('{0} at {1}', qa1, eur(pa1))], [g.b[0], fill('{0} at {1}', qb1, eur(pb1))], [g.a[1], fill('{0} at {1}', qa2, eur(pa2))], [g.b[1], fill('{0} at {1}', qb2, eur(pb2))]],
    qs: qs.concat(someOf(pool, 3)) };
}

/* ---------- GDP, GNP and the business cycle ---------- */
const ECONOMIES = [
  { story: 'A country whose firms own many factories abroad: its figures for the year, in billions of euros, and its GDP growth over the last three quarters.', abroad: 'more' },
  { story: 'A country where many foreign firms have set up factories: its figures for the year, in billions of euros, and its GDP growth over the last three quarters.', abroad: 'less' },
  { story: 'A country\'s figures for the year, in billions of euros, and its GDP growth over the last three quarters.', abroad: 'any' },
];
function gnpCase() {
  const e = pickOne(ECONOMIES), GDP = rint(300, 900, 10), pop = rint(8, 40), GDP0 = Math.round(GDP / (1 + rint(5, 30) / 1000));
  let rec = rint(10, 40), paid = rint(10, 40);
  if (e.abroad === 'more') { rec = rint(30, 60); paid = rint(5, 25); } else if (e.abroad === 'less') { rec = rint(5, 25); paid = rint(30, 60); }
  const kind = pickOne(['recession', 'slowdown', 'expansion']);
  const q = kind === 'recession' ? pickOne([['+0.3%', '−0.2%', '−0.4%'], ['+0.1%', '−0.5%', '−0.3%']]) : kind === 'slowdown' ? pickOne([['+0.8%', '+0.5%', '+0.2%'], ['+0.6%', '+0.4%', '+0.1%']]) : pickOne([['+0.2%', '+0.5%', '+0.7%'], ['+0.4%', '+0.6%', '+0.9%']]);
  const pool = [
    choice('Compared with GDP, GNP is…', rec > paid ? ['higher', 'lower', 'equal'] : rec < paid ? ['lower', 'higher', 'equal'] : ['equal', 'higher', 'lower'], fill('National factors earn {0} abroad; foreign factors earn {1} here.', bn(rec), bn(paid))),
    num('GDP per capita', GDP * 1e3 / pop, 0, '€', fill('GDP / population = {0}.', `${bn(GDP)} / ${pop} million = ${eur(GDP * 1e3 / pop)}`)),
    num('Growth rate of GDP over the year', (GDP - GDP0) / GDP0 * 100, 1, '%', fill('(GDPₙ₊₁ − GDPₙ) / GDPₙ × 100 = {0}.', `(${GDP} − ${GDP0}) / ${GDP0} × 100 = ${n0((GDP - GDP0) / GDP0 * 100, 1)}%`)),
    choice('Which criterion does GDP follow?', ['the territorial criterion', 'the nationality criterion', 'the population criterion'], 'GDP adds up the production of every resident unit; GNP follows nationality.')];
  return { story: [e.story],
    data: [['GDP this year', bn(GDP)], ['GDP last year', bn(GDP0)], ['Income earned abroad by national factors', bn(rec)], ['Income earned in the country by foreign factors', bn(paid)], ['Population', fill('{0} million', pop)], ['Quarterly GDP growth', q.join(', ')]],
    qs: [num('GNP', GDP + rec - paid, 0, '€ bn', fill('GNP = GDP + income received from abroad − income paid abroad = {0}.', `${GDP} + ${rec} − ${paid} = ${GDP + rec - paid}`))].concat(someOf(pool, 3),
      [choice('Over the last three quarters, the economy is in…', kind === 'recession' ? ['a recession', 'a slowdown', 'an expansion'] : kind === 'slowdown' ? ['a slowdown', 'a recession', 'an expansion'] : ['an expansion', 'a slowdown', 'a recession'],
        kind === 'recession' ? 'Two quarters in a row of falling GDP: a recession, as INSEE defines it.' : kind === 'slowdown' ? 'GDP still grows, but more slowly each quarter: a slowdown.' : 'Growth is positive and speeding up.')]) };
}

/* ---------- measuring inflation: a consumer price index over four years ---------- */
const sg = (x, dp = 1) => (x < 0 ? '−' : '') + n0(Math.abs(x), dp);   // a signed number, with a true minus
const pc = (x, dp = 1) => sg(x, dp) + '%';
const PRICES = [
  { story: 'A euro-area country\'s consumer price index over four years (year 1 = 100), and the interest rate its banks pay on savings.', rate: 'Interest rate on savings accounts' },
  { story: 'A small economy\'s consumer price index over four years (year 1 = 100), and the interest rate of a savings account.', rate: 'Interest rate of the savings account' },
  { story: 'A country\'s consumer price index over four years (year 1 = 100), and the interest rate banks charge on loans.', rate: 'Interest rate on bank loans' },
];
function cpiCase() {
  const pr = pickOne(PRICES), kind = pickOne(['disinflation', 'deflation', 'rising']), cp = x => x.toFixed(1), B = pickOne([50, 80, 120, 200, 250]);
  let cpi, I, i;
  do {   // the index is shown to one decimal, so the rates are worked out from the rounded index, as the student does
    const a = rint(15, 60) / 10, b = kind === 'rising' ? a + rint(5, 20) / 10 : Math.max(0.8, a - rint(3, 10) / 10);
    const c = kind === 'rising' ? b + rint(5, 20) / 10 : kind === 'deflation' ? -rint(3, 15) / 10 : Math.max(0.3, b - rint(5, 15) / 10);
    cpi = [100]; [a, b, c].forEach(x => cpi.push(Math.round(cpi[cpi.length - 1] * (1 + x / 100) * 10) / 10));
    I = [1, 2, 3].map(k => (cpi[k] - cpi[k - 1]) / cpi[k - 1] * 100); i = rint(2, 12) / 2;
  } while ((kind === 'rising' ? I[2] < I[1] + 0.3 : kind === 'deflation' ? I[2] > -0.2 : I[2] < 0.2 || I[2] > I[1] - 0.3) || Math.abs(I[2] - 2) < 0.2);
  const why = k => fill('Inflation rate = (CPIₙ₊₁ − CPIₙ) / CPIₙ × 100 = {0}.', `(${cp(cpi[k])} − ${cp(cpi[k - 1])}) / ${cp(cpi[k - 1])} × 100 = ${pc(I[k - 1])}`);
  const rate = k => num(fill('Inflation rate from year {0} to year {1}', k, k + 1), I[k - 1], 1, '%', why(k));
  const r = i - I[2];
  const qs = [rate(1), rate(3),
    choice('Between year 3 and year 4, the economy is in…', kind === 'rising' ? ['rising inflation', 'disinflation', 'deflation'] : kind === 'deflation' ? ['deflation', 'disinflation', 'rising inflation'] : ['disinflation', 'deflation', 'rising inflation'],
      kind === 'rising' ? fill('Inflation goes up from {0} to {1}.', pc(I[1]), pc(I[2])) : kind === 'deflation' ? fill('The inflation rate is negative ({0}): prices fall.', pc(I[2]))
        : fill('Inflation falls from {0} to {1}: prices still rise, but more slowly.', pc(I[1]), pc(I[2])))];
  const pool = [rate(2),
    num('Real interest rate in year 4', r, 1, '%', fill('r = i − π = {0}.', `${pc(i)} − ${I[2] < 0 ? '(' + pc(I[2]) + ')' : pc(I[2])} = ${pc(r)}`)),
    choice('Compared with the target of most industrialised countries (less than 2%), inflation in year 4 is…', I[2] > 2 ? ['above the target', 'below the target'] : ['below the target', 'above the target'], fill('Inflation in year 4: {0}.', pc(I[2]))),
    num(fill('Price in year 4 of a basket of goods that cost {0} in year 1', eur(B)), B * cpi[3] / 100, 2, '€', fill('The index rose from 100 to {0}: {1}.', cp(cpi[3]), `${eur(B)} × ${cp(cpi[3])} / 100 = ${eur(B * cpi[3] / 100, 2)}`)),
    num('Rise in prices over the whole period, from year 1 to year 4', cpi[3] - 100, 1, '%', fill('(CPI₄ − CPI₁) / CPI₁ × 100 = {0}.', `(${cp(cpi[3])} − 100.0) / 100.0 × 100 = ${pc(cpi[3] - 100)}`)),
    choice('Between year 3 and year 4, a retired person whose pension stays the same in euros…', I[2] > 0 ? ['loses purchasing power', 'gains purchasing power', 'keeps the same purchasing power'] : ['gains purchasing power', 'loses purchasing power', 'keeps the same purchasing power'],
      I[2] > 0 ? 'Prices rise while the pension stays the same: inflation hurts people with fixed pensions.' : 'Prices fall while the pension stays the same, so it buys a little more.')];
  return { story: [pr.story], data: [1, 2, 3, 4].map(y => [fill('Consumer price index, year {0}', y), cp(cpi[y - 1])]).concat([[pr.rate, pc(i)]]), qs: qs.concat(someOf(pool, 4)) };
}

/* ---------- the quantity theory of money: MV = PY ---------- */
const BANKS = [
  'A central bank sets the money supply of a small economy. Output is measured at base-year prices, in billions of euros.',
  'An island economy with its own currency: its central bank decides how much money circulates. Output is measured at base-year prices, in billions of euros.',
  'A country\'s central bank has let the money supply grow fast this year. Output is measured at base-year prices, in billions of euros.',
];
function qtmCase() {
  const V = pickOne([2, 4, 5]), P = pickOne([1, 1.2, 1.5, 2]), Y = rint(5, 30) * 100, M = P * Y / V, m = pickOne([5, 8, 10, 12, 20, 25]), g = pickOne([2, 3, 4]);
  const M2 = M * (1 + m / 100), P2 = M2 * V / Y;
  const first = [
    num('Price level P', P, 2, '', fill('MV = PY, so P = MV / Y = {0}.', `${n0(M, 1)} × ${V} / ${n0(Y)} = ${n0(P)}`)),
    num(fill('Money supply after a rise of {0}%', m), M2, 1, '€ bn', fill('M × (1 + {0}%) = {1}.', m, `${n0(M, 1)} × ${n0(1 + m / 100)} = ${n0(M2, 1)}`)),
    num('New price level, with V and Y unchanged', P2, 2, '', fill('P = MV / Y = {0}.', `${n0(M2, 1)} × ${V} / ${n0(Y)} = ${n0(P2, 3)}`)),
    num('Inflation rate over the year', m, 1, '%', fill('(P₂ − P₁) / P₁ × 100 = {0}: the same rise as the money supply.', `(${n0(P2, 3)} − ${n0(P)}) / ${n0(P)} × 100 = ${m}%`))];
  const pool = [
    num('Nominal output PY, before the rise', M * V, 1, '€ bn', fill('PY = MV = {0}.', `${n0(M, 1)} × ${V} = ${n0(M * V, 1)}`)),
    num(fill('Money supply that would keep prices stable if output grew by {0}% instead', g), M * (1 + g / 100), 1, '€ bn',
      fill('With V and P fixed, M must grow like Y: M = PY / V = {0}.', `${n0(P)} × ${n0(Y * (1 + g / 100))} / ${V} = ${n0(M * (1 + g / 100), 1)}`)),
    choice('With V and Y fixed, after a rise in the money supply, the price level…', ['rises in the same proportion', 'stays the same', 'falls', 'rises twice as fast'], 'MV = PY: with V and Y fixed, any change in M leads to a proportionate change in P.'),
    choice('To limit the money in circulation, the ECB can…', ['raise the required reserves or its interest rate', 'lower its interest rate', 'cut the required reserves', 'raise public spending'], 'Higher required reserves restrict lending, and a higher interest rate makes credit dearer.'),
    choice('When the money supply exceeds money demand, prices rise because…', ['more money means less value, and agents spend it', 'firms produce more', 'imports fall', 'wages fall'], 'More money is needed to buy a good, and firms raise their prices as agents spend the extra money: inflation through money.')];
  return { story: [pickOne(BANKS), 'The velocity of money stays the same.'], data: [['Money supply M', bn(M)], ['Velocity of money V', n0(V)], ['Output Y, at base-year prices', bn(Y)]], qs: first.concat(someOf(pool, 3)) };
}

/* ---------- the causes of inflation and the Phillips curve ---------- */
const CAUSES = ['demand-led inflation', 'cost-push inflation', 'inflation through money', 'strategic inflation'];
const NEWS = [   // [the news, its cause in CAUSES, why]
  ['Oil prices jump, and firms pass the higher cost on to their customers.', 1, 'A rise in the price of raw materials raises production costs, which firms pass on in their prices: cost-push inflation.'],
  ['The price of imported goods rises sharply.', 1, 'Dearer imports raise costs and prices: imported inflation, one of the causes of cost-push inflation.'],
  ['Trade unions win large pay rises, and firms raise their prices to cover them.', 1, 'Higher wages raise production costs: cost-push inflation, which can turn into a wage-price spiral.'],
  ['The State raises the taxes paid by companies, and they raise their prices.', 1, 'A higher level of state taxation raises production costs: cost-push inflation.'],
  ['In a boom, households want more of some essential goods than firms can produce right away.', 0, 'Demand exceeds supply and firms cannot increase production immediately: demand-led inflation.'],
  ['Household spending surges in a period of strong growth, and firms cannot keep up.', 0, 'Excess demand in a period of growth pushes prices up: demand-led inflation.'],
  ['The central bank lets the money supply grow much faster than the demand for money.', 2, 'Money supply > money demand: more money means less value, and agents spend it: inflation through money.'],
  ['There is far more money in circulation than agents want to hold, and they spend it.', 2, 'Money supply > money demand: firms raise their prices as the extra money is spent: inflation through money.'],
  ['The government lets prices rise to reduce the burden of its debt.', 3, 'The government deliberately tolerates inflation to reach an economic objective: strategic inflation.'],
  ['A company with almost no competitor raises its prices.', 3, 'Its price is an administered price, set by a firm that benefits from imperfect competition: strategic inflation.'],
  ['The government tolerates higher inflation to discourage saving and encourage investment.', 3, 'The government deliberately tolerates inflation to reach an economic objective: strategic inflation.'],
];
function causesCase() {
  const news = someOf([0, 1, 2, 3], 3).map(c => pickOne(NEWS.filter(n => n[1] === c)))
    .map(([q, c, why]) => choice(q, [CAUSES[c], ...CAUSES.filter((_, k) => k !== c)], why));
  const kind = pickOne(['phillips', 'stagflation', 'deflation']), r1 = x => Math.round(x * 10) / 10;
  let u = [rint(70, 110) / 10], p = [rint(5, 20) / 10];
  for (let y = 1; y < 4; y++) {
    const last = y === 3;
    if (kind === 'deflation') { u.push(r1(u[y - 1] + rint(4, 10) / 10)); p.push(r1(p[y - 1] - rint(6, 10) / 10)); }
    else if (kind === 'stagflation' && last) { u.push(r1(u[y - 1] + rint(10, 20) / 10)); p.push(r1(p[y - 1] + rint(25, 50) / 10)); }
    else { u.push(r1(u[y - 1] - rint(5, 12) / 10)); p.push(r1(p[y - 1] + rint(5, 10) / 10)); }
  }
  if (kind === 'deflation' && p[3] >= -0.1) p[3] = r1(-rint(2, 8) / 10);   // year 4 is in deflation
  const read = kind === 'phillips'
    ? choice('From year 1 to year 4, as unemployment fell, inflation…', ['rose, as the Phillips curve shows', 'fell', 'stayed the same'], 'Low unemployment pushes wages, consumption and then prices up: the trade-off of the Phillips curve.')
    : kind === 'stagflation'
      ? choice('In year 4, inflation and unemployment rise together. This is…', ['stagflation', 'deflation', 'disinflation'], 'High inflation with low growth and rising unemployment: stagflation, as after the oil shocks of the 1970s.')
      : choice('In year 4, prices fall and unemployment keeps rising. Why does deflation raise unemployment?', ['Falling prices cut profits, so firms lay off staff', 'Wages rise too fast', 'The money supply is too large'], 'Falling prices cut companies\' profits, and they lay off staff because the wage bill is too high to maintain profits.');
  const change = num('Change in the inflation rate from year 1 to year 4, in percentage points', p[3] - p[0], 1, '', fill('{0} − {1} = {2} points.', pc(p[3]), pc(p[0]), sg(p[3] - p[0])));
  const pool = [
    choice('For a Keynesian, pushing unemployment even lower would…', ['cost more inflation', 'lower inflation too', 'have no effect on prices'], 'Keynesians see a trade-off: full employment comes at the price of higher inflation.'),
    choice('For a monetarist, an expansionary policy to cut unemployment leads in the long run to…', ['more inflation and more unemployment', 'lasting full employment', 'lower prices'], 'Employees adjust their expectations and demand pay rises; costs rise, prices rise and output falls, so unemployment rises again.'),
    choice('To curb demand-led inflation, the government can…', ['raise interest rates or reduce household income', 'lower interest rates', 'raise transfer income', 'cut taxes'], 'Higher interest rates restrict credit; lower transfer income or higher taxes reduce income and consumption.'),
    choice('Monetarists want monetary policy to be run by…', ['an independent central bank seeking stable prices', 'the government', 'trade unions', 'INSEE'], 'Expansionary policies backfire in the long run, so an independent central bank, such as the ECB, should seek near-stable prices.')];
  return { story: ['A country\'s unemployment and inflation rates over four years, and some news from its economy. What kind of inflation does each piece of news cause?'],
    head: ['', 'Unemployment', 'Inflation'], data: [0, 1, 2, 3].map(y => [fill('Year {0}', y + 1), pc(u[y]), pc(p[y])]), qs: [change, read].concat(news, someOf(pool, 2)) };   // the table first, then the news
}

/* ---------- chapter 6: the labor force and its indicators ---------- */
const SURVEYS = [
  'A country\'s labor force survey, in millions of people.',
  'A national statistics office publishes its labor market figures, in millions of people.',
  'A small economy\'s labor force survey for the year, in millions of people.',
];
function lfsCase() {
  const r1 = x => Math.round(x * 10) / 10;
  const pop = rint(30, 90), wap = r1(pop * rint(76, 84) / 100), lf = r1(wap * rint(58, 68) / 100), un = r1(lf * rint(40, 120) / 1000), em = r1(lf - un);
  const ur = un / lf * 100, er = em / wap * 100, pr = lf / wap * 100, out = r1(wap - lf);
  const first = [
    num('Labor force, in millions', lf, 1, '', fill('Labor force = employed + unemployed = {0}.', `${n0(em, 1)} + ${n0(un, 1)} = ${n0(lf, 1)}`)),
    num('Unemployment rate', ur, 1, '%', fill('Unemployed ÷ labor force × 100 = {0}.', `${n0(un, 1)} / ${n0(lf, 1)} × 100 = ${pc(ur)}`)),
    num('Employment-to-population ratio', er, 1, '%', fill('Employment ÷ working-age population × 100 = {0}.', `${n0(em, 1)} / ${n0(wap, 1)} × 100 = ${pc(er)}`)),
    num('Labor force participation rate', pr, 1, '%', fill('Labor force ÷ working-age population × 100 = {0}.', `${n0(lf, 1)} / ${n0(wap, 1)} × 100 = ${pc(pr)}`))];
  const pool = [
    num('People of working age who are not in the labor force, in millions', out, 1, '', fill('Working-age population − labor force = {0}.', `${n0(wap, 1)} − ${n0(lf, 1)} = ${n0(out, 1)}`)),
    choice('A student who is not looking for a job is…', ['not in the labor force', 'unemployed', 'employed', 'in the labor force'], 'Students, retired people and people not seeking work are not in the labor force.'),
    choice('A person with no job, available to start and actively seeking work is…', ['unemployed, and so in the labor force', 'not in the labor force', 'employed', 'outside the working-age population'], 'The unemployed are not employed, available for work and actively seeking it. They are part of the labor force.'),
    choice('Which indicator is the percentage of the working-age population who have jobs?', ['The employment-to-population ratio', 'The unemployment rate', 'The labor force participation rate', 'The inflation rate'], 'Employment ÷ working-age population × 100.'),
    choice('In a recession, the unemployment rate usually…', ['rises, and reaches its peak after the recession ends', 'falls', 'peaks before the recession starts', 'stays unchanged'], 'The unemployment rate increases in a recession and reaches its peak value after the recession ends.')];
  return { story: [pickOne(SURVEYS)], data: [['Population', n0(pop, 1)], ['Working-age population', n0(wap, 1)], ['Employed', n0(em, 1)], ['Unemployed', n0(un, 1)]], qs: first.concat(someOf(pool, 3)) };
}

/* ---------- chapter 6: the forms of unemployment, the policies and the two models ---------- */
const FORMS = ['frictional unemployment', 'structural unemployment', 'cyclical unemployment'];
const NEWS6 = [   // [the news, its form in FORMS, why]
  ['Many employees quit to look for better-paid jobs and spend a few weeks between two jobs.', 0, 'Employees who leave a job to find a more rewarding one are temporarily unemployed: a normal rotation of labor, so frictional unemployment.'],
  ['Vacancies and jobseekers exist, but they take time to find each other because information on the labor market is poor.', 0, 'Supply and demand do not always match immediately for lack of information: frictional unemployment.'],
  ['A sector shrinks as technology changes, and its workers lack the qualifications that growing sectors ask for.', 1, 'A change in the qualifications required or in technology changes the structure of the economy: structural unemployment.'],
  ['The demand for a product falls for good, while employment rises in another sector.', 1, 'Employment falls in one sector and rises in another: the structure of demand changes, so structural unemployment.'],
  ['A seasonal industry lays off its staff outside the season.', 1, 'Seasonal industries are one of the reasons for structural unemployment.'],
  ['A recession cuts spending, so firms produce less and lay off workers.', 2, 'A cyclical contraction of the economy causes cyclical unemployment: a deficiency in global demand.'],
  ['Actual growth falls below potential growth because spending is insufficient.', 2, 'Potential growth is higher than actual growth, mainly because of insufficient spending: cyclical unemployment.'],
];
function unempCase() {
  const r1 = x => Math.round(x * 10) / 10, lf = rint(20, 60), un = r1(lf * rint(40, 110) / 1000), ur = un / lf * 100;
  const news = someOf([0, 1, 2], 3).map(c => pickOne(NEWS6.filter(n => n[1] === c))).map(([q, c, why]) => choice(q, [FORMS[c], ...FORMS.filter((_, k) => k !== c)], why));
  const pool = [
    choice('Paying unemployment compensation is…', ['a passive policy', 'an active policy acting on labor supply', 'an active policy acting on labor demand', 'a classical wage policy'], 'Passive policies provide social support for the unemployed by paying compensation.'),
    choice('Vocational training for the unemployed is…', ['an active policy acting on labor supply', 'a passive policy', 'an active policy acting on labor demand', 'a Keynesian policy only'], 'Active policies act on the labor supply through vocational training, information, advice, etc.'),
    choice('Subsidized public-sector jobs are…', ['an active policy acting on labor demand', 'a passive policy', 'an active policy acting on labor supply', 'a classical wage policy'], 'Subsidies, subsidized public-sector jobs and exemptions from contributions act on the demand for labor.'),
    choice('For a classical economist, massive unemployment is caused by…', ['wages kept from adjusting by unions or the State', 'weak effective demand', 'a lack of money', 'rising productivity'], 'For liberals, unions and/or governments prevent wages from playing their role as an adjustment variable.'),
    choice('A classical economist would fight unemployment by…', ['lowering the cost of labor', 'raising the minimum wage', 'raising allowances', 'raising public spending'], 'To restore full employment, the cost of labor must be lowered: wages, the minimum wage or employers\' contributions.'),
    choice('For Keynes, unemployment is fought by…', ['promoting consumption, investment and public spending', 'cutting wages', 'cutting employers\' contributions', 'cutting the minimum wage'], 'The government can lower taxes, increase the minimum wage and redistribute larger allowances.'),
    choice('In the Keynesian model, a general fall in wages would…', ['cut consumption and effective demand, so unemployment rises', 'restore full employment', 'raise output', 'cut involuntary unemployment'], 'Any fall in wages leads to a fall in consumption, so to a fall in effective demand.')];
  return { story: ['A country\'s labor market, and some news from its economy. Which form of unemployment does each piece of news describe?'],
    data: [['Labor force, in millions', n0(lf)], ['Unemployed, in millions', n0(un, 1)]],
    qs: [num('Unemployment rate', ur, 1, '%', fill('Unemployed ÷ labor force × 100 = {0}.', `${n0(un, 1)} / ${n0(lf)} × 100 = ${pc(ur)}`))].concat(news, someOf(pool, 3)) };
}

/* ---------- chapter 7: the government budget ---------- */
const STATES = [
  'A government\'s budget for the year, in billions of euros.',
  'A country\'s public finances for the year, in billions of euros.',
  'The State\'s receipts and expenses for the year, in billions of euros.',
];
function budgetCase() {
  let A, C, V, T, W, G, I, R, O, B;
  for (let tries = 0; tries < 200; tries++) {
    A = rint(15, 30) * 10; C = rint(3, 7) * 10; V = rint(6, 12) * 10; T = rint(15, 26) * 10; W = rint(6, 11) * 10; G = rint(5, 10) * 10; I = rint(2, 4) * 10;
    R = A + C + V; O = T + W + G + I; B = R - O;
    if (Math.abs(B) >= 10 && (tries % 3 === 0 ? B > 0 : B < 0)) break;
  }
  const GDP = Math.round(O / (rint(30, 50) / 100) / 10) * 10, D0 = rint(10, 30) * 100, cyc = pickOne([-30, -20, -10, 10, 20, 30]), struct = B - cyc;
  const names = [['Personal income taxes', A], ['Corporate income taxes', C], ['Indirect taxes (such as VAT)', V]], big = names.reduce((m, x) => x[1] > m[1] ? x : m);
  const first = [
    num('Total receipts', R, 0, '€ bn', fill('Personal income taxes + corporate income taxes + indirect taxes = {0}.', `${A} + ${C} + ${V} = ${R}`)),
    num('Total expenses', O, 0, '€ bn', fill('Transfers + wages + goods and services + debt interest = {0}.', `${T} + ${W} + ${G} + ${I} = ${O}`)),
    num('Budget balance', B, 0, '€ bn', fill('Budget balance = receipts − expenses = {0}.', `${R} − ${O} = ${sg(B, 0)}`)),
    choice('The government has…', B > 0 ? ['a budget surplus', 'a budget deficit', 'a balanced budget'] : ['a budget deficit', 'a budget surplus', 'a balanced budget'], B > 0 ? 'Receipts exceed expenses: a surplus.' : 'Expenses exceed receipts: a deficit.')];
  const pool = [
    num('Total expenses as a percentage of GDP', O / GDP * 100, 1, '%', fill('Expenses ÷ GDP × 100 = {0}.', `${O} / ${GDP} × 100 = ${pc(O / GDP * 100)}`)),
    num('Government debt at the end of the year', D0 - B, 0, '€ bn', fill('Debt is the sum of past deficits minus past surpluses: debt at the start − balance = {0}.', `${D0} − (${sg(B, 0)}) = ${D0 - B}`)),
    num('Structural balance', struct, 0, '€ bn', fill('The cyclical balance is the actual balance minus the structural balance, so structural = actual − cyclical = {0}.', `${sg(B, 0)} − (${sg(cyc, 0)}) = ${sg(struct, 0)}`)),
    choice('Which is the largest source of receipts here?', [big[0], ...names.filter(x => x !== big).map(x => x[0]), 'Transfer payments'], fill('{0} brings in the most: {1}.', big[0], bn(big[1]))),
    choice('In a recession, receipts and outlays…', ['receipts fall and outlays rise: an automatic stimulus', 'receipts rise and outlays fall: an automatic restraint', 'both rise', 'both stay the same'], 'Tax revenues fall and needs-tested spending, such as unemployment benefits, rises: the budget provides an automatic stimulus.'),
    choice(fill('The cyclical balance is {0}. Real GDP is…', bn(cyc)), cyc < 0 ? ['below potential GDP', 'above potential GDP', 'equal to potential GDP'] : ['above potential GDP', 'below potential GDP', 'equal to potential GDP'],
      cyc < 0 ? 'A cyclical deficit occurs when real GDP is below potential GDP.' : 'A cyclical surplus occurs when real GDP is above potential GDP.')];
  return { story: [pickOne(STATES), 'The cyclical balance is the part of the balance that comes only from real GDP differing from potential GDP.'],
    data: [['Personal income taxes', bn(A)], ['Corporate income taxes', bn(C)], ['Indirect taxes (such as VAT)', bn(V)], ['Transfer payments', bn(T)], ['Wages of public servants', bn(W)], ['Goods and services', bn(G)], ['Debt interest', bn(I)], ['GDP', bn(GDP)], ['Government debt at the start of the year', bn(D0)], ['Cyclical balance', bn(cyc)]],
    qs: first.concat(someOf(pool, 3)) };
}

/* ---------- chapter 7: the fiscal multipliers ---------- */
const PROGRAMMES = [
  'A government plans to spend more on new infrastructure and to cut taxes. The marginal propensity to consume is MPC.',
  'A government studies two ways to support demand: more public purchases or lower taxes. The marginal propensity to consume is MPC.',
  'In a slowdown, a government considers a stimulus of public spending or a tax cut. The marginal propensity to consume is MPC.',
];
function fiscalCase() {
  const mpc = pickOne([0.5, 0.6, 0.75, 0.8, 0.9]), km = 1 / (1 - mpc), kt = -mpc / (1 - mpc), dG = rint(2, 10) * 5, dT = rint(2, 10) * 5, yG = km * dG, yT = -kt * dT;
  const first = [
    num('Government expenditure multiplier', km, 2, '', fill('ΔY / ΔG = 1 / (1 − MPC) = {0}.', `1 / (1 − ${n0(mpc)}) = ${n0(km)}`)),
    num('Tax multiplier', kt, 2, '', fill('ΔY / ΔT = − MPC / (1 − MPC) = {0}.', `−${n0(mpc)} / (1 − ${n0(mpc)}) = ${sg(kt, 2)}`)),
    num('Rise in income from the increase in government spending', yG, 1, '€ bn', fill('ΔY = multiplier × ΔG = {0}.', `${n0(km)} × ${dG} = ${n0(yG, 1)}`)),
    num('Rise in income from the tax cut', yT, 1, '€ bn', fill('ΔY = tax multiplier × ΔT = {0}.', `${sg(kt, 2)} × (−${dT}) = ${n0(yT, 1)}`))];
  const pool = [
    num('Total rise in income if both measures are taken together', yG + yT, 1, '€ bn', fill('The two effects add up: {0}.', `${n0(yG, 1)} + ${n0(yT, 1)} = ${n0(yG + yT, 1)}`)),
    choice('For the same amount of money, which has the larger effect on income?', ['The increase in government spending', 'The tax cut', 'They have the same effect'], 'The government spending multiplier is greater than the tax multiplier: spending directly injects money into the economy.'),
    choice('Why is the spending multiplier larger than the tax multiplier?', ['Spending injects money directly, while part of a tax cut is saved or used to repay debt', 'Households spend all of a tax cut', 'Taxes are always smaller than spending', 'Spending has no effect on demand'], 'A tax cut raises disposable income, but its impact on demand is weaker: part of it may not lead to immediate consumption.'),
    choice('A tax cut of ΔT raises planned expenditure by…', ['MPC × ΔT', 'ΔT', '(1 − MPC) × ΔT', 'MPC × ΔG'], 'A decrease in taxes of ΔT raises planned expenditure by MPC × ΔT for any given level of income.'),
    choice('The government expenditure multiplier is…', ['always larger than 1', 'always smaller than 1', 'equal to 1', 'negative'], 'ΔY is larger than ΔG: the ratio is always larger than 1.')];
  return { story: [pickOne(PROGRAMMES)], data: [['Marginal propensity to consume (MPC)', n0(mpc)], ['Increase in government spending', bn(dG)], ['Cut in taxes', bn(dT)]], qs: first.concat(someOf(pool, 3)) };
}

/* ---------- chapter 7: the tax wedge and the Laffer curve ---------- */
const TAXES = [
  'An employer pays a salary, and the employee pays taxes on income and on consumption.',
  'A firm hires an employee. Part of the labor cost goes to taxes and contributions, and spending is taxed too.',
  'A worker\'s pay is taxed before and after it is spent.',
];
function wedgeCase() {
  const L = rint(30, 60) * 1000, N = Math.round(L * (1 - rint(30, 55) / 100) / 100) * 100, w = (L - N) / L * 100, t = pickOne([15, 20, 25, 30, 35]), c = pickOne([5, 10, 15]);
  const first = [
    num('Tax wedge on the labor cost', w, 1, '%', fill('(labor cost − net pay) / labor cost × 100 = {0}.', `(${n0(L)} − ${n0(N)}) / ${n0(L)} × 100 = ${pc(w)}`)),
    num('Taxes and contributions per employee', L - N, 0, '€', fill('Labor cost − net pay = {0}.', `${n0(L)} − ${n0(N)} = ${eur(L - N)}`)),
    num('Value, in cents, of the goods that one euro earned buys, after both taxes', 100 - t - c, 0, '', fill('A euro earned buys only (100 − income tax − tax on consumption) cents\' worth of goods: {0}.', `100 − ${t} − ${c} = ${100 - t - c}`)),
    num('Tax wedge from the two tax rates', t + c, 0, '%', fill('Income tax rate + tax on consumption expenditure = {0}.', `${t}% + ${c}% = ${t + c}%`))];
  const pool = [
    choice('A rise in the income tax rate… the supply of labor.', ['decreases', 'increases', 'does not change', 'doubles'], 'The tax decreases the after-tax wage rate, and so the incentive to work.'),
    choice('When the quantity of labor employed decreases, potential GDP…', ['decreases', 'increases', 'does not change'], 'The supply-side effect of a rise in the income tax decreases potential GDP and aggregate supply.'),
    choice('A tax on consumption adds to the tax wedge because it…', ['raises prices, which is equivalent to a cut in the real wage', 'raises the wage', 'lowers prices', 'raises labor supply'], 'A tax on consumption raises the prices paid for goods and services.'),
    choice('On the Laffer curve, tax revenue is maximised at…', ['the tax rate T*', 'a rate of 100%', 'a rate of 0%', 'the highest rate possible'], 'At T*, tax revenue is maximised.'),
    choice('On the Laffer curve, above T*, a rise in the tax rate…', ['decreases tax revenue', 'increases tax revenue', 'has no effect on tax revenue'], 'For a tax rate above T*, a rise in the tax rate decreases tax revenue.'),
    choice('On the Laffer curve, below T*, a rise in the tax rate…', ['increases tax revenue', 'decreases tax revenue', 'has no effect on tax revenue'], 'For a tax rate below T*, a rise in the tax rate increases tax revenue.')];
  return { story: [pickOne(TAXES)], data: [['Labor cost paid by the employer', eur(L)], ['Net pay received by the employee', eur(N)], ['Income tax rate', t + '%'], ['Tax rate on consumption expenditure', c + '%']], qs: first.concat(someOf(pool, 3)) };
}

/* ---------- chapter 7: monetary policy ---------- */
const INSTR = ['open market operations', 'reserve requirements', 'quantitative easing', 'forward guidance', 'targeted refinancing operations'];
const MPNEWS = [   // [the news, its instrument in INSTR, why]
  ['The central bank buys government securities to increase the money in circulation.', 0, 'Open market operations: the central bank buys or sells government securities to manage liquidity.'],
  ['The central bank sells government securities to reduce the money in circulation.', 0, 'Open market operations: selling securities decreases the amount of money circulating in the economy.'],
  ['The central bank requires banks to keep a larger share of their deposits as reserves.', 1, 'Reserve requirements mechanically limit the banks\' capacity to create new loans.'],
  ['With rates close to zero, the central bank buys large quantities of financial assets to inject liquidity.', 2, 'Quantitative easing: an unconventional instrument that increases liquidity in the banking system.'],
  ['The central bank announces the path its policy is intended to follow, to shape what households and firms expect.', 3, 'Forward guidance shapes expectations by communicating the future path of monetary policy.'],
  ['The central bank offers banks long-term loans on favorable conditions, to encourage them to lend to the real economy.', 4, 'Targeted refinancing operations provide funding to commercial banks under favorable conditions.'],
];
function moneyCase() {
  const tight = Math.random() < 0.5, step = rint(4, 12) / 10, i1 = rint(5, 25) / 10, r1 = x => Math.round(x * 10) / 10;
  const i = [0, 1, 2].map(k => r1(i1 + (tight ? 1 : -1) * k * step)).map(x => r1(Math.max(x, 0.1)));
  const p = tight ? [r1(rint(60, 90) / 10), 0, 0] : [r1(rint(5, 20) / 10), 0, 0];
  p[1] = r1(p[0] + (tight ? -1 : 1) * rint(3, 10) / 10); p[2] = r1(p[1] + (tight ? -1 : 1) * rint(3, 10) / 10);
  const news = someOf([0, 1, 2, 3, 4], 3).map(c => pickOne(MPNEWS.filter(n => n[1] === c))).map(([q, c, why]) => choice(q, [INSTR[c], ...someOf(INSTR.filter((_, k) => k !== c), 3)], why));
  const first = [
    num('Change in the policy rate from year 1 to year 3, in percentage points', i[2] - i[0], 1, '', fill('{0} − {1} = {2} points.', pc(i[2]), pc(i[0]), sg(i[2] - i[0]))),
    choice(fill('The policy rate goes from {0} to {1}. This is…', pc(i[0]), pc(i[2])), tight ? ['a contractionary policy', 'an expansionary policy'] : ['an expansionary policy', 'a contractionary policy'],
      tight ? 'A higher policy rate makes credit dearer: a contractionary (restrictive) policy.' : 'A lower policy rate makes credit cheaper: an expansionary policy.'),
    num('Real policy rate in year 3', i[2] - p[2], 1, '%', fill('r = i − π = {0}.', `${pc(i[2])} − ${p[2] < 0 ? '(' + pc(p[2]) + ')' : pc(p[2])} = ${pc(i[2] - p[2])}`))];
  const pool = [
    choice('In the short run, the effect of this policy on aggregate demand is…', tight ? ['lower: borrowing costs more, so consumption and investment fall', 'higher: borrowing costs less, so consumption and investment rise', 'none'] : ['higher: borrowing costs less, so consumption and investment rise', 'lower: borrowing costs more, so consumption and investment fall', 'none'],
      tight ? 'Higher borrowing costs reduce households\' consumption and firms\' investment.' : 'Lower interest rates stimulate aggregate demand: cheaper borrowing encourages loans, consumption and investment.'),
    choice('In the long run, because money is neutral, the policy mainly affects…', ['the price level, not real output', 'real output for good', 'the budget balance', 'potential output'], 'The initial monetary stimulus has no lasting effect on real output: it primarily affects the overall price level.'),
    choice('Rates are very low, but pessimistic agents hold cash rather than borrow or spend. This is…', ['a liquidity trap', 'a transmission lag', 'quantitative easing', 'a reserve requirement'], 'When interest rates are already very low, pessimism can keep households and firms from borrowing, investing or spending.'),
    choice('The central bank\'s decisions take several months to reach the real economy. This is…', ['a transmission lag', 'a liquidity trap', 'neutrality of money', 'forward guidance'], 'Decisions take several months to be fully transmitted through the banking system, financial markets and spending decisions.'),
    choice('Households fear a recession and spend less despite cheap credit. This shows that…', ['expectations can weaken monetary policy', 'monetary policy always works', 'credit is too dear', 'the central bank has no instrument'], 'If households and businesses fear a future recession, they may reduce consumption and investment despite favorable borrowing conditions.')];
  return { story: ['A central bank\'s policy interest rate and the inflation rate over three years, and some of its decisions. Which instrument does each one use?'],
    head: ['', 'Policy interest rate', 'Inflation'], data: [0, 1, 2].map(y => [fill('Year {0}', y + 1), pc(i[y]), pc(p[y])]), qs: first.concat(news, someOf(pool, 2)) };
}

const CASES = [
  { id: 'gdp3', ch: 'c2', title: 'GDP, three ways', lead: 'Follow a product from the first firm to the household, then measure GDP by production, income and expenditure.', make: gdpCase },
  { id: 'flow', ch: 'c2', title: 'The accounting identity and the circular flow', lead: 'Rebuild GDP from its uses, find a missing figure, then the leakages and the injections of an open economy.', make: flowCase },
  { id: 'keynes', ch: 'c3', title: 'Keynes\' consumption function', lead: 'Use C = C₀ + c·Yd to find consumption, saving, the propensities and the break-even income.', make: keynesCase },
  { id: 'mult', ch: 'c3', title: 'The Keynesian multiplier', lead: 'An investment plan, a propensity to consume: how much does national income rise?', make: multCase },
  { id: 'growth', ch: 'c4', title: 'Nominal and real growth', lead: 'Two goods, two years: separate the change in prices from the change in production.', make: growthCase },
  { id: 'gnp', ch: 'c4', title: 'GDP, GNP and the business cycle', lead: 'From GDP to GNP and GDP per capita, then read a series of quarterly figures.', make: gnpCase },
  { id: 'cpi', ch: 'c5', title: 'Measuring inflation', lead: 'A price index over four years: inflation rates, disinflation or deflation, and the real interest rate.', make: cpiCase },
  { id: 'qtm', ch: 'c5', title: 'The quantity theory of money', lead: 'Use MV = PY to see what happens to prices when the central bank adds money.', make: qtmCase },
  { id: 'causes', ch: 'c5', title: 'Causes of inflation and the Phillips curve', lead: 'Name the cause behind each piece of news, then read unemployment and inflation over four years.', make: causesCase },
  { id: 'lfs', ch: 'c6', title: 'The labor force and its indicators', lead: 'From a labor force survey: the labor force, the unemployment rate, the employment-to-population ratio and the participation rate.', make: lfsCase },
  { id: 'unemp', ch: 'c6', title: 'Forms of unemployment and employment policies', lead: 'Name the form of unemployment behind each piece of news, then the policies and the classical and Keynesian readings.', make: unempCase },
  { id: 'budget', ch: 'c7', title: 'The government budget', lead: 'Receipts and expenses, the balance, the debt, and the structural and cyclical balance.', make: budgetCase },
  { id: 'fiscal', ch: 'c7', title: 'Fiscal multipliers', lead: 'More public spending or a tax cut, a propensity to consume: how much does income rise?', make: fiscalCase },
  { id: 'wedge', ch: 'c7', title: 'The tax wedge and the Laffer curve', lead: 'From a labor cost and two tax rates to the tax wedge, then the effects of taxes on labor and revenue.', make: wedgeCase },
  { id: 'money', ch: 'c7', title: 'Monetary policy', lead: 'Read a central bank\'s rates, name its instruments and the limits it meets.', make: moneyCase },
];
// what the student typed, as a number: 1,250.5 · 1 250,5 · 1250,5 · 12.5% · €300 · −40 all work
function parseNum(v) {
  v = String(v).trim().replace(/[\s  €%]/g, '').replace(/^[−–]/, '-');
  if (!v) return NaN;
  if (v.includes('.') && v.includes(',')) v = v.replace(/,/g, '');
  else if (v.includes(',')) { const p = v.split(','); v = p.length === 2 && p[1].length !== 3 ? p[0] + '.' + p[1] : v.replace(/,/g, ''); }
  return /^-?\d*\.?\d+$/.test(v) ? Number(v) : NaN;
}
const rightNum = (q, v) => { const n = parseNum(v); return !isNaN(n) && Math.abs(n - q.ans) <= 0.5 * 10 ** -q.dp + 1e-9; };
