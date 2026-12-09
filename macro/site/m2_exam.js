/* ================= Exam: the final exam of the course, in its format, with new numbers every time (m2_exam.js) =================
   Part 1 (12 points): Exercise 1 (7 points) and Exercise 2 (5 points). Each exercise is drawn from a family of questions
   that covers the course: Exercise 1 from an open economy (chapter 3, 7), the multiplier and the tax multiplier (chapters 3,
   4, 7), inflation, money and real rates (chapter 5), or a firm facing a pollution tax and abatement (chapter 8); Exercise 2
   from the GDP, deflator and CPI of a fictional economy (chapter 2, 5), the labour market (chapter 6), or growth and
   purchasing power parity (chapters 2, 4). Part 2 (8 points): an essay on one of 11 topics. A paper is drawn from a seed, so
   its numbers, families and topic are new every time, and a past exam can be opened again from the same seed.
   Figures are checked here (to the tolerance of each question); written answers (kind 'ai') are marked by the AI
   (ask/exam.mjs) against their key ideas. Text is bilingual: tx(english, french) picks the language of the page at build time.
   A family returns { title, pts, lead, list, table, grid, qs }: qs are the questions, in order, each with an id, its text and
   points; kind 'num' is checked here, kind 'ai' is marked by the AI. */
const tx = (en, fr) => (window.UI_LANG === 'fr' ? fr : en);
const rnd = (x, dp = 2) => Math.round(x * 10 ** dp) / 10 ** dp;
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const between = (r, a, b, step = 1) => a + step * Math.floor(r() * ((b - a) / step + 1));
const pickR = (r, a) => a[Math.floor(r() * a.length)];
const pf = x => String(x).replace('.', tx('.', ','));   // a parameter as written: 0.75, 120
const nf = (x, dp = 2) => (x < 0 ? '−' : '') + Math.abs(rnd(x, dp)).toLocaleString(tx('en-GB', 'fr-FR'), { minimumFractionDigits: dp, maximumFractionDigits: dp });
const sf = x => rnd(x, 2).toLocaleString(tx('en-GB', 'fr-FR'), { maximumFractionDigits: 2 });   // a score: 0.75, 12, 6.5
// a figure typed by the student: spaces, the French comma and the true minus are accepted
const parseNum = v => { const s = String(v ?? '').replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null; };
const numQ = (id, text, pts, ans, tol, unit = '') => ({ id, kind: 'num', text, pts, ans, tol, unit });
const aiQ = (id, text, pts, ideas) => ({ id, kind: 'ai', text, pts, ideas });

/* ---------- Exercise 1 families (7 points) ---------- */

// open economy: AD = C + I + G + X − M, the government reaches a full-employment income, then investment falls with income
function fOpen(r) {
  const c0 = between(r, 100, 140, 10), c = pickR(r, [0.6, 0.65, 0.7, 0.75, 0.8]), I = between(r, 150, 200, 10),
    G = between(r, 200, 240, 10), X = between(r, 120, 180, 10), m = pickR(r, [0.1, 0.15, 0.2, 0.25]),
    M0 = between(r, 5, 20, 5), T = between(r, 80, 120, 10), T2 = T - 20, b = pickR(r, [0.05, 0.1, 0.15]);
  const a1 = 1 - c + m;
  const Y1 = (c0 - c * T + I + G + X - M0) / a1, Y2 = (c0 - c * T2 + I + G + X - M0) / a1;
  const Yfe = Math.round(Y2 * 1.25 / 50) * 50;
  const G2 = Yfe * a1 - (c0 - c * T2) - I - X + M0, BB = T2 - G2;
  const Y3 = (c0 - c * T2 + I + G2 + X - M0) / (1 - c + b + m);
  const yr = tx('bn €', 'Md €');
  return {
    key: 'open',
    title: tx('Exercise 1 (7 points)', 'Exercice 1 (7 points)'), pts: 7,
    lead: tx('Consider an open economy with the following data, in billions of euros:', 'Considérez une économie ouverte avec les données suivantes, en milliards d\'euros :'),
    list: [tx(`Consumption function: C = ${c0} + ${pf(c)}·Yd, where Yd = Y − T`, `Fonction de consommation : C = ${c0} + ${pf(c)}·Yd, où Yd = Y − T`),
      `${tx('Investment', 'Investissement')} : I = ${I}`, `${tx('Government spending', 'Dépenses publiques')} : G = ${G}`,
      `${tx('Exports', 'Exportations')} : X = ${X}`, `${tx('Imports', 'Importations')} : M = ${pf(m)}·Y + ${M0}`, `${tx('Lump-sum taxes', 'Impôts forfaitaires')} : T = ${T}`],
    qs: [
      aiQ('e1q1', tx(`1. Explain the parameters of the import function: M = ${pf(m)}·Y + ${M0}. (1 point)`, `1. Expliquez les paramètres de la fonction d'importation : M = ${pf(m)}·Y + ${M0}. (1 point)`), 1,
        [tx(`M0 = ${M0} is autonomous imports: the imports bought even when income is zero`, `M0 = ${M0} est le niveau des importations autonomes : celles achetées même quand le revenu est nul`),
          tx(`${pf(m)} is the marginal propensity to import: each extra euro of income adds ${pf(m)} euro of imports`, `${pf(m)} est la propension marginale à importer : chaque euro de revenu en plus ajoute ${pf(m)} euro d'importations`),
          tx('Imports rise with income, so they leak out of the circular flow and reduce demand', 'Les importations croissent avec le revenu : elles fuient hors du circuit et réduisent la demande')]),
      aiQ('e1q2', tx('2. Write the expression for aggregate demand (AD) in this open economy. (1 point)', '2. Écrivez l\'expression de la demande globale (AD) dans cette économie ouverte. (1 point)'), 1,
        [tx('AD = C + I + G + X − M', 'AD = C + I + G + X − M'), tx(`C = ${c0} + ${pf(c)}(Y − ${T}), with the given consumption function`, `C = ${c0} + ${pf(c)}(Y − ${T}), selon la fonction de consommation donnée`),
          tx(`Imports are subtracted: M = ${pf(m)}·Y + ${M0}, and investment, government spending and exports are added`, `Les importations sont soustraites : M = ${pf(m)}·Y + ${M0}, et l'investissement, les dépenses publiques et les exportations sont ajoutés`)]),
      numQ('e1q3', tx('3. Determine equilibrium income Y* in the initial situation. (1 point)', '3. Déterminez le revenu d\'équilibre Y* dans la situation initiale. (1 point)'), 1, Y1, 0.05, yr),
      numQ('e1q4', tx(`4. Determine the new equilibrium income when taxes are reduced to T = ${T2}. (1 point)`, `4. Déterminez le nouveau revenu d'équilibre quand les impôts baissent à T = ${T2}. (1 point)`), 1, Y2, 0.05, yr),
      numQ('e1q5a', tx(`5a. The government aims for full-employment income Yfe = ${Yfe} with T = ${T2}: the final level of government spending G (initial amount plus the increase). (0.75 point)`,
        `5a. Le gouvernement vise un revenu de plein emploi Yfe = ${Yfe} avec T = ${T2} : le niveau final des dépenses publiques G (montant initial plus la hausse). (0,75 point)`), 0.75, G2, 0.05, yr),
      numQ('e1q5b', tx('5b. The corresponding budget balance (negative = deficit). (0.75 point)', '5b. Le solde budgétaire correspondant (négatif = déficit). (0,75 point)'), 0.75, BB, 0.05, yr),
      numQ('e1q6', tx(`6. Keeping T = ${T2} and the new G from question 5, determine the new equilibrium income when investment becomes I = ${I} − ${pf(b)}·Y. (1.5 points)`,
        `6. En gardant T = ${T2} et le nouveau G de la question 5, déterminez le nouveau revenu d'équilibre quand l'investissement devient I = ${I} − ${pf(b)}·Y. (1,5 point)`), 1.5, Y3, 0.05, yr)
    ]
  };
}

