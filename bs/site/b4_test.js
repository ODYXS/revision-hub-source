/* ================= the MCQ and the Exam: start, questions, result, corrections =================
   The Exam is the full TOSA format (35 adaptive questions, 1-hour clock, corrections at the end). The MCQ is open practice: no
   set number of questions, the right answer and why right after each one, a Finish button whenever you want, then the score so
   far and the level. A validated answer is final. The test in progress is saved after each answer (S.runs[mode]) and
   resumes after a reload; the Exam's clock runs from its start time. TEST.view(mode, ctx) draws the tab. */
const TEST = (() => {
  const HOUR = 3600e3;
  const pad = n => String(n).padStart(2, '0');
  const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
  const qById = id => BANK.find(q => q.id === id);
  // the topics of the Exercises start page, by their short names (the four TOSA domains of the software)
  const topics = () => APP === 'excel' ? ['Environment', 'Functions', 'Formatting', 'Data'] : ['Environment', 'Layout', 'Editing', 'Graphics and tables'];
  const KINDS = [['all', 'All', 'mixed'], ['mcq', 'Questions', 'multiple choice'], ['zone', 'Find the command', 'in the ribbon'], ['task', 'Tasks', 'in the software']];
  // the timer pill of the exams (as the other courses): bottom left, where Ask AI sits (Ask AI is hidden while it shows)
  function rhTimer(totalMs) {
    const NS = 'http://www.w3.org/2000/svg', LEN = 2 * Math.PI * 21;
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    const icon = mk('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    icon.append(mk('circle', { cx: 12, cy: 13, r: 8 }), mk('path', { d: 'M12 9v4l2.5 2M9.5 2.5h5' }));
    const hm = h('span', { class: 'hm' }), sec = h('span', { class: 'sec' }), mn = h('span', { class: 'mn' });
    const ring = mk('circle', { cx: 24, cy: 24, r: 21, class: 'xt-fill' }); ring.style.strokeDasharray = String(LEN);
    const rsvg = mk('svg', { viewBox: '0 0 48 48', class: 'xt-ring', 'aria-hidden': 'true' });
    rsvg.append(mk('circle', { cx: 24, cy: 24, r: 21, class: 'xt-track' }), ring);
    const el = h('div', { class: 'exam-timer lg rh-timer', role: 'timer', 'aria-label': 'Time left' }, icon, h('b', null, hm, sec, mn), rsvg);
    const set = ms => {
      const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), t = `${Math.floor(m / 60)}:${pad(m % 60)}:${pad(s % 60)}`;
      hm.textContent = t.slice(0, 5); sec.textContent = t.slice(5); mn.textContent = String(Math.ceil(Math.max(0, ms) / 60000));
      ring.style.strokeDashoffset = String(LEN * (1 - Math.max(0, Math.min(1, ms / totalMs))));
      el.classList.toggle('low', ms < 300000);
    };
    return { el, set };
  }

  function view(mode, X) {
    const { h, S, save, A } = X;
    S.runs = S.runs || {}; S.last = S.last || {};
    // Weak spots: a question missed in Exercises is kept (n = 0) and leaves the list after two right answers in a row
    const weakIds = () => Object.keys(S.weak || {}).filter(id => qById(id));
    const weakNote = (id, ok) => { const w = S.weak || (S.weak = {}); if (!ok) w[id] = { n: 0 }; else if (w[id] && ++w[id].n >= 2) delete w[id]; };
    const sec = h('section', { class: 'tosa' });
    let timer = 0, handle = null;
    const stop = () => { clearInterval(timer); if (handle) { handle.destroy(); handle = null; } };
    X.onLeave(stop);
    const exam = mode === 'exam';
    const run = () => S.runs[mode];
    const show = node => { stop(); sec.replaceChildren(node); };

    /* ---------- start ---------- */
    function startScreen() {
      const best = exam ? S.examBest : S.mcqBest, last = S.last[mode], hist = (S.hist || []).slice().reverse();
      const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
      const dateOf = t => new Date(t).toLocaleDateString(document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      const phone = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
      const notes = [h('p', { class: 'emu-note center' }, h('span', null, h('span', { text: A.emulated.intro }), ' ', exam ? h('span', { text: 'Independent practice, not an official TOSA test.' }) : null, exam ? ' ' : null, phone ? h('span', { text: 'Best on a computer.' }) : null))];
      const corrections = last ? h('button', { class: 'btn small ghost', type: 'button', onclick: () => show(resultScreen(last, true)) }, 'See the last corrections') : null;
      if (exam) return h('div', { class: 'stack' },
        h('div', { class: 'mcq-start', id: 'hero' },
          h('div', { class: 'mcq-intro' }, h('h1', { text: 'Exam' }),
            h('p', { text: `The full mock exam, in the real format, with tasks done in ${A.name}.` }),
            h('div', { class: 'facts' }, fact('1 h', 'time limit'), fact('35', 'questions'), fact(String(hist.length), 'exams finished'))),
          h('div', { class: 'mcq-set' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Rules' }),
              h('div', { class: 'mcq-len mcq-rules' }, [['Questions', 'chosen as you go'], ['Answers', 'final once validated'], ['Score', 'out of 1000']].map(([v, l]) => h('div', null, h('b', { text: v }), h('small', { text: l }))))),
            h('button', { class: 'btn primary mcq-go', type: 'button', onclick: begin }, 'Start the exam'),
            corrections,
            hist.length ? h('details', { class: 'exam-history' }, h('summary', { text: 'History' }),
              h('ul', { class: 'past' }, hist.map(e => h('li', null, h('span', { text: `${dateOf(e.date)} · ${e.level}` }), h('b', { class: 'num', text: `${e.score} / 1000` }))))) : null)),
        notes);
      // Exercises: open practice, a kind of question and a topic chosen here, then start
      const o = S.exOpt = Object.assign({ type: 'all', dom: 'all' }, S.exOpt);
      const wn = weakIds().length;
      if (o.type === 'weak' && !wn) o.type = 'all';   // nothing left to review
      const kinds = KINDS.concat([['weak', 'Weak spots', wn ? `${wn} to review` : 'none yet']]);
      const kindBtns = kinds.map(([id, t, hint]) => h('button', { type: 'button', role: 'radio', disabled: id === 'weak' && !wn ? true : null, 'aria-checked': String(o.type === id), onclick: () => { o.type = id; save(); paint(); } }, h('b', { text: t }), h('small', { text: hint })));
      const topBtns = ['all', 0, 1, 2, 3].map(d => h('button', { type: 'button', role: 'radio', 'aria-checked': String(o.dom === d), onclick: () => { o.dom = d; save(); paint(); } }, h('b', { text: d === 'all' ? 'All' : topics()[d] })));
      const paint = () => { kindBtns.forEach((b, k) => b.setAttribute('aria-checked', String(kinds[k][0] === o.type))); topBtns.forEach((b, k) => b.setAttribute('aria-checked', String(['all', 0, 1, 2, 3][k] === o.dom))); };
      return h('div', { class: 'stack' },
        h('div', { class: 'mcq-start', id: 'hero' },
          h('div', { class: 'mcq-intro' }, h('h1', { text: 'Exercises' }),
            h('p', { text: 'Pick a kind of question and a topic, then start. The right answer shows after each one.' }),
            h('div', { class: 'facts' }, fact('—', 'no timer'), fact('∞', 'questions'), best != null ? fact(`${best} / 1000`, 'best score') : null)),
          h('div', { class: 'mcq-set' },
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Type' }), h('div', { class: 'mcq-len five mcq-type', role: 'radiogroup', 'aria-label': 'Type' }, kindBtns)),
            h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Topic' }), h('div', { class: 'mcq-len five', role: 'radiogroup', 'aria-label': 'Topic' }, topBtns)),
            h('button', { class: 'btn primary mcq-go', type: 'button', onclick: begin }, 'Start the exercises'),
            corrections)),
        notes);
    }
    function begin() {
      S.runs[mode] = ADAPT.start(mode); S.runs[mode].picks = []; S.runs[mode].cur = null;
      if (!exam) {
        const o = S.exOpt || {}, weak = o.type === 'weak' && weakIds().length > 0;
        S.runs[mode].opt = weak ? { dom: null, type: null, ids: weakIds(), weak: true } : { dom: typeof o.dom === 'number' ? o.dom : null, type: o.type && o.type !== 'all' && o.type !== 'weak' ? o.type : null };
      }
      save(); questionScreen();
    }

    /* ---------- one question ---------- */
    function questionScreen() {
      const r = run(); if (!r) return show(startScreen());
      if (exam && Date.now() - r.t0 >= HOUR) return end();
      let q = r.cur && qById(r.cur);
      if (!q) { q = ADAPT.next(r, BANK); if (!q) return end(); r.cur = q.id; save(); }
      const n = r.ids.length + 1, right = r.ans.filter(Boolean).length;
      let choice = null;
      const clock = exam ? rhTimer(HOUR) : null;
      const validate = h('button', { class: 'btn primary', type: 'button', disabled: q.type !== 'task', onclick: () => answer(false) }, 'Validate');
      const skip = h('button', { class: 'btn', type: 'button', onclick: () => answer(true) }, 'Skip');
      const chosen = h('p', { class: 'muted zone-pick', 'aria-live': 'polite' });
      let body;
      if (q.type === 'mcq') {
        const opts = q.opts.map((o, k) => h('button', { class: 'opt', type: 'button', 'data-o': k, 'aria-pressed': 'false', onclick: e => {
          choice = k; body.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); validate.disabled = false; } },
          h('span', { class: 'key', text: 'ABCD'[k] }), h('span', { text: o })));
        body = h('div', { class: 'stack' }, q.fig ? figure(q.fig) : null, h('div', { class: 'opts' }, opts));
      } else {
        const host = h('div', { class: 'emu-host' });
        body = h('div', { class: 'stack' }, host, h('p', { class: 'emu-note', text: A.emulated[q.type === 'zone' ? 'zone' : 'task'] }),
          q.type === 'zone' ? chosen : h('div', { class: 'row' }, h('button', { class: 'btn small ghost', type: 'button', onclick: () => handle && handle.reset() }, 'Reset the exercise')));
        requestAnimationFrame(() => {
          // a task opens in the real spreadsheet when the page has one (Excel: Univer); a "find the command" in the emulated ribbon
          handle = q.type === 'task' && typeof XLU !== 'undefined' ? XLU.mount(host, q.start || {})
            : EMU.mount(host, q.start || {}, { mode: q.type === 'zone' ? 'zone' : 'task', onZone: id => { choice = id; chosen.textContent = 'Your choice: ' + EMU.label(id); validate.disabled = false; } });
          host.emu = handle;   // the page tests reach the workbook through the host element
        });
      }
      async function answer(skipped) {
        let ok = false, pick = null;
        if (!skipped) {
          if (q.type === 'mcq') { pick = choice; ok = choice === q.ok; }
          else if (q.type === 'zone') { pick = choice; ok = [].concat(q.cmd).includes(choice); }
          else { validate.disabled = true; if (handle.ready) await handle.ready; await handle.commit(); const res = EMU.check(handle.model(), q.checks); ok = res.ok; pick = ok ? 'done' : 'not done'; }
        }
        ADAPT.answer(r, q, ok); r.picks.push(pick); r.cur = null;
        if (!exam && !skipped) weakNote(q.id, ok);
        save();
        if (!exam) feedback(ok, pick);
        else if (r.ids.length >= ADAPT.N) end(); else questionScreen();
      }
      function feedback(ok, pick) {   // the MCQ shows the right answer and why, then waits for Next
        const good = q.type === 'mcq' ? q.opts[q.ok] : q.type === 'zone' ? [].concat(q.cmd).map(EMU.label).join(' / ') : '';
        body.inert = true;
        if (q.type === 'mcq') body.querySelectorAll('.opt').forEach((b, k) => { b.classList.toggle('good', k === q.ok); b.classList.toggle('bad', k === pick && k !== q.ok); });
        const next = h('button', { class: 'btn primary', type: 'button', onclick: questionScreen }, 'Next question');
        foot.before(h('div', { class: 'tq-fb', role: 'status' },
          h('span', { class: 'pill ' + (ok ? 'ok' : 'err'), text: pick == null ? 'Skipped' : ok ? '✓ right' : '✗ wrong' }),
          good ? h('p', null, h('span', { class: 'muted', text: 'The answer: ' }), h('b', { text: good })) : null,
          h('p', { class: 'rv-why', text: q.why })));
        foot.replaceChildren(next); next.focus();
        node.querySelector('.qn').replaceChildren(...counter(r.ids.length, r.ans.filter(Boolean).length));
      }
      let ask = null;   // asked in the page: a browser's confirm() can be blocked
      const finish = h('button', { class: 'btn small ghost quit', type: 'button', onclick: () => { if (r.ids.length) end(); else { S.runs[mode] = null; save(); show(startScreen()); } } }, 'Finish');   // nothing is lost: only the answered questions count
      const quit = h('button', { class: 'btn small ghost quit', type: 'button', 'aria-expanded': 'false', onclick: () => {
        if (ask) return;
        ask = h('span', { class: 'confirm', role: 'alert' }, exam ? 'End the exam now? The questions left will count as wrong.' : 'End the MCQ now? The questions left will count as wrong.',
          h('button', { class: 'btn small', type: 'button', onclick: end }, 'End the test'),
          h('button', { class: 'btn small ghost', type: 'button', onclick: () => { ask.remove(); ask = null; quit.setAttribute('aria-expanded', 'false'); quit.focus(); } }, 'Cancel'));
        quit.setAttribute('aria-expanded', 'true'); quit.parentNode.append(ask); ask.querySelector('.btn').focus(); } }, 'End the test');
      const counter = (k, ok) => [h('span', { text: `Answered: ${k}` }), ' · ', h('span', { text: `Right: ${ok}` })];   // the MCQ has no "question n of 35"
      const foot = h('div', { class: 'tq-foot' }, skip, validate);
      const node = h('div', { class: 'tq stack', 'data-q': q.id },
        h('div', { class: 'tq-head' }, h('span', { class: 'qn' }, exam ? `Question ${n} / ${ADAPT.N}` : counter(r.ids.length, right)), h('span', { class: 'qd muted', text: A.domains[q.dom][0] }), exam ? quit : finish),
        h('div', { class: 'tq-q' }, h('span', { class: 'tq-kind', text: q.type === 'task' ? 'Task' : q.type === 'zone' ? 'Find the command' : 'Multiple choice' }), h('p', { class: 'tq-text', text: q.q })),
        body,
        foot, clock ? clock.el : null);
      show(node);
      if (exam) { const tick = () => { const left = HOUR - (Date.now() - r.t0); clock.set(left); if (left <= 0) end(); }; tick(); timer = setInterval(tick, 1000); }
    }
    function figure(fig) {   // a small sheet drawn read-only, for questions about what a formula returns
      const wb = XLM.book(fig), s = XLM.cur(wb), lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
      const rows = []; for (let r = 0; r < s.rows; r++) { const tds = []; for (let c = 0; c < s.cols; c++) { const ref = XLM.refName(r, c), cell = s.cells[ref]; tds.push(h('td', { class: typeof XLM.value(wb, ref) === 'number' ? 'num' : null, text: cell && cell.f != null && fig.showFormulas ? XLM.formulaText(wb, ref, lang) : XLM.display(wb, ref, lang) })); } rows.push(h('tr', null, h('th', { text: r + 1 }), tds)); }
      return h('div', { class: 'tw fig', 'data-noi18n': fig.noi18n ? '' : null }, h('table', { class: 'figgrid' }, h('thead', null, h('tr', null, h('th'), [...Array(s.cols)].map((_, c) => h('th', { text: XLM.colName(c) })))), h('tbody', null, rows)));
    }

    /* ---------- the end ---------- */
    function end() {
      const r = run(); if (!r) return show(startScreen());
      ADAPT.finish(r); const res = ADAPT.score(r, BANK);
      const rec = Object.assign(res, { mode, ids: r.ids, ans: r.ans, picks: r.picks, used: Math.min(HOUR, Date.now() - r.t0), date: Date.now() });
      const weakRun = !exam && r.opt && r.opt.weak;   // a weak-spots run does not count in the best score or the dashboard
      if (!weakRun) { S.last[mode] = rec; if (exam) S.examBest = Math.max(S.examBest || 0, res.score); else S.mcqBest = Math.max(S.mcqBest || 0, res.score); }
      if (exam) S.hist = (S.hist || []).concat({ date: Date.now(), score: res.score, level: res.level }).slice(-30);
      S.runs[mode] = null; save(); show(resultScreen(rec));
      if (weakRun || !window.RH || !RH.progress) return;   // for the account dashboard: the MCQ's score is its right answers out of the ones answered
      RH.progress.record(exam ? { course: APP, mode, score: res.score, max: 1000, level: res.level, dur: rec.used } : { course: APP, mode, score: res.right, max: res.asked, level: res.level, dur: rec.used });   // for the account dashboard
    }
    function resultScreen(rec, old) {
      const pct = v => Math.max(0, Math.min(100, (v - 1) / 999 * 100));
      const scale = h('div', { class: 'scale', role: 'img', 'aria-label': `${rec.score} out of 1000` },
        ADAPT.LEVELS.map(([name, lo, hi]) => h('div', { class: 'seg' + (name === rec.level ? ' on' : ''), style: `flex:${hi - lo + 1}` }, h('span', { text: name }), h('small', { class: 'num', text: `${lo}–${hi}` }))),
        h('i', { class: 'mark', style: `left:${pct(rec.score)}%` }));
      const doms = h('div', { class: 'doms' }, A.domains.map(([name], d) => h('div', { class: 'dom' }, h('span', { text: name }), h('div', { class: 'bar' }, h('i', { style: `width:${rec.domains[d] || 0}%` })), h('b', { class: 'num', text: rec.domains[d] == null ? '—' : rec.domains[d] + ' %' }))));
      const list = h('ol', { class: 'review', hidden: true }, rec.ids.map((id, k) => reviewItem(qById(id), rec.ans[k], rec.picks[k], k)));
      const toggle = h('button', { class: 'btn', type: 'button', onclick: () => { list.hidden = !list.hidden; toggle.textContent = list.hidden ? 'See the corrections' : 'Hide the corrections'; } }, 'See the corrections');
      return h('div', { class: 'stack' },
        h('div', { class: 'rh-hero wide stack result', id: 'hero' },
          h('p', { class: 'muted', text: old ? (exam ? 'Your last exam' : 'Your last MCQ') : exam ? 'Exam finished' : 'MCQ finished' }),
          h('h1', null, h('span', { class: 'num', text: String(rec.score) }), h('small', { text: ' / 1000' })),
          h('p', { class: 'lvl', text: `Level: ${rec.level}` }),
          h('p', { class: 'muted', text: rec.certified ? 'At the real test, this score earns the certification (351 and above).' : 'Below 351: at the real test, a certificate of completion instead of the certification.' }),
          scale),
        h('div', { class: 'sheet stack' }, h('h2', { text: 'By domain' }), doms,
          h('p', { class: 'muted', text: `${rec.right} right answers out of ${exam ? ADAPT.N : rec.asked}` + (exam ? ` · time used ${clock(rec.used)}` : '') })),
        h('div', { class: 'row center' }, toggle, h('button', { class: 'btn primary', type: 'button', onclick: begin }, exam ? 'Take another exam' : 'Take another MCQ')),
        list);
    }
    function reviewItem(q, ok, pick, k) {
      if (!q) return null;
      let yours = '', right = '';
      if (q.type === 'mcq') { yours = pick == null ? 'Skipped' : q.opts[pick]; right = q.opts[q.ok]; }
      else if (q.type === 'zone') { yours = pick == null ? 'Skipped' : EMU.label(pick); right = [].concat(q.cmd).map(EMU.label).join(' / '); }
      else { yours = pick == null ? 'Skipped' : ok ? 'Done right' : 'Not done as asked'; }
      return h('li', { class: 'rv ' + (ok ? 'ok' : 'ko') },
        h('div', { class: 'rv-head' }, h('span', { class: 'pill ' + (ok ? 'ok' : 'err'), text: ok ? '✓ right' : '✗ wrong' }), h('span', { class: 'muted', text: `${k + 1} · ${A.domains[q.dom][0]} · ${ADAPT.LEVELS[q.lvl][0]}` })),
        h('p', { class: 'rv-q', text: q.q }),
        h('p', null, h('span', { class: 'muted', text: 'Your answer: ' }), yours),
        right ? h('p', null, h('span', { class: 'muted', text: 'The answer: ' }), h('b', { text: right })) : null,
        h('p', { class: 'rv-why', text: q.why }));
    }

    if (run()) questionScreen(); else show(startScreen());
    return sec;
  }
  return { view };
})();
