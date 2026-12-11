const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('fa/site/f1_data.js', 'utf8') + '\nconst FR = {};\n' + fs.readFileSync('fa/site/f4_cases.js', 'utf8') + fs.readFileSync('fa/site/f5_casedata.js', 'utf8') + '\nthis.FCASES = FCASES; this.fxN = fxN; this.ACCT = ACCT; this.fxGenerate = fxGenerate;';
const ctx = {}; vm.createContext(ctx); vm.runInContext(src, ctx);
const { FCASES, fxN, ACCT, fxGenerate } = ctx;
// generated cases: every level, 150 seeds each (a case number always gives the same case)
for (let L = 1; L <= 4; L++) for (let seed = 1; seed <= 150; seed++) FCASES.push(fxGenerate(seed, L));
let bad = 0; const fail = m => { bad++; console.log('  FAIL', m); };
const ids = new Set();
FCASES.forEach((C, i) => {
  if (ids.has(C.id)) fail('dup id ' + C.id); ids.add(C.id);
  const st = C.st;
  if (i < 8 || i % 150 === 0) console.log(`${i + 1}. ${C.name} [${C.level}] T=${C.T.length} lines=${C.lineCount} items=${st.items.length} pts=${C.points} ~${C.minutes}min | rev ${fxN(st.rev)} exp ${fxN(st.totExp)} PBT ${fxN(st.pbt)} NI ${fxN(st.ni)} | cash ${fxN(st.B.Cash)} minCash ${fxN(st.minCash)} | TA ${fxN(st.TA)} TL ${fxN(st.TL)} | VAT ${st.B['VAT Payable'] ? 'pay ' + fxN(-st.B['VAT Payable']) : 'rec ' + fxN(st.B['VAT Receivable'] || 0)}`);
  console.log('   tags:', C.tags.join(', '));
  C.T.forEach(t => {
    const d = t.lines.reduce((s, l) => s + l[1], 0), c = t.lines.reduce((s, l) => s + l[2], 0);
    if (Math.abs(d - c) > 0.001) fail(`${C.id} T${t.n} unbalanced ${d} vs ${c}`);
    t.lines.forEach(l => { if (!(l[0] in ACCT)) fail(`${C.id} T${t.n} unknown account ${l[0]}`); if (l[1] < 0 || l[2] < 0) fail(`${C.id} T${t.n} negative`); if (l[1] && l[2]) fail(`${C.id} T${t.n} both sides`); });
    const keys = t.lines.map(l => l[0] + (l[1] ? 'D' : 'C')); if (new Set(keys).size !== keys.length) fail(`${C.id} T${t.n} duplicate account/side`);
    (t.need || []).forEach(v => { if (!t.text.includes('€' + fxN(v))) fail(`${C.id} T${t.n} text lacks €${fxN(v)}: ${t.text}`); });
    if (/\$\d|\$\{|undefined|NaN/.test(t.text + t.title + t.why)) fail(`${C.id} T${t.n} broken text: ${t.text}`);
    if (!t.why || !t.title) fail(`${C.id} T${t.n} missing why/title`);
    const BANNED = ['Salaries Payable', 'Interest Payable', 'Fees Expense', 'Supplies Expense', 'Income Tax Payable'];
    t.lines.forEach(l => { if (BANNED.includes(l[0])) fail(`${C.id} T${t.n} uses removed account ${l[0]}`); });
    if (/accrued|Salaries Payable|Interest Payable/i.test(t.text + t.why)) fail(`${C.id} T${t.n} mentions a removed concept`);
    if (t.kind) { const R = C.T[t.ref - 1], amt = t.lines[0][1], acc = t.kind === 'collect' ? 'Accounts Receivable' : 'Accounts Payable', side = t.kind === 'collect' ? 1 : 2;
      const owed = R ? R.lines.filter(l => l[0] === acc).reduce((s, l) => s + l[side], 0) : 0;
      if (!R || owed + 0.001 < amt) fail(`${C.id} T${t.n} ${t.kind} ref T${t.ref} owes ${owed} < ${amt}`); }
    // text refers to transaction numbers that exist and are earlier
    (t.text.match(/transaction (\d+)/g) || []).forEach(m => { const k = +m.split(' ')[1]; if (k >= t.n) fail(`${C.id} T${t.n} refers forward to ${k}`); });
  });
  if (Math.abs(st.TA - st.TL) > 0.01) fail(`${C.id} A≠L+E`);
  if (st.minCash < 0) fail(`${C.id} negative cash`);
  if (st.pbt <= 0) fail(`${C.id} loss`);
  ['Input VAT', 'Output VAT'].forEach(a => { if (Math.abs(st.B[a] || 0) > 0.001) fail(`${C.id} ${a} not closed`); });
  if (C.minutes > 60) fail(`${C.id} too long`);
});
console.log(bad ? `${bad} failures` : 'ALL OK', '| cases', FCASES.length);
