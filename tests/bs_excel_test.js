// Excel emulator: the formula engine and the workbook commands (bs/site/x1_engine.js), in English and in French.
// node tests/bs_excel_test.js
const XLM = require('../bs/site/x1_engine.js');
let pass = 0, bad = 0;
const ok = (c, m) => { if (c) pass++; else { bad++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
const near = (a, b, m) => ok(typeof a === 'number' && Math.abs(a - b) < 1e-9, `${m}: got ${JSON.stringify(a)}, want ${b}`);

const base = () => XLM.book({ cells: {
  A1: 'Product', B1: 'Qty', C1: 'Price', D1: 'City',
  A2: 'Pens', B2: 10, C2: 1.5, D2: 'Paris',
  A3: 'Paper', B3: 4, C3: 6, D3: 'Lille',
  A4: 'Ink', B4: 2, C4: 12.25, D4: 'Paris',
  A5: 'Clips', B5: 0, C5: 0.8, D5: 'Lyon',
  F1: 0.2 } });
const calc = (src, lang = 'en', wb = base()) => { XLM.op(wb, 'set', 'H1', src, lang); return XLM.value(wb, 'H1'); };

// operators and precedence
near(calc('=1+2*3'), 7, 'precedence'); near(calc('=(1+2)*3'), 9, 'brackets'); near(calc('=2^3^2'), 64, 'power left to right');
near(calc('=-2^2'), 4, 'negation before power, as in Excel'); near(calc('=50%'), 0.5, 'percent'); eq(calc('="a"&"b"&1'), 'ab1', 'concatenation');
eq(calc('=B2>B3'), true, 'comparison'); eq(calc('=A2="pens"'), true, 'text comparison ignores case'); eq(calc('=1/0'), { err: '#DIV/0!' }, 'division by zero');
eq(calc('=FOO(1)'), { err: '#NAME?' }, 'unknown function'); eq(calc('=A2+1'), { err: '#VALUE!' }, 'text in arithmetic');
// references and ranges
near(calc('=B2*C2'), 15, 'refs'); near(calc('=$B$2*C2'), 15, 'absolute refs'); near(calc('=SUM(B2:B5)'), 16, 'SUM');
near(calc('=AVERAGE(B2:B5)'), 4, 'AVERAGE'); near(calc('=MAX(C2:C5)'), 12.25, 'MAX'); near(calc('=MIN(C2:C5)'), 0.8, 'MIN');
near(calc('=COUNT(A1:C5)'), 8, 'COUNT counts numbers'); near(calc('=COUNTA(A1:A5)'), 5, 'COUNTA');
near(calc('=COUNTIF(D2:D5,"Paris")'), 2, 'COUNTIF text'); near(calc('=COUNTIF(B2:B5,">3")'), 2, 'COUNTIF number');
near(calc('=SUMIF(D2:D5,"Paris",B2:B5)'), 12, 'SUMIF'); near(calc('=COUNTIFS(D2:D5,"Paris",B2:B5,">5")'), 1, 'COUNTIFS');
near(calc('=SUMIFS(B2:B5,D2:D5,"Paris",C2:C5,">10")'), 2, 'SUMIFS'); near(calc('=AVERAGEIF(D2:D5,"Paris",C2:C5)'), 6.875, 'AVERAGEIF');
near(calc('=SUMPRODUCT(B2:B5,C2:C5)'), 63.5, 'SUMPRODUCT');
eq(calc('=IF(B2>5,"many","few")'), 'many', 'IF'); eq(calc('=IF(AND(B2>5,D2="Paris"),1,0)'), 1, 'AND'); eq(calc('=IF(OR(B5>5,D5="Paris"),1,0)'), 0, 'OR');
eq(calc('=NOT(B2>5)'), false, 'NOT'); eq(calc('=IF(B5>1,"x")'), false, 'IF without else');
near(calc('=ROUND(C4*1.2,1)'), 14.7, 'ROUND'); near(calc('=INT(C4)'), 12, 'INT'); near(calc('=ABS(-3)'), 3, 'ABS');
near(calc('=VLOOKUP("Ink",A2:C5,3,FALSE)'), 12.25, 'VLOOKUP exact'); eq(calc('=VLOOKUP("Glue",A2:C5,3,FALSE)'), { err: '#N/A' }, 'VLOOKUP not found');
near(calc('=VLOOKUP("Ink",A2:C5,3,0)'), 12.25, 'VLOOKUP 0 = exact');
eq(calc('=IFERROR(VLOOKUP("Glue",A2:C5,3,FALSE),"none")'), 'none', 'IFERROR'); near(calc('=INDEX(C2:C5,MATCH("Ink",A2:A5,0))'), 12.25, 'INDEX MATCH');
near(calc('=HLOOKUP("Price",A1:D5,3,FALSE)'), 6, 'HLOOKUP');
eq(calc('=LEFT(A3,3)&RIGHT(A3,2)&MID(A4,2,2)'), 'Papernk', 'LEFT RIGHT MID'); near(calc('=LEN(A2)'), 4, 'LEN'); eq(calc('=UPPER(A2)&LOWER("AB")'), 'PENSab', 'UPPER LOWER');
eq(calc('=CONCAT(A2," ",D2)'), 'Pens Paris', 'CONCAT'); near(calc('=YEAR(DATE(2026,10,24))'), 2026, 'DATE YEAR'); near(calc('=DAY(DATE(2026,10,24))+MONTH(DATE(2026,10,24))'), 34, 'DAY MONTH');
near(calc('=DATE(1900,3,1)'), 61, 'serial dates as in Excel'); near(calc('=ROUND(PMT(0.05/12,36,10000),2)'), -299.71, 'PMT');
// French: names, the semicolon and the decimal comma; both written forms give the same result
near(calc('=SOMME(B2:B5)', 'fr'), 16, 'SOMME'); near(calc('=SI(B2>5;1;0)', 'fr'), 1, 'SI with ;'); near(calc('=B2*1,5', 'fr'), 15, 'decimal comma');
near(calc('=RECHERCHEV("Ink";A2:C5;3;FAUX)', 'fr'), 12.25, 'RECHERCHEV FAUX'); near(calc('=NB.SI(D2:D5;"Paris")', 'fr'), 2, 'NB.SI');
near(calc('=SUM(B2;B5)', 'en'), 10, 'semicolon accepted in English'); near(calc('=MOYENNE(B2:B5)', 'en'), 4, 'French names accepted in English');
near(calc('=SUM(B2:B5)', 'fr'), 16, 'English names accepted in French');
{ const wb = base(); XLM.op(wb, 'set', 'H1', '=SI(B2>5;"oui";"non")', 'fr');
  eq(XLM.formulaText(wb, 'H1', 'en'), '=IF(B2>5,"oui","non")', 'shown in English'); eq(XLM.formulaText(wb, 'H1', 'fr'), '=SI(B2>5;"oui";"non")', 'shown in French');
  XLM.op(wb, 'set', 'H2', '=C2*1,5', 'fr'); eq(XLM.formulaText(wb, 'H2', 'fr'), '=C2*1,5', 'decimal comma shown in French'); eq(XLM.formulaText(wb, 'H2', 'en'), '=C2*1.5', 'and a point in English'); }
// typed values
{ const wb = base(); XLM.op(wb, 'set', 'H1', '12,5', 'fr'); near(XLM.value(wb, 'H1'), 12.5, 'French decimal typed');
  XLM.op(wb, 'set', 'H2', '1 234', 'fr'); near(XLM.value(wb, 'H2'), 1234, 'French thousands typed'); XLM.op(wb, 'set', 'H3', '15%'); near(XLM.value(wb, 'H3'), 0.15, 'percent typed');
  eq(XLM.display(wb, 'H3', 'en'), '15%', 'percent shown'); XLM.op(wb, 'set', 'H4', '1,234.5'); near(XLM.value(wb, 'H4'), 1234.5, 'English thousands typed');
  XLM.op(wb, 'set', 'H5', '=SUM(('); eq(XLM.value(wb, 'H5'), { err: '#NAME?' }, 'a broken formula shows an error'); }
// number formats
{ const wb = base(); XLM.op(wb, 'set', 'H1', 1234.5);
  XLM.op(wb, 'fmt', 'H1', { nf: 'Currency' }); eq(XLM.display(wb, 'H1', 'en'), '€1,234.50', 'currency en'); eq(XLM.display(wb, 'H1', 'fr'), '1 234,50 €', 'currency fr');
  XLM.op(wb, 'fmt', 'F1', { nf: 'Percentage' }); eq(XLM.display(wb, 'F1', 'en'), '20%', 'percentage'); XLM.op(wb, 'dec', 'F1', 1); eq(XLM.display(wb, 'F1', 'en'), '20.0%', 'more decimals');
  XLM.op(wb, 'set', 'H2', '=DATE(2026,10,24)'); XLM.op(wb, 'fmt', 'H2', { nf: 'Date' }); eq(XLM.display(wb, 'H2', 'en'), '24/10/2026', 'date'); }
// recalculation and circular references
{ const wb = base(); XLM.op(wb, 'set', 'H1', '=B2*2'); XLM.op(wb, 'set', 'B2', 7); near(XLM.value(wb, 'H1'), 14, 'dependants recalculate');
  XLM.op(wb, 'set', 'H2', '=H3+1'); XLM.op(wb, 'set', 'H3', '=H2+1'); ok(XLM.isErr(XLM.value(wb, 'H2')), 'circular reference gives an error, no hang'); }
// fill and copy move relative references only
{ const wb = base(); XLM.op(wb, 'set', 'E2', '=B2*C2*(1+$F$1)'); XLM.op(wb, 'fill', 'E2', 'E2:E5');
  eq(XLM.formulaText(wb, 'E4', 'en'), '=B4*C4*(1+$F$1)', 'fill down moves relative refs'); near(XLM.value(wb, 'E3'), 28.8, 'filled value');
  XLM.op(wb, 'paste', 'E2', 'G3'); eq(XLM.formulaText(wb, 'G3', 'en'), '=D3*E3*(1+$F$1)', 'paste moves relative refs');
  XLM.op(wb, 'set', 'H1', 1); XLM.op(wb, 'set', 'H2', 2); XLM.op(wb, 'fill', 'H1:H2', 'H1:H6'); near(XLM.value(wb, 'H6'), 6, 'fill continues a series'); }
// inserting and deleting rows keeps formulas right
{ const wb = base(); XLM.op(wb, 'set', 'B7', '=SUM(B2:B5)'); XLM.op(wb, 'insertRow', 2); eq(XLM.formulaText(wb, 'B8', 'en'), '=SUM(B2:B6)', 'insert row grows the range');
  XLM.op(wb, 'deleteRow', 3); near(XLM.value(wb, 'B7'), 12, 'delete row: the formula follows (the deleted 4 is gone)'); }
// sort, filter, freeze, merge, charts, conditional formats, tables, sheets
{ const wb = base(); XLM.op(wb, 'set', 'E2', '=B2*C2'); XLM.op(wb, 'fill', 'E2', 'E2:E5');
  XLM.op(wb, 'sort', 'A1:E5', 'C', 'desc');
  eq(['A2', 'A3', 'A4', 'A5'].map(r => XLM.value(wb, r)), ['Ink', 'Paper', 'Pens', 'Clips'], 'sort keeps rows together'); near(XLM.value(wb, 'E2'), 24.5, 'sorted formulas follow their row');
  ok(XLM.check(wb, [{ k: 'sorted', range: 'A1:E5', col: 'C', dir: 'desc' }]).ok, 'check sorted');
  ok(!XLM.check(base(), [{ k: 'sorted', range: 'A1:E5', col: 'C', dir: 'desc' }]).ok, 'unsorted fails');
  XLM.op(wb, 'filter', 'A1:E5'); XLM.op(wb, 'filterSet', 'D', ['Paris']); eq(wb.sheets[0].hidden.length, 2, 'filter hides rows');
  ok(XLM.check(wb, [{ k: 'filtered', col: 'D', show: ['Paris'] }]).ok, 'check filtered');
  XLM.op(wb, 'freeze', 1, 0); ok(XLM.check(wb, [{ k: 'frozen', r: 1, c: 0 }]).ok, 'freeze top row');
  XLM.op(wb, 'set', 'A7', 'Title'); XLM.op(wb, 'merge', 'A7:E7'); ok(XLM.check(wb, [{ k: 'merged', range: 'A7:E7' }]).ok, 'merge'); eq(wb.sheets[0].fmt.A7.align, 'center', 'merge and centre');
  XLM.op(wb, 'chart', 'pie', 'A1:B5'); ok(XLM.check(wb, [{ k: 'chart', type: 'pie' }]).ok, 'chart');
  XLM.op(wb, 'cf', 'C2:C5', { kind: 'gt', v: 5, style: 'red' }); ok(XLM.check(wb, [{ k: 'cf', range: 'C2:C5', kind: 'gt', v: 5 }]).ok, 'conditional format');
  XLM.op(wb, 'table', 'A1:E5'); ok(XLM.check(wb, [{ k: 'table', range: 'A1:E5' }]).ok, 'table');
  XLM.op(wb, 'rename', 0, 'Sales'); XLM.op(wb, 'addSheet'); ok(XLM.check(wb, [{ k: 'sheetName', i: 0, eq: 'Sales' }, { k: 'sheets', n: 2 }]).ok, 'sheets'); }
// checks: values, formulas, functions used, absolute references, formats
{ const wb = base(); const C = [{ k: 'value', ref: 'B6', eq: 16 }, { k: 'formula', ref: 'B6', uses: ['SUM'] }];
  ok(!XLM.check(wb, C).ok, 'empty cell fails'); XLM.op(wb, 'set', 'B6', 16); ok(!XLM.check(wb, C).ok, 'typed number fails the formula check');
  XLM.op(wb, 'set', 'B6', '=B2+B3+B4+B5'); ok(XLM.check(wb, [C[0]]).ok && !XLM.check(wb, C).ok, 'a sum by hand passes the value, not "uses SUM"');
  XLM.op(wb, 'set', 'B6', '=SOMME(B2:B5)', 'fr'); ok(XLM.check(wb, C).ok, 'SOMME counts as SUM');
  // a formula that ends in an Excel error is simply wrong (the check used to throw on it: "str(...).trim is not a function")
  for (const [f, want] of [['=1/0', 16], ['=A2+1', 'Pens'], ['=FOO(1)', [16, 'x']]]) {
    let r; try { XLM.op(wb, 'set', 'B6', f); r = XLM.check(wb, [{ k: 'value', ref: 'B6', eq: want }]).ok; } catch (e) { r = e.message; }
    ok(r === false, `${f} gives an error value: counted wrong, no crash (${r})`);
  }
  XLM.op(wb, 'set', 'G2', '=C2*$F$1'); ok(XLM.check(wb, [{ k: 'formula', ref: 'G2', abs: 'F1' }]).ok, 'absolute reference check');
  XLM.op(wb, 'set', 'G3', '=C3*F1'); ok(!XLM.check(wb, [{ k: 'formula', ref: 'G3', abs: 'F1' }]).ok, 'relative reference fails it');
  XLM.op(wb, 'fmt', 'A1:D1', { b: true }); ok(XLM.check(wb, [{ k: 'fmt', range: 'A1:D1', prop: 'b', eq: true }]).ok, 'bold check');
  ok(!XLM.check(wb, [{ k: 'fmt', range: 'A1:E1', prop: 'b', eq: true }]).ok, 'bold check on a wider range fails'); }
// remove duplicates
{ const wb = XLM.book({ cells: { A1: 'Name', A2: 'Ana', A3: 'Bob', A4: 'Ana', A5: 'Cy' } }); XLM.op(wb, 'dedupe', 'A1:A5');
  eq(['A2', 'A3', 'A4', 'A5'].map(r => XLM.value(wb, r)), ['Ana', 'Bob', 'Cy', ''], 'duplicates removed'); }

console.log(`${pass} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