// the multiplier: Y = (c0 − c·T + I + G) / (1 − c); the spending needed for a target income; the tax multiplier; the budget
function fMultiplier(r) {
  const c0 = between(r, 60, 100, 10), c = pickR(r, [0.6, 0.7, 0.75, 0.8]), I = between(r, 80, 120, 10),
    G = between(r, 100, 140, 10), T = between(r, 60, 100, 10), gap = between(r, 100, 200, 20);
  const Y0 = (c0 - c * T + I + G) / (1 - c), Yt = Y0 + gap, k = 1 / (1 - c);
  const Gn = G + (Yt - Y0) * (1 - c), dY = -c * 10 / (1 - c), BB = T - Gn;
  const yr = tx('bn €', 'Md €');
  return {
    key: 'mult',
    title: tx('Exercise 1 (7 points)', 'Exercice 1 (7 points)'), pts: 7,
    lead: tx('A closed economy without foreign trade. Consumption, investment and government spending, in billions of euros:', 'Une économie fermée, sans commerce extérieur. Consommation, investissement et dépenses publiques, en milliards d\'euros :'),
    list: [tx(`Consumption function: C = ${c0} + ${pf(c)}·Yd, where Yd = Y − T`, `Fonction de consommation : C = ${c0} + ${pf(c)}·Yd, où Yd = Y − T`),
      `${tx('Investment', 'Investissement')} : I = ${I}`, `${tx('Government spending', 'Dépenses publiques')} : G = ${G}`, `${tx('Lump-sum taxes', 'Impôts forfaitaires')} : T = ${T}`],
    qs: [
      aiQ('e1q1', tx('1. Explain what the multiplier is, and why the spending multiplier here is 1 / (1 − c). (1 point)', '1. Expliquez ce qu\'est le multiplicateur, et pourquoi le multiplicateur des dépenses vaut ici 1 / (1 − c). (1 point)'), 1,
        [tx('The multiplier is the total change in income for a change in autonomous spending', 'Le multiplicateur est la variation totale du revenu pour une variation des dépenses autonomes'),
          tx('k = 1 / (1 − c): each round of income is partly spent again (consumption c), and the rest leaks out as saving', 'k = 1 / (1 − c) : chaque tour de revenu est en partie dépensé à nouveau (consommation c), le reste fuit sous forme d\x27épargne'),
          tx('Taxes and saving are the leakages; with lump-sum taxes the multiplier is 1 / (1 − c)', 'Les impôts et l\x27épargne sont les fuites ; avec des impôts forfaitaires, le multiplicateur vaut 1 / (1 − c)')]),
      numQ('e1q2', tx('2. Determine the equilibrium income Y0. (1 point)', '2. Déterminez le revenu d\'équilibre Y0. (1 point)'), 1, Y0, 0.05, yr),
      numQ('e1q3', tx('3. Give the value of the spending multiplier k. (1 point)', '3. Donnez la valeur du multiplicateur des dépenses k. (1 point)'), 1, k, 0.01, ''),
      numQ('e1q4', tx(`4. The government wants an equilibrium income of Yt = ${Yt}, with T unchanged. What level of government spending G is needed? (1.5 points)`,
        `4. Le gouvernement veut un revenu d'équilibre Yt = ${Yt}, avec T inchangé. Quel niveau de dépenses publiques G faut-il ? (1,5 point)`), 1.5, Gn, 0.05, yr),
      numQ('e1q5', tx('5. Taxes rise by 10 with spending unchanged at its initial level G. By how much does equilibrium income change? (negative = fall) (1 point)',
        '5. Les impôts augmentent de 10, les dépenses restant à leur niveau initial G. De combien le revenu d\'équilibre varie-t-il ? (négatif = baisse) (1 point)'), 1, dY, 0.05, yr),
      numQ('e1q6', tx(`6. With the new G from question 4 and T unchanged, what is the budget balance (negative = deficit)? (0.5 point)`,
        `6. Avec le nouveau G de la question 4 et T inchangé, quel est le solde budgétaire (négatif = déficit) ? (0,5 point)`), 0.5, BB, 0.05, yr),
      aiQ('e1q7', tx('7. Why is the tax multiplier smaller in absolute value than the spending multiplier? (1 point)', '7. Pourquoi le multiplicateur fiscal est-il plus petit en valeur absolue que le multiplicateur des dépenses ? (1 point)'), 1,
        [tx('A tax change works only through consumption: a tax cut raises disposable income, but only the share c of it is spent', 'Une variation d\x27impôt agit seulement par la consommation : une baisse d\x27impôt augmente le revenu disponible, mais seule la part c en est dépensée'),
          tx('Public spending enters demand directly, so its first round is the full amount of the change', 'Les dépenses publiques entrent directement dans la demande, donc leur premier tour est le montant plein de la variation'),
          tx('The tax multiplier is −c / (1 − c), which is c times the spending multiplier', 'Le multiplicateur fiscal vaut −c / (1 − c), soit c fois le multiplicateur des dépenses')])
    ]
  };
}

// money and prices: the quantity equation MV = PY, the inflation rate, the Fisher relation and real wages
function fInflation(r) {
  const M0 = between(r, 400, 800, 100), V = pickR(r, [2, 2.5, 3, 4]), Y0 = between(r, 1000, 2000, 100),
    gM = between(r, 4, 10) / 100, gY = between(r, 1, 3, 0.5) / 100, i = between(r, 4, 8) / 100, s = between(r, 2, 6) / 100,
    S0 = between(r, 2000, 3000, 100);
  const P0 = M0 * V / Y0, M1 = M0 * (1 + gM), Y1 = Y0 * (1 + gY), P1 = M1 * V / Y1;
  const pi = (P1 / P0 - 1) * 100, rr = ((1 + i) / (P1 / P0) - 1) * 100;
  const S1 = S0 * (1 + s), real = (S1 / S0 / (P1 / P0) - 1) * 100;
  return {
    key: 'infl',
    title: tx('Exercise 1 (7 points)', 'Exercice 1 (7 points)'), pts: 7,
    lead: tx('In a country, the quantity equation MV = PY holds, with M the money supply, V the velocity of money, P the price level and Y real output. Two years are compared:', 'Dans un pays, l\'équation quantitative MV = PY s\'applique, avec M la masse monétaire, V la vitesse de circulation de la monnaie, P le niveau des prix et Y la production réelle. Deux années sont comparées :'),
    list: [tx(`Year 1: money supply M = ${M0}, velocity V = ${pf(V)}, real output Y = ${Y0}`, `Année 1 : masse monétaire M = ${M0}, vitesse V = ${pf(V)}, production réelle Y = ${Y0}`),
      tx(`Year 2: money supply grows by ${pf(rnd(gM * 100, 1))}%, velocity stays at ${pf(V)}, real output grows by ${pf(rnd(gY * 100, 1))}%`,
        `Année 2 : la masse monétaire croît de ${pf(rnd(gM * 100, 1))} %, la vitesse reste à ${pf(V)}, la production réelle croît de ${pf(rnd(gY * 100, 1))} %`),
      tx(`A nominal interest rate of ${pf(rnd(i * 100, 1))}% in year 2; a salary of €${S0} in year 1, rising ${pf(rnd(s * 100, 1))}% in year 2`,
        `Un taux d'intérêt nominal de ${pf(rnd(i * 100, 1))} % en année 2 ; un salaire de ${S0} € en année 1, qui augmente de ${pf(rnd(s * 100, 1))} % en année 2`)],
    qs: [
      aiQ('e1q1', tx('1. Explain the quantity theory of money: why does faster money growth lead to inflation when velocity and output are stable? (1 point)',
        '1. Expliquez la théorie quantitative de la monnaie : pourquoi une croissance plus rapide de la monnaie entraîne-t-elle de l\'inflation quand la vitesse et la production sont stables ? (1 point)'), 1,
        [tx('MV = PY: with V and Y given, the price level P moves in proportion to M', 'MV = PY : à V et Y donnés, le niveau des prix P varie proportionnellement à M'),
          tx('Velocity and real output are assumed stable, so money growth passes into prices', 'La vitesse et la production réelle sont supposées stables, donc la croissance de la monnaie se transmet aux prix'),
          tx('In the long run, inflation is the growth of money minus the growth of output (and velocity)', 'À long terme, l\x27inflation est la croissance de la monnaie moins celle de la production (et de la vitesse)')]),
      numQ('e1q2', tx('2. Compute the price level P in year 1 (MV / Y). (1 point)', '2. Calculez le niveau des prix P de l\'année 1 (MV / Y). (1 point)'), 1, P0, 0.01, ''),
      numQ('e1q3', tx('3. Compute the price level P in year 2. (1 point)', '3. Calculez le niveau des prix P de l\'année 2. (1 point)'), 1, P1, 0.01, ''),
      numQ('e1q4', tx('4. Compute the inflation rate of year 2 (%). (1 point)', '4. Calculez le taux d\'inflation de l\'année 2 (%). (1 point)'), 1, pi, 0.05, '%'),
      numQ('e1q5', tx('5. Compute the real interest rate of year 2 (%), exactly: (1 + nominal) / (1 + inflation) − 1. (1.5 points)', '5. Calculez le taux d\'intérêt réel de l\'année 2 (%), exactement : (1 + nominal) / (1 + inflation) − 1. (1,5 point)'), 1.5, rr, 0.05, '%'),
      numQ('e1q6', tx('6. Compute the change in real salary between the two years (%). (1 point)', '6. Calculez la variation du salaire réel entre les deux années (%). (1 point)'), 1, real, 0.05, '%'),
      aiQ('e1q7', tx('7. Name one cost of inflation for savers and one for firms. (0.5 point)', '7. Donnez un coût de l\'inflation pour les épargnants et un pour les entreprises. (0,5 point)'), 0.5,
        [tx('Savers and lenders lose when inflation exceeds the nominal interest rate: the real rate falls', 'Les épargnants et les prêteurs perdent quand l\x27inflation dépasse le taux d\x27intérêt nominal : le taux réel baisse'),
          tx('Menu costs: firms must change prices and catalogues, which takes time and money', 'Coûts de menu : les entreprises doivent changer leurs prix et catalogues, ce qui prend du temps et de l\x27argent'),
          tx('Uncertainty about future prices makes investment and long contracts harder', 'L\x27incertitude sur les prix futurs rend l\x27investissement et les contrats longs plus difficiles')])
    ]
  };
}

