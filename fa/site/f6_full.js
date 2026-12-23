
/* ================= FULL CASES VIEW: case sheet | answer sheet ================= */
const FX_GROUPS = [
  ['Assets', ['Cash', 'Accounts Receivable', 'Inventory', 'Prepaid Expenses', 'Input VAT', 'VAT Receivable', 'Property, Plant and Equipment']],
  ['Contra-asset', ['Accumulated Depreciation']],
  ['Liabilities', ['Accounts Payable', 'Unearned Revenues', 'Bank Loan', 'Output VAT', 'VAT Payable', 'Other Liabilities']],
  ['Equity', ['Capital']],
  ['Revenue', ['Revenue']],
  ['Expenses', ['Advertising Expense', 'Cost of Goods Sold', 'Depreciation Expense', 'Income Tax Expense', 'Insurance Expense', 'Interest Expense', 'Rent Expense', 'Salary Expense', 'Utilities Expense']]];
const fxClose = (a, b) => Math.abs(a - b) <= 0.02;
const fxTime = s => { s = Math.floor(s || 0); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
const fxPhone = () => window.matchMedia('(max-width: 979px)').matches;
/* The account picker (11 December 2026): one box that is both a drop-down (the chevron, grouped like the old list) and a
   search field (type "Inpu" and Input VAT is offered). Same contract as the select it replaced: .value is the English
   account name or '', a 'change' event fires when it changes, .focus() goes to the field. Matches the shown (French) name too. */
function fxSelect(v, groups) {
  const T = s => (window.uiT ? window.uiT(s) : s), norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const all = (groups || FX_GROUPS).flatMap(([g, list]) => list.map(a => ({ g, a })));
  let value = '', open = false, act = -1, shown = [];
  const input = h('input', { type: 'text', class: 'fxcb-in', role: 'combobox', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Account', 'aria-autocomplete': 'list', 'aria-expanded': 'false', placeholder: T('Account…') });
  const chev = h('button', { type: 'button', class: 'fxcb-btn', tabindex: '-1', 'aria-label': 'Show the accounts' });
  chev.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const list = h('ul', { class: 'fxcb-list', role: 'listbox', 'aria-label': 'Account' });
  const box = h('div', { class: 'fxcb' }, input, chev, list);
  list.hidden = true;
  const find = t => { const n = norm(t); return n ? all.find(x => norm(x.a) === n || norm(T(x.a)) === n) : null; };
  const setValue = a => { if (a === value) return; value = a; box.dispatchEvent(new Event('change')); };
  function matches() {
    const n = norm(input.value), full = !n || (value && norm(T(value)) === n);   // untouched, or still showing the chosen one: offer them all
    if (full) return all;
    const hit = x => { const e = norm(x.a), f = norm(T(x.a)); return e.includes(n) || f.includes(n); };
    const first = x => norm(x.a).startsWith(n) || norm(T(x.a)).startsWith(n);
    const m = all.filter(hit); return [...m.filter(first), ...m.filter(x => !first(x))];
  }
  function paint() {
    shown = matches(); list.replaceChildren();
    if (!shown.length) { list.append(h('li', { class: 'fxcb-none', role: 'presentation', text: 'No account found' })); act = -1; return; }
    const grouped = shown.length === all.length; let g = '';
    shown.forEach((x, i) => {
      if (grouped && x.g !== g) { g = x.g; list.append(h('li', { class: 'fxcb-grp', role: 'presentation', text: g })); }
      const li = h('li', { class: 'fxcb-opt', role: 'option', 'aria-selected': String(x.a === value), text: x.a });
      li.dataset.i = String(i);
      li.addEventListener('mousedown', e => e.preventDefault());   // keep the focus in the field
      li.addEventListener('click', () => pick(x.a));
      list.append(li);
    });
    if (act < 0 || act >= shown.length) act = Math.max(0, shown.findIndex(x => x.a === value));
    mark();
  }
  function mark() {
    list.querySelectorAll('.fxcb-opt').forEach(li => { const on = Number(li.dataset.i) === act; li.classList.toggle('on', on); if (on) li.scrollIntoView({ block: 'nearest' }); });
  }
  function show(on) {
    if (on === open) { if (on) paint(); return; }
    open = on; list.hidden = !on; input.setAttribute('aria-expanded', String(on)); box.classList.toggle('open', on);
    if (on) { act = -1; paint(); }
  }
  function pick(a) { setValue(a); input.value = T(a); show(false); }
  function settle() {   // leaving the field: an exact name sticks, anything else goes back to the chosen account
    const f = find(input.value);
    if (f) { setValue(f.a); input.value = T(f.a); } else { input.value = value ? T(value) : ''; if (!input.value) setValue(''); }
  }
  input.addEventListener('focus', () => { input.select(); });
  input.addEventListener('click', () => show(true));
  input.addEventListener('input', () => { const f = find(input.value); setValue(f ? f.a : ''); act = -1; show(true); paint(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!open) { show(true); return; }
      act = Math.min(shown.length - 1, Math.max(0, act + (e.key === 'ArrowDown' ? 1 : -1))); mark();
    } else if (e.key === 'Enter') {
      if (open && shown[act]) { e.preventDefault(); pick(shown[act].a); }
    } else if (e.key === 'Escape') { if (open) { e.preventDefault(); input.value = value ? T(value) : ''; show(false); } }
  });
  input.addEventListener('blur', () => { settle(); show(false); });
  chev.addEventListener('mousedown', e => e.preventDefault());
  chev.addEventListener('click', () => { if (open) show(false); else { input.focus(); show(true); } });
  Object.defineProperty(box, 'value', { get: () => value, set: a => { value = all.some(x => x.a === a) ? a : ''; input.value = value ? T(value) : ''; } });
  box.focus = o => input.focus(o);
  box.value = v || '';
  return box;
}
function fxState(id) { S.fx = S.fx || {}; return S.fx[id] = S.fx[id] || { ans: {}, st: {}, sec: 0 }; }
function fxParse(rows) {
  const out = [], errs = [];
  (rows || []).forEach((r, i) => {
    const a = r[0], ds = String(r[1] || '').trim(), cs = String(r[2] || '').trim();
    if (!a && !ds && !cs) return;
    const d = ds ? parseAmt(ds) : 0, c = cs ? parseAmt(cs) : 0;
    if (!a || isNaN(d) || isNaN(c) || (d && c) || (!d && !c) || d < 0 || c < 0) { errs.push(i); return; }
    out.push({ a, d, c, i });
  });
  return { out, errs };
}
function fxGrade(t, lines, none) {
  const max = Math.max(1, t.lines.length);
  if (none) return { pts: t.lines.length ? 0 : 1, max, marks: {} };
  if (!t.lines.length) return { pts: 0, max, marks: Object.fromEntries(lines.map(l => [l.i, false])) };
  const key = (a, d) => a + (d ? '|D' : '|C');
  const want = {}; t.lines.forEach(([a, d, c]) => want[key(a, d)] = d || c);
  const got = {}; lines.forEach(l => { const k = key(l.a, l.d); got[k] = (got[k] || 0) + (l.d || l.c); });
  // (11 December 2026) +1 per correct line (account, side and amount). A wrong line only replaces the one it should have been,
  // so it costs nothing; the only penalty is for lines beyond the entry's size (-1 each), so listing every account does not pay.
  let ok = 0; Object.keys(got).forEach(k => { if (k in want && fxClose(got[k], want[k])) ok++; });
  const extra = Math.max(0, Object.keys(got).length - Object.keys(want).length);
  const marks = {}; lines.forEach(l => { const k = key(l.a, l.d); marks[l.i] = k in want && fxClose(got[k], want[k]); });
  return { pts: Math.max(0, ok - extra), max, marks };
}
function fxItemOk(it, str) {
  const v = parseAmt(str); if (isNaN(v)) return false;
  return fxClose(v, it.v) || (it.k === 'bs:Accumulated Depreciation' && fxClose(-v, it.v));
}
function fxScore(C, st) {
  let pts = 0, done = 0, att = 0, jp = 0, sp = 0;
  C.T.forEach(t => { const a = st.ans[t.n]; if (a && a.done) { pts += a.pts; jp += a.pts; att += Math.max(1, t.lines.length); done++; } });
  ['is', 'bs'].forEach(g => { const b = st.st[g]; if (b && b.done) { pts += b.pts; sp += b.pts; att += C.st.items.filter(i => i.grp === g).length; done++; } });
  const parts = C.T.length + 2;
  return { pts, max: C.points, pct: Math.round(100 * pts / C.points), done, parts, acc: att ? Math.round(100 * pts / att) : null, finished: done === parts, jp, sp };
}
function fxStatementTables(C) {
  const s = C.st, row = (l, v, cls) => h('tr', cls ? { class: cls } : null, h('td', { class: cls ? null : 'acct', text: l }), h('td', { class: 'n', text: v }));
  const tbl = (cap, rows) => h('div', { class: 'stack', style: 'gap:6px' }, h('span', { class: 'label', text: cap }),
    h('div', { class: 'tw' }, h('table', { class: 'jt' }, h('thead', null, h('tr', null, h('th', { text: 'Item' }), h('th', { class: 'n', text: '€' }))), h('tbody', null, rows))));
  const is = [row('Revenue', fmt(s.rev)), ...s.exps.map(([a, v]) => row(a, paren(-v))), row('Total expenses', paren(-s.totExp), 'sub'), row('Profit before tax', fmt(s.pbt), 'sub'),
    row('Income tax expense (25%)', paren(-s.tax)), row('Net income', fmt(s.ni), 'tot')];
  const head = t => h('tr', { class: 'head' }, h('td', { text: t }), h('td'));
  const bs = [head('Assets'), ...s.A.map(r => row(r[1], r[0] === 'Accumulated Depreciation' ? paren(-r[2]) : fmt(r[2]))), row('Total assets', fmt(s.TA), 'tot'),
    head('Liabilities and equity'), row('Capital', fmt(-s.B.Capital)), row('Net income', fmt(s.ni)), ...s.L.filter(r => r[0] !== 'Capital').map(r => row(r[1], fmt(r[2]))), row('Total liabilities and equity', fmt(s.TL), 'tot')];
  return { is: tbl(`Income statement · ${C.period}`, is), bs: tbl('Balance sheet at 31 December 2026', bs) };
}
let fxMode = 'list', fxCur = null, fxBooted = false;
/* the cases were rewritten (v2): answers saved for the old version would no longer match */
if (S.fxVer !== 2) { S.fx = {}; S.fxLast = null; S.fxVer = 2; save(); }
VIEWS.full = function () {
  const wrap = h('section', null);
  let timer = null, io = null;
  const setTop = () => { const t = $('.top'); document.documentElement.style.setProperty('--toph', (t ? t.offsetHeight : 100) + 'px'); }, onSize = RH.frame(setTop);
  const stop = () => { FIN.stop(); if (timer) clearInterval(timer); timer = null; if (io) io.disconnect(); io = null; document.body.classList.remove('fx-wide'); window.removeEventListener('resize', onSize); };
  cleanup.push(stop);
  const lvl = C => h('span', { class: 'fx-lvl l' + C.level, text: FX_LEVELS[C.level] });

  /* ---------- starter: choose a difficulty, then start the case (like the MCQ starter) ---------- */
  function list() {
    fxMode = 'start'; stop(); window.scrollTo(0, 0); S.fxLast = null; S.finLast = null; save();
    const nTx = fxGenerate(1000, 5).T.length;   // about 17 entries, all of them hard
    let f = S.fxFormat === 'fin' ? 'fin' : 'mid';   // the format: Midterms (the full cases) or Finals (a quarter from opening balances)
    const fact = (v, l) => h('div', { class: 'fact' }, h('b', { text: v }), h('span', { text: l }));
    const dateOf = t => new Date(t).toLocaleDateString(document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    // as the exam page of the other courses: the facts under the title, the choice, Start, and the History drop-down
    const intro = h('p'), facts = h('div', { class: 'facts' }), rules = h('div', { class: 'mcq-len mcq-rules' }), histBox = h('div', { class: 'exam-hist' });
    const paint = () => {
      S.fxFormat = f; save();
      const hist = (S.fxHist || []).filter(e => (e.fmt || 'mid') === f);
      intro.textContent = f === 'fin' ? 'A new quarter each time. Opening balances, 15 questions.' : 'A new made-up company each time. Only the harder entries.';
      facts.replaceChildren(fact('1 h 30', 'time limit'), f === 'fin' ? fact('15', 'questions') : fact(String(nTx), 'transactions'), fact(String(hist.length), 'exams finished'));
      rules.replaceChildren(...(f === 'fin' ? [['Worksheet', 'journal entries'], ['Answer sheet', '4 columns'], ['Score', 'out of 100']] : [['Journal', 'entries'], ['Statements', '2 reports'], ['Score', 'out of 100']])
        .map(([v, l]) => h('div', null, h('b', { text: v }), h('small', { text: l }))));
      histBox.replaceChildren(hist.length ? h('details', { class: 'exam-history' }, h('summary', { text: 'History' }),
        h('ul', { class: 'past' }, hist.map(e => h('li', null, h('span', { text: `${dateOf(e.date)} · ${e.name}` }), h('b', { class: 'num', text: `${e.pct}%` }))))) : null);
    };
    wrap.replaceChildren(h('div', { class: 'mcq-start', id: 'hero' },
      h('div', { class: 'mcq-intro' }, h('h1', { text: 'Exam' }), intro, facts),
      h('div', { class: 'mcq-set' },
        h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Rules' }), rules),
        h('div', { class: 'mcq-field' }, h('span', { class: 'mcq-label', text: 'Format' }), fmtSwitch(f, k => { f = k; paint(); })),
        h('button', { class: 'btn primary mcq-go', type: 'button', onclick: () => f === 'fin' ? newFinals() : newCase(5) }, 'Start the exam'),
        histBox)));
    paint();
  }
  /* a new quarter for the Finals: a new company and new figures, straight into the split screen */
  function newFinals() {
    S.finSeed = 1000 + Math.floor(Math.random() * 9000); S.fin = null; S.fxFormat = 'fin'; save();
    fxMode = 'finrun'; finRun(wrap, finGenerate(S.finSeed), list);
  }
  /* a new case: a new case number, the chosen difficulty, straight into the split screen */
  function newCase(level) {
    S.fxSeed = 1000 + Math.floor(Math.random() * 9000); S.fxLevel = level; fxSetCase(S.fxSeed, level); S.fxLast = null; save(); run(0);
  }

  /* ---------- cover page with Start ---------- */
  function cover(i) {
    fxMode = 'cover'; fxCur = i; stop(); window.scrollTo(0, 0); S.fxLast = { i, mode: 'cover' }; save();
    const C = FCASES[i], st = (S.fx || {})[C.id], sc = st ? fxScore(C, st) : null, started = sc && sc.done > 0;
    const nIS = C.st.items.filter(x => x.grp === 'is').length, nBS = C.st.items.length - nIS;
    const fact = (l, v) => h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: l }), h('b', { text: String(v) }));
    let box = null;
    const restart = started ? h('button', { class: 'btn ghost', type: 'button', onclick: () => {
      if (box) return;
      box = h('span', { class: 'confirm' }, 'Erase your answers for this case?',
        h('button', { class: 'btn small', type: 'button', onclick: () => { const best = S.fx[C.id].best; S.fx[C.id] = { ans: {}, st: {}, sec: 0, best }; save(); run(i); } }, 'Erase and start again'),
        h('button', { class: 'btn small ghost', type: 'button', onclick: () => { box.remove(); box = null; } }, 'Cancel'));
      restart.after(box);
    } }, 'Start again from zero') : null;
    wrap.replaceChildren(
      h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', onclick: list }, 'New case')),
      h('div', { class: 'sheet stack fx-cover' },
        h('div', { class: 'fx-top' }, h('span', { class: 'fx-num', text: 'Case ' + S.fxSeed }), lvl(C)),
        h('div', null, h('h2', { text: C.name }), h('p', { class: 'fx-meta', text: `${C.what} · ${C.period}` })),
        h('p', { text: C.intro }),
        h('div', { class: 'fx-facts' }, fact('Transactions', C.T.length), fact('Figures to find', nIS + nBS), fact('Points', C.points), fact('Suggested time', `≈ ${C.minutes} min`)),
        h('div', { class: 'fx-tags' }, C.tags.map(t => h('span', { text: FX_TAGS[t] }))),
        h('h3', { text: 'What you will do' }),
        h('ol', { class: 'fx-steps' },
          h('li', null, `Write the journal entry for each of the ${C.T.length} transactions and submit it. You get the correction at once. Careful: an event can need no entry at all.`),
          h('li', null, `Fill in the income statement: ${nIS} figures.`),
          h('li', null, `Fill in the balance sheet at 31 December 2026: ${nBS} figures.`)),
        h('p', { class: 'muted', text: 'Scoring: 1 point for each correct journal line, minus 1 for each line beyond the size of the entry (an entry never goes below 0), and 1 point for each correct figure. Your score is out of 100%. Amounts can be typed as 1600, 1,600 or 666.67.' }),
        started && !sc.finished ? h('p', { class: 'fx-status', text: `In progress: ${sc.done} of ${sc.parts} parts submitted, ${sc.pct}% so far, ${fxTime(st.sec)} spent.` }) : null,
        sc && sc.finished ? h('p', { class: 'fx-status done', text: `Completed: ${sc.pct}%` + (st.best > sc.pct ? ` (best ${st.best}%)` : '') + ` in ${fxTime(st.time || st.sec)}.` }) : null,
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => run(i) }, sc && sc.finished ? 'Review my answers' : started ? 'Continue' : 'Start'), restart)));
  }

  /* ---------- the split screen ---------- */
  function run(i) {
    fxMode = 'run'; fxCur = i; stop(); S.fxLast = { i, mode: 'run' }; save();
    const C = FCASES[i], st = fxState(C.id);
    if (!st.startedAt) { st.startedAt = Date.now(); save(); window.trackEvent && window.trackEvent('fa-full-case-start', 'Started: full case'); }
    document.body.classList.add('fx-wide'); setTop(); window.addEventListener('resize', onSize);
    window.scrollTo(0, 0);
    const sheetTx = {}, cards = {};
    let on = null;
    const isDone = () => fxScore(C, st).finished;

    /* top bar */
    const clock = rhTimer(C.minutes * 60000);   // the time left of the aim, as the timer pill of the other courses (red under five minutes, at 0 once over)
    const showClock = () => clock.set(C.minutes * 60000 - (st.sec || 0) * 1000);
    showClock();
    const bar = h('div', { class: 'fx-bar' },
      h('button', { class: 'btn ghost small', type: 'button', onclick: list }, 'New case'),
      h('div', { class: 'grow fx-bt' }, h('b', { text: C.name }), h('span', { class: 'fx-meta', text: ` · Case ${S.fxSeed}` })),
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => cover(i) }, 'Case info'));

    /* phone switch */
    const swSheet = h('button', { class: 'fx-sw', type: 'button', onclick: () => setPane('sheet', true) }, 'Case sheet');
    const swAns = h('button', { class: 'fx-sw', type: 'button', onclick: () => setPane('ans', true) }, 'Answer sheet');
    const mini = h('span', { class: 'fx-mini' });
    const switcher = h('div', { class: 'fx-switch' }, swSheet, swAns, mini);

    /* case sheet */
    const sheet = h('aside', { class: 'fx-sheet', 'aria-label': 'Case sheet' });
    const months = []; C.T.forEach(t => { if (!months.length || months[months.length - 1][0] !== t.m) months.push([t.m, []]); months[months.length - 1][1].push(t); });
    const txEl = (key, n, title, text) => {
      const el = h('div', { class: 'fx-tx', role: 'button', tabindex: '0', 'aria-label': `Go to the answer for ${typeof key === 'number' ? 'transaction ' + key : title}`,
        onclick: () => goCard(key), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goCard(key); } } },
        h('span', { class: 'fx-txn', text: n }), h('div', null, h('b', { text: title }), h('p', { text: text })));
      sheetTx[key] = el; return el;
    };
    sheet.append(
      h('span', { class: 'label', text: 'Case sheet' }),
      h('h2', { class: 'fx-sname', text: C.name }),
      h('p', { class: 'fx-intro', text: `${C.intro} VAT rate: 20%. The first accounting period closes on 31 December 2026. Corporate income tax: 25% of profit before tax.` }),
      h('details', { class: 'fx-rules', open: true }, h('summary', null, 'Rules for this case'), h('ul', null, FX_RULES.map(r => h('li', { text: r })))),
      ...months.flatMap(([m, ts]) => [h('h3', { class: 'fx-month', text: m }), ...ts.map(t => txEl(t.n, String(t.n), t.title, t.text))]),
      h('h3', { class: 'fx-month', text: 'Financial statements' }),
      txEl('is', 'IS', 'Income statement', `Prepare the income statement for the period ${C.period}.`),
      txEl('bs', 'BS', 'Balance sheet', 'Prepare the balance sheet at 31 December 2026.'));

    /* answer sheet */
    const scoreBox = h('div', { class: 'fx-score', 'aria-live': 'polite' });
    const finalSlot = h('div');
    const ans = h('div', { class: 'fx-ans' }, scoreBox);
    C.T.forEach(t => { cards[t.n] = cardFor(t); ans.append(cards[t.n]); });
    cards.is = stmtCard('is'); cards.bs = stmtCard('bs'); ans.append(cards.is, cards.bs, finalSlot);
    const split = h('div', { class: 'fx-split' }, sheet, ans);

    function swap(old, nc) { old.replaceWith(nc); if (io) { io.unobserve(old); io.observe(nc); } }
    function setPane(p, jump) {
      split.dataset.pane = p; swSheet.setAttribute('aria-pressed', String(p === 'sheet')); swAns.setAttribute('aria-pressed', String(p === 'ans'));
      if (jump) { const y = switcher.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toph')) || 100); if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); }
    }
    const anyDone = C.T.some(t => st.ans[t.n] && st.ans[t.n].done);
    setPane(anyDone ? 'ans' : 'sheet');

    function setOn(key, follow) {
      if (on === key) return;
      if (on != null) { sheetTx[on] && sheetTx[on].classList.remove('on'); cards[on] && cards[on].classList.remove('on'); }
      on = key; sheetTx[key] && sheetTx[key].classList.add('on'); cards[key] && cards[key].classList.add('on');
      if (follow && !fxPhone()) { const el = sheetTx[key]; if (el) sheet.scrollTo({ top: Math.max(0, el.offsetTop - sheet.clientHeight / 3), behavior: 'smooth' }); }
    }
    let jumping = 0;   // while the page travels to a chosen card, the observer leaves the case sheet alone
    function goCard(key) {
      if (fxPhone()) setPane('ans');
      const c = cards[key]; if (!c) return;
      setOn(key, true);
      // a card far away is reached at once: a long smooth scroll takes a second and lights up every card it passes
      const far = Math.abs(c.getBoundingClientRect().top) > window.innerHeight * 1.5;
      clearTimeout(jumping); jumping = setTimeout(() => { jumping = 0; }, far ? 150 : 900);
      c.scrollIntoView({ block: 'start', behavior: fxPhone() || far ? 'auto' : 'smooth' });
      const f = c.querySelector('select,input:not([disabled])'); if (f) f.focus({ preventScroll: true });
    }
    function nextOpen(after) {
      const keys = [...C.T.map(t => t.n), 'is', 'bs'], k = keys.indexOf(after);
      const open = key => typeof key === 'number' ? !(st.ans[key] && st.ans[key].done) : !(st.st[key] && st.st[key].done);
      return keys.slice(k + 1).find(open) ?? keys.find(open);
    }
    function nextBtn(after) {
      const keys = [...C.T.map(t => t.n), 'is', 'bs'], nx = keys[keys.indexOf(after) + 1];
      if (nx == null) return isDone() ? h('button', { class: 'btn small', type: 'button', onclick: () => finalSlot.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, 'See your result ↓') : null;
      return h('button', { class: 'btn small', type: 'button', onclick: () => goCard(nx) }, typeof nx === 'number' ? `Next: transaction ${nx} →` : nx === 'is' ? 'Next: income statement →' : 'Next: balance sheet →');
    }
    function upd() {
      const sc = fxScore(C, st);
      scoreBox.replaceChildren(
        h('div', { class: 'fx-sbig' }, h('b', { text: sc.pct + '%' }), h('span', { text: 'of 100%' })),
        h('div', { class: 'fx-sright' }, h('div', { class: 'bar' }, h('i', { style: `width:${sc.pct}%` })),
          h('span', { class: 'fx-meta', text: `${sc.pts} of ${sc.max} points · ${sc.done} of ${sc.parts} parts submitted` + (sc.acc != null ? ` · ${sc.acc}% right so far` : '') })));
      mini.textContent = sc.pct + '%';
      swAns.textContent = `Answer sheet · ${sc.done}/${sc.parts}`;
      C.T.forEach(t => { const a = st.ans[t.n], el = sheetTx[t.n]; el.classList.remove('ok', 'part', 'no'); if (a && a.done) el.classList.add(a.pts >= Math.max(1, t.lines.length) ? 'ok' : a.pts ? 'part' : 'no'); });
      ['is', 'bs'].forEach(g => { const b = st.st[g], el = sheetTx[g], n = C.st.items.filter(x => x.grp === g).length; el.classList.remove('ok', 'part', 'no'); if (b && b.done) el.classList.add(b.pts >= n ? 'ok' : b.pts ? 'part' : 'no'); });
      if (sc.finished) {
        if (!st.finished) { st.finished = true; st.time = st.sec; st.best = Math.max(st.best ?? 0, sc.pct); S.fxHist = [{ date: Date.now(), name: C.name, level: C.level, pct: sc.pct }].concat(S.fxHist || []).slice(0, 30); save(); window.trackEvent && window.trackEvent('fa-full-case', 'Finished: full case'); window.RH && RH.progress && RH.progress.record({ course: 'fa', mode: 'case', score: sc.pct, max: 100, dur: st.sec * 1000 }); }
        finalSlot.replaceChildren(finalCard(sc));
      } else finalSlot.replaceChildren();
    }

    /* one transaction */
    function cardFor(t) {
      const a = st.ans[t.n] || (st.ans[t.n] = { rows: [], none: false });
      const max = Math.max(1, t.lines.length);
      const el = h('article', { class: 'fx-card', id: 'fxc-' + t.n, 'data-key': String(t.n) });
      el.addEventListener('focusin', () => setOn(t.n, true));
      const head = h('div', { class: 'fx-chead' }, h('span', { class: 'fx-txn', text: String(t.n) }), h('div', { class: 'grow' }, h('b', { text: t.title }), h('span', { class: 'fx-cm', text: ' · ' + t.m })));
      const txt = h('p', { class: 'fx-ctext', text: t.text });
      if (a.done) {
        const g = fxGrade(t, a.skip ? [] : fxParse(a.rows).out, !a.skip && a.none), cls = g.pts >= max ? 'ok' : g.pts > 0 ? 'part' : 'no';
        el.classList.add('done', cls);
        head.append(h('span', { class: 'pill ' + (cls === 'ok' ? 'ok' : cls === 'part' ? 'part' : 'err'), text: `${cls === 'ok' ? '✓' : cls === 'part' ? '◐' : '✗'} ${g.pts}/${max}` }));
        const parsed = fxParse(a.rows).out;
        const yours = a.skip ? h('p', { class: 'muted', text: 'Skipped: 0 points.' })
          : a.none ? h('p', { class: g.pts ? 'fx-good' : 'fx-bad', text: `Your answer: no entry needed ${g.pts ? '✓' : '✗'}` })
          : h('div', { class: 'tw' }, h('table', { class: 'jt fx-your' }, h('thead', null, h('tr', null, h('th', { text: 'Your entry' }), h('th', { class: 'n', text: 'Debit' }), h('th', { class: 'n', text: 'Credit' }), h('th'))),
            h('tbody', null, parsed.map(l => h('tr', { class: g.marks[l.i] ? 'good' : 'bad' }, h('td', { class: 'acct', text: l.a }), h('td', { class: 'n d', text: l.d ? fmt(l.d) : '' }), h('td', { class: 'n c', text: l.c ? fmt(l.c) : '' }), h('td', { class: 'mk', text: g.marks[l.i] ? '✓' : '✗' }))))));
        const correct = t.lines.length ? jtable(t.lines) : h('p', { class: 'fx-noentry', text: 'Correct answer: no journal entry.' });
        const expl = [h('div', { class: 'explain' }, h('b', { text: 'Why: ' }), t.why), t.calc ? h('div', { class: 'calc', text: t.calc }) : null];
        el.append(head, txt, yours,
          cls === 'ok' ? h('details', { class: 'fx-why' }, h('summary', null, 'See the explanation'), h('div', { class: 'stack', style: 'gap:10px;margin-top:10px' }, ...expl))
            : h('div', { class: 'stack', style: 'gap:10px' }, h('span', { class: 'label', text: 'Correct entry' }), correct, ...expl),
          h('div', { class: 'row' }, h('span', { class: 'grow' }), nextBtn(t.n)));
        return el;
      }
      if (!a.rows.length) a.rows = [['', '', ''], ['', '', ''], ['', '', '']];
      let confirmed = false, saveT = null;
      const rowsBox = h('div', { class: 'fx-rows' }, h('div', { class: 'fx-row hdr' }, h('span', { text: 'Account' }), h('span', { text: 'Debit (€)' }), h('span', { text: 'Credit (€)' }), h('span')));
      const tot = h('div', { class: 'fx-tot' }), msg = h('div', { 'aria-live': 'polite' });
      const rowEls = [];
      const changed = () => { confirmed = false; showTot(); clearTimeout(saveT); saveT = setTimeout(save, 400); };
      function addRow(r) {
        const sel = fxSelect(r[0]);
        const di = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Debit', 'aria-label': 'Debit amount', autocomplete: 'off' });
        const ci = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Credit', 'aria-label': 'Credit amount', autocomplete: 'off' });
        di.value = r[1] || ''; ci.value = r[2] || '';
        const o = {};
        const row = h('div', { class: 'fx-row' }, sel, di, ci, h('button', { class: 'xbtn', type: 'button', 'aria-label': 'Remove this line', onclick: () => { const k = rowEls.indexOf(o); rowEls.splice(k, 1); a.rows.splice(k, 1); row.remove(); changed(); } }, '×'));
        Object.assign(o, { row });
        const sync = () => { a.rows[rowEls.indexOf(o)] = [sel.value, di.value, ci.value]; row.classList.remove('err'); changed(); };
        sel.addEventListener('change', sync); di.addEventListener('input', sync); ci.addEventListener('input', sync);
        rowEls.push(o); rowsBox.append(row);
      }
      function showTot() {
        let d = 0, c = 0; a.rows.forEach(r => { const x = parseAmt(r[1] || ''), y = parseAmt(r[2] || ''); if (!isNaN(x)) d += x; if (!isNaN(y)) c += y; });
        const cl = d && Math.abs(d - c) < 0.015 ? 'ok' : (d || c) ? 'no' : '';
        tot.replaceChildren(h('span', { text: 'Totals' }), h('span', { class: cl, text: fmt(d) }), h('span', { class: cl, text: fmt(c) }), h('span'));
      }
      a.rows.forEach(addRow); showTot();
      const noneBtn = h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!!a.none), onclick: () => { a.none = !a.none; noneBtn.setAttribute('aria-pressed', String(a.none)); el.classList.toggle('isnone', a.none); msg.replaceChildren(); changed(); } }, 'No entry needed');
      if (a.none) el.classList.add('isnone');
      function submit(skip) {
        let lines = [];
        if (!skip && !a.none) {
          const { out, errs } = fxParse(a.rows);
          rowEls.forEach((o, k) => o.row.classList.toggle('err', errs.includes(k)));
          if (errs.length) { msg.replaceChildren(h('div', { class: 'feedback no' }, 'Each line needs an account and one amount, in the debit or the credit column.')); return; }
          if (!out.length) { msg.replaceChildren(h('div', { class: 'feedback no' }, 'Write the entry first, or choose “No entry needed”. You can also skip it to see the answer (0 points).')); return; }
          const d = out.reduce((s, l) => s + l.d, 0), c = out.reduce((s, l) => s + l.c, 0);
          if (Math.abs(d - c) > 0.015 && !confirmed) { confirmed = true; msg.replaceChildren(h('div', { class: 'feedback no' }, `Debits (${fmt(d)}) and credits (${fmt(c)}) don't balance. Check your entry, or press Submit again to hand it in as it is.`)); return; }
          lines = out;
        }
        const g = fxGrade(t, lines, !skip && a.none);
        Object.assign(a, { done: true, pts: g.pts, skip: !!skip }); if (skip) a.none = false;
        save();
        const nc = cardFor(t); swap(el, nc); cards[t.n] = nc; on = null; setOn(t.n); upd();
        const r = nc.getBoundingClientRect(), toph = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toph')) || 100;
        if (r.top < toph + 60) nc.scrollIntoView({ block: 'start' });
        const nb = nc.querySelector('.row .btn'); if (nb) nb.focus({ preventScroll: true });
      }
      el.append(head, txt, rowsBox, tot,
        h('p', { class: 'fx-nonenote', text: 'Your answer: this event needs no journal entry.' }),
        h('div', { class: 'row fx-acts' },
          h('button', { class: 'btn small fx-add', type: 'button', onclick: () => { a.rows.push(['', '', '']); addRow(a.rows[a.rows.length - 1]); changed(); rowEls[rowEls.length - 1].row.querySelector('.fxcb-in').focus(); } }, '+ Add a line'),
          noneBtn, h('span', { class: 'grow' }),
          h('button', { class: 'btn ghost small', type: 'button', onclick: () => submit(true) }, 'Skip · show answer'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => submit(false) }, 'Submit')),
        msg);
      return el;
    }

    /* income statement / balance sheet */
    function stmtCard(g) {
      const items = C.st.items.filter(x => x.grp === g), n = items.length;
      const b = st.st[g] || (st.st[g] = { vals: {} });
      const el = h('article', { class: 'fx-card fx-stmt', id: 'fxc-' + g, 'data-key': g });
      el.addEventListener('focusin', () => setOn(g, true));
      const title = g === 'is' ? 'Income statement' : 'Balance sheet at 31 December 2026';
      const head = h('div', { class: 'fx-chead' }, h('span', { class: 'fx-txn wide', text: g.toUpperCase() }), h('div', { class: 'grow' }, h('b', { text: title }), h('span', { class: 'fx-cm', text: g === 'is' ? ' · ' + C.period : '' })));
      const help = h('p', { class: 'muted', text: g === 'is' ? 'From your journal: total revenue, the total of all expenses except income tax, then profit before tax, income tax and net income.'
        : 'Account balances after all the entries, including the year-end ones. Type accumulated depreciation as a positive number. Net income (from the income statement) is part of equity but is not asked again here.' });
      const sideHead = (x, k) => g === 'bs' && (k === 0 || items[k - 1].side !== x.side) ? h('div', { class: 'fx-shead', text: x.side === 'a' ? 'Assets' : 'Liabilities and equity' }) : null;
      if (b.done) {
        const ok = items.map(x => fxItemOk(x, b.vals[x.k] || ''));
        const pts = ok.filter(Boolean).length, cls = pts >= n ? 'ok' : pts ? 'part' : 'no';
        el.classList.add('done', cls);
        head.append(h('span', { class: 'pill ' + (cls === 'ok' ? 'ok' : cls === 'part' ? 'part' : 'err'), text: `${cls === 'ok' ? '✓' : cls === 'part' ? '◐' : '✗'} ${pts}/${n}` }));
        const tb = h('tbody', null, items.flatMap((x, k) => [
          g === 'bs' && (k === 0 || items[k - 1].side !== x.side) ? h('tr', { class: 'head' }, h('td', { text: x.side === 'a' ? 'Assets' : 'Liabilities and equity' }), h('td'), h('td'), h('td')) : null,
          h('tr', { class: (ok[k] ? 'good' : 'bad') + (x.total ? ' sub' : '') }, h('td', { class: 'acct', text: x.label }), h('td', { class: 'n', text: (b.vals[x.k] || '').trim() ? fmt(parseAmt(b.vals[x.k]) || 0) : '—' }),
            h('td', { class: 'n', text: fmt(x.v) }), h('td', { class: 'mk', text: ok[k] ? '✓' : '✗' }))]));
        const T = fxStatementTables(C);
        el.append(head, h('div', { class: 'tw' }, h('table', { class: 'jt fx-your' }, h('thead', null, h('tr', null, h('th', { text: 'Item' }), h('th', { class: 'n', text: 'You' }), h('th', { class: 'n', text: 'Correct' }), h('th'))), tb)),
          h('details', { class: 'fx-why', open: cls !== 'ok' }, h('summary', null, g === 'is' ? 'See the full income statement' : 'See the full balance sheet'),
            h('div', { class: 'stack', style: 'gap:10px;margin-top:10px' }, g === 'is' ? T.is : T.bs,
              h('p', { class: 'muted', text: g === 'is' ? 'Not expenses: VAT (recoverable), loan repayments, purchases of fixed assets, and payments of amounts already owed.' : `Check: total assets ${fmt(C.st.TA)} = liabilities and equity ${fmt(C.st.TL)}. Input VAT and Output VAT are closed (0) after the VAT entry.` }))),
          h('div', { class: 'row' }, h('span', { class: 'grow' }), nextBtn(g)));
        return el;
      }
      const msg = h('div', { 'aria-live': 'polite' }); let confirmed = false, saveT = null;
      const grid = h('div', { class: 'fx-fig' }, items.flatMap((x, k) => {
        const inp = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': x.label, placeholder: '€' });
        inp.value = b.vals[x.k] || '';
        inp.addEventListener('input', () => { b.vals[x.k] = inp.value; confirmed = false; clearTimeout(saveT); saveT = setTimeout(save, 400); });
        return [sideHead(x, k), h('label', { class: 'fx-frow' + (x.total ? ' tot' : '') }, h('span', { text: x.label }), inp)];
      }));
      const submit = () => {
        const empty = items.filter(x => !String(b.vals[x.k] || '').trim()).length;
        if (empty && !confirmed) { confirmed = true; msg.replaceChildren(h('div', { class: 'feedback no' }, `Empty boxes: ${empty}. Fill them in, or press Submit again (empty boxes score 0).`)); return; }
        const pts = items.filter(x => fxItemOk(x, b.vals[x.k] || '')).length;
        Object.assign(b, { done: true, pts }); save();
        const nc = stmtCard(g); swap(el, nc); cards[g] = nc; on = null; setOn(g); upd();
        if (nc.getBoundingClientRect().top < 0) nc.scrollIntoView({ block: 'start' });
      };
      el.append(head, h('p', { class: 'fx-ctext', text: g === 'is' ? `Prepare the income statement for the period ${C.period}.` : 'Prepare the balance sheet at 31 December 2026.' }), help, grid,
        h('div', { class: 'row' }, h('span', { class: 'grow' }), h('button', { class: 'btn primary', type: 'button', onclick: submit }, 'Submit')), msg);
      return el;
    }

    function finalCard(sc) {
      const lost = [...new Set(C.T.filter(t => st.ans[t.n] && st.ans[t.n].pts < Math.max(1, t.lines.length)).flatMap(t => t.tags).filter(x => x && x !== 'sale' && x !== 'expense'))].map(x => FX_TAGS[x]);
      const msgTxt = sc.pct >= 90 ? 'Excellent: you are ready for this kind of case.' : sc.pct >= 70 ? 'Good work. Go through the red and orange cards, then try the next case.'
        : sc.pct >= 50 ? 'Halfway there. Re-read the Learn chapters on the topics below, then start this case again.' : 'Keep going: read each correction, then start this case again from zero.';
      return h('div', { class: 'sheet stack fx-final' },
        h('span', { class: 'label', text: 'Case complete' }),
        h('div', { class: 'fx-sbig big' }, h('b', { text: sc.pct + '%' }), h('span', { text: `in ${fxTime(st.time || st.sec)}` })),
        h('p', { text: msgTxt }),
        h('div', { class: 'fx-facts' }, h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: 'Journal entries' }), h('b', { text: `${sc.jp} / ${C.lineCount}` })),
          h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: 'Statements' }), h('b', { text: `${sc.sp} / ${C.st.items.length}` })),
          h('div', { class: 'fx-fact' }, h('span', { class: 'label', text: 'Best score' }), h('b', { text: `${st.best ?? sc.pct}%` }))),
        lost.length ? h('p', null, h('b', { text: 'Topics to review: ' }), ...lost.flatMap((t, k) => [k ? ', ' : '', h('span', { text: t })]), '.') : null,
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', onclick: list }, 'New case'),
          h('button', { class: 'btn', type: 'button', onclick: () => { const best = st.best; S.fx[C.id] = { ans: {}, st: {}, sec: 0, best }; save(); run(i); } }, 'Start this case again'),
          null));
    }

    wrap.replaceChildren(bar, switcher, split, clock.el);
    upd();
    /* timer: counts only while the page is visible and the case is not finished */
    let tick = 0;
    timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || isDone()) return;
      st.sec = (st.sec || 0) + 1; showClock(); if (++tick % 15 === 0) save();
    }, 1000);
    cleanup.push(() => save());
    /* follow the answer you are looking at in the case sheet */
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => { if (fxPhone() || jumping) return; const e = es.filter(x => x.isIntersecting).sort((p, q) => p.boundingClientRect.top - q.boundingClientRect.top)[0]; if (e) setOn(e.target.dataset.key === 'is' || e.target.dataset.key === 'bs' ? e.target.dataset.key : +e.target.dataset.key, window.scrollY > 200); },
        { rootMargin: '-30% 0px -60% 0px' });
      requestAnimationFrame(() => Object.values(cards).forEach(c => io && io.observe(c)));
    }
    const first = nextOpen(0);
    if (anyDone && first != null && !fxPhone()) requestAnimationFrame(() => goCard(first));
  }

  if (!S.fxSeed) { S.fxSeed = 1000 + Math.floor(Math.random() * 9000); S.fxLevel = S.fxLevel || 2; }
  fxSetCase(S.fxSeed, S.fxLevel);
  if (!fxBooted) { fxBooted = true; const l = S.fxLast; if (l && (l.mode === 'run' || l.mode === 'cover')) { fxMode = l.mode; fxCur = 0; } else if (S.fxFormat === 'fin' && S.finLast && S.finLast.mode === 'run' && S.finSeed) fxMode = 'finrun'; }
  if (fxMode === 'finrun' && S.finSeed) finRun(wrap, finGenerate(S.finSeed), list);
  else if (fxMode === 'run' && fxCur != null) run(0); else if (fxMode === 'cover' && fxCur != null) cover(0); else list();
  return wrap;
};

VIEWS.exam = VIEWS.full;   // the Exam tab is the full cases

/* ---- Overview card ---- */
function fxHomeCard() {
  const C = FCASES[0], st = (S.fx || {})[C.id], sc = st ? fxScore(C, st) : null, best = st && st.best != null ? st.best : null;
  const open = () => { fxBooted = true; fxMode = 'start'; fxCur = null; go('full'); };
  return h('div', { class: 'sheet stack' },
    h('span', { class: 'label', text: 'Full case · your progress' }),
    h('p', { text: `Case ${S.fxSeed}: ${C.name}, ${C.T.length} transactions, then the income statement and the balance sheet.` }),
    h('p', { class: 'muted', text: best != null ? `Best score ${best}%.` : sc && sc.done ? `In progress: ${sc.pct}% so far.` : 'Not started. Each case is generated: new figures and a new case number every time.' }),
    h('div', { class: 'row' }, h('button', { class: 'btn small', type: 'button', onclick: open }, 'Open the full case →')));
}

render();
