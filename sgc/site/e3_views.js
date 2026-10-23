
/* ================= OVERVIEW ================= */
VIEWS.home = function () {
  const known = FC.filter(f => (S.fc[f.id] ?? -1) >= 2).length;
  const drillsDone = Object.keys(S.drills).length;
  const allDrills = DRILLS.length + 4;
  const demo = { title: 'The unintended consequence of air conditioning', w: 600, h: 300, nw: 160, nh: 48, notes: {}, loopNotes: {}, ...JSON.parse(JSON.stringify(BUILDER_SEED)) };
  if (window.innerWidth < 600) { Object.assign(demo, { w: 400, h: 300, nw: 150, nh: 50, fit: true }); [[100, 55], [300, 55], [300, 245], [100, 245]].forEach((p, i) => { demo.nodes[i][3] = p[0]; demo.nodes[i][4] = p[1]; }); }
  const readout = h('p', { class: 'muted', text: 'Click a variable to push it up.' });
  const r = renderCLD(demo, { onNode: id => { const sh = r.setShock(id); readout.replaceChildren(shockText(demo, id, sh)); } });
  const sessions = [
    ['S1', 'Heatwaves & systems thinking', 's1'], ['S2', 'Sustainable development', 's2'], ['S3', 'Introduction to ecology', 's3'], ['S4', 'Planetary boundaries', 's4'],
    ['S5', 'Doughnut, poverty, inequality', 's5'], ['S6', 'Our economic model', 's6'], ['S7', 'Graded group assignment', null], ['S8', 'Conclusion & exam prep', null]];
  let confirmBox = null;
  const resetBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (confirmBox) return;
    confirmBox = h('span', { class: 'confirm' }, 'Erase your progress on this device?',
      h('button', { class: 'btn small', type: 'button', onclick: () => { S = { fc: {}, drills: {}, quizBest: null, tests: [], builder: null, loopStreak: 0, loopBest: 0, theme: S.theme }; save(); render(); } }, 'Erase'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
    resetBtn.after(confirmBox);
  } }, 'Reset progress');
  return h('section', null,
    h('div', { class: 'hero' },
      h('div', { class: 'rh-hero stack', id: 'hero' },
        h('span', { class: 'label', text: 'EDHEC BBA1 · Societal and Global Challenges · Sessions 1–6' }),
        h('h1', null, 'Think in ', h('em', { text: 'loops' }), ', not lines.'),
        h('p', { text: 'We tend to look for one cause and one fix. This course trains the opposite reflex: map the environmental, social and economic variables, sign the links, and spot the feedback loops before acting.' }),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { loopsSub = 'learn'; go('loops'); } }, 'Open the causal-diagram lab'),
          h('button', { class: 'btn', type: 'button', onclick: () => { pendingTest = true; go('quiz'); } }, 'Take the mixed test'))),
      h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Try it · the S1 unintended consequence' }), h('div', { class: 'canvas', style: 'box-shadow:none' }, r.el), readout)),
    h('div', { class: 'tiles' },
      tile('Flashcards known', `${known} / ${FC.length}`), tile('Drills completed', `${drillsDone} / ${allDrills}`),
      tile('Best practice quiz', S.quizBest != null ? S.quizBest + '%' : '—'), tile('Best loop streak', String(S.loopBest || 0))),
    h('div', { class: 'stack' }, h('h2', { text: 'The course in eight sessions' }),
      h('div', { class: 'arc' }, sessions.map(([n, t, k]) => h('button', { class: 's', type: 'button', disabled: !k, onclick: () => { if (k) { cardFilter = k; go('cards'); } } },
        h('span', { class: 'n', text: n }), h('b', { text: t }), h('span', { class: 'muted', style: 'font-size:.82rem', text: k ? 'Open key cards' : 'Not in these slides' }))))),
    h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Assessment' }),
      h('p', null, h('b', { text: 'Individual exam on the Hub: 80%' }), ' — all slides from sessions 1–8. Be able to define the key concepts and know the lessons from the empirical research shown in class. ',
        h('b', { text: 'Group work: 20%' }), ' (announced for session 6 in session 1; the session 6 slides announce the graded group assignment for session 7).')),
    h('div', { class: 'row' }, resetBtn));
};
function tile(l, v) { return h('div', { class: 'tile' }, h('span', { class: 'label', text: l }), h('span', { class: 'v', text: v })); }