// a firm and a pollution tax: the abatement it chooses, its cost and its tax bill (figures in thousands of tonnes and € thousand)
function fClimate(r) {
  const E = between(r, 120, 160, 20), t = pickR(r, [40, 50, 60]), a = pickR(r, [0.5, 1]);
  const q = t / a, rem = E - q, cost = a * q * q / 2, tax = t * rem, total = cost + tax;
  const ek = tx('€ thousand', 'k€');
  return {
    key: 'clim',
    title: tx('Exercise 1 (7 points)', 'Exercice 1 (7 points)'), pts: 7,
    lead: tx('A chemical plant emits CO₂. Quantities are in thousand tonnes (kt), money in € thousand, prices per tonne in €.', 'Une usine chimique émet du CO₂. Les quantités sont en milliers de tonnes (kt), les montants en milliers d\'euros, les prix par tonne en €.'),
    list: [tx(`Emissions without abatement: E = ${E} kt a year`, `Émissions sans réduction : E = ${E} kt par an`),
      tx(`Marginal abatement cost of cutting q thousand tonnes: MAC(q) = ${pf(a)}·q (in € per tonne)`, `Coût marginal de réduction de q milliers de tonnes : CMR(q) = ${pf(a)}·q (en € par tonne)`),
      tx(`The government sets a tax of t = ${t} € per tonne, equal to the marginal damage of emissions`, `L'État fixe une taxe de t = ${t} € par tonne, égale au dommage marginal des émissions`)],
    qs: [
      aiQ('e1q1', tx('1. Explain what a negative externality is, and what the polluter pays principle means. (0.5 point)', '1. Expliquez ce qu\'est une externalité négative, et ce que signifie le principe pollueur-payeur. (0,5 point)'), 0.5,
        [tx('A negative externality is a cost imposed on third parties (here, damage from emissions) that the polluter does not pay', 'Une externalité négative est un coût imposé à des tiers (ici, les dégâts des émissions) que le pollueur ne paie pas'),
          tx('The polluter pays principle: the polluter bears the external cost, for example through a tax equal to the marginal damage (Pigou)', 'Principe pollueur-payeur : le pollueur supporte le coût externe, par exemple par une taxe égale au dommage marginal (Pigou)')]),
      numQ('e1q2', tx('2. How many thousand tonnes does the firm abate? It abates until its marginal abatement cost equals the tax. (1 point)', '2. Combien de milliers de tonnes le producteur réduit-il ? Il réduit jusqu\'à ce que son coût marginal soit égal à la taxe. (1 point)'), 1, q, 0.05, 'kt'),
      numQ('e1q3', tx('3. What are the remaining emissions after abatement? (1 point)', '3. Quelles sont les émissions restantes après réduction ? (1 point)'), 1, rem, 0.05, 'kt'),
      numQ('e1q4', tx('4. What is the total abatement cost, the area under the MAC curve up to q? (1.5 points)', '4. Quel est le coût total de réduction, l\'aire sous la courbe CMR jusqu\'à q ? (1,5 point)'), 1.5, cost, 0.5, ek),
      numQ('e1q5', tx('5. What is the tax paid on the remaining emissions? (1 point)', '5. Quelle est la taxe payée sur les émissions restantes ? (1 point)'), 1, tax, 0.5, ek),
      numQ('e1q6', tx('6. What is the firm\'s total cost (abatement cost plus tax)? (1 point)', '6. Quel est le coût total du producteur (coût de réduction plus taxe) ? (1 point)'), 1, total, 0.5, ek),
      aiQ('e1q7', tx('7. Explain why the tax makes the firm abate exactly where its marginal abatement cost equals the tax. Why is this efficient? (1 point)', '7. Expliquez pourquoi la taxe conduit le producteur à réduire jusqu\'au point où son coût marginal égale la taxe. Pourquoi est-ce efficace ? (1 point)'), 1,
        [tx('Each tonne is abated while abating costs less than paying the tax; at q the marginal cost equals the tax', 'Chaque tonne est réduite tant que la réduction coûte moins que la taxe ; en q, le coût marginal égale la taxe'),
          tx('The total cost (abatement plus tax) is the lowest possible for the emissions reduction achieved', 'Le coût total (réduction plus taxe) est le plus bas possible pour la baisse d\x27émissions obtenue'),
          tx('The same result can come from a cap-and-trade market when the allowance price equals the tax', 'Le même résultat peut venir d\x27un marché de quotas (cap-and-trade) quand le prix du quota égale la taxe')])
    ]
  };
}

/* ---------- Exercise 2 families (5 points) ---------- */

