// node validate.cjs <lang>  → checks i18n/out/<lang>.json against ui_strings.json
const fs = require('fs'); const R = __dirname + '/';
const lang = process.argv[2]; const src = JSON.parse(fs.readFileSync(R + 'ui_strings.json', 'utf8'));
let tr; try { tr = JSON.parse(fs.readFileSync(R + 'out/' + lang + '.json', 'utf8')); } catch (e) { console.log('INVALID JSON', e.message); process.exit(1); }
const probs = [];
const KEEP = ['IT-4U', 'EDHEC', 'PIE'];   // VAT may become TVA/IVA/MwSt…
for (const [en, meta] of Object.entries(src)) {
  if (!(en in tr)) { probs.push('MISSING: ' + JSON.stringify(en)); continue; }
  const t = tr[en];
  if (typeof t !== 'string' || !t.trim()) { probs.push('EMPTY: ' + JSON.stringify(en)); continue; }
  const ph = s => (s.match(/\{\d\}/g) || []).sort();
  const need = ph(en).filter(p => !(meta.plural || []).includes(+p[1]));
  const got = ph(t);
  need.forEach(p => { if (!got.includes(p)) probs.push(`PLACEHOLDER ${p} missing: ${JSON.stringify(en)} → ${JSON.stringify(t)}`); });
  got.forEach(p => { if (!ph(en).includes(p)) probs.push(`EXTRA placeholder ${p}: ${JSON.stringify(t)}`); });
  if (/<[a-z]/i.test(t)) probs.push('HTML in: ' + JSON.stringify(t));
  if (t.length > Math.max(40, en.length * 3.5)) probs.push('TOO LONG: ' + JSON.stringify(en) + ' → ' + JSON.stringify(t));
  if (/^\s/.test(en) !== /^\s/.test(t) || /\s$/.test(en) !== /\s$/.test(t)) probs.push('SPACES differ: ' + JSON.stringify(en) + ' → ' + JSON.stringify(t));
  KEEP.forEach(k => { if (en.includes(k) && !t.includes(k)) probs.push(`KEEP "${k}": ${JSON.stringify(en)} → ${JSON.stringify(t)}`); });
}
Object.keys(tr).forEach(k => { if (!(k in src)) probs.push('UNKNOWN KEY: ' + JSON.stringify(k)); });
console.log(lang, Object.keys(src).length, 'strings,', probs.length, 'problems');
probs.slice(0, 60).forEach(p => console.log('  ' + p));
process.exit(probs.length ? 2 : 0);
