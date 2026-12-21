/* ================= the adaptive test: which question comes next, and the score out of 1000 =================
   Like the Tosa (35 questions, adaptive, Item Response Theory), in a simple form: the estimate starts at 450 and moves like
   an Elo rating after each answer; the next question is the unused one closest in difficulty to the estimate, the four
   domains taking turns and the question types keeping the exam's mix (mostly tasks, then MCQs and "click the command").
   The Exam stops at 35. The MCQ (practice) has no end: questions keep coming, none twice until the whole bank has been
   seen, then the bank starts over; finishing counts only the questions answered. */
const ADAPT = (() => {
  const N = 35;
  const DIFF = [200, 450, 640, 800, 940];   // Beginner, Basic, Productive, Advanced, Expert
  const MIX = { task: 20 / 35, mcq: 8 / 35, zone: 7 / 35 };
  const diffOf = q => DIFF[q.lvl] + (q.d || 0);
  const K = i => 140 - 110 * Math.min(i, N - 1) / (N - 1);
  const expect = (e, d) => 1 / (1 + 10 ** ((d - e) / 200));
  const clamp = e => Math.max(1, Math.min(1000, e));
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function start(mode, seed = Date.now() % 1e9) { return { mode, seed, ids: [], ans: [], est: 450, t0: Date.now(), done: false }; }
  function next(run, bank) {
    const f = run.opt || {};   // Exercises: a topic (dom 0-3) and/or a kind of question (mcq, zone, task) chosen on the start page
    if (f.dom != null || f.type || f.ids) bank = bank.filter(q => (f.dom == null || q.dom === f.dom) && (!f.type || q.type === f.type) && (!f.ids || f.ids.includes(q.id)));
    const i = run.ids.length, open = run.mode === 'mcq'; if (!open && i >= N) return null;
    const used = new Set(open ? run.ids.slice(i - i % bank.length) : run.ids), rand = rng(run.seed + i * 7919);
    const dom = f.dom != null ? f.dom : (i + run.seed) % 4;
    const count = { task: 0, mcq: 0, zone: 0 }; run.ids.forEach(id => { const q = bank.find(x => x.id === id); if (q) count[q.type]++; });
    const wants = Object.keys(MIX).sort((a, b) => (MIX[b] * (i + 1) - count[b]) - (MIX[a] * (i + 1) - count[a]));
    const free = bank.filter(q => !used.has(q.id));
    let pool = [];
    for (const t of wants) { pool = free.filter(q => q.dom === dom && q.type === t && Math.abs(diffOf(q) - run.est) < 260); if (pool.length) break; }
    if (!pool.length) pool = free.filter(q => q.dom === dom);
    if (!pool.length) pool = free;
    if (!pool.length) return null;
    const best = Math.min(...pool.map(q => Math.abs(diffOf(q) - run.est)));
    const near = pool.filter(q => Math.abs(diffOf(q) - run.est) <= best + 25);
    return near[Math.floor(rand() * near.length)];
  }
  function answer(run, q, ok) {
    const i = run.ids.length;
    run.ids.push(q.id); run.ans.push(ok == null ? null : !!ok);
    run.est = clamp(run.est + K(i) * ((ok ? 1 : 0) - expect(run.est, diffOf(q))));
    return run;
  }
  // the end: questions not reached (time out) count as wrong, at the student's current level
  function finish(run) {
    if (run.mode !== 'mcq') for (let i = run.ids.length; i < N; i++) run.est = clamp(run.est - K(i) * 0.5);
    run.done = true; return run;
  }
  const LEVELS = [['Beginner', 1, 350], ['Basic', 351, 550], ['Productive', 551, 725], ['Advanced', 726, 875], ['Expert', 876, 1000]];
  const levelOf = s => (LEVELS.find(([, lo, hi]) => s >= lo && s <= hi) || LEVELS[0])[0];
  function score(run, bank) {
    const s = Math.round(clamp(run.est));
    const dom = [0, 1, 2, 3].map(d => { let got = 0, all = 0; run.ids.forEach((id, k) => { const q = bank.find(x => x.id === id); if (!q || q.dom !== d) return; all += diffOf(q); if (run.ans[k]) got += diffOf(q); }); return all ? Math.round(100 * got / all) : null; });
    return { score: s, level: levelOf(s), certified: s >= 351, domains: dom, right: run.ans.filter(Boolean).length, asked: run.ids.length };
  }
  return { N, DIFF, start, next, answer, finish, score, levelOf, LEVELS, diffOf };
})();
if (typeof module !== 'undefined') module.exports = ADAPT;