// the economy of Francos: nominal and real GDP, the deflator, the CPI and inflation (a grid of answers)
function fGdp(r) {
  const years = [{ p1: between(r, 400, 600, 50), p2: between(r, 30, 60, 5) / 10, q1: between(r, 800, 1200, 100), q2: between(r, 15000, 25000, 1000) }];
  for (let k = 1; k < 3; k++) {
    const p = years[k - 1];
    years.push({ p1: Math.round(p.p1 * (1.02 + r() * 0.18) / 10) * 10, p2: rnd(p.p2 * (0.9 + r() * 0.5), 2),
      q1: Math.round(p.q1 * (0.85 + r() * 0.35) / 50) * 50, q2: Math.round(p.q2 * (0.9 + r() * 0.25) / 1000) * 1000 });
  }
  const base = years[0];
  const nom = years.map(y => y.p1 * y.q1 + y.p2 * y.q2);
  const real = years.map(y => base.p1 * y.q1 + base.p2 * y.q2);
  const def = years.map((y, k) => nom[k] / real[k] * 100);
  const basket = base.p1 * base.q1 + base.p2 * base.q2;
  const cpi = years.map(y => (y.p1 * base.q1 + y.p2 * base.q2) / basket * 100);
  const infl = a => [null, (a[1] / a[0] - 1) * 100, (a[2] / a[1] - 1) * 100];
  const icpi = infl(cpi), idef = infl(def);
  const yrs = ['2022 (base)', '2023', '2024'];
  const cell = (id, text, pts, ans, tol, unit) => numQ(id, text, pts, ans, tol, unit);
  const qs = [], rowsOf = [];
  const rowDef = [
    ['n', tx('1. Nominal GDP (€)', '1. PIB nominal (€)'), nom, 0.25, 1, '€'],
    ['r', tx('2. Real GDP (€)', '2. PIB réel (€)'), real, 0.25, 1, '€'],
    ['d', tx('3. GDP deflator (index)', '3. Déflateur du PIB (indice)'), def, 0.25, 0.05, ''],
    ['c', tx('4. CPI (index)', '4. IPC (indice)'), cpi, 0.25, 0.05, '']];
  for (const [k, label, vals, pts, tol, unit] of rowDef) {
    rowsOf.push({ key: k, label, ids: vals.map((v, j) => { const id = `e2${k}${j}`; qs.push(cell(id, `${label.replace(/^\d\. /, '')} — ${yrs[j]}`, pts, v, tol, unit)); return id; }) });
  }
  const ri = [['ic', tx('5. Inflation with the CPI (%)', '5. Inflation avec l\'IPC (%)'), icpi], ['id', tx('6. Inflation with the GDP deflator (%)', '6. Inflation avec le déflateur du PIB (%)'), idef]];
  for (const [k, label, vals] of ri) {
    rowsOf.push({ key: k, label, ids: vals.map((v, j) => { if (j === 0) return null; const id = `e2${k}${j}`; qs.push(cell(id, `${label.replace(/^\d\. /, '')} — ${yrs[j]}`, 0.25, v, 0.05, '%')); return id; }) });
  }
  qs.push(aiQ('e2q7', tx('7. Compare the CPI and the GDP deflator for 2024. Explain economically why the two figures differ, referring to the structure of the economy of Francos that year. (1 point)',
    '7. Comparez l\'IPC et le déflateur du PIB pour 2024. Expliquez économiquement pourquoi les deux chiffres diffèrent, en vous référant à la structure de l\'économie de Francos cette année-là. (1 point)'), 1,
    [tx('The CPI uses a fixed basket: the consumption quantities of 2022', 'L\x27IPC utilise un panier fixe : les quantités consommées en 2022'),
      tx('The GDP deflator uses the quantities produced in each year, so its weights change with production', 'Le déflateur du PIB utilise les quantités produites chaque année, donc ses pondérations changent avec la production'),
      tx('The two indices differ because their weights differ: 2022 consumption for the CPI, current production for the deflator', 'Les deux indices diffèrent parce que leurs pondérations diffèrent : consommation de 2022 pour l\x27IPC, production courante pour le déflateur')]));
  return {
    key: 'gdp',
    title: tx('Exercise 2 (5 points)', 'Exercice 2 (5 points)'), pts: 5,
    lead: tx('You are analysing the fictional economy of “Francos”, a small country that produces and consumes only two goods: electric scooters (a manufactured good) and avocados (a food product). The table gives price and production data for 2022 (base), 2023 and 2024. To calculate the CPI, assume the representative household\'s basket is fixed and corresponds to the quantities consumed in 2022. Round your calculations to two decimal places.',
      'Vous analysez l\'économie fictive de « Francos », un petit pays qui ne produit et ne consomme que deux biens : des trottinettes électriques (un bien manufacturé) et des avocats (un produit alimentaire). Le tableau donne les prix et les productions de 2022 (base), 2023 et 2024. Pour calculer l\'IPC, supposez que le panier du ménage représentatif est fixe et correspond aux quantités consommées en 2022. Arrondissez vos calculs à deux décimales.'),
    list: null,
    table: { head: [tx('Data', 'Données'), ...yrs], rows: [
      [tx('Price of an electric scooter (€)', 'Prix d\'une trottinette électrique (€)'), ...years.map(y => nf(y.p1, 0))],
      [tx('Price of 1 kg of avocados (€)', 'Prix d\'1 kg d\'avocats (€)'), ...years.map(y => nf(y.p2, 2))],
      [tx('Electric scooters produced', 'Trottinettes produites'), ...years.map(y => nf(y.q1, 0))],
      [tx('Avocados produced (kg)', 'Avocats produits (kg)'), ...years.map(y => nf(y.q2, 0))]] },
    grid: { head: [tx('Answers', 'Réponses'), ...yrs], rows: rowsOf },
    qs
  };
}

// the labour market: labour force, unemployment and participation rates, change in the unemployed, the type of unemployment
function fLabour(r) {
  const wap22 = between(r, 40000, 45000, 500), part22 = pickR(r, [0.70, 0.72, 0.74]), u22 = pickR(r, [0.06, 0.07, 0.08, 0.09]);
  const L22 = Math.round(wap22 * part22), U22 = Math.round(L22 * u22), E22 = L22 - U22;
  const wap23 = Math.round(wap22 * (1 + between(r, 2, 10) / 1000)), L23 = Math.round(wap23 * (part22 + pickR(r, [-0.01, 0, 0.01]))),
    U23 = Math.round(L23 * (u22 + pickR(r, [-0.01, 0.01, 0.02]))), E23 = L23 - U23;
  const k = n => nf(n, 0);
  const ur22 = U22 / L22 * 100, ur23 = U23 / L23 * 100, pr23 = L23 / wap23 * 100, er23 = E23 / wap23 * 100;
  const kind = tx('thousands', 'milliers');
  return {
    key: 'lab',
    title: tx('Exercise 2 (5 points)', 'Exercice 2 (5 points)'), pts: 5,
    lead: tx(`The fictional economy of “Lamara” in 2022 and 2023. The table gives figures in ${kind} for people aged 15 to 64. The labour force is the employed plus the unemployed. Round your answers to two decimal places.`,
      `L'économie fictive de « Lamara » en 2022 et 2023. Le tableau donne des chiffres en ${kind} pour les personnes de 15 à 64 ans. La population active est la somme des personnes en emploi et des chômeurs. Arrondissez vos réponses à deux décimales.`),
    list: null,
    table: { head: [tx('Data (thousands)', 'Données (milliers)'), '2022', '2023'], rows: [
      [tx('Working-age population', 'Population en âge de travailler'), k(wap22), k(wap23)],
      [tx('Employed', 'Personnes en emploi'), k(E22), k(E23)],
      [tx('Unemployed', 'Chômeurs'), k(U22), k(U23)]] },
    grid: null,
    qs: [
      numQ('e2q1', tx('1. What is the labour force in 2023 (thousands)? (0.75 point)', '1. Quelle est la population active en 2023 (milliers) ? (0,75 point)'), 0.75, L23, 1, ''),
      numQ('e2q2', tx('2. What is the unemployment rate in 2022 (%)? (0.75 point)', '2. Quel est le taux de chômage en 2022 (%) ? (0,75 point)'), 0.75, ur22, 0.05, '%'),
      numQ('e2q3', tx('3. What is the unemployment rate in 2023 (%)? (0.75 point)', '3. Quel est le taux de chômage en 2023 (%) ? (0,75 point)'), 0.75, ur23, 0.05, '%'),
      numQ('e2q4', tx('4. What is the participation rate in 2023 (labour force / working-age population, %)? (0.75 point)', '4. Quel est le taux d\'activité en 2023 (population active / population en âge de travailler, %) ? (0,75 point)'), 0.75, pr23, 0.05, '%'),
      numQ('e2q5', tx('5. What is the employment-to-population ratio in 2023 (%)? (0.75 point)', '5. Quel est le taux d\'emploi en 2023 (personnes en emploi / population en âge de travailler, %) ? (0,75 point)'), 0.75, er23, 0.05, '%'),
      numQ('e2q6', tx('6. By how many thousand did the number of unemployed change between 2022 and 2023 (negative = fall)? (0.5 point)', '6. De combien de milliers le nombre de chômeurs a-t-il varié entre 2022 et 2023 (négatif = baisse) ? (0,5 point)'), 0.5, U23 - U22, 1, ''),
      aiQ('e2q7', tx(`7. The unemployed went from ${k(U22)} to ${k(U23)} thousand while the labour force went from ${k(L22)} to ${k(L23)} thousand. Which type of unemployment (frictional, structural or cyclical) does this suggest, and why? (0.75 point)`,
        `7. Les chômeurs sont passés de ${k(U22)} à ${k(U23)} milliers, tandis que la population active est passée de ${k(L22)} à ${k(L23)} milliers. Quel type de chômage (frictionnel, structurel ou conjoncturel) cela suggère-t-il, et pourquoi ? (0,75 point)`), 0.75,
        [tx('Cyclical unemployment rises with a slowdown of demand and output, when job creation falls', 'Le chômage conjoncturel augmente avec le ralentissement de la demande et de la production, quand les créations d\x27emplois baissent'),
          tx('Frictional unemployment is short spells while changing jobs; structural unemployment is a mismatch of skills or sectors and lasts longer', 'Le chômage frictionnel correspond à de courtes périodes de changement d\x27emploi ; le chômage structurel est un décalage de compétences ou de secteurs et dure plus longtemps'),
          tx('The answer should use the change in the number of unemployed and in the labour force given in the question', 'La réponse doit utiliser la variation du nombre de chômeurs et de la population active donnée dans l\x27énoncé')])
    ]
  };
}

