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
  const qs = VA.map((v, k) => num(ch.va[k], v, 0, '€', k === 0 ? fill('It buys no input: VA = {0} − €0 = {0}.', eur(P[0])) : fill('Value added = sales − inputs = {0}.', `${eur(P[k])} − ${eur(P[k - 1])} = ${eur(v)}`)));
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

const CASES = [
  { id: 'gdp3', ch: 'c2', title: 'GDP, three ways', lead: 'Follow a product from the first firm to the household, then measure GDP by production, income and expenditure.', make: gdpCase },
  { id: 'flow', ch: 'c2', title: 'The accounting identity and the circular flow', lead: 'Rebuild GDP from its uses, find a missing figure, then the leakages and the injections of an open economy.', make: flowCase },
  { id: 'keynes', ch: 'c3', title: 'Keynes\' consumption function', lead: 'Use C = C₀ + c·Yd to find consumption, saving, the propensities and the break-even income.', make: keynesCase },
  { id: 'mult', ch: 'c3', title: 'The Keynesian multiplier', lead: 'An investment plan, a propensity to consume: how much does national income rise?', make: multCase },
  { id: 'growth', ch: 'c4', title: 'Nominal and real growth', lead: 'Two goods, two years: separate the change in prices from the change in production.', make: growthCase },
  { id: 'gnp', ch: 'c4', title: 'GDP, GNP and the business cycle', lead: 'From GDP to GNP and GDP per capita, then read a series of quarterly figures.', make: gnpCase },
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
