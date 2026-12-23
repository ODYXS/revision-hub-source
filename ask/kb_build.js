// Builds the course notes used by the "Ask AI" function: node ask/kb_build.js <out.mjs>
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// optional names may be missing from the source (they come back undefined)
function load(src, names, optional = []) { const ctx = {}; vm.createContext(ctx); vm.runInContext(src + `\nthis.__ = {${[...names, ...optional.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`)].join(',')}};`, ctx); return ctx.__; }
const fmt = x => (Math.round((x + Number.EPSILON) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clean = s => String(s).replace(/\s+/g, ' ').replace(/([.!?:;])\.(?=\s|$)/g, '$1').replace(/\s+\./g, '.').trim();
function chunk(docs, title, text, max = 900) {
  text = clean(text); if (!text) return;
  if (text.length <= max) { docs.push({ t: title, x: text }); return; }
  const parts = text.split(/(?<=[.;!?])\s+/); let cur = '';
  for (const p of parts) { if ((cur + ' ' + p).length > max && cur) { docs.push({ t: title, x: cur.trim() }); cur = ''; } cur += ' ' + p; }
  if (cur.trim()) docs.push({ t: title, x: cur.trim() });
}
const card = (c, topics) => [c.must, ...(c.table || []).map(r => r.join(': ')), ...(c.bullets || [])].filter(Boolean).join('. ');

// each chapter's place in the notes: { course: { chapter id: "the title its lines start with" } }, for Say it All (ask/say.mjs)
const CHAPS = {}, at = (course, id, title) => { (CHAPS[course] ||= {})[id] = title; };

/* ---------- FA ---------- */
function fa() {
  const f1 = rd('fa/site/f1_data.js') + '\n' + rd('fa/site/f1_cards.js'), f3 = rd('fa/site/f3_views.js');
  const chap = f3.slice(f3.indexOf('const CHAPTERS = ['), f3.indexOf('];\nconst ARROW') + 2);
  const frSrc = f3.slice(f3.indexOf('const FR = {'), f3.indexOf('};', f3.indexOf('const FR = {')) + 2);
  const calcSrc = f3.slice(f3.indexOf('const CALC = {'), f3.indexOf('};', f3.indexOf('const CALC = {')) + 2);
  const D = load(f1 + '\nconst TX = n => TXNS.find(t => t.n === n);\n' + frSrc + '\n' + calcSrc + '\n' + chap, ['FLASH', 'LEARN', 'TXNS', 'ACCT', 'TYPE_LABEL', 'FR', 'CHAPTERS']);
  D.FR['Insurance Expense'] = "Primes d'assurance";
  const docs = [], TX = n => D.TXNS.find(t => t.n === n);
  const entry = lines => lines.map(([a, d, c]) => (d ? 'Dr ' : 'Cr ') + a + ' ' + fmt(d || c)).join(' / ');
  const flat = b => { const out = []; const walk = v => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(walk); }; walk(b); return out.join('. '); };
  D.CHAPTERS.forEach(c => {
    at('fa', c.id, `Learn · ${c.title}`); let sec = c.title, buf = c.key + '. ';
    const flush = () => { chunk(docs, `Learn · ${sec}`, buf); buf = ''; };
    c.sections.forEach(s => {
      flush(); sec = `${c.title} · ${s.t}`;
      s.b.forEach(b => {
      const [k, ...rest] = b;
      if (k === 'tools' || k === 'dc' || k === 'gloss') return;
      if (k === 'h') { flush(); sec = `${c.title} · ${rest[0]}`; return; }
      if ((k === 'entry' || k === 'reason') && typeof rest[0] === 'number') { const t = TX(rest[0]); if (t) buf += ` Case Co transaction ${t.n}: ${t.text} Entry: ${entry(t.lines)}.`; return; }
      if (k === 'jt') { buf += ' Entry: ' + entry(rest[0]) + '.'; return; }
      if (k === 'mistakes') { buf += ' Common mistakes: ' + flat(rest) + '.'; return; }
      buf += ' ' + flat(rest) + '.';
      });
    });
    flush();
  });
  D.LEARN.forEach(c => chunk(docs, `Key card · ${c.title}`, card(c)));
  D.FLASH.forEach(([q, a]) => chunk(docs, 'Flashcard', `${q} ${a}`));
  D.TXNS.forEach(t => chunk(docs, `Case Co · transaction ${t.n} (${t.m}) · ${t.title}`, `${t.text} Correct entry: ${entry(t.lines)}. ${t.explain}`));
  chunk(docs, 'Accounts of the course (English → French)', Object.keys(D.ACCT).map(a => `${a} (${D.TYPE_LABEL[D.ACCT[a]]}) = ${D.FR[a] || ''}`).join('; '));
  return { docs, accounts: Object.keys(D.ACCT), fr: Object.entries(D.FR).filter(([a]) => a in D.ACCT) };
}
/* ---------- Macroeconomics ---------- */
function macro() {
  const D = load(rd('macro/site/m1_data.js') + '\n' + rd('macro/site/m1_cards.js'), ['CHAPTERS', 'FLASH', 'QUIZ']), docs = [];
  for (const c of D.CHAPTERS) at('macro', c.id, `Learn · Chapter ${c.n} ${c.title}`);
  for (const c of D.CHAPTERS) for (const s of c.sections) {
    const parts = [...(s.p || []), ...(s.f || []).map(([l, f]) => `${l}: ${f}`), s.lh || '', ...(s.list || []), s.table ? s.table.rows.map(r => r.join(': ')).join('; ') : '',
      s.ex ? s.ex.t + ': ' + s.ex.rows.map(r => r.join(' → ')).join('; ') + (s.ex.note ? ' ' + s.ex.note : '') : '', s.key || ''];
    chunk(docs, `Learn · Chapter ${c.n} ${c.title} · ${s.t}`, parts.filter(Boolean).join(' '));
  }
  D.FLASH.forEach(([, q, a]) => chunk(docs, 'Flashcard', `${q}: ${a}`));
  D.QUIZ.forEach(q => chunk(docs, 'MCQ', `${q[1]} ${q[2]}. ${q[6]}`));
  return docs;
}
/* ---------- Political Science ---------- */
function pol() {
  const D = load(rd('pol/site/p1_data.js') + '\n' + rd('pol/site/p1_cards.js'), ['CHAPTERS', 'FLASH', 'QUIZ'], ['EXPLAIN']), docs = [];
  // the Explain questions' rubric, for the grading function (ask/grade.mjs): never taken from the request
  for (const e of D.EXPLAIN || []) {
    if (!e || typeof e.id !== 'string' || typeof e.q !== 'string' || typeof e.model !== 'string' || !Array.isArray(e.ideas) || !e.ideas.length || !e.ideas.every(i => typeof i === 'string' && i.trim()) || EXPLAIN[e.id]) throw new Error('EXPLAIN: bad or duplicate item ' + (e && e.id));
    EXPLAIN[e.id] = { q: e.q, ideas: e.ideas, model: e.model };
  }
  for (const c of D.CHAPTERS) at('pol', c.id, `Learn · Session ${c.n} ${c.title}`);
  for (const c of D.CHAPTERS) for (const s of c.sections) {
    const parts = [...(s.p || []), s.quote ? `${s.quote.text} (${s.quote.by})` : '', s.lh || '', ...(s.list || []), s.table ? s.table.rows.map(r => r.join(': ')).join('; ') : '', s.key || ''];
    chunk(docs, `Learn · Session ${c.n} ${c.title} · ${s.t}`, parts.filter(Boolean).join(' '));
  }
  D.FLASH.forEach(([, q, a]) => chunk(docs, 'Flashcard', `${q}: ${a}`));
  D.QUIZ.forEach(q => chunk(docs, 'MCQ', `${q[1]} ${q[2]}. ${q[6]}`));
  return docs;
}
/* ---------- Spanish (Spanish LV2 for business): the Learn units, the reading texts, the vocabulary and the MCQ reasons ---------- */
function esp() {
  const D = load(['e1a_texts', 'e1b_vocab', 'e1c_units', 'e1d_quiz'].map(n => rd('esp/site/' + n + '.js')).join('\n'), ['TEXTS', 'VOCAB', 'UNITS', 'QUIZ']), docs = [];
  const en = x => Array.isArray(x) ? x[0] : x && x.es ? x.es : x;   // [english, french] -> english; {es} and plain strings are Spanish
  for (const u of D.UNITS) at('spa', u.id, 'Learn · ' + en(u.title));
  for (const u of D.UNITS) for (const s of u.sections) {
    const title = 'Learn · ' + en(u.title) + ' · ' + (en(s.t) || '');
    const parts = [s.quote, ...(s.p || []).map(en), s.text ? D.TEXTS[s.text].paras.join(' ') : '', ...(s.list || []).map(en),
      s.table ? s.table.rows.map(r => r.map(en).join(': ')).join('; ') : '', s.key ? en(s.key) : '',
      s.vocab ? D.VOCAB[s.vocab].rows.map(r => r[0] + ' = ' + r[1]).join('; ') : ''];
    chunk(docs, title, parts.filter(Boolean).join(' '));
  }
  D.QUIZ.forEach(q => chunk(docs, 'MCQ', q[2] + ' ' + q[3] + '. ' + q[7]));
  return docs;
}
/* ---------- Word and Excel (Business Software): the Learn chapters, in English ---------- */
function bs(app) {
  const D = load(rd('bs/site/b6_learn.js'), ['LEARN']), docs = [];
  for (const c of D.LEARN[app]) at(app, c.id, `Learn · ${c.title[0]}`);
  for (const c of D.LEARN[app]) for (const s of c.sections) {
    const parts = s.b.map(([k, a]) => k === 'p' || k === 'tip' ? a[0] : k === 'list' ? a.map(x => x[0]).join('. ') : k === 'keys' ? 'Shortcuts: ' + a.map(([key, en]) => `${key} = ${en}`).join('; ') : '');
    chunk(docs, `Learn · ${c.title[0]} · ${s.t[0]}`, parts.filter(Boolean).join(' '));
  }
  return docs;
}
/* ---------- the search index, built here so the function does no tokenising when it starts ---------- */
// the tokeniser is ask/ask.mjs's own lines (STOP to its end marker), so the index and the questions read words alike
const A = rd('ask/ask.mjs'), S = load(A.slice(A.indexOf('const STOP'), A.indexOf('// end of the tokeniser')), ['norm', 'toks']);
// a course for ask.mjs: its notes as "title\ttext" lines, and the inverted index as "\nterm postings" lines (the format is told there)
function pack(docs) {
  const post = new Map();
  docs.forEach((d, i) => {
    if (!d.t || /[\t\n]/.test(d.t + d.x)) throw new Error('KB: no title, or a tab or line break, in the note ' + d.t);
    const tf = new Map(); S.toks(d.x).forEach(w => tf.set(w, (tf.get(w) || 0) + 1));
    const title = new Set(S.toks(d.t));
    for (const w of new Set([...tf.keys(), ...title])) { if (!post.has(w)) post.set(w, []); post.get(w).push([i, 2 * (tf.get(w) || 0) + (title.has(w) ? 1 : 0)]); }
  });
  const lines = [...post].map(([w, p]) => { let prev = 0; return w + ' ' + p.map(([i, c]) => { const gap = (i - prev).toString(36); prev = i; return c === 2 ? gap : gap + '.' + c.toString(36); }).join(','); });
  return { notes: docs.map((d, i) => (i && d.t === docs[i - 1].t ? '' : d.t) + '\t' + d.x).join('\n'), index: '\n' + lines.join('\n') + '\n' };
}
const F = fa(), EXPLAIN = {};
const KB = { fa: F.docs, macro: macro(), pol: pol(), spa: esp(), word: bs('word'), excel: bs('excel') };
// the French account names as ask.mjs reads a question (normalised, without their brackets), to add the English name
const FR_KEYS = F.fr.map(([en, fr]) => [en, S.norm(fr).replace(/\(.*?\)/g, '').trim()]).filter(([, f]) => f);
const out = process.argv[2];
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, '// Generated by kb_build.js: course notes and their search index used by the Ask AI function, and the Explain rubric used by the grading function.\nexport const KB = '
  + JSON.stringify(Object.fromEntries(Object.entries(KB).map(([c, d]) => [c, pack(d)]))) + ';\nexport const ACCOUNTS = ' + JSON.stringify(F.accounts) + ';\nexport const FR_KEYS = ' + JSON.stringify(FR_KEYS) + ';\nexport const CHAPS = ' + JSON.stringify(CHAPS) + ';\nexport const EXPLAIN = ' + JSON.stringify(EXPLAIN) + ';\n');
console.log('kb', Object.fromEntries(Object.entries(KB).map(([k, v]) => [k, v.length])), 'explain', Object.keys(EXPLAIN).length, Math.round(fs.statSync(out).size / 1024) + ' KB');