// growth and purchasing power parity: growth rates, GDP per capita, years to double, the PPP exchange rate
function fGrowth(r) {
  const Y22 = between(r, 1200, 2000, 50), g1 = between(r, 10, 40, 5) / 1000, g2 = between(r, 5, 35, 5) / 1000;
  const Y23 = Math.round(Y22 * (1 + g1) * 10) / 10, Y24 = Math.round(Y23 * (1 + g2) * 10) / 10;
  const P22 = between(r, 30, 60, 1), P23 = Math.round(P22 * 1.005 * 10) / 10, P24 = Math.round(P23 * 1.005 * 10) / 10;
  const pe = between(r, 35, 60, 5) / 10, pu = between(r, 40, 65, 5) / 10;
  const ppp = pe / pu, mkt = rnd(ppp * (1 + pickR(r, [-0.1, 0.1, 0.15, -0.05])), 2);
  const g23 = (Y23 / Y22 - 1) * 100, g24 = (Y24 / Y23 - 1) * 100;
  const pc = Y24 / P24 * 1000, years = Math.log(2) / Math.log(1 + g2 * 1), dev = (mkt / ppp - 1) * 100;
  return {
    key: 'gro',
    title: tx('Exercise 2 (5 points)', 'Exercice 2 (5 points)'), pts: 5,
    lead: tx('The fictional economy of “Lamara”: real GDP in billions of euros (2022 prices) and population in millions. Round your answers to two decimal places.',
      'L\'économie fictive de « Lamara » : PIB réel en milliards d\'euros (prix de 2022) et population en millions. Arrondissez vos réponses à deux décimales.'),
    list: [tx(`A basket of goods costs €${pf(pe)} in Lamara and $${pf(pu)} in the United States`, `Un panier de biens coûte ${pf(pe)} € à Lamara et ${pf(pu)} $ aux États-Unis`),
      tx(`The market exchange rate is €${pf(mkt)} for $1`, `Le taux de change du marché est de ${pf(mkt)} € pour 1 $`)],
    table: { head: [tx('Data', 'Données'), '2022', '2023', '2024'], rows: [
      [tx('Real GDP (€ bn)', 'PIB réel (Md €)'), nf(Y22, 1), nf(Y23, 1), nf(Y24, 1)],
      [tx('Population (millions)', 'Population (millions)'), nf(P22, 1), nf(P23, 1), nf(P24, 1)]] },
    grid: null,
    qs: [
      numQ('e2q1', tx('1. What is the real GDP growth rate in 2023 (%)? (0.75 point)', '1. Quel est le taux de croissance du PIB réel en 2023 (%) ? (0,75 point)'), 0.75, g23, 0.05, '%'),
      numQ('e2q2', tx('2. What is the real GDP growth rate in 2024 (%)? (0.75 point)', '2. Quel est le taux de croissance du PIB réel en 2024 (%) ? (0,75 point)'), 0.75, g24, 0.05, '%'),
      numQ('e2q3', tx('3. What is GDP per capita in 2024, in euros? (GDP in € bn / population in millions × 1,000) (0.75 point)', '3. Quel est le PIB par habitant en 2024, en euros ? (PIB en Md € / population en millions × 1 000) (0,75 point)'), 0.75, pc, 1, '€'),
      numQ('e2q4', tx(`4. At the 2024 growth rate (${nf(g2 * 100, 1)}%), how many years does real GDP take to double? Use ln 2 / ln (1 + g). (0.5 point)`,
        `4. Au taux de croissance de 2024 (${nf(g2 * 100, 1)} %), combien d'années faut-il au PIB réel pour doubler ? Utilisez ln 2 / ln (1 + g). (0,5 point)`), 0.5, years, 0.1, tx('years', 'ans')),
      numQ('e2q5', tx('5. What is the PPP exchange rate, in euros per dollar? (0.75 point)', '5. Quel est le taux de change PPA, en euros par dollar ? (0,75 point)'), 0.75, ppp, 0.01, '€ / $'),
      numQ('e2q6', tx('6. By how much is the market rate above (+) or below (−) the PPP rate, in %? (market ÷ PPP − 1) (0.5 point)', '6. De combien le taux du marché est-il au-dessus (+) ou en dessous (−) du taux PPA, en % ? (marché ÷ PPA − 1) (0,5 point)'), 0.5, dev, 0.05, '%'),
      aiQ('e2q7', tx('7. Give two reasons why GDP per capita is an incomplete measure of living standards. (1 point)', '7. Donnez deux raisons pour lesquelles le PIB par habitant est une mesure incomplète du niveau de vie. (1 point)'), 1,
        [tx('GDP hides inequality: the average says nothing about how income is shared', 'Le PIB masque les inégalités : la moyenne ne dit rien de la répartition des revenus'),
          tx('It ignores unpaid work, household production and the informal economy', 'Il ignore le travail non rémunéré, la production domestique et l\x27économie informelle'),
          tx('It ignores environmental damage and the depletion of natural resources', 'Il ignore les dégâts environnementaux et l\x27épuisement des ressources naturelles'),
          tx('It says little about well-being, health, education and leisure (the Human Development Index covers some of these)', 'Il dit peu du bien-être, de la santé, de l\x27éducation et des loisirs (l\x27indice de développement humain en couvre une partie)')])
    ]
  };
}

// the families of each exercise: one of each is drawn for the paper
const EX1_FAMILIES = [fOpen, fMultiplier, fInflation, fClimate];
const EX2_FAMILIES = [fGdp, fLabour, fGrowth];

