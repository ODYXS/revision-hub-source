/* Macroeconomics: the cheat sheet's key points, chapter by chapter (RH.learn.sheet, base/learnkit.js). Condensed from the Learn sections, nothing added:
   a change in a Learn section is checked here too. The formulas are not repeated: they come from FORMULAS (m1_data.js). French lines: i18n/fr/80_macro.txt. */
const SHEET = {
  c2: [
    'An aggregate adds up individual quantities to measure something at national level. GDP is the most studied.',
    'GDP is calculated in three ways (production, income, expenditure): each measures the same circular flow.',
    'Counting value added avoids counting the same value twice.',
    'Total supply equals total demand. X − M is the balance of trade: positive is a surplus, negative a deficit.',
    'Leakages (S, T, M) leave the circular flow; injections (I, G, X) bring demand back to firms.',
  ],
  c3: [
    'Keynes: consumption depends on current disposable income, and rises by less than income. Saving is what is left.',
    'When disposable income rises, the APC falls and the APS rises.',
    'Below the break-even income households dissave; above it they start to save.',
    'Fisher: households choose between consuming now and later. The higher the interest rate, the stronger the incentive to save.',
    'A lower interest rate encourages investment, and a change in investment brings a larger change in income (the multiplier).',
  ],
  c4: [
    'Slowdown: growth falls but stays positive. Recession (INSEE): at least two consecutive quarters of falling GDP. Depression: a recession that lasts several years.',
    'GDP follows the territory, GNP the nationality.',
    'Nominal GDP is at current prices, real GDP at constant prices: real GDP is the best measure to compare growth over time.',
    'PPP converts GDP into one unit to compare countries, taking the cost of living into account.',
    'GDP leaves out household work, volunteering, the underground economy and the cost of pollution. The HDI adds health and education to income.',
    'Schumpeter: innovations arrive in clusters and drive growth through creative destruction.',
  ],
  c5: [
    'Inflation: a general and sustained increase in prices, so money loses purchasing power.',
    'Disinflation: prices rise more slowly. Deflation: prices fall. Stagflation: high inflation with low growth or recession.',
    'With V and Y fixed, the price level depends on the money supply.',
    'Four causes: demand-led, cost-push, the money supply, and strategic inflation.',
    'Phillips curve: low unemployment goes with higher inflation, high unemployment with lower inflation.',
    'Keynesians see a trade-off between the two. For monetarists it fails in the long term, so monetary policy belongs to an independent central bank.',
  ],
  c6: [
    'Unemployed: without a job, available for work and actively seeking it.',
    'Frictional: people between two jobs. Structural: the economy changes. Cyclical: not enough demand.',
    'Frictional and structural unemployment make up natural unemployment.',
    'Passive policies pay compensation. Active policies act on labor supply (training) and labor demand (subsidies, exemptions).',
    'Classical view: wages adjust and bring back full employment, so unemployment is voluntary or frictional. Remedy: lower labor costs.',
    'Keynesian view: effective demand sets employment, so unemployment can be involuntary. Remedy: support demand.',
  ],
  c7: [
    'Budget: receipts above expenses give a surplus, below a deficit. Debt adds up past deficits minus past surpluses.',
    'An income tax reduces the quantity of labor employed and potential GDP. The gap between before-tax and after-tax wages is the tax wedge.',
    'Laffer curve: above the tax rate T*, a higher rate brings in less tax revenue.',
    'Fiscal stimulus is automatic (triggered by the state of the economy) or discretionary (decided by the government).',
    'The government expenditure multiplier is greater than the tax multiplier.',
    'Monetary policy: the central bank moves its policy rates, which change the cost of credit, then consumption and investment.',
    'Instruments: open market operations and reserve requirements; near zero rates, quantitative easing and forward guidance.',
    'In the long run money is neutral, and fiscal policy is limited by public debt.',
  ],
  c8: [
    'Paris Agreement (2015): hold warming well below 2°C and pursue efforts to limit it to 1.5°C.',
    'Nordhaus: act at the lowest cost, guided by a cost–benefit analysis. Stern: act strongly now, because delay costs far more.',
    'Biodiversity has three levels: species, genetic and ecosystem diversity.',
    'Tragedy of the commons (Hardin): a free, unmanaged resource is overexploited. Ostrom: communities can manage it themselves.',
    'Negative externalities are a market failure. Coase: private bargaining, with clear property rights and negligible transaction costs. Pigou: a tax, the polluter pays.',
    'Three kinds of instruments: regulatory (standards), market-based (taxes, carbon markets) and voluntary (charters, eco-labels).',
    'Sustainable development meets the needs of the present without compromising those of future generations.',
    'Solow and Stiglitz: the forms of capital are substitutable. Strong sustainability: natural capital is irreplaceable.',
  ],
};
/* how the PDF lays a chapter's points out, by their place above; what is not named goes in Key ideas to remember.
   tiles: a point made of "Name: text." sentences, a tile each. boxes: a box a point. split: a box for each "Name: text." of the point */
const SHEET_LOOK = {
  c3: [{ h: 'Do not mix up', boxes: [0, 3] }], c4: [{ h: 'Do not mix up', tiles: 0 }], c5: [{ h: 'Do not mix up', tiles: 1 }],
  c6: [{ h: 'The three forms of unemployment', tiles: 1 }, { h: 'Do not mix up', boxes: [4, 5] }], c7: [{ h: 'How monetary policy works', boxes: [5, 6] }], c8: [{ h: 'Do not mix up', split: [1, 3, 7] }],
};
