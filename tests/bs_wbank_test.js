// The Word question bank (bs/site/w3_bank.js): every task is unsolved at the start and solved by its reference solution,
// every MCQ has four distinct options and one answer, every "find the command" names a real command of the emulated
// ribbon, each domain × level has questions, and every text has its French line. node tests/bs_wbank_test.js
const fs = require('fs'), vm = require('vm');
global.WDM = require('../bs/site/w1_model.js');
const BANK = require('../bs/site/w3_bank.js');
const ctx = { WDM }; vm.createContext(ctx); vm.runInContext(fs.readFileSync('bs/site/w2_ui.js', 'utf8') + '\nthis.EMU = EMU;', ctx);
const { EMU } = ctx;
let pass = 0, bad = 0;
const ok = (c, m) => { if (c) pass++; else { bad++; console.log('FAIL', m); } };
const play = (q, steps) => { const d = WDM.doc(q.start || {}); for (const [op, ...args] of steps) WDM.op(d, op, ...JSON.parse(JSON.stringify(args))); return d; };

const ids = new Set(), grid = {};
for (const q of BANK) {
  ok(!ids.has(q.id), `${q.id}: unique id`); ids.add(q.id);
  ok([0, 1, 2, 3].includes(q.dom) && [0, 1, 2, 3, 4].includes(q.lvl), `${q.id}: domain and level`);
  ok(typeof q.q === 'string' && q.q.length > 10 && typeof q.why === 'string' && q.why.length > 5, `${q.id}: question and explanation`);
  grid[q.dom + '/' + q.lvl] = (grid[q.dom + '/' + q.lvl] || 0) + 1;
  if (q.type === 'task') {
    ok(!WDM.check(WDM.doc(q.start || {}), q.checks).ok, `${q.id}: not solved at the start`);
    const done = WDM.check(play(q, q.do), q.checks); ok(done.ok, `${q.id}: solved by its reference solution ${JSON.stringify(done.fails)}`);
    if (q.alt) ok(WDM.check(play(q, q.alt), q.checks).ok, `${q.id}: solved by the other way`);
  } else if (q.type === 'mcq') ok(Array.isArray(q.opts) && q.opts.length === 4 && new Set(q.opts).size === 4 && q.ok >= 0 && q.ok < 4, `${q.id}: four distinct options and one answer`);
  else if (q.type === 'zone') { const cmds = [].concat(q.cmd); ok(cmds.length && cmds.every(c => EMU.COMMANDS.has(c)), `${q.id}: commands exist in the ribbon (${cmds.filter(c => !EMU.COMMANDS.has(c))})`); }
  else ok(false, `${q.id}: unknown type ${q.type}`);
}
for (let d = 0; d < 4; d++) for (let l = 0; l < 5; l++) ok((grid[d + '/' + l] || 0) >= 3, `domain ${d} level ${l}: ${grid[d + '/' + l] || 0} questions (3 or more)`);
const FRK = new Set(); for (const f of fs.readdirSync('i18n/fr').filter(n => n.endsWith('.txt'))) for (const line of fs.readFileSync('i18n/fr/' + f, 'utf8').split('\n')) { if (line.trim() && !line.startsWith('# ') && line.trim() !== '#') FRK.add(line.split('||')[0].trim()); }
const SAME = /^(Ctrl\+[A-Z]|\.\w+|PDF)$/;
const missing = BANK.flatMap(q => [q.q, q.why, ...(q.opts || [])]).filter(s => !SAME.test(s) && !FRK.has(s));
ok(!missing.length, `French lines for every Word question (${missing.length} missing): ${missing.slice(0, 4).join(' | ')}`);
console.log('bank:', BANK.length, 'questions', JSON.stringify(BANK.reduce((a, q) => (a[q.type] = (a[q.type] || 0) + 1, a), {})));
console.log(`${pass} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