/* ---------- Part 2: eleven essay topics. Each draws its figures from the seed and comes with the key ideas the AI marks against. */
const TOPICS = [
  r => { const s = between(r, 15, 25), d = between(r, 3, 12); return {
    en: `In a fictional economy, households save ${s}% of their disposable income and spend the rest. Investment fell by ${d}% over the last year as interest rates rose. Drawing on the Keynesian and classical explanations, analyse how the split of income between consumption and saving, together with investment, influences economic growth. Briefly discuss the limits of these theories in the current economic context.`,
    fr: `Dans une économie fictive, les ménages épargnent ${s} % de leur revenu disponible et dépensent le reste. L'investissement a reculé de ${d} % sur un an, les taux d'intérêt ayant monté. En vous appuyant sur les explications keynésienne et classique, analysez comment la répartition du revenu entre consommation et épargne, ainsi que l'investissement, influencent la croissance économique. Discutez brièvement les limites de ces théories dans le contexte économique actuel.`,
    ideas: [tx('Keynes: consumption depends on current income; saving leaks out of the circular flow and lowers demand', 'Keynes : la consommation dépend du revenu courant ; l\x27épargne fuit hors du circuit et réduit la demande'),
      tx('Classical: saving finances investment through the interest rate; more saving lowers the rate and raises investment', 'Classique : l\x27épargne finance l\x27investissement par le taux d\x27intérêt ; plus d\x27épargne baisse le taux et accroît l\x27investissement'),
      tx('Investment is a component of aggregate demand and adds productive capacity, which drives long-run growth', 'L\x27investissement est une composante de la demande globale et ajoute de la capacité productive, ce qui porte la croissance de long terme'),
      tx('The paradox of thrift: if everyone saves more, demand falls in the short run (Keynesian)', 'Paradoxe de l\x27épargne : si tout le monde épargne davantage, la demande baisse à court terme (keynésien)'),
      tx('Limit: the saving-investment link of the classical view weakens when rates are low or when banks lend without saving', 'Limite : le lien épargne-investissement de la vision classique s\x27affaiblit quand les taux sont bas ou quand les banques prêtent sans épargne'),
      tx('Limit: the short-run Keynesian view ignores supply constraints and long-run drivers such as productivity and innovation', 'Limite : la vision keynésienne de court terme ignore les contraintes d\x27offre et les moteurs de long terme comme la productivité et l\x27innovation')] }; },
  r => { const k = between(r, 0.5, 3, 0.25); return {
    en: `The central bank raised its key interest rate by ${k} percentage points. Households saved more and investment slowed. Analyse, with the Keynesian and classical views, how interest rates affect saving, investment and economic growth. Briefly discuss the limits of these two views.`,
    fr: `La banque centrale a relevé son taux directeur de ${pf(k)} point(s) de pourcentage. Les ménages ont davantage épargné et l'investissement a ralenti. Analysez, avec les analyses keynésienne et classique, comment les taux d'intérêt influencent l'épargne, l'investissement et la croissance économique. Discutez brièvement les limites de ces deux analyses.`,
    ideas: [tx('Classical: a higher interest rate raises saving and lowers consumption today', 'Classique : un taux d\x27intérêt plus élevé accroît l\x27épargne et réduit la consommation d\x27aujourd\x27hui'),
      tx('Classical: a higher rate makes investment more expensive, so investment falls', 'Classique : un taux plus élevé rend l\x27investissement plus cher, donc l\x27investissement baisse'),
      tx('Keynesian: rates act on investment and so on aggregate demand and growth, more than on consumption in the short run', 'Keynésien : les taux agissent sur l\x27investissement, donc sur la demande globale et la croissance, plus que sur la consommation à court terme'),
      tx('Investment adds productive capacity; a slowdown in investment lowers long-run growth', 'L\x27investissement ajoute de la capacité productive ; un ralentissement de l\x27investissement réduit la croissance de long terme'),
      tx('Limit: the classical link between saving and investment through the rate may fail in a recession', 'Limite : le lien classique entre épargne et investissement par le taux peut échouer en récession'),
      tx('Limit: the Keynesian short-run view ignores supply constraints and long-run growth drivers', 'Limite : la vision keynésienne de court terme ignore les contraintes d\x27offre et les moteurs de la croissance de long terme')] }; },
  r => { const g = between(r, 10, 50, 5), c = pickR(r, [0.6, 0.7, 0.8]); return {
    en: `The government raises its spending by ${g} billion euros. Households' marginal propensity to consume is ${pf(c)}. Analyse, with the Keynesian multiplier and the classical view, the effect of this spending on income, saving and growth. Discuss the limits of this reasoning.`,
    fr: `Le gouvernement augmente ses dépenses de ${g} milliards d'euros. La propension marginale à consommer des ménages est de ${pf(c)}. Analysez, avec le multiplicateur keynésien et la vision classique, l'effet de ces dépenses sur le revenu, l'épargne et la croissance. Discutez les limites de ce raisonnement.`,
    ideas: [tx('Keynesian: extra spending raises demand and income by a multiple, 1 / (1 − c)', 'Keynésien : une dépense supplémentaire accroît la demande et le revenu par un multiple, 1 / (1 − c)'),
      tx('The multiplier depends on the marginal propensity to consume: a higher c gives a larger multiplier', 'Le multiplicateur dépend de la propension marginale à consommer : un c plus élevé donne un multiplicateur plus grand'),
      tx('Part of the extra income is saved and leaks out of the circular flow, which reduces the multiplier', 'Une partie du revenu supplémentaire est épargnée et fuit hors du circuit, ce qui réduit le multiplicateur'),
      tx('Classical: public spending competes with private investment (crowding out), especially at full employment', 'Classique : les dépenses publiques concurrencent l\x27investissement privé (effet d\x27éviction), surtout au plein emploi'),
      tx('Limit: the multiplier ignores how the spending is financed, by taxes or by debt', 'Limite : le multiplicateur ignore le mode de financement de la dépense, par l\x27impôt ou par la dette'),
      tx('Limit: the multiplier assumes unused capacity and fixed prices; at full employment its effect is much smaller', 'Limite : le multiplicateur suppose des capacités inutilisées et des prix fixes ; au plein emploi, son effet est bien plus faible')] }; },
  r => { const u = between(r, 4, 9); return {
    en: `In this economy, prices and wages adjust freely, and unemployment is ${u}%. Some economists say the economy returns to full employment by itself; others say demand must be supported. Using Say's law, the loanable funds view and the Keynesian theory, analyse how saving, investment and demand determine output. Briefly discuss the limits of these views.`,
    fr: `Dans cette économie, les prix et les salaires s'ajustent librement, et le chômage est de ${u} %. Certains économistes disent que l'économie retrouve seule le plein emploi ; d'autres que la demande doit être soutenue. En vous appuyant sur la loi de Say, la théorie des fonds prêtables et la théorie keynésienne, analysez comment l'épargne, l'investissement et la demande déterminent la production. Discutez brièvement les limites de ces analyses.`,
    ideas: [tx('Say\'s law: supply creates its own demand, so output tends to full employment', 'Loi de Say : l\'offre crée sa propre demande, donc la production tend vers le plein emploi'),
      tx('Loanable funds: saving is lent to firms through the interest rate, which balances saving and investment', 'Fonds prêtables : l\x27épargne est prêtée aux entreprises via le taux d\x27intérêt, qui équilibre épargne et investissement'),
      tx('Keynesian: demand can fall short of supply, so the economy can stay below full employment', 'Keynésien : la demande peut être inférieure à l\x27offre, donc l\x27économie peut rester sous le plein emploi'),
      tx('Sticky prices and wages slow the self-correction of the classical model', 'Des prix et salaires rigides ralentissent l\x27autocorrection du modèle classique'),
      tx('Limit: the classical model assumes flexible prices and full information, which rarely hold in a recession', 'Limite : le modèle classique suppose des prix flexibles et une information complète, rarement vraies en récession'),
      tx('Limit: the Keynesian view explains short-run unemployment well but says less about long-run growth', 'Limite : la vision keynésienne explique bien le chômage de court terme, mais dit moins de choses sur la croissance de long terme')] }; },
  r => { const pi = between(r, 2, 8), u = between(r, 4, 9); return {
    en: `Consumer prices rose by ${pi}% over the year while unemployment stood at ${u}%. Using the quantity theory of money and the Phillips curve, analyse the causes of inflation and the trade-off with unemployment. Briefly discuss the limits of these two approaches.`,
    fr: `Les prix à la consommation ont augmenté de ${pi} % sur l'année, tandis que le chômage s'établissait à ${u} %. En vous appuyant sur la théorie quantitative de la monnaie et la courbe de Phillips, analysez les causes de l'inflation et l'arbitrage avec le chômage. Discutez brièvement les limites de ces deux approches.`,
    ideas: [tx('Quantity theory: MV = PY, so money growth faster than output raises prices', 'Théorie quantitative : MV = PY, donc une croissance de la monnaie plus rapide que la production fait monter les prix'),
      tx('The quantity theory assumes velocity and output are stable, which may not hold in the short run', 'La théorie quantitative suppose la vitesse et la production stables, ce qui peut ne pas tenir à court terme'),
      tx('Phillips curve: inflation and unemployment move in opposite directions in the short run', 'Courbe de Phillips : inflation et chômage évoluent en sens inverse à court terme'),
      tx('Two causes: demand-led inflation (strong demand) and cost-push inflation (wages or energy costs)', 'Deux causes : l\x27inflation par la demande (forte demande) et l\x27inflation par les coûts (salaires ou coûts de l\x27énergie)'),
      tx('Limit: the Phillips trade-off broke down in the 1970s, when inflation and unemployment rose together (stagflation)', 'Limite : l\x27arbitrage de Phillips s\x27est effondré dans les années 1970, quand inflation et chômage ont monté ensemble (stagflation)'),
      tx('Limit: expectations of future inflation change how wages and prices move, which the simple curve ignores', 'Limite : les anticipations d\x27inflation modifient la façon dont salaires et prix évoluent, ce que la courbe simple ignore')] }; },
  r => { const u = between(r, 6, 12); return {
    en: `In this economy, ${u}% of the labor force is unemployed and wages do not fall. Analyse, with the classical and Keynesian views, why unemployment exists and which policies can reduce it. Briefly discuss the limits of these views today.`,
    fr: `Dans cette économie, ${u} % de la population active est au chômage et les salaires ne baissent pas. Analysez, avec les analyses classique et keynésienne, pourquoi le chômage existe et quelles politiques peuvent le réduire. Discutez brièvement les limites de ces analyses aujourd'hui.`,
    ideas: [tx('Classical: unemployment is voluntary or frictional, and falls when real wages adjust', 'Classique : le chômage est volontaire ou frictionnel, et baisse quand les salaires réels s\x27ajustent'),
      tx('Classical: minimum wages and generous benefits keep wages above the market level, which causes unemployment', 'Classique : le salaire minimum et des allocations généreuses maintiennent les salaires au-dessus du niveau de marché, ce qui crée du chômage'),
      tx('Keynesian: involuntary unemployment comes from insufficient demand for goods and labor', 'Keynésien : le chômage involontaire vient d\x27une demande insuffisante de biens et de travail'),
      tx('Keynesian policy: public spending or lower taxes raise demand and employment in a recession', 'Politique keynésienne : dépenses publiques ou baisse d\x27impôts relancent la demande et l\x27emploi en récession'),
      tx('Limit: frictional and structural unemployment need training, matching and reforms, not only demand', 'Limite : le chômage frictionnel et structurel demande formation, appariement et réformes, pas seulement de la demande'),
      tx('Limit: debt-financed stimulus has limits, and labor market reforms have distributional effects', 'Limite : la relance financée par la dette a des limites, et les réformes du marché du travail ont des effets redistributifs')] }; },
  r => { const s = between(r, 10, 25), n = between(r, 1, 3); return {
    en: `Over ten years, this economy saves ${s}% of its income, and its labor force grows by ${n}% a year. Using the classical growth view and Keynesian ideas, analyse what drives long-run economic growth. Briefly discuss the limits of these theories.`,
    fr: `Sur dix ans, cette économie épargne ${s} % de son revenu, et sa population active croît de ${n} % par an. En vous appuyant sur la vision classique de la croissance et sur les idées keynésiennes, analysez ce qui porte la croissance économique à long terme. Discutez brièvement les limites de ces théories.`,
    ideas: [tx('Saving finances investment, which raises the capital stock and output per worker', 'L\x27épargne finance l\x27investissement, qui accroît le stock de capital et la production par travailleur'),
      tx('Diminishing returns to capital: each extra unit of capital adds less output over time', 'Rendements décroissants du capital : chaque unité supplémentaire ajoute moins de production dans le temps'),
      tx('Productivity growth from technical progress and innovation sustains growth in the long run', 'La hausse de productivité, issue du progrès technique et de l\x27innovation, soutient la croissance de long terme'),
      tx('Keynesian: in the short run, growth depends on demand and on the use of existing capacity', 'Keynésien : à court terme, la croissance dépend de la demande et de l\x27utilisation des capacités existantes'),
      tx('Limit: growth models often assume full employment, which does not hold in recessions', 'Limite : les modèles de croissance supposent souvent le plein emploi, qui ne tient pas en récession'),
      tx('Limit: growth also depends on institutions, education and natural resources, not only on saving and investment', 'Limite : la croissance dépend aussi des institutions, de l\x27éducation et des ressources naturelles, pas seulement de l\x27épargne et de l\x27investissement')] }; },
  r => { const d = between(r, 80, 120, 5), bd = between(r, 2, 6); return {
    en: `Public debt is ${d}% of GDP and the budget deficit is ${bd}% of GDP. Using the classical view of crowding out and the Keynesian view of fiscal policy, analyse the effects of public debt on saving, investment and growth. Briefly discuss the limits of these views.`,
    fr: `La dette publique représente ${d} % du PIB et le déficit budgétaire ${bd} % du PIB. En vous appuyant sur l'effet d'éviction de la vision classique et sur la politique budgétaire keynésienne, analysez les effets de la dette publique sur l'épargne, l'investissement et la croissance. Discutez brièvement les limites de ces analyses.`,
    ideas: [tx('Classical: public borrowing absorbs saving, raising interest rates and reducing private investment (crowding out)', 'Classique : l\x27emprunt public absorbe l\x27épargne, fait monter les taux et réduit l\x27investissement privé (effet d\x27éviction)'),
      tx('Ricardian equivalence: households may save more in anticipation of future taxes, which weakens the effect', 'Équivalence ricardienne : les ménages peuvent épargner davantage en anticipation d\x27impôts futurs, ce qui affaiblit l\x27effet'),
      tx('Keynesian: in a recession, deficit spending supports demand and income, so the effect on growth can be positive', 'Keynésien : en récession, le déficit soutient la demande et le revenu, donc l\x27effet sur la croissance peut être positif'),
      tx('Debt service and higher interest rates can slow growth in the long run', 'Le service de la dette et des taux plus élevés peuvent freiner la croissance à long terme'),
      tx('Limit: crowding out depends on full employment, which often does not hold in a recession', 'Limite : l\x27effet d\x27éviction dépend du plein emploi, qui souvent ne tient pas en récession'),
      tx('Limit: the effects depend on how the debt is financed and what it is spent on, which simple models ignore', 'Limite : les effets dépendent du financement de la dette et de l\x27usage des dépenses, que les modèles simples ignorent')] }; },
  r => { const s = between(r, 10, 16), s2 = s + between(r, 2, 5); return {
    en: `Household consumption fell as saving rose from ${s}% to ${s2}% of disposable income. Using Keynes' consumption function and the paradox of thrift, analyse how this change affects output. Compare with the classical view of saving, and discuss the limits.`,
    fr: `La consommation des ménages a reculé lorsque l'épargne est passée de ${s} % à ${s2} % du revenu disponible. En vous appuyant sur la fonction de consommation de Keynes et le paradoxe de l'épargne, analysez l'effet de ce changement sur la production. Comparez avec la vision classique de l'épargne et discutez les limites.`,
    ideas: [tx('Keynes\' consumption function: consumption depends on disposable income, so saving rises when income rises', 'Fonction de consommation de Keynes : la consommation dépend du revenu disponible, donc l\'épargne augmente quand le revenu augmente'),
      tx('Paradox of thrift: if everyone saves more, demand and income fall, and total saving may not rise', 'Paradoxe de l\x27épargne : si tout le monde épargne davantage, demande et revenu baissent, et l\x27épargne totale peut ne pas augmenter'),
      tx('Classical view: higher saving lowers the interest rate and finances investment, so output is not hurt', 'Vision classique : une épargne plus haute baisse le taux d\x27intérêt et finance l\x27investissement, donc la production n\x27en souffre pas'),
      tx('Limit: the classical view assumes the interest rate balances saving and investment, which may fail in a recession', 'Limite : la vision classique suppose que le taux équilibre épargne et investissement, ce qui peut échouer en récession'),
      tx('Limit: the Keynesian short-run analysis ignores the long-run benefit of saving for investment and growth', 'Limite : l\x27analyse keynésienne de court terme ignore le bénéfice de long terme de l\x27épargne pour l\x27investissement et la croissance'),
      tx('Limit: the paradox of thrift depends on unused capacity and sticky prices', 'Limite : le paradoxe de l\x27épargne suppose des capacités inutilisées et des prix rigides')] }; },
  r => { const q = between(r, 10, 40, 5); return {
    en: `A factory's emissions impose a cost of ${q} million euros a year on its neighbours, who do not pay for it. Analyse, using the Pigouvian tax and a cap-and-trade carbon market, how to correct this negative externality. Discuss the limits of market instruments for climate and biodiversity.`,
    fr: `Les émissions d'une usine imposent un coût de ${q} millions d'euros par an à ses voisins, qui n'en paient rien. Analysez, en vous appuyant sur la taxe pigouvienne et sur un marché carbone de type cap-and-trade, comment corriger cette externalité négative. Discutez les limites des instruments de marché pour le climat et la biodiversité.`,
    ideas: [tx('A negative externality is a cost borne by third parties; the market price ignores it, so there is too much pollution', 'Une externalité négative est un coût supporté par des tiers ; le prix de marché l\x27ignore, donc il y a trop de pollution'),
      tx('Pigouvian tax: a tax equal to the marginal external damage makes the polluter pay and internalises the externality', 'Taxe pigouvienne : une taxe égale au dommage externe marginal fait payer le pollueur et internalise l\x27externalité'),
      tx('Cap-and-trade: a fixed cap with tradable allowances sets the quantity and lets the price find the cheapest abatement', 'Cap-and-trade : un plafond fixe avec des quotas échangeables fixe la quantité et laisse le prix trouver la réduction la moins chère'),
      tx('Coase: with clear property rights and low transaction costs, bargaining can correct the externality', 'Coase : avec des droits de propriété clairs et de faibles coûts de transaction, la négociation peut corriger l\x27externalité'),
      tx('Limit: damage is hard to measure, and the tax or cap may be politically hard to set at the right level', 'Limite : le dommage est difficile à mesurer, et la taxe ou le plafond peut être politiquement difficile à fixer au bon niveau'),
      tx('Limit: tragedy of the commons and biodiversity loss involve irreversible, global effects that market prices capture poorly', 'Limite : la tragédie des communs et la perte de biodiversité impliquent des effets irréversibles et globaux que les prix de marché captent mal')] }; },
  r => { const g = between(r, 15, 35, 5); return {
    en: `GDP grew by ${g}% over the last decade, while natural resources were depleted and emissions rose. Analyse, with the concept of sustainable development, what GDP measures and what it misses. Discuss the difference between weak and strong sustainability and the limits of each view.`,
    fr: `Le PIB a augmenté de ${g} % sur la dernière décennie, tandis que les ressources naturelles s'épuisaient et que les émissions augmentaient. Analysez, à l'aide du concept de développement durable, ce que mesure le PIB et ce qu'il ignore. Discutez la différence entre soutenabilité faible et forte, et les limites de chaque vision.`,
    ideas: [tx('GDP measures the flow of production and income; it does not subtract the depletion of natural capital', 'Le PIB mesure le flux de production et de revenu ; il ne déduit pas l\x27épuisement du capital naturel'),
      tx('Sustainable development rests on three objectives: economic, social and environmental', 'Le développement durable repose sur trois objectifs : économique, social et environnemental'),
      tx('Weak sustainability (Solow, Stiglitz): natural capital can be replaced by produced or human capital, so growth can be sustainable', 'Soutenabilité faible (Solow, Stiglitz) : le capital naturel peut être remplacé par du capital produit ou humain, donc la croissance peut être soutenable'),
      tx('Strong sustainability: some natural capital is irreplaceable, so the precautionary principle applies', 'Soutenabilité forte : une partie du capital naturel est irremplaçable, donc le principe de précaution s\x27applique'),
      tx('Limit: the substitution assumption of weak sustainability is doubtful for ecosystems and climate', 'Limite : l\x27hypothèse de substitution de la soutenabilité faible est douteuse pour les écosystèmes et le climat'),
      tx('Limit: alternative indicators such as the HDI or green accounts are harder to measure and compare across countries', 'Limite : les indicateurs alternatifs (IDH, comptes verts) sont plus difficiles à mesurer et à comparer entre pays')] }; }
];

