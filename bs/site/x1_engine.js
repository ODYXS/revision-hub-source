/* ================= Excel: the workbook model and the formula engine =================
   A workbook is plain data: sheets of cells (an input string, or a number) with their formats, merges, filters, charts,
   conditional formats and tables. Formulas are kept in one internal form (English names, "," between arguments, "." as the
   decimal mark) and shown in the site's language: in French, SOMME(…;…) and the decimal comma. Values are computed on read,
   with a cache cleared by every change. XLM.op() runs every command a task can need; XLM.check() reads the result. */
const XLM = (() => {
  /* ---------- references ---------- */
  const colName = c => { let s = ''; c++; while (c) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = (c - 1 - m) / 26; } return s; };
  const colIndex = s => { let c = 0; for (const ch of s.toUpperCase()) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
  const parseRef = s => { const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(s); return m ? { c: colIndex(m[1]), r: +m[2] - 1 } : null; };
  const refName = (r, c) => colName(c) + (r + 1);
  const parseRange = s => {
    const [a, b] = String(s).split(':'); const p = parseRef(a), q = b ? parseRef(b) : p;
    return p && q ? { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) } : null;
  };
  const rangeName = g => refName(g.r1, g.c1) + (g.r1 === g.r2 && g.c1 === g.c2 ? '' : ':' + refName(g.r2, g.c2));
  const eachCell = (g, f) => { for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) f(r, c, refName(r, c)); };

  /* ---------- the two languages of Excel ---------- */
  const FR = { SUM: 'SOMME', AVERAGE: 'MOYENNE', COUNT: 'NB', COUNTA: 'NBVAL', COUNTIF: 'NB.SI', COUNTIFS: 'NB.SI.ENS', SUMIF: 'SOMME.SI',
    SUMIFS: 'SOMME.SI.ENS', AVERAGEIF: 'MOYENNE.SI', IF: 'SI', AND: 'ET', OR: 'OU', NOT: 'NON', ROUND: 'ARRONDI', INT: 'ENT', VLOOKUP: 'RECHERCHEV',
    HLOOKUP: 'RECHERCHEH', MATCH: 'EQUIV', IFERROR: 'SIERREUR', CONCATENATE: 'CONCATENER', LEFT: 'GAUCHE', RIGHT: 'DROITE', MID: 'STXT',
    LEN: 'NBCAR', UPPER: 'MAJUSCULE', LOWER: 'MINUSCULE', TODAY: 'AUJOURDHUI', YEAR: 'ANNEE', MONTH: 'MOIS', DAY: 'JOUR', PMT: 'VPM',
    SUMPRODUCT: 'SOMMEPROD', TRUE: 'VRAI', FALSE: 'FAUX' };
  const EN = Object.fromEntries(Object.entries(FR).map(([e, f]) => [f, e]));
  EN['ANNÉE'] = 'YEAR'; EN['CONCATÈNER'] = 'CONCATENATE';
  const canon = name => { const u = name.toUpperCase(); return EN[u] || u; };
  const local = (name, lang) => lang === 'fr' ? FR[name] || name : name;

  /* ---------- tokenizer and parser (to a small tree) ---------- */
  function tokens(src, lang) {
    const out = []; let i = 0;
    const dec = lang === 'fr' ? ',' : '.';
    while (i < src.length) {
      const ch = src[i];
      if (ch === ' ') { i++; continue; }
      if (ch === '"') { let j = i + 1, s = ''; for (; j < src.length; j++) { if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j++; continue; } break; } s += src[j]; } if (j >= src.length) throw 0; out.push({ t: 'str', v: s }); i = j + 1; continue; }
      const num = new RegExp('^\\d+(?:\\' + dec + '\\d+)?(?:[eE][+-]?\\d+)?').exec(src.slice(i)) || (lang === 'fr' && /^\d+(?:\.\d+)/.exec(src.slice(i)));
      if (num && !/^[A-Za-z]/.test(src.slice(i))) { out.push({ t: 'num', v: parseFloat(num[0].replace(',', '.')) }); i += num[0].length; continue; }
      const ref = /^(\$?[A-Za-z]{1,3}\$?\d+)(?::(\$?[A-Za-z]{1,3}\$?\d+))?(?![A-Za-z0-9_.(])/.exec(src.slice(i));
      if (ref) { out.push({ t: 'ref', a: ref[1], b: ref[2] }); i += ref[0].length; continue; }
      const word = /^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*/.exec(src.slice(i));
      if (word) { out.push({ t: 'word', v: word[0] }); i += word[0].length; continue; }
      const two = src.slice(i, i + 2);
      if (['<>', '<=', '>='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/^&=<>%'.includes(ch)) { out.push({ t: 'op', v: ch }); i++; continue; }
      if (ch === '(' || ch === ')') { out.push({ t: ch }); i++; continue; }
      if (ch === ';' || (ch === ',' && lang !== 'fr')) { out.push({ t: ',' }); i++; continue; }
      throw 0;
    }
    return out;
  }
  const refNode = s => { const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/.exec(s); return { t: 'ref', c: colIndex(m[2]), r: +m[4] - 1, ac: !!m[1], ar: !!m[3] }; };
  function parse(src, lang) {
    const tk = tokens(src, lang); let p = 0;
    const peek = () => tk[p], take = () => tk[p++];
    const isOp = (...v) => peek() && peek().t === 'op' && v.includes(peek().v);
    const cmp = () => { let a = cat(); while (isOp('=', '<>', '<', '>', '<=', '>=')) { const op = take().v; a = { t: 'bin', op, a, b: cat() }; } return a; };
    const cat = () => { let a = add(); while (isOp('&')) { take(); a = { t: 'bin', op: '&', a, b: add() }; } return a; };
    const add = () => { let a = mul(); while (isOp('+', '-')) { const op = take().v; a = { t: 'bin', op, a, b: mul() }; } return a; };
    const mul = () => { let a = pow(); while (isOp('*', '/')) { const op = take().v; a = { t: 'bin', op, a, b: pow() }; } return a; };
    const pow = () => { let a = un(); while (isOp('^')) { take(); a = { t: 'bin', op: '^', a, b: un() }; } return a; };
    const un = () => { if (isOp('-', '+')) { const op = take().v; return { t: 'un', op, a: un() }; } let a = prim(); while (isOp('%')) { take(); a = { t: 'pct', a }; } return a; };
    function prim() {
      const k = take(); if (!k) throw 0;
      if (k.t === 'num') return { t: 'num', v: k.v };
      if (k.t === 'str') return { t: 'str', v: k.v };
      if (k.t === 'ref') return k.b ? { t: 'range', a: refNode(k.a), b: refNode(k.b) } : refNode(k.a);
      if (k.t === '(') { const e = cmp(); if (!peek() || take().t !== ')') throw 0; return { t: 'paren', a: e }; }
      if (k.t === 'word') {
        const name = canon(k.v);
        if (peek() && peek().t === '(') {
          take(); const args = [];
          if (peek() && peek().t === ')') { take(); return { t: 'fn', name, args }; }
          for (;;) { args.push(peek() && (peek().t === ',' || peek().t === ')') ? { t: 'blank' } : cmp()); const s = take(); if (!s) throw 0; if (s.t === ')') break; if (s.t !== ',') throw 0; }
          return { t: 'fn', name, args };
        }
        if (name === 'TRUE' || name === 'FALSE') return { t: 'bool', v: name === 'TRUE' };
        return { t: 'name', v: k.v };
      }
      throw 0;
    }
    const e = cmp(); if (p !== tk.length) throw 0;
    return e;
  }
  function text(n, lang) {   // the tree back to a formula, in a language ('en' is the internal form)
    const sep = lang === 'fr' ? ';' : ',', num = v => lang === 'fr' ? String(v).replace('.', ',') : String(v);
    const ref = x => (x.ac ? '$' : '') + colName(x.c) + (x.ar ? '$' : '') + (x.r + 1);
    switch (n.t) {
      case 'num': return num(n.v);
      case 'str': return '"' + n.v.replace(/"/g, '""') + '"';
      case 'bool': return local(n.v ? 'TRUE' : 'FALSE', lang);
      case 'ref': return n.bad ? '#REF!' : ref(n);
      case 'range': return n.bad ? '#REF!' : ref(n.a) + ':' + ref(n.b);
      case 'paren': return '(' + text(n.a, lang) + ')';
      case 'un': return n.op + text(n.a, lang);
      case 'pct': return text(n.a, lang) + '%';
      case 'bin': return text(n.a, lang) + n.op + text(n.b, lang);
      case 'fn': return local(n.name, lang) + '(' + n.args.map(a => text(a, lang)).join(sep) + ')';
      case 'blank': return '';
      case 'name': return n.v;
    }
    return '';
  }
  // moving a formula (fill, copy, inserted rows): relative parts move, $ parts stay; outside the sheet gives #REF!
  function shift(n, dr, dc, at) {
    const mv = x => { const y = { ...x }; if (at) { if (at.row != null && y.r >= at.row) y.r += at.n; if (at.col != null && y.c >= at.col) y.c += at.n; if (at.delRow != null && y.r === at.delRow) y.bad = true; else if (at.delRow != null && y.r > at.delRow) y.r--; if (at.delCol != null && y.c === at.delCol) y.bad = true; else if (at.delCol != null && y.c > at.delCol) y.c--; } else { if (!y.ar) y.r += dr; if (!y.ac) y.c += dc; } if (y.r < 0 || y.c < 0) y.bad = true; return y; };
    const go = x => {
      if (x.t === 'ref') return mv(x);
      if (x.t === 'range') { const a = mv(x.a), b = mv(x.b); return { t: 'range', a, b, bad: a.bad && b.bad }; }
      if (x.t === 'fn') return { ...x, args: x.args.map(go) };
      if (x.a || x.b) return { ...x, a: x.a && go(x.a), b: x.b && x.t === 'bin' ? go(x.b) : x.b };
      return x;
    };
    return go(n);
  }

  /* ---------- values ---------- */
  const E = v => ({ err: v }), isErr = v => v && typeof v === 'object' && 'err' in v;
  const num = v => { if (isErr(v)) return v; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (v === '' || v == null) return 0; const n = Number(String(v).replace(',', '.')); return isNaN(n) ? E('#VALUE!') : n; };
  const str = v => isErr(v) ? v : v == null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? String(+v.toPrecision(15)) : String(v);
  const truthy = v => isErr(v) ? v : typeof v === 'string' ? (/^(true|vrai)$/i.test(v) ? true : /^(false|faux)$/i.test(v) ? false : E('#VALUE!')) : !!num(v);
  const flat = a => Array.isArray(a) ? a.flat(2) : [a];
  // Excel serial dates (1900 system): day 1 = 1 January 1900; 60 is the phantom 29 February 1900
  const toSerial = (y, m, d) => { const t = Date.UTC(y, m - 1, d); const s = t / 864e5 + 25569; return s < 61 ? s - 1 : s; };
  const fromSerial = s => { const d = new Date(Math.round((s < 61 ? s + 1 : s) - 25569) * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  const crit = c => {   // COUNTIF-style criteria: >5, <=x, <>a, =a, text with * and ?
    const m = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(str(c)); const op = m[1] || '=', raw = m[2]; const n = raw !== '' && !isNaN(Number(raw.replace(',', '.'))) ? Number(raw.replace(',', '.')) : null;
    const re = n == null ? new RegExp('^' + raw.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i') : null;
    return v => { if (isErr(v)) return false;
      if (n != null && typeof v === 'number') return op === '=' ? v === n : op === '<>' ? v !== n : op === '<' ? v < n : op === '>' ? v > n : op === '<=' ? v <= n : v >= n;
      if (n != null && op !== '=' && op !== '<>') return false;
      const s = str(v); const hit = re ? re.test(s) : s === String(n); return op === '<>' ? !hit : hit; };
  };

  /* ---------- the functions ---------- */
  const nums = args => { const out = []; for (const a of args) { if (Array.isArray(a)) { for (const v of flat(a)) { if (isErr(v)) return v; if (typeof v === 'number') out.push(v); } } else { const v = num(a); if (isErr(v)) return v; out.push(v); } } return out; };
  const agg = f => (...args) => { const n = nums(args); return isErr(n) ? n : f(n); };
  const lookupIn = (v, list, exact) => {
    if (exact) return list.findIndex(x => typeof v === 'string' ? str(x).toLowerCase() === v.toLowerCase() : x === v);
    let k = -1; for (let i = 0; i < list.length; i++) { const x = list[i]; if (typeof x === typeof v && x <= v) k = i; else if (typeof x === typeof v && x > v) break; } return k;
  };
  const F = {
    SUM: agg(n => n.reduce((s, x) => s + x, 0)),
    AVERAGE: agg(n => n.length ? n.reduce((s, x) => s + x, 0) / n.length : E('#DIV/0!')),
    MIN: agg(n => n.length ? Math.min(...n) : 0), MAX: agg(n => n.length ? Math.max(...n) : 0),
    COUNT: (...a) => a.reduce((s, x) => s + (Array.isArray(x) ? flat(x).filter(v => typeof v === 'number').length : typeof num(x) === 'number' ? 1 : 0), 0),
    COUNTA: (...a) => a.reduce((s, x) => s + (Array.isArray(x) ? flat(x).filter(v => v !== '' && v != null).length : 1), 0),
    COUNTIF: (r, c) => flat(r).filter(crit(c)).length,
    COUNTIFS: (...a) => { const rs = []; for (let i = 0; i < a.length; i += 2) rs.push([flat(a[i]), crit(a[i + 1])]); return rs[0][0].filter((_, k) => rs.every(([r, t]) => t(r[k]))).length; },
    SUMIF: (r, c, s) => { const t = crit(c), a = flat(r), b = s ? flat(s) : a; return a.reduce((acc, v, k) => acc + (t(v) && typeof b[k] === 'number' ? b[k] : 0), 0); },
    SUMIFS: (s, ...a) => { const b = flat(s), rs = []; for (let i = 0; i < a.length; i += 2) rs.push([flat(a[i]), crit(a[i + 1])]); return b.reduce((acc, v, k) => acc + (rs.every(([r, t]) => t(r[k])) && typeof v === 'number' ? v : 0), 0); },
    AVERAGEIF: (r, c, s) => { const t = crit(c), a = flat(r), b = s ? flat(s) : a; const n = a.map((v, k) => t(v) && typeof b[k] === 'number' ? b[k] : null).filter(x => x != null); return n.length ? n.reduce((x, y) => x + y, 0) / n.length : E('#DIV/0!'); },
    SUMPRODUCT: (...a) => { const l = a.map(flat); return l[0].reduce((s, _, k) => s + l.reduce((p, x) => p * (typeof x[k] === 'number' ? x[k] : 0), 1), 0); },
    AND: (...a) => { for (const v of a.flatMap(flat)) { const t = truthy(v); if (isErr(t)) return t; if (!t) return false; } return true; },
    OR: (...a) => { for (const v of a.flatMap(flat)) { const t = truthy(v); if (isErr(t)) return t; if (t) return true; } return false; },
    NOT: v => { const t = truthy(v); return isErr(t) ? t : !t; },
    ROUND: (v, d = 0) => { v = num(v); d = num(d); if (isErr(v)) return v; const f = 10 ** d; return Math.sign(v) * Math.round(Math.abs(v) * f + 1e-9) / f; },
    INT: v => { v = num(v); return isErr(v) ? v : Math.floor(v); },
    ABS: v => { v = num(v); return isErr(v) ? v : Math.abs(v); },
    VLOOKUP: (v, t, col, exact) => { if (!Array.isArray(t)) return E('#N/A'); col = num(col); if (col < 1 || col > t[0].length) return E('#REF!'); const k = lookupIn(v, t.map(r => r[0]), exact === undefined ? false : !truthy(exact)); return k < 0 ? E('#N/A') : t[k][col - 1]; },
    HLOOKUP: (v, t, row, exact) => { if (!Array.isArray(t)) return E('#N/A'); row = num(row); if (row < 1 || row > t.length) return E('#REF!'); const k = lookupIn(v, t[0], exact === undefined ? false : !truthy(exact)); return k < 0 ? E('#N/A') : t[row - 1][k]; },
    INDEX: (t, r, c) => { if (!Array.isArray(t)) return t; r = num(r); c = c == null ? 1 : num(c); if (t.length === 1 && c === 1 && r > 0) { c = r; r = 1; } const row = t[r - 1]; return row && row[c - 1] !== undefined ? row[c - 1] : E('#REF!'); },
    MATCH: (v, list, type = 1) => { const l = flat(list); const k = num(type) === 0 ? lookupIn(v, l, true) : lookupIn(v, l, false); return k < 0 ? E('#N/A') : k + 1; },
    IFERROR: (v, alt) => isErr(v) ? alt : v,
    CONCAT: (...a) => a.flatMap(flat).map(str).join(''), CONCATENATE: (...a) => a.map(str).join(''),
    LEFT: (s, n = 1) => str(s).slice(0, num(n)), RIGHT: (s, n = 1) => { n = num(n); return n ? str(s).slice(-n) : ''; },
    MID: (s, a, n) => str(s).substr(num(a) - 1, num(n)), LEN: s => str(s).length,
    UPPER: s => str(s).toUpperCase(), LOWER: s => str(s).toLowerCase(),
    TODAY: () => { const d = new Date(); return toSerial(d.getFullYear(), d.getMonth() + 1, d.getDate()); },
    DATE: (y, m, d) => toSerial(num(y), num(m), num(d)),
    YEAR: s => fromSerial(num(s)).y, MONTH: s => fromSerial(num(s)).m, DAY: s => fromSerial(num(s)).d,
    PMT: (rate, n, pv, fv = 0, type = 0) => { rate = num(rate); n = num(n); pv = num(pv); fv = num(fv); if (!rate) return -(pv + fv) / n; const q = (1 + rate) ** n; return -(rate * (pv * q + fv)) / ((q - 1) * (1 + rate * type)); },
  };
  const LAZY = { IF: true, IFERROR: true };
  const FUNCS = Object.keys(F).concat('IF');

  /* ---------- workbook ---------- */
  function sheet(spec = {}) {
    const s = { name: spec.name || 'Sheet1', cells: {}, fmt: {}, merges: [], cols: spec.cols || 12, rows: spec.rows || 24, freeze: null, filter: null,
      hidden: [], charts: [], cf: [], tables: [], widths: Object.assign({}, spec.widths), grid: true, zoom: 100 };
    for (const [k, v] of Object.entries(spec.cells || {})) s.cells[k] = { v };
    for (const [k, v] of Object.entries(spec.fmt || {})) { const g = parseRange(k); eachCell(g, (r, c, ref) => { s.fmt[ref] = Object.assign({}, s.fmt[ref], v); }); }
    for (const k of ['merges', 'charts', 'cf', 'tables']) if (spec[k]) s[k] = JSON.parse(JSON.stringify(spec[k]));
    if (spec.freeze) s.freeze = spec.freeze;
    return s;
  }
  function book(spec = {}) {
    const sheets = (spec.sheets || [spec]).map(sheet);
    const wb = { sheets, active: 0, _c: new Map() };
    sheets.forEach(sh => { for (const [ref, cell] of Object.entries(sh.cells)) setCell(wb, sh, ref, cell.v, 'en'); });
    return wb;
  }
  const cur = wb => wb.sheets[wb.active];
  function setCell(wb, sh, ref, input, lang) {
    wb._c.clear();
    if (input === '' || input == null) { delete sh.cells[ref]; return; }
    if (typeof input === 'number') { sh.cells[ref] = { v: input }; return; }
    const s = String(input);
    if (s[0] === '=' && s.length > 1) {
      try { const tree = parse(s.slice(1), lang); sh.cells[ref] = { f: text(tree, 'en'), t: tree }; }
      catch (e) { sh.cells[ref] = { f: s.slice(1), bad: true }; }
      return;
    }
    const dec = lang === 'fr' ? ',' : '.';
    const m = new RegExp('^\\s*(-?)(\\d{1,3}(?:[ \\u202f\\u00a0' + (dec === '.' ? ',' : '.') + ']\\d{3})*|\\d+)(?:\\' + dec + '(\\d+))?\\s*(%?)\\s*$').exec(s);
    if (m) { const v = +(m[1] + m[2].replace(/[^\d]/g, '') + (m[3] ? '.' + m[3] : '')); sh.cells[ref] = { v: m[4] ? v / 100 : v }; if (m[4]) sh.fmt[ref] = Object.assign({}, sh.fmt[ref], { nf: 'Percentage', dec: m[3] ? m[3].length : 0 }); return; }
    sh.cells[ref] = { v: s };
  }
  const tree = cell => cell.t || (cell.t = (() => { try { return parse(cell.f, 'en'); } catch (e) { return null; } })());
  function value(wb, ref, sh = cur(wb), seen = new Set()) {
    const key = sh.name + '!' + ref; if (wb._c.has(key)) return wb._c.get(key);
    const cell = sh.cells[ref]; let v;
    if (!cell) v = '';
    else if (cell.f == null) v = cell.v;
    else if (cell.bad) v = E('#NAME?');
    else if (seen.has(key)) return E('#REF!');
    else { seen.add(key); const t = tree(cell); v = t ? ev(wb, sh, t, seen) : E('#NAME?'); seen.delete(key); if (Array.isArray(v)) v = flat(v)[0]; if (v === '' ) v = 0; }
    wb._c.set(key, v); return v;
  }
  function ev(wb, sh, n, seen) {
    switch (n.t) {
      case 'num': case 'str': case 'bool': return n.v;
      case 'blank': return undefined;
      case 'paren': return ev(wb, sh, n.a, seen);
      case 'name': return E('#NAME?');
      case 'ref': return n.bad ? E('#REF!') : value(wb, refName(n.r, n.c), sh, seen);
      case 'range': { if (n.bad || n.a.bad || n.b.bad) return E('#REF!'); const g = { r1: Math.min(n.a.r, n.b.r), c1: Math.min(n.a.c, n.b.c), r2: Math.max(n.a.r, n.b.r), c2: Math.max(n.a.c, n.b.c) }; const out = []; for (let r = g.r1; r <= g.r2; r++) { const row = []; for (let c = g.c1; c <= g.c2; c++) row.push(value(wb, refName(r, c), sh, seen)); out.push(row); } return out; }
      case 'un': { const v = num(sc(ev(wb, sh, n.a, seen))); return isErr(v) ? v : n.op === '-' ? -v : v; }
      case 'pct': { const v = num(sc(ev(wb, sh, n.a, seen))); return isErr(v) ? v : v / 100; }
      case 'bin': {
        const a = sc(ev(wb, sh, n.a, seen)), b = sc(ev(wb, sh, n.b, seen));
        if (isErr(a)) return a; if (isErr(b)) return b;
        if (n.op === '&') return str(a) + str(b);
        if (CMP.has(n.op)) {
          const A = typeof a === 'string' ? a.toLowerCase() : a === '' ? 0 : a, B = typeof b === 'string' ? b.toLowerCase() : b === '' ? 0 : b;
          return n.op === '=' ? A === B : n.op === '<>' ? A !== B : n.op === '<' ? A < B : n.op === '>' ? A > B : n.op === '<=' ? A <= B : A >= B;
        }
        const x = num(a), y = num(b); if (isErr(x)) return x; if (isErr(y)) return y;
        if (n.op === '/' && y === 0) return E('#DIV/0!');
        return n.op === '+' ? x + y : n.op === '-' ? x - y : n.op === '*' ? x * y : n.op === '/' ? x / y : x ** y;
      }
      case 'fn': {
        if (n.name === 'IF') { const t = truthy(sc(ev(wb, sh, n.args[0], seen))); if (isErr(t)) return t; const k = t ? 1 : 2; return n.args[k] ? sc0(ev(wb, sh, n.args[k], seen)) : t ? true : false; }
        if (n.name === 'IFERROR') { const v = sc(ev(wb, sh, n.args[0], seen)); return isErr(v) ? sc(ev(wb, sh, n.args[1], seen)) : v; }
        const f = F[n.name]; if (!f) return E('#NAME?');
        const args = n.args.map(a => ev(wb, sh, a, seen));
        const takesRange = ['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'COUNTIF', 'COUNTIFS', 'SUMIF', 'SUMIFS', 'AVERAGEIF', 'SUMPRODUCT', 'AND', 'OR', 'VLOOKUP', 'HLOOKUP', 'INDEX', 'MATCH', 'CONCAT'];
        if (!takesRange.includes(n.name)) { for (let i = 0; i < args.length; i++) { args[i] = sc(args[i]); if (isErr(args[i])) return args[i]; } }
        else if (['SUM', 'AVERAGE', 'MIN', 'MAX'].includes(n.name)) { for (const a of args) { const e = flat(a).find(isErr); if (e) return e; } }
        const v = f(...args); return v === undefined ? 0 : v;
      }
    }
    return E('#VALUE!');
  }
  const CMP = new Set(['=', '<>', '<', '>', '<=', '>=']);
  const sc = v => Array.isArray(v) ? flat(v)[0] : v;   // a range where one value is expected: its first cell
  const sc0 = v => { v = sc(v); return v === undefined ? 0 : v; };

  /* ---------- what a cell shows ---------- */
  function fmtNum(v, f, lang) {
    const nf = f.nf || 'General', fr = lang === 'fr';
    const group = (s, sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    const fixed = (x, d) => { const [i, dd] = Math.abs(x).toFixed(d).split('.'); return (x < 0 && +Math.abs(x).toFixed(d) ? '-' : '') + group(i, fr ? ' ' : ',') + (dd ? (fr ? ',' : '.') + dd : ''); };
    if (nf === 'Number') return fixed(v, f.dec ?? 2);
    if (nf === 'Currency') return fr ? fixed(v, f.dec ?? 2) + ' €' : (v < 0 ? '-€' : '€') + fixed(Math.abs(v), f.dec ?? 2);
    if (nf === 'Percentage') return fixed(v * 100, f.dec ?? 0) + (fr ? ' %' : '%');
    if (nf === 'Date') { const d = fromSerial(v); return String(d.d).padStart(2, '0') + '/' + String(d.m).padStart(2, '0') + '/' + d.y; }
    if (f.dec != null) return fixed(v, f.dec);
    const s = String(+v.toPrecision(10)); return fr ? s.replace('.', ',') : s;
  }
  function display(wb, ref, lang, sh = cur(wb)) {
    const v = value(wb, ref, sh); const f = sh.fmt[ref] || {};
    if (isErr(v)) return v.err;
    if (typeof v === 'boolean') return local(v ? 'TRUE' : 'FALSE', lang);
    if (typeof v === 'number') return fmtNum(v, f, lang);
    return v == null ? '' : String(v);
  }
  const formulaText = (wb, ref, lang, sh = cur(wb)) => { const c = sh.cells[ref]; if (!c) return ''; if (c.f != null) return '=' + (c.bad ? c.f : text(tree(c), lang)); return typeof c.v === 'number' ? (lang === 'fr' ? String(c.v).replace('.', ',') : String(c.v)) : String(c.v); };

  /* ---------- commands ---------- */
  const cloneCell = c => c && (c.f != null ? { f: c.f, bad: c.bad } : { v: c.v });
  function moveFormula(c, dr, dc) { if (!c || c.f == null || c.bad) return cloneCell(c); const t = shift(tree(c), dr, dc); return { f: text(t, 'en') }; }
  const OPS = {
    set: (wb, sh, ref, input, lang = 'en') => setCell(wb, sh, ref, input, lang),
    clear: (wb, sh, range) => eachCell(parseRange(range), (r, c, ref) => { delete sh.cells[ref]; }),
    fmt: (wb, sh, range, props) => eachCell(parseRange(range), (r, c, ref) => { sh.fmt[ref] = Object.assign({}, sh.fmt[ref], props); for (const k in props) if (props[k] == null) delete sh.fmt[ref][k]; }),
    dec: (wb, sh, range, step) => eachCell(parseRange(range), (r, c, ref) => { const f = sh.fmt[ref] = Object.assign({}, sh.fmt[ref]); const v = value(wb, ref, sh); const now = f.dec ?? (f.nf === 'Percentage' ? 0 : f.nf === 'Number' || f.nf === 'Currency' ? 2 : typeof v === 'number' ? ((String(v).split('.')[1] || '').length) : 0); f.dec = Math.max(0, Math.min(10, now + step)); }),
    merge: (wb, sh, range) => { const g = parseRange(range); sh.merges = sh.merges.filter(m => !overlap(parseRange(m), g)).concat(rangeName(g)); const tl = refName(g.r1, g.c1); eachCell(g, (r, c, ref) => { if (ref !== tl) delete sh.cells[ref]; }); sh.fmt[tl] = Object.assign({}, sh.fmt[tl], { align: 'center' }); },
    unmerge: (wb, sh, range) => { const g = parseRange(range); sh.merges = sh.merges.filter(m => !overlap(parseRange(m), g)); },
    fill: (wb, sh, src, dest) => {   // fill handle / Ctrl+D: repeats the source block over the destination, moving formulas
      const s = parseRange(src), d = parseRange(dest); const h = s.r2 - s.r1 + 1, w = s.c2 - s.c1 + 1;
      const series = h === 2 && w === 1 && d.c1 === s.c1 && [0, 1].every(k => typeof (sh.cells[refName(s.r1 + k, s.c1)] || {}).v === 'number' && (sh.cells[refName(s.r1 + k, s.c1)] || {}).f == null);
      const step = series ? sh.cells[refName(s.r1 + 1, s.c1)].v - sh.cells[refName(s.r1, s.c1)].v : 0;
      eachCell(d, (r, c, ref) => { if (r >= s.r1 && r <= s.r2 && c >= s.c1 && c <= s.c2) return;
        const sr = s.r1 + ((r - s.r1) % h + h) % h, sc2 = s.c1 + ((c - s.c1) % w + w) % w, from = sh.cells[refName(sr, sc2)];
        if (series) sh.cells[ref] = { v: sh.cells[refName(s.r1, s.c1)].v + step * (r - s.r1) };
        else { const m = moveFormula(from, r - sr, c - sc2); if (m) sh.cells[ref] = m; else delete sh.cells[ref]; }
        if (sh.fmt[refName(sr, sc2)]) sh.fmt[ref] = Object.assign({}, sh.fmt[refName(sr, sc2)]); });
      wb._c.clear();
    },
    paste: (wb, sh, src, at, cut) => {
      const s = parseRange(src), a = parseRef(at); const buf = [];
      eachCell(s, (r, c, ref) => buf.push([r - s.r1, c - s.c1, cloneCell(sh.cells[ref]), sh.fmt[ref] && Object.assign({}, sh.fmt[ref])]));
      if (cut) eachCell(s, (r, c, ref) => { delete sh.cells[ref]; delete sh.fmt[ref]; });
      for (const [dr, dc, cell, f] of buf) { const ref = refName(a.r + dr, a.c + dc); const m = cut ? cell : moveFormula(cell, a.r - s.r1, a.c - s.c1); if (m) sh.cells[ref] = m; else delete sh.cells[ref]; if (f) sh.fmt[ref] = f; else delete sh.fmt[ref]; }
      wb._c.clear();
    },
    sort: (wb, sh, range, col, dir = 'asc', header = true) => {
      const g = parseRange(range); const k = typeof col === 'number' ? col : colIndex(col); const top = g.r1 + (header ? 1 : 0);
      const rows = []; for (let r = top; r <= g.r2; r++) { const row = []; for (let c = g.c1; c <= g.c2; c++) row.push([cloneCell(sh.cells[refName(r, c)]), sh.fmt[refName(r, c)]]); rows.push({ row, key: value(wb, refName(r, k), sh), r }); }
      const cmpv = (a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b : typeof a === 'number' ? -1 : typeof b === 'number' ? 1 : String(a).localeCompare(String(b), 'fr', { sensitivity: 'base' });
      rows.sort((x, y) => (dir === 'desc' ? -1 : 1) * cmpv(x.key, y.key) || x.r - y.r);
      rows.forEach((x, i) => x.row.forEach(([cell, f], j) => { const ref = refName(top + i, g.c1 + j); const m = moveFormula(cell, top + i - x.r, 0); if (m) sh.cells[ref] = m; else delete sh.cells[ref]; if (f) sh.fmt[ref] = f; else delete sh.fmt[ref]; }));
      wb._c.clear();
    },
    filter: (wb, sh, range) => { sh.filter = sh.filter ? null : { range, show: {} }; sh.hidden = []; },
    filterSet: (wb, sh, col, values) => {   // keep the rows whose value in this column is one of these
      if (!sh.filter) return; const g = parseRange(sh.filter.range), k = typeof col === 'number' ? col : colIndex(col);
      if (values == null) delete sh.filter.show[k]; else sh.filter.show[k] = values.map(String);
      sh.hidden = []; for (let r = g.r1 + 1; r <= g.r2; r++) if (Object.entries(sh.filter.show).some(([c, vals]) => !vals.includes(str(value(wb, refName(r, +c), sh))))) sh.hidden.push(r);
    },
    freeze: (wb, sh, r, c) => { sh.freeze = r || c ? { r, c } : null; },
    rename: (wb, sh, i, name) => { wb.sheets[i].name = name; },
    addSheet: (wb, sh, name) => { wb.sheets.push(sheet({ name: name || 'Sheet' + (wb.sheets.length + 1) })); },
    chart: (wb, sh, type, range) => { sh.charts.push({ type, range }); },
    cf: (wb, sh, range, rule) => { sh.cf.push(Object.assign({ range }, rule)); },
    table: (wb, sh, range, style = 'Medium 2') => { sh.tables.push({ range, style }); if (!sh.filter) sh.filter = { range, show: {} }; },
    insertRow: (wb, sh, r) => restructure(wb, sh, { row: r, n: 1 }),
    deleteRow: (wb, sh, r) => restructure(wb, sh, { delRow: r }),
    insertCol: (wb, sh, c) => restructure(wb, sh, { col: c, n: 1 }),
    deleteCol: (wb, sh, c) => restructure(wb, sh, { delCol: c }),
    width: (wb, sh, col, w) => { sh.widths[col] = w; },
    grid: (wb, sh, on) => { sh.grid = on; },
    orient: (wb, sh, o) => { sh.orient = o; },
    printArea: (wb, sh, range) => { sh.printArea = range; },
    zoom: (wb, sh, z) => { sh.zoom = z; },
    dedupe: (wb, sh, range) => {
      const g = parseRange(range); const seenKeys = new Set(), keep = [];
      for (let r = g.r1 + 1; r <= g.r2; r++) { const row = []; for (let c = g.c1; c <= g.c2; c++) row.push(str(value(wb, refName(r, c), sh))); const k = row.join('\u0001'); if (!seenKeys.has(k)) { seenKeys.add(k); keep.push(r); } }
      const data = keep.map(r => { const row = []; for (let c = g.c1; c <= g.c2; c++) row.push(cloneCell(sh.cells[refName(r, c)])); return row; });
      for (let r = g.r1 + 1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) delete sh.cells[refName(r, c)];
      data.forEach((row, i) => row.forEach((cell, j) => { if (cell) sh.cells[refName(g.r1 + 1 + i, g.c1 + j)] = cell; }));
      wb._c.clear();
    },
  };
  const overlap = (a, b) => a.r1 <= b.r2 && b.r1 <= a.r2 && a.c1 <= b.c2 && b.c1 <= a.c2;
  function restructure(wb, sh, at) {   // insert or delete a row or a column: cells move, formulas follow
    const cells = {}, fmt = {};
    const map = (r, c) => { if (at.row != null) return r >= at.row ? [r + 1, c] : [r, c]; if (at.col != null) return c >= at.col ? [r, c + 1] : [r, c]; if (at.delRow != null) return r === at.delRow ? null : r > at.delRow ? [r - 1, c] : [r, c]; return c === at.delCol ? null : c > at.delCol ? [r, c - 1] : [r, c]; };
    for (const [ref, cell] of Object.entries(sh.cells)) { const p = parseRef(ref), q = map(p.r, p.c); if (!q) continue; cells[refName(q[0], q[1])] = cell.f != null && !cell.bad ? { f: text(shift(tree(cell), 0, 0, at), 'en') } : cell; }
    for (const [ref, f] of Object.entries(sh.fmt)) { const p = parseRef(ref), q = map(p.r, p.c); if (q) fmt[refName(q[0], q[1])] = f; }
    sh.cells = cells; sh.fmt = fmt;
    if (at.row != null || at.delRow != null) sh.rows += at.row != null ? 1 : 0; else sh.cols += at.col != null ? 1 : 0;
    wb._c.clear();
  }
  function op(wb, name, ...args) { const f = OPS[name]; if (!f) throw new Error('unknown op ' + name); f(wb, cur(wb), ...args); wb._c.clear(); return wb; }

  /* ---------- checks: what a task asks for, read on the final workbook ---------- */
  // an Excel error ({err: '#N/A'}) compares by its code, so a formula that ends in an error simply counts as wrong
  const plain = v => (isErr(v) ? v.err : str(v)).trim().toLowerCase();
  const near = (a, b, tol = 0.005) => Array.isArray(b) ? b.some(x => near(a, x, tol)) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)) : plain(a) === plain(b);
  // a fill counts as yellow whatever the palette's exact shade (Excel #FFFF00, Univer's own yellows)
  const yellow = c => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c || ''); if (!m) return false; const [r, g, b] = [m[1], m[2], m[3]].map(x => parseInt(x, 16)); return r > 200 && g > 170 && b < 140; };
  const absRef = ref => { const m = /^([A-Z]+)(\d+)$/.exec(ref); return new RegExp('\\$' + m[1] + '\\$' + m[2] + '(?!\\d)'); };   // F1 → $F$1
  const usesFn = (t, name) => !!t && (t.t === 'fn' && t.name === name || [t.a, t.b, ...(t.args || [])].some(x => x && typeof x === 'object' && usesFn(x, name)));
  function check1(wb, k) {
    const sh = k.sheet != null ? wb.sheets[k.sheet] : cur(wb);
    switch (k.k) {
      case 'value': return near(value(wb, k.ref, sh), k.eq, k.tol);
      case 'values': { const g = parseRange(k.range); let ok = true, i = 0; eachCell(g, (r, c, ref) => { if (!near(value(wb, ref, sh), k.eq[i++], k.tol)) ok = false; }); return ok; }
      case 'formula': { const g = parseRange(k.ref); let ok = true; eachCell(g, (r, c, ref) => { const cell = sh.cells[ref]; if (!cell || cell.f == null || cell.bad) { ok = false; return; } if (k.uses && !k.uses.some(n => usesFn(tree(cell), n))) ok = false; if (k.usesAll && !k.usesAll.every(n => usesFn(tree(cell), n))) ok = false; if (k.abs && !absRef(k.abs).test(cell.f)) ok = false; }); return ok; }
      case 'fmt': { const g = parseRange(k.range); let ok = true; eachCell(g, (r, c, ref) => { const v = (sh.fmt[ref] || {})[k.prop]; if (k.eq === 'yellow' ? !yellow(v) : k.eq === '*' ? !v : k.eq === false ? !!v : v !== k.eq) ok = false; }); return ok; }
      case 'text': return display(wb, k.ref, k.lang || 'en', sh) === k.eq;
      case 'empty': return !sh.cells[k.ref];
      case 'merged': return sh.merges.includes(rangeName(parseRange(k.range)));
      case 'sorted': { const g = parseRange(k.range), col = colIndex(k.col); const vals = []; for (let r = g.r1 + 1; r <= g.r2; r++) vals.push(value(wb, refName(r, col), sh)); const ord = vals.slice().sort((a, b) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'fr', { sensitivity: 'base' })); if (k.dir === 'desc') ord.reverse(); return vals.every((v, i) => str(v) === str(ord[i])) && (!k.rowsKeep || rowsIntact(wb, sh, g, k.rowsKeep)); }
      case 'filtered': { if (!sh.filter) return false; const show = sh.filter.show[colIndex(k.col)]; return !!show && show.length === k.show.length && k.show.every(v => show.includes(String(v))); }
      case 'filterOn': return !!sh.filter;
      case 'frozen': return !!sh.freeze && sh.freeze.r === k.r && sh.freeze.c === k.c;
      case 'sheetName': return [].concat(k.eq).includes((wb.sheets[k.i] || {}).name);
      case 'sheets': return wb.sheets.length === k.n;
      case 'chart': return sh.charts.some(ch => (!k.type || ch.type === k.type) && (!k.range || rangeName(parseRange(ch.range)) === rangeName(parseRange(k.range))));
      case 'cf': return sh.cf.some(x => rangeName(parseRange(x.range)) === rangeName(parseRange(k.range)) && x.kind === k.kind && (k.v == null || near(+x.v, k.v)) && (k.v2 == null || near(+x.v2, k.v2)));
      case 'table': return sh.tables.some(t => !k.range || rangeName(parseRange(t.range)) === rangeName(parseRange(k.range)));
      case 'grid': return sh.grid === k.eq;
      case 'orient': return (sh.orient || 'portrait') === k.eq;
      case 'printArea': return !!sh.printArea && rangeName(parseRange(sh.printArea)) === rangeName(parseRange(k.range));
      case 'width': return (sh.widths[k.col] || 0) >= k.min;
      case 'noDup': { const g = parseRange(k.range); const seen = new Set(); for (let r = g.r1 + 1; r <= g.r2; r++) { const row = []; for (let c = g.c1; c <= g.c2; c++) row.push(str(value(wb, refName(r, c), sh))); const key = row.join('|'); if (key.replace(/\|/g, '') && seen.has(key)) return false; seen.add(key); } return seen.size >= (k.rows || 0); }
    }
    return false;
  }
  // a sorted table must keep each row together: the given key column still lines up with its partner column
  function rowsIntact(wb, sh, g, [a, b, pairs]) { const ca = colIndex(a), cb = colIndex(b); for (let r = g.r1 + 1; r <= g.r2; r++) { const x = str(value(wb, refName(r, ca), sh)); if (pairs[x] != null && !near(value(wb, refName(r, cb), sh), pairs[x])) return false; } return true; }
  const check = (wb, checks) => { const fails = checks.filter(k => !check1(wb, k)); return { ok: !fails.length, fails }; };

  return { book, op, value, display, formulaText, check, parse, text, shift, refName, parseRef, parseRange, rangeName, colName, colIndex, eachCell, isErr, FUNCS, FR, cur, local };
})();
if (typeof module !== 'undefined') module.exports = XLM;