/* ================= TIMELINE ================= */
VIEWS.time = function () {
  const wrap = h('section', null);
  function menu() {
    keyHandler = null;
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Timeline' }), h('p', { class: 'muted', text: 'Dates the course attaches to concepts, reports and boundaries.' })),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: orderGame }, 'Put 5 events in order'),
        h('button', { class: 'btn', type: 'button', onclick: yearQuiz }, 'Which year? (10 questions)')),
      h('div', { class: 'sheet' }, h('div', { class: 'tl' }, TIMELINE.map(([y, t, k]) => h('div', { class: 'ev' }, h('span', { class: 'yr', text: String(y) }), h('span', null, t, ' ', h('span', { class: 'tag', text: TOPICS[k].split(' · ')[0] })))))));
  }
  function yearQuiz() {
    const qs = shuffle(TIMELINE).slice(0, 10).map(([y, t, k]) => {
      const years = new Set([y]); while (years.size < 4) { const c = pick(TIMELINE)[0]; if (c !== y) years.add(c); }
      return { t: k, src: TOPICS[k], prompt: `In which year? ${t}`, a: String(y), opts: shuffle([...years].map(String)), ex: '' };
    });
    wrap.replaceChildren(runner({ title: 'Which year?', qs, mode: 'practice', onBack: menu, retry: w => wrap.replaceChildren(runner({ title: 'Which year?', qs: w, mode: 'practice', onBack: menu, restart: yearQuiz })), restart: yearQuiz }));
  }
  function orderGame() {
    keyHandler = null;
    let pool; do { pool = shuffle(TIMELINE).slice(0, 5); } while (new Set(pool.map(x => x[0])).size < 5);
    const built = []; const poolEl = h('div', { class: 'pool' }), builtEl = h('div', { class: 'built' }), msg = h('div');
    const target = pool.slice().sort((a, b) => a[0] - b[0]);
    function paint() {
      poolEl.replaceChildren(...pool.map(x => h('button', { class: 'piece', type: 'button', onclick: () => { pool = pool.filter(y => y !== x); built.push(x); paint(); } }, x[1])));
      builtEl.replaceChildren(...(built.length ? built.map((x, n) => h('button', { class: 'piece', type: 'button', onclick: () => { built.splice(n, 1); pool.push(x); paint(); } }, h('span', { class: 'no', text: String(n + 1) }), x[1])) : [h('span', { class: 'muted', text: 'Tap the events from oldest to most recent.' })]));
      msg.replaceChildren();
    }
    paint();
    wrap.replaceChildren(h('div', { class: 'sheet stack' },
      h('div', { class: 'row' }, h('span', { class: 'label grow', text: 'Oldest → most recent' }), h('button', { class: 'btn ghost small', type: 'button', onclick: menu }, 'Back')),
      poolEl, h('span', { class: 'label', text: 'Your order' }), builtEl,
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => {
        if (pool.length) { msg.replaceChildren(h('div', { class: 'feedback no', text: 'Place all five events first.' })); return; }
        const ok = built.every((x, n) => x === target[n]);
        [...builtEl.children].forEach((b, n) => { b.style.borderColor = built[n] === target[n] ? 'var(--good)' : 'var(--bad)'; });
        msg.replaceChildren(h('div', { class: 'feedback ' + (ok ? 'ok' : 'no') }, h('b', { text: ok ? 'Right order. ' : 'Not yet. ' }), h('ol', { style: 'margin:6px 0 0;padding-left:20px' }, target.map(x => h('li', { text: `${x[0]} — ${x[1]}` })))));
      } }, 'Check'), h('button', { class: 'btn', type: 'button', onclick: orderGame }, 'New set')), msg));
  }
  menu();
  return wrap;
};