/* a paper: one family of each exercise and one essay topic, all from the seed */
function paperOf(seed) {
  const r = rng(seed);
  const ex1 = pickR(r, EX1_FAMILIES)(r), ex2 = pickR(r, EX2_FAMILIES)(r);
  const k = Math.floor(r() * TOPICS.length), essay = TOPICS[k](r);
  return { seed, ex1, ex2, topic: k, essay };
}

/* every question of the paper, in order, with its points: ex1, ex2 and the essay ('essay', 8 points) */
function itemsOf(p, lang) {
  const tt = (en, fr) => (lang === 'fr' ? fr : en);
  const ess = { id: 'essay', kind: 'ai', pts: 8, text: lang === 'fr' ? p.essay.fr : p.essay.en, ideas: p.essay.ideas };
  return [...p.ex1.qs, ...p.ex2.qs, ess];
}

/* the numbers are checked: the points of each right one; the tolerance is the question's own */
function gradeNumeric(items, ans) {
  const out = {};
  for (const it of items) if (it.kind === 'num') {
    const v = parseNum(ans[it.id]);
    out[it.id] = v != null && Math.abs(v - it.ans) <= it.tol ? it.pts : 0;
  }
  return out;
}
/* the AI's marks of the written answers: points = max × the mean of the key ideas (1, 0.5 or 0 each) */
const writtenPts = (it, res) => {
  const g = res && res.find(x => x.id === it.id);
  return g ? it.pts * g.ideas.reduce((s, v) => s + v, 0) / g.ideas.length : 0;
};

/* the written answers go to the marker. The key ideas stay on the server: the page sends the family and the question id. */
async function gradeWritten(lang, items, ans, paper) {
  const keyOf = id => id === 'essay' ? 'essay' : (paper.ex1.qs.some(q => q.id === id) ? paper.ex1.key : paper.ex2.key);
  const list = items.filter(it => it.kind === 'ai').map(it => {
    const o = { key: keyOf(it.id), id: it.id, answer: ans[it.id] || '' };
    if (it.id === 'essay') o.topic = paper.topic;
    return o;
  });
  const headers = { 'content-type': 'application/json' };
  try { const tok = window.RH && RH.auth && await RH.auth.token(); if (tok) headers.authorization = 'Bearer ' + tok; } catch (e) {}
  const r = await fetch('/api/exam', { method: 'POST', headers, body: JSON.stringify({ lang, items: list }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(j.results)) throw new Error(j.message || 'marking');
  return j.results;
}
