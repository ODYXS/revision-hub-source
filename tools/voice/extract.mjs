import fs from 'node:fs'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)).replace(/\\/g, '/');
const pub = root + 'website/revision-hub/public/i18n/';
const dict = Object.assign({}, ...['fr-core', 'fr-macro', 'fr-pol', 'fr-fa'].map(f => JSON.parse(fs.readFileSync(pub + f + '.json', 'utf8'))));
const SYM_EN = [['×', ' times '], ['/', ' divided by '], ['−', ' minus '], ['–', ' minus '], ['+', ' plus '], ['=', ' equals '], ['Σ', ' the sum of '], ['Δ', ' change in '], ['≈', ' approximately equals '], ['<', ' less than '], ['>', ' greater than '], ['%', ' percent'], ['₀', '0'], ['₁', '1'], ['₂', '2'], ['₃', '3'], ['₄', '4']];
const SYM_FR = [['×', ' fois '], ['/', ' divisé par '], ['−', ' moins '], ['–', ' moins '], ['+', ' plus '], ['=', ' égale '], ['Σ', ' somme de '], ['Δ', ' variation de '], ['≈', ' environ égale '], ['<', ' inférieur à '], ['>', ' supérieur à '], ['%', ' pour cent'], ['₀', '0'], ['₁', '1'], ['₂', '2'], ['₃', '3'], ['₄', '4']];
const speak = (eq, map) => { let s = eq; for (const [a, b] of map) s = s.split(a).join(b); return s.replace(/\s+/g, ' ').trim(); };
const missing = [];
const tr = (s, lang) => { if (lang === 'en') return speakRaw(s, SYM_EN); if (dict[s] !== undefined) return dict[s]; missing.push(s.slice(0, 60)); return speakRaw(s, lang === 'en' ? SYM_EN : SYM_FR); };
const speakRaw = (s, map) => speak(s.replace(/€\s?([\d.,]+)/g, '$1 euros').replace(/\$/g, ' dollars'), map);
function chapterBlocks(c, lang) {
  const map = lang === 'en' ? SYM_EN : SYM_FR, out = [];
  out.push(tr(c.title, lang), tr(c.lead, lang));
  for (const s of c.sections) {
    out.push(tr(s.t, lang));
    for (const p of s.p || []) out.push(tr(p, lang));
    for (const [l, f] of s.f || []) out.push(`${tr(l, lang)}: ${speak(f, map)}.`);
    if (s.lh) out.push(tr(s.lh, lang));
    for (const t of s.list || []) out.push(tr(t, lang));
    if (s.table) { out.push(s.table.head.map(h => tr(h, lang)).join(', ') + '.'); for (const r of s.table.rows) out.push(r.map(x => tr(x, lang)).join(', ') + '.'); }
    if (s.ex) { out.push(tr(s.ex.t, lang)); for (const [a, b] of s.ex.rows) out.push(`${tr(a, lang)}: ${tr(b, lang)}.`); if (s.ex.note) out.push(tr(s.ex.note, lang)); }
    if (s.key) out.push(tr(s.key, lang));
  }
  return out.filter(Boolean).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
// Financial Accounting: the Learn chapters are blocks in f3_views.js, read with the data as ask/kb_build.js reads them
const fmt = x => (Math.round((x + Number.EPSILON) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function faChapters() {
  const rd = f => fs.readFileSync(root + f, 'utf8');
  const f1 = rd('fa/site/f1_data.js') + '\n' + rd('fa/site/f1_cards.js'), f3 = rd('fa/site/f3_views.js');
  const chap = f3.slice(f3.indexOf('const CHAPTERS = ['), f3.indexOf('];\nconst ARROW') + 2);
  const frSrc = f3.slice(f3.indexOf('const FR = {'), f3.indexOf('};', f3.indexOf('const FR = {')) + 2);
  const calcSrc = f3.slice(f3.indexOf('const CALC = {'), f3.indexOf('};', f3.indexOf('const CALC = {')) + 2);
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(f1 + '\nconst TX = n => TXNS.find(t => t.n === n);\n' + frSrc + '\n' + calcSrc + '\n' + chap, ctx);
  return vm.runInContext('({ CHAPTERS, TX })', ctx);
}
function faBlocks(c, lang, TX) {
  const en = lang === 'en', W = en ? ['Debit', 'Credit'] : ['Débit', 'Crédit'], out = [];
  const entry = lines => lines.map(([a, d, cr]) => `${d ? W[0] : W[1]} ${tr(a, lang)} ${fmt(d || cr)}`).join(', ') + '.';
  const flat = v => typeof v === 'string' ? [tr(v, lang)] : Array.isArray(v) ? v.flatMap(flat) : typeof v === 'number' ? [String(v)] : [];
  out.push(tr(c.title, lang), tr(c.key, lang));
  c.sections.forEach(s => {
    out.push(tr(s.t, lang));
    s.b.forEach(b => {
      const [k, ...rest] = b;
      if (k === 'tools' || k === 'dc' || k === 'gloss') return;
      if (k === 'h') { out.push(tr(rest[0], lang)); return; }
      if ((k === 'entry' || k === 'reason') && typeof rest[0] === 'number') { const t = TX(rest[0]); if (t) out.push(`${en ? 'Case transaction' : 'Opération'} ${t.n}: ${tr(t.text, lang)} ${en ? 'Entry' : 'Écriture'}: ${entry(t.lines)}`); return; }
      if (k === 'jt') { out.push((en ? 'Entry: ' : 'Écriture : ') + entry(rest[0])); return; }
      if (k === 'mistakes') { out.push(tr('Common mistakes', lang) + '. ' + rest.flatMap(flat).join('. ')); return; }
      out.push(...rest.flatMap(flat));
    });
  });
  return out.filter(Boolean).map(x => x.replace(/s+/g, ' ').trim()).filter(Boolean);
}
const COURSES = process.argv[3] ? [process.argv[3]] : ['macro', 'pol', 'fa'];
const result = {};
if (COURSES.includes('fa')) {
  const { CHAPTERS, TX } = faChapters();
  result.fa = CHAPTERS.map(c => ({ id: c.id, title: c.title, en: faBlocks(c, 'en', TX), fr: faBlocks(c, 'fr', TX) }));
}
for (const [course, file] of [['macro', 'macro/site/m1_data.js'], ['pol', 'pol/site/p1_data.js']].filter(([c]) => COURSES.includes(c))) {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(root + file, 'utf8'), ctx);
  const C = vm.runInContext('CHAPTERS', ctx);
  result[course] = C.map(c => ({ id: c.id, title: c.title, en: chapterBlocks(c, 'en'), fr: chapterBlocks(c, 'fr') }));
}
fs.writeFileSync(process.argv[2], JSON.stringify(result, null, 1), 'utf8');
console.log('chapters', Object.values(result).reduce((a, v) => a + v.length, 0), 'missing translations', missing.length, [...new Set(missing)].slice(0, 5));
const sample = Object.values(result)[0][0]; console.log(sample.fr.slice(0, 6).join(' | ').slice(0, 500));