/* ================= POVERTY LAB ================= */
const POV_LINE = 1337, MEDIAN = 2228;
function cuOf(adults, kids) { return 1 + 0.5 * Math.max(0, adults - 1) + 0.3 * kids; }
VIEWS.poverty = function () {
  const num = (id, label, val, step) => { const i = h('input', { type: 'number', id, min: '0', step: step || '1', value: String(val) }); return [i, h('div', { class: 'field' }, h('label', { for: id, text: label }), i)]; };
  const [inc, fInc] = num('pInc', 'Household income (€/month)', 3000, '50');
  const [pay, fPay] = num('pPay', 'Mandatory payments: direct taxes (€/month)', 300, '10');
  const [ad, fAd] = num('pAd', 'People aged 14 or over (incl. you)', 2);
  const [ch, fCh] = num('pCh', 'Children under 14', 1);
  const out = h('div', { class: 'stack' });
  const scale = h('div', { class: 'scale' });
  const MAX = 3500;
  function calc() {
    const I = Math.max(0, Number(inc.value) || 0), P = Math.max(0, Number(pay.value) || 0), A = Math.max(1, Math.floor(Number(ad.value) || 1)), C = Math.max(0, Math.floor(Number(ch.value) || 0));
    const cu = cuOf(A, C), sol = (I - P) / cu, poor = sol < POV_LINE;
    out.replaceChildren(
      h('div', { class: 'row' }, h('span', { class: 'result', text: `€${Math.round(sol).toLocaleString('en-GB')}` }), h('span', { class: 'muted', text: 'standard of living per month' })),
      h('p', null, `(${I.toLocaleString('en-GB')} − ${P.toLocaleString('en-GB')}) ÷ ${cu.toFixed(1)} CU  ·  CU = 1 + 0.5 × ${A - 1} + 0.3 × ${C}`),
      h('div', { class: 'feedback ' + (poor ? 'no' : 'ok') }, h('b', { text: poor ? 'Below the French poverty line. ' : 'Above the French poverty line. ' }),
        `Every member of this household is counted ${poor ? 'as living' : 'as not living'} in relative monetary poverty (threshold €1,337 = 60% of the median standard of living, €2,228).`));
    const x = v => `${Math.min(100, v / MAX * 100)}%`;
    scale.replaceChildren(h('div', { class: 'track' }),
      h('div', { class: 'mark', style: `left:${x(POV_LINE)}` }, h('span', { text: '€1,337 · 60% of median' })),
      h('div', { class: 'mark up', style: `left:${x(MEDIAN)}` }, h('span', { text: '€2,228 · median' })),
      h('div', { class: 'you', style: `left:${x(Math.max(0, sol))}`, title: 'This household' }));
  }
  [inc, pay, ad, ch].forEach(i => i.addEventListener('input', calc));
  calc();
  const wrap = h('section', null);
  function practice() {
    const qs = Array.from({ length: 6 }, () => {
      const A = 1 + Math.floor(Math.random() * 3), C = Math.floor(Math.random() * 3);
      const cu = cuOf(A, C); const target = POV_LINE * (0.7 + Math.random() * 0.7);
      const I = Math.round((target * cu) / 50) * 50 + 100, P = Math.round(I * (0.05 + Math.random() * 0.08) / 10) * 10;
      const sol = (I - P) / cu, poor = sol < POV_LINE;
      return { t: 's5', src: TOPICS.s5, prompt: `${A} person${A > 1 ? 's' : ''} aged 14+ and ${C} child${C === 1 ? '' : 'ren'} under 14. Income €${I.toLocaleString('en-GB')}/month, direct taxes €${P}/month.\nAre they below the French poverty line (€1,337)?`,
        a: poor ? 'Yes, below the line' : 'No, above the line', opts: ['Yes, below the line', 'No, above the line'],
        ex: `CU = ${cu.toFixed(1)}; (${I} − ${P}) ÷ ${cu.toFixed(1)} = €${Math.round(sol)} per month.` };
    });
    wrap.replaceChildren(runner({ title: 'Poor or not?', qs, mode: 'practice', onBack: draw, retry: w => wrap.replaceChildren(runner({ title: 'Poor or not?', qs: w, mode: 'practice', onBack: draw, restart: practice })), restart: practice }));
  }
  function draw() {
    keyHandler = null;
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Poverty lab' }), h('p', { class: 'muted', text: 'Session 5: how Insee computes the standard of living and the relative poverty line. Pre-filled with the course example (2 adults + a 9-year-old).' })),
      h('div', { class: 'sheet stack' }, h('div', { class: 'calc' }, fInc, fPay, fAd, fCh), out, scale),
      h('div', { class: 'side' },
        h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'What counts as income' }),
          h('ul', { style: 'margin:0;padding-left:18px' }, h('li', { text: 'Earnings net of social contributions (salaries, self-employment profits)' }), h('li', { text: 'Income from assets (interest, dividends, rent received)' }), h('li', { text: 'Pensions, unemployment benefits' }), h('li', { text: 'Social benefits and minimum social benefits (family allowances, housing aid, RSA…)' })),
          h('p', null, h('b', { text: 'Minus' }), ' mandatory payments: direct taxes (income tax, CSG, CRDS…).')),
        h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Absolute vs relative' }),
          h('p', null, h('b', { text: 'Absolute (World Bank): ' }), 'below $3.00/day in PPP = extreme poverty; 10.1% of the world (831 million) in 2025.'),
          h('p', null, h('b', { text: 'Relative (France, Eurostat): ' }), 'below 60% of the national median standard of living; 15.4% in France (2024).'),
          h('button', { class: 'btn primary', type: 'button', onclick: practice }, 'Practise: poor or not? (6 households)'))));
  }
  draw();
  return wrap;
};

render();
