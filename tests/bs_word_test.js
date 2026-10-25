// Word emulator: the document model (bs/site/w1_model.js). node tests/bs_word_test.js
const WDM = require('../bs/site/w1_model.js');
let pass = 0, bad = 0;
const ok = (c, m) => { if (c) pass++; else { bad++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
const base = () => WDM.doc({ blocks: [{ text: 'Annual report', style: 'Title' }, 'Our sales grew this year.', { text: 'Results', style: 'Heading 1' }, 'The north did best. The south followed.'] });
const R = (p, a, b) => ({ a: { p, o: a }, b: { p, o: b } });

// typing, Enter, deleting
{ const d = base(); WDM.op(d, 'insert', { p: 1, o: 4 }, 'total '); eq(WDM.text(d.blocks[1]), 'Our total sales grew this year.', 'insert text');
  const q = WDM.op(d, 'split', { p: 1, o: 10 }); eq([WDM.text(d.blocks[1]), WDM.text(d.blocks[2]), q], ['Our total ', 'sales grew this year.', { p: 2, o: 0 }], 'Enter splits the paragraph');
  WDM.op(d, 'remove', R(1, 10, 10)); WDM.op(d, 'remove', { a: { p: 1, o: 10 }, b: { p: 2, o: 0 } }); eq(WDM.text(d.blocks[1]), 'Our total sales grew this year.', 'deleting the break joins the paragraphs');
  WDM.op(d, 'remove', { a: { p: 0, o: 6 }, b: { p: 1, o: 4 } }); eq(WDM.text(d.blocks[0]), 'Annualtotal sales grew this year.', 'a range across paragraphs');
  WDM.op(d, 'insert', { p: 0, o: 0 }, 'A\nB'); eq([WDM.text(d.blocks[0]), WDM.text(d.blocks[1])], ['A', 'BAnnualtotal sales grew this year.'], 'pasting two lines makes two paragraphs'); }
// character formatting: a range splits runs; a collapsed range takes the word
{ const d = base(); WDM.op(d, 'fmt', R(1, 4, 9), { b: true }); eq(d.blocks[1].runs.map(r => [r.t, !!r.b]), [['Our ', false], ['sales', true], [' grew this year.', false]], 'bold on a word splits runs');
  ok(WDM.check(d, [{ k: 'run', find: 'sales', prop: 'b', eq: true }]).ok && !WDM.check(d, [{ k: 'run', find: 'grew', prop: 'b', eq: true }]).ok, 'check bold');
  WDM.op(d, 'toggle', R(1, 6, 6), 'b'); ok(!WDM.check(d, [{ k: 'run', find: 'sales', prop: 'b', eq: true }]).ok, 'toggling bold on the word removes it');
  WDM.op(d, 'fmt', R(3, 0, 3), { i: true }); WDM.op(d, 'fmt', R(3, 0, 18), { color: '#c00000' });
  ok(WDM.check(d, [{ k: 'run', find: 'The north did best', prop: 'color', eq: '#c00000' }, { k: 'run', find: 'The', prop: 'i', eq: true }]).ok, 'colour over runs keeps italics');
  WDM.op(d, 'caseTo', R(2, 0, 7), 'upper'); eq(WDM.text(d.blocks[2]), 'RESULTS', 'change case');
  WDM.op(d, 'clearFmt', R(3, 0, 18)); ok(WDM.check(d, [{ k: 'runNot', find: 'The north', prop: 'color' }]).ok, 'clear formatting'); }
// paragraphs
{ const d = base(); WDM.op(d, 'para', R(1, 3, 3), { align: 'center' }); ok(WDM.check(d, [{ k: 'para', find: 'Our sales', prop: 'align', eq: 'center' }]).ok, 'centre a paragraph');
  WDM.op(d, 'style', R(1, 0, 0), 'Heading 2'); ok(WDM.check(d, [{ k: 'para', find: 'Our sales', prop: 'style', eq: 'Heading 2' }]).ok, 'style');
  WDM.op(d, 'para', { a: { p: 1, o: 0 }, b: { p: 3, o: 2 } }, { spacing: 1.5 }); ok(WDM.check(d, [{ k: 'paras', find: ['Our sales', 'Results', 'The north'], prop: 'spacing', eq: 1.5 }]).ok, 'spacing on three paragraphs');
  WDM.op(d, 'list', R(3, 0, 0), 'bullet'); ok(WDM.check(d, [{ k: 'para', find: 'The north', prop: 'list', eq: 'bullet' }]).ok, 'bullets'); WDM.op(d, 'list', R(3, 0, 0), 'bullet'); ok(!d.blocks[3].list, 'bullets again: off');
  WDM.op(d, 'indent', R(3, 0, 0), 1); eq(d.blocks[3].indent, 1, 'indent');
  const q = WDM.op(d, 'split', { p: 2, o: 7 }); eq(d.blocks[q.p].style, 'Normal', 'after a heading, Enter gives Normal'); }
// page, header, footer, numbers, breaks, tables, pictures, shapes, contents, notes, find and replace, track changes
{ const d = base(); WDM.op(d, 'page', { orient: 'landscape', margins: 'narrow', cols: 2 });
  ok(WDM.check(d, [{ k: 'page', prop: 'orient', eq: 'landscape' }, { k: 'page', prop: 'margins', eq: 'narrow' }, { k: 'page', prop: 'cols', eq: 2 }]).ok, 'page setup');
  WDM.op(d, 'header', 'Sales 2026'); WDM.op(d, 'footer', 'Confidential'); WDM.op(d, 'pageNum', 'bottom');
  ok(WDM.check(d, [{ k: 'header', text: 'sales 2026' }, { k: 'footer', text: 'Confidential' }, { k: 'pageNum', where: 'bottom' }]).ok, 'header, footer, page numbers');
  WDM.op(d, 'pageBreak', { p: 1, o: 25 }); ok(WDM.check(d, [{ k: 'break', after: 'Our sales grew' }]).ok, 'page break after a paragraph');
  WDM.op(d, 'table', { p: 1, o: 3 }, 3, 4); ok(WDM.check(d, [{ k: 'table', rows: 3, cols: 4 }]).ok, 'insert a 3 × 4 table');
  WDM.op(d, 'tableStyle', 0, 'Grid Table 4'); WDM.op(d, 'addRow', 0); WDM.op(d, 'cell', 0, 0, 0, 'Region'); ok(WDM.check(d, [{ k: 'table', rows: 4, style: 'Grid Table 4', cell: [0, 0, 'region'] }]).ok, 'table style, row, cell');
  WDM.op(d, 'picture', { p: 0, o: 0 }); WDM.op(d, 'shape', { p: 0, o: 0 }, 'oval'); ok(WDM.check(d, [{ k: 'pic' }, { k: 'shape', shape: 'oval' }]).ok, 'picture and shape');
  WDM.op(d, 'toc', { p: 0, o: 0 }); ok(WDM.check(d, [{ k: 'toc', first: true }]).ok, 'table of contents before the headings');
  WDM.op(d, 'footnote', { p: 1, o: 5 }, 'Source: sales team'); ok(WDM.check(d, [{ k: 'note', text: 'sales team' }]).ok, 'footnote');
  const n = WDM.op(d, 'replaceAll', 'south', 'East'); eq(n, 1, 'replace all counts'); ok(WDM.check(d, [{ k: 'has', text: 'The East followed' }, { k: 'not', text: 'south' }]).ok, 'replaced');
  WDM.op(d, 'track', true); ok(WDM.check(d, [{ k: 'track', eq: true }]).ok, 'track changes'); }
// words and the formatting of typed text
{ const d = base(); eq(WDM.words(d), 15, 'word count'); WDM.op(d, 'fmt', R(1, 0, 3), { b: true }); WDM.op(d, 'insert', { p: 1, o: 3 }, '!'); ok(d.blocks[1].runs[0].t === 'Our!' && d.blocks[1].runs[0].b, 'typed text takes the formatting before it'); }

console.log(`${pass} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
