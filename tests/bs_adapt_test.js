// The adaptive Tosa test (bs/site/b3_adapt.js): the score follows the student's real level, the domains take turns and
// the question types keep the exam's mix. node tests/bs_adapt_test.js
const ADAPT = require('../bs/site/b3_adapt.js');
let pass = 0, bad = 0;
const ok = (c, m) => { if (c) pass++; else { bad++; console.log('FAIL', m); } };

// a bank like the real ones: 4 domains × 5 levels × 5 questions, of the three types
const bank = []; let n = 0;
for (let dom = 0; dom < 4; dom++) for (let lvl = 0; lvl < 5; lvl++) for (let k = 0; k < 5; k++)
  bank.push({ id: 'q' + n++, dom, lvl, type: k < 3 ? 'task' : k === 3 ? 'mcq' : 'zone', d: (k - 2) * 15 });

function run(student, seed = 42, stopAt = 35) {
  const r = ADAPT.start('exam', seed);
  for (let i = 0; i < stopAt; i++) { const q = ADAPT.next(r, bank); if (!q) break; ADAPT.answer(r, q, student(q, i)); }
  ADAPT.finish(r); return [r, ADAPT.score(r, bank)];
}
const lvlOf = q => ADAPT.DIFF[q.lvl] + (q.d || 0);

{ const [r, s] = run(() => true); ok(s.score >= 876 && s.level === 'Expert', `all right → Expert (${s.score})`); ok(r.ids.length === 35 && new Set(r.ids).size === 35, '35 different questions'); }
{ const [, s] = run(() => false); ok(s.score <= 350 && s.level === 'Beginner' && !s.certified, `all wrong → Beginner (${s.score})`); }
for (const [name, lim, lo, hi] of [['Basic', 450, 351, 550], ['Productive', 640, 551, 725], ['Advanced', 800, 726, 875]]) {
  const [, s] = run(q => lvlOf(q) <= lim + 30); ok(s.score >= lo && s.score <= hi, `a ${name} student → ${name} (${s.score})`);
}
{ const a = run(q => lvlOf(q) <= 640, 7)[1].score, b = run(q => lvlOf(q) <= 640, 7)[1].score; ok(a === b, `same answers, same score (${a} / ${b})`); }
{ const [r] = run(q => q.lvl < 3);
  const per = [0, 1, 2, 3].map(d => r.ids.filter(id => bank.find(q => q.id === id).dom === d).length);
  ok(per.every(x => x === 8 || x === 9), `the domains take turns: ${per}`);
  const types = { task: 0, mcq: 0, zone: 0 }; r.ids.forEach(id => types[bank.find(q => q.id === id).type]++);
  ok(Math.abs(types.task - 20) <= 3 && Math.abs(types.mcq - 8) <= 3 && Math.abs(types.zone - 7) <= 3, `the exam's mix of types: ${JSON.stringify(types)}`); }
{ const [, full] = run(q => lvlOf(q) <= 640); const [r, cut] = run(q => lvlOf(q) <= 640, 42, 20);
  ok(r.ids.length === 20 && cut.score < full.score, `time out after 20: the rest counts as wrong (${cut.score} < ${full.score})`); }
{ const [, s] = run(q => q.dom !== 1); ok(s.domains[1] === 0 && s.domains[0] > 50, `per domain: ${s.domains}`); }

console.log(`${pass} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
