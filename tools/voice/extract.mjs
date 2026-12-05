import fs from 'node:fs'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)).replace(/\\/g, '/');
const pub = root + 'website/revision-hub/public/i18n/';
const dict = Object.assign({}, ...['fr-core', 'fr-macro', 'fr-pol'].map(f => JSON.parse(fs.readFileSync(pub + f + '.json', 'utf8'))));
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
const result = {};
for (const [course, file] of [['macro', 'macro/site/m1_data.js'], ['pol', 'pol/site/p1_data.js']]) {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(root + file, 'utf8'), ctx);
  const C = vm.runInContext('CHAPTERS', ctx);
  result[course] = C.map(c => ({ id: c.id, title: c.title, en: chapterBlocks(c, 'en'), fr: chapterBlocks(c, 'fr') }));
}
fs.writeFileSync(process.argv[2], JSON.stringify(result, null, 1), 'utf8');
console.log('chapters', Object.values(result).reduce((a, v) => a + v.length, 0), 'missing translations', missing.length, [...new Set(missing)].slice(0, 5));
const sample = result.pol[0]; console.log(sample.fr.slice(0, 6).join(' | ').slice(0, 500));
