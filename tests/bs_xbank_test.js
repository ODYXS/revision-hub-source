// The Excel question bank (bs/site/x3_bank.js): every task is unsolved at the start and solved by its reference solution
// (and its alternative), every MCQ has four distinct options and one answer, every "find the command" names a real
// command of the emulated ribbon, and each domain × level has questions. node tests/bs_xbank_test.js
const fs = require('fs'), vm = require('vm');
const XLM = require('../bs/site/x1_engine.js'), BANK = require('../bs/site/x3_bank.js');
const ctx = { XLM }; vm.createContext(ctx); vm.runInContext(fs.readFileSync('bs/site/x2_ui.js', 'utf8') + '\nthis.EMU = EMU;', ctx);
const { EMU } = ctx;
let pass = 0, bad = 0;
const ok = (c, m) => { if (c) pass++; else { bad++; console.log('FAIL', m); } };
const play = (q, steps) => { const wb = XLM.book(q.start || {}); for (const [op, ...args] of steps) XLM.op(wb, op, ...args); return wb; };

const ids = new Set(), grid = {};
for (const q of BANK) {
  ok(!ids.has(q.id), `${q.id}: unique id`); ids.add(q.id);
  ok([0, 1, 2, 3].includes(q.dom) && [0, 1, 2, 3, 4].includes(q.lvl), `${q.id}: domain and level`);
  ok(typeof q.q === 'string' && q.q.length > 10 && typeof q.why === 'string' && q.why.length > 5, `${q.id}: question and explanation`);
  grid[q.dom + '/' + q.lvl] = (grid[q.dom + '/' + q.lvl] || 0) + 1;
  if (q.type === 'task') {
    const start = XLM.check(XLM.book(q.start || {}), q.checks);
    ok(!start.ok, `${q.id}: not solved at the start`);
    const done = XLM.check(play(q, q.do), q.checks);
    ok(done.ok, `${q.id}: solved by its reference solution ${JSON.stringify(done.fails)}`);
    if (q.alt) { const a = XLM.check(play(q, q.alt), q.checks); ok(a.ok, `${q.id}: solved by the other way ${JSON.stringify(a.fails)}`); }
    // the same steps typed in French give the same result
    const fr = XLM.book(q.start || {}); for (const [op, ...args] of q.do) { if (op === 'set' && String(args[1])[0] === '=') XLM.op(fr, 'set', args[0], XLM.text(XLM.parse(args[1].slice(1), 'en'), 'fr').replace(/^/, '='), 'fr'); else XLM.op(fr, op, ...args); }
    ok(XLM.check(fr, q.checks).ok, `${q.id}: solved in French too`);
  } else if (q.type === 'mcq') {
    ok(Array.isArray(q.opts) && q.opts.length === 4 && new Set(q.opts).size === 4 && q.ok >= 0 && q.ok < 4, `${q.id}: four distinct options and one answer`);
  } else if (q.type === 'zone') {
    const cmds = [].concat(q.cmd);
    ok(cmds.length && cmds.every(c => EMU.COMMANDS.has(c)), `${q.id}: commands exist in the ribbon (${cmds.filter(c => !EMU.COMMANDS.has(c))})`);
  } else ok(false, `${q.id}: unknown type ${q.type}`);
}
// French: every question, option and explanation has its line in i18n/fr/ (text that is the same in both languages aside)
const FRK = new Set(); for (const f of fs.readdirSync('i18n/fr').filter(n => n.endsWith('.txt'))) for (const line of fs.readFileSync('i18n/fr/' + f, 'utf8').split('\n')) { if (line.trim() && !line.startsWith('# ') && line.trim() !== '#') FRK.add(line.split('||')[0].trim()); }
const SAME = /^(Ctrl\+[A-Z]|\.\w+|=[A-Z$0-9*+\/()]*|[0-9.,%#\-]+|#[A-Z\/0!?]+|[$@]|[A-Z]{1,3}\d+|\d+[A-Z]|R\d+C\d+|[A-Z]:\d+|PDF \(\.pdf\)|Normal|DATE)$/;   // cell names, symbols, formulas, codes
const missing = BANK.flatMap(q => [q.q, q.why, ...(q.opts || [])]).filter(s => !SAME.test(s) && !FRK.has(s));
ok(!missing.length, `French lines for every Excel question (${missing.length} missing): ${missing.slice(0, 5).join(' | ')}`);
for (let d = 0; d < 4; d++) for (let l = 0; l < 5; l++) ok((grid[d + '/' + l] || 0) >= 3, `domain ${d} level ${l}: ${grid[d + '/' + l] || 0} questions (3 or more)`);
const types = BANK.reduce((a, q) => (a[q.type] = (a[q.type] || 0) + 1, a), {});
console.log('bank:', BANK.length, 'questions', JSON.stringify(types));
console.log(`${pass} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
