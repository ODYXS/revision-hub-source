/* Spanish numbers in words, up to 999 999 999, by the rules of the "Repasar los números" slides:
   uno -> un / una before a noun (veintiún euros, veintiuna libras), the hundreds agree in gender (doscientas libras),
   cien (100) but ciento (101 to 199), mil never takes "un", un millón / dos millones. */
const NUM = (() => {
  const U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve'];
  const V = ['veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const T = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  // one: how a final "uno" is written: 'uno' (alone), 'un' (before a masculine noun or mil / millón), 'una'
  const below100 = (n, one) => {
    if (n < 20) return n === 1 ? one : U[n];
    if (n < 30) return n === 21 ? (one === 'uno' ? 'veintiuno' : one === 'un' ? 'veintiún' : 'veintiuna') : V[n - 20];
    const t = Math.floor(n / 10), u = n % 10;
    return u ? T[t] + ' y ' + (u === 1 ? one : U[u]) : T[t];
  };
  const below1000 = (n, one, fem) => {
    if (n === 100) return 'cien';
    const c = Math.floor(n / 100), r = n % 100;
    let hund = C[c];
    if (fem && c !== 1 && c) hund = hund.replace(/os$/, 'as');
    return [hund, r ? below100(r, one) : ''].filter(Boolean).join(' ');
  };
  // spell(n, { fem, noun }): noun = true when a noun follows (un / una, and "de" after an exact million)
  const spell = (n, o = {}) => {
    const fem = !!o.fem, noun = !!o.noun;
    if (n === 0) return 'cero';
    const one = noun ? (fem ? 'una' : 'un') : 'uno';
    const parts = [];
    const mill = Math.floor(n / 1e6), rest = n % 1e6, th = Math.floor(rest / 1000), low = rest % 1000;
    if (mill) parts.push(mill === 1 ? 'un millón' : below1000(mill, 'un', false) + ' millones');
    if (th) parts.push(th === 1 ? 'mil' : below1000(th, 'un', fem) + ' mil');
    if (low) parts.push(below1000(low, one, fem));
    let s = parts.join(' ');
    if (noun && !rest && mill) s += ' de';
    return s;
  };
  // compare what a student typed with the right words: no case, no accents, one space
  const flat = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  const same = (a, b) => flat(a) === flat(b);
  const dots = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const NOUNS = [['euros', false], ['pesos', false], ['francos suizos', false], ['libras', true]];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const SIZES = [[21, 99], [100, 999], [1000, 9999], [10000, 99999], [100000, 999999]];
  // a number to write in words: { n, noun, fem, text (digits and noun), right (words) }
  const make = level => {
    const [lo, hi] = SIZES[Math.min(level, SIZES.length - 1)];
    let n = rnd(lo, hi);
    if (Math.random() < .35) n = Math.floor(n / 10) * 10 + pick([1, 1, 21 % 10]);   // many uno / veintiuno: the course's gender trap
    if (n < 1) n = 1;
    const [noun, fem] = pick(NOUNS);
    return { n, noun, fem, text: dots(n) + ' ' + noun, right: spell(n, { fem, noun: true }) + ' ' + noun };
  };
  // three wrong answers: the usual slips, then close numbers
  const wrongs = q => {
    const { n, fem, noun } = q, out = new Set(), right = q.right;
    const add = s => { if (s && s !== right && !out.has(s)) out.add(s); };
    add(spell(n, { fem, noun: false }) + ' ' + noun);                    // uno / veintiuno where un / una is needed
    add(spell(n, { fem: !fem, noun: true }) + ' ' + noun);               // the other gender
    add(spell(n + (n % 10 === 9 ? -1 : 1), { fem, noun: true }) + ' ' + noun);
    add(spell(n + 10 <= 999999 ? n + 10 : n - 10, { fem, noun: true }) + ' ' + noun);
    add(spell(Number(String(n).split('').reverse().join('')), { fem, noun: true }) + ' ' + noun);
    for (const d of [-1, 1, -10, 10, -100, 100, 2, -2, 20]) { if (out.size >= 3) break; if (n + d > 0) add(spell(n + d, { fem, noun: true }) + ' ' + noun); }
    return [...out].slice(0, 3);
  };
  const reason = q => dots(q.n) + ' = ' + q.right + '. ' + (q.n % 10 === 1 ? 'Uno becomes un (masculine) or una (feminine) before a noun.' : q.fem && q.n >= 200 ? 'The hundreds agree with a feminine noun: -as.' : 'Check the hundreds, the tens and the y.');
  return { spell, same, flat, dots, make, wrongs, reason };
})();
