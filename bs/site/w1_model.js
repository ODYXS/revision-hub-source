/* ================= Word: the document model =================
   A document is plain data: blocks (paragraphs made of runs of text with their formatting, tables, pictures, shapes, page
   breaks, a table of contents), the page settings, the header and footer. A position is { p: block, o: character in that
   paragraph }; a range is { a, b }. WDM.op() runs every command a task can need; WDM.check() reads the result. */
const WDM = (() => {
  const RUNP = ['b', 'i', 'u', 's', 'color', 'hl', 'size', 'font', 'caps'];
  const clone = x => JSON.parse(JSON.stringify(x));
  const same = (x, y) => RUNP.every(k => (x[k] ?? null) === (y[k] ?? null));
  const para = (text = '', props = {}) => Object.assign({ k: 'p', style: 'Normal', align: null, spacing: null, list: null, indent: 0, runs: text ? [{ t: text }] : [] }, props);

  function doc(spec = {}) {
    const d = { blocks: [], page: Object.assign({ orient: 'portrait', margins: 'normal', size: 'A4', cols: 1 }, spec.page), header: spec.header || '', footer: spec.footer || '', pageNum: spec.pageNum || null,
      track: !!spec.track, notes: [], view: 'print', zoom: 100, marks: false };
    for (const b of spec.blocks || []) {
      if (typeof b === 'string') d.blocks.push(para(b));
      else if (b.k === 'p' || b.k == null) { const p = para('', b); if (b.text != null) p.runs = [{ t: b.text }]; if (b.runs) p.runs = clone(b.runs); delete p.text; d.blocks.push(p); }
      else d.blocks.push(clone(b));
    }
    if (!d.blocks.length) d.blocks.push(para(''));
    return d;
  }
  const text = p => p.k === 'p' ? p.runs.map(r => r.t).join('') : '';
  const allText = d => d.blocks.map(b => b.k === 'p' ? text(b) : b.k === 'table' ? b.cells.map(r => r.join('\t')).join('\n') : '').join('\n') + (d.header ? '\n' + d.header : '') + (d.footer ? '\n' + d.footer : '');
  const words = d => (d.blocks.map(b => b.k === 'p' ? text(b) : b.k === 'table' ? b.cells.flat().join(' ') : '').join(' ').match(/[^\s]+/g) || []).length;
  // the paragraph positions in reading order: the first and last of a range
  const order = (x, y) => x.p < y.p || (x.p === y.p && x.o <= y.o) ? [x, y] : [y, x];
  function normalize(p) { const out = []; for (const r of p.runs) { if (!r.t) continue; const last = out[out.length - 1]; if (last && same(last, r)) last.t += r.t; else out.push(Object.assign({}, r)); } p.runs = out; }
  function splitAt(p, o) {   // the run boundary at offset o (returns the run index that starts there)
    let at = 0;
    for (let i = 0; i < p.runs.length; i++) { const r = p.runs[i]; if (o === at) return i; if (o < at + r.t.length) { const a = Object.assign({}, r, { t: r.t.slice(0, o - at) }), b = Object.assign({}, r, { t: r.t.slice(o - at) }); p.runs.splice(i, 1, a, b); return i + 1; } at += r.t.length; }
    return p.runs.length;
  }
  const propsAt = (p, o) => { let at = 0; for (const r of p.runs) { if (o <= at + r.t.length && (o > at || at === 0)) { const x = {}; RUNP.forEach(k => { if (r[k] != null) x[k] = r[k]; }); return x; } at += r.t.length; } const l = p.runs[p.runs.length - 1]; const x = {}; if (l) RUNP.forEach(k => { if (l[k] != null) x[k] = l[k]; }); return x; };
  function eachPara(d, rg, f) { const [a, b] = order(rg.a, rg.b); for (let i = a.p; i <= b.p; i++) { const p = d.blocks[i]; if (p && p.k === 'p') f(p, i, i === a.p ? a.o : 0, i === b.p ? b.o : text(p).length); } }
  // a phrase's range in the document (its first occurrence, or the n-th)
  function find(d, phrase, n = 0) { let k = 0; for (let i = 0; i < d.blocks.length; i++) { const t = text(d.blocks[i]); let j = t.indexOf(phrase); while (j >= 0) { if (k++ === n) return { a: { p: i, o: j }, b: { p: i, o: j + phrase.length } }; j = t.indexOf(phrase, j + 1); } } return null; }
  const wordAt = (d, pos) => { const t = text(d.blocks[pos.p] || { k: 'x' }); let s = pos.o, e = pos.o; while (s > 0 && /[\wÀ-ÿ'-]/.test(t[s - 1])) s--; while (e < t.length && /[\wÀ-ÿ'-]/.test(t[e])) e++; return { a: { p: pos.p, o: s }, b: { p: pos.p, o: e } }; };

  /* ---------- commands ---------- */
  const OPS = {
    // text
    insert(d, pos, s) {   // typing: the new text takes the formatting of the character before it
      const p = d.blocks[pos.p]; if (!p || p.k !== 'p') return pos;
      const lines = String(s).split('\n'); const props = propsAt(p, pos.o);
      const i = splitAt(p, pos.o); p.runs.splice(i, 0, Object.assign({}, props, { t: lines[0] })); normalize(p);
      let end = { p: pos.p, o: pos.o + lines[0].length };
      for (let k = 1; k < lines.length; k++) { end = OPS.split(d, end); OPS.insert(d, end, lines[k]); end = { p: end.p, o: lines[k].length }; }
      return end;
    },
    remove(d, rg) {   // delete a range, joining paragraphs when it spans them
      const [a, b] = order(rg.a, rg.b); if (a.p === b.p && a.o === b.o) return a;
      const pa = d.blocks[a.p], pb = d.blocks[b.p];
      if (a.p === b.p) { if (pa.k !== 'p') return a; const i = splitAt(pa, a.o), j = splitAt(pa, b.o); pa.runs.splice(i, j - i); normalize(pa); return a; }
      // the start of the first paragraph and the end of the last one join; the blocks in between go
      const head = pa.k === 'p' ? pa.runs.slice(0, splitAt(pa, a.o)) : [], tail = pb.k === 'p' ? pb.runs.slice(splitAt(pb, b.o)) : [];
      if (pa.k === 'p') { pa.runs = head.concat(tail); normalize(pa); d.blocks.splice(a.p + 1, b.p - a.p); return a; }
      if (pb.k === 'p') { pb.runs = tail; normalize(pb); }
      d.blocks.splice(a.p, b.p - a.p); return { p: a.p, o: 0 };
    },
    split(d, pos) {   // Enter: the paragraph splits; the new one keeps the style (a heading is followed by Normal)
      const p = d.blocks[pos.p]; if (!p || p.k !== 'p') { d.blocks.splice(pos.p + 1, 0, para('')); return { p: pos.p + 1, o: 0 }; }
      const i = splitAt(p, pos.o); const tail = p.runs.splice(i);
      const q = Object.assign(clone(p), { runs: tail }); if (/^(Heading|Title)/.test(p.style) && !tail.length) q.style = 'Normal';
      normalize(p); normalize(q); d.blocks.splice(pos.p + 1, 0, q); return { p: pos.p + 1, o: 0 };
    },
    // character formatting on a range; a collapsed range takes the word around it, as Word does
    fmt(d, rg, props) {
      if (rg.a.p === rg.b.p && rg.a.o === rg.b.o) rg = wordAt(d, rg.a);
      eachPara(d, rg, (p, i, s, e) => { if (s === e) return; const x = splitAt(p, s), y = splitAt(p, e); for (let k = x; k < y; k++) { for (const key in props) { if (props[key] == null) delete p.runs[k][key]; else p.runs[k][key] = props[key]; } } normalize(p); });
    },
    toggle(d, rg, key) { const [a] = order(rg.a, rg.b); const p = d.blocks[a.p]; const on = p && p.k === 'p' ? !!propsAt(p, Math.min(a.o + 1, text(p).length))[key] : false; OPS.fmt(d, rg, { [key]: on ? null : true }); },
    clearFmt(d, rg) { OPS.fmt(d, rg, Object.fromEntries(RUNP.map(k => [k, null]))); eachPara(d, rg, p => { p.style = 'Normal'; }); },
    caseTo(d, rg, how) { eachPara(d, rg, (p, i, s, e) => { const x = splitAt(p, s), y = splitAt(p, e); for (let k = x; k < y; k++) { const r = p.runs[k]; r.t = how === 'upper' ? r.t.toUpperCase() : how === 'lower' ? r.t.toLowerCase() : r.t.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, c) => a + c.toUpperCase()); } normalize(p); }); },
    // paragraph formatting on every paragraph of the range
    para(d, rg, props) { eachPara(d, rg, p => Object.assign(p, props)); },
    style(d, rg, name) { eachPara(d, rg, p => { p.style = name; }); },
    list(d, rg, kind) { let all = true; eachPara(d, rg, p => { if (p.list !== kind) all = false; }); eachPara(d, rg, p => { p.list = all ? null : kind; }); },
    indent(d, rg, step) { eachPara(d, rg, p => { p.indent = Math.max(0, Math.min(6, (p.indent || 0) + step)); }); },
    // the page
    page(d, props) { Object.assign(d.page, props); },
    header(d, s) { d.header = s; }, footer(d, s) { d.footer = s; },
    pageNum(d, where) { d.pageNum = where; },
    view(d, v) { d.view = v; }, zoom(d, z) { d.zoom = z; }, marks(d, on) { d.marks = on; }, track(d, on) { d.track = on; },
    // blocks
    pageBreak(d, pos) {   // Ctrl+Enter: at the start of a paragraph the break goes before it, at its end after it, else it splits it
      const p = d.blocks[pos.p], len = p && p.k === 'p' ? text(p).length : 0;
      if (p && p.k === 'p' && pos.o === 0 && len) { d.blocks.splice(pos.p, 0, { k: 'break' }); return { p: pos.p + 1, o: 0 }; }
      if (p && p.k === 'p' && pos.o >= len) { d.blocks.splice(pos.p + 1, 0, { k: 'break' }); if (!d.blocks[pos.p + 2] || d.blocks[pos.p + 2].k !== 'p') d.blocks.splice(pos.p + 2, 0, para('')); return { p: pos.p + 2, o: 0 }; }
      const q = OPS.split(d, pos); d.blocks.splice(q.p, 0, { k: 'break' }); return { p: q.p + 1, o: 0 };
    },
    table(d, pos, rows, cols) { const at = blockAfter(d, pos); d.blocks.splice(at, 0, { k: 'table', cells: [...Array(rows)].map(() => Array(cols).fill('')), style: null }); if (at === d.blocks.length - 1) d.blocks.push(para('')); },
    tableStyle(d, t, style) { const b = tableAt(d, t); if (b) b.style = style; },
    cell(d, t, r, c, s) { const b = tableAt(d, t); if (b && b.cells[r]) b.cells[r][c] = s; },
    addRow(d, t) { const b = tableAt(d, t); if (b) b.cells.push(Array(b.cells[0].length).fill('')); },
    addCol(d, t) { const b = tableAt(d, t); if (b) b.cells.forEach(r => r.push('')); },
    picture(d, pos) { d.blocks.splice(blockAfter(d, pos), 0, { k: 'pic', wrap: 'inline' }); },
    shape(d, pos, shape) { d.blocks.splice(blockAfter(d, pos), 0, { k: 'shape', shape }); },
    wrap(d, i, how) { const b = d.blocks[i]; if (b && (b.k === 'pic' || b.k === 'shape')) b.wrap = how; },
    toc(d, pos) { d.blocks.splice(blockAfter(d, pos, true), 0, { k: 'toc' }); },
    footnote(d, pos, s) { d.notes.push({ p: pos.p, o: pos.o, t: s || '' }); },
    replaceAll(d, from, to, matchCase) {
      if (!from) return 0; let n = 0; const re = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
      d.blocks.forEach((b, i) => { if (b.k !== 'p') return; let hit; const t = text(b); const spots = []; while ((hit = re.exec(t))) spots.push(hit.index); for (const j of spots.reverse()) { OPS.remove(d, { a: { p: i, o: j }, b: { p: i, o: j + from.length } }); OPS.insert(d, { p: i, o: j }, to); n++; } });
      return n;
    },
  };
  // where a new block goes: after the paragraph of the position (before it when the paragraph is empty or for a contents table)
  function blockAfter(d, pos, before) { const p = d.blocks[pos.p]; if (!p) return d.blocks.length; if (before || (p.k === 'p' && !text(p))) return pos.p; return pos.p + 1; }
  const tableAt = (d, t) => d.blocks.filter(b => b.k === 'table')[t || 0];
  function op(d, name, ...args) { const f = OPS[name]; if (!f) throw new Error('unknown op ' + name); return f(d, ...args); }

  /* ---------- checks: what a task asks for, read on the final document ---------- */
  const at = (d, k) => { const r = typeof k.find === 'string' ? find(d, k.find, k.n || 0) : k.p != null ? { a: { p: k.p, o: 0 }, b: { p: k.p, o: text(d.blocks[k.p] || { k: 'x' }).length } } : null; return r; };
  function runsOf(d, rg) { const out = []; eachPara(d, rg, (p, i, s, e) => { let o = 0; for (const r of p.runs) { const a = Math.max(s, o), b = Math.min(e, o + r.t.length); if (b > a && r.t.slice(a - o, b - o).trim()) out.push(r); o += r.t.length; } }); return out; }
  const eqv = (v, want) => want === '*' ? !!v : want === false ? !v : Array.isArray(want) ? want.includes(v) : v === want;
  function check1(d, k) {
    switch (k.k) {
      case 'has': return [].concat(k.text).some(t => allText(d).includes(t));
      case 'not': return ![].concat(k.text).some(t => allText(d).toLowerCase().includes(t.toLowerCase()));
      case 'count': { const all = allText(d); let n = 0, j = all.indexOf(k.text); while (j >= 0) { n++; j = all.indexOf(k.text, j + 1); } return n === k.n; }
      case 'run': { const rg = at(d, k); if (!rg) return false; const rs = runsOf(d, rg); return rs.length > 0 && rs.every(r => eqv(r[k.prop], k.eq)); }
      case 'runNot': { const rg = at(d, k); if (!rg) return false; return runsOf(d, rg).every(r => !r[k.prop]); }
      case 'para': { const rg = at(d, k); if (!rg) return false; let ok = true; eachPara(d, rg, p => { if (!eqv(p[k.prop], k.eq)) ok = false; }); return ok; }
      case 'paras': return k.find.every(f => check1(d, { k: 'para', find: f, prop: k.prop, eq: k.eq }));
      case 'page': return eqv(d.page[k.prop], k.eq);
      case 'header': return !!d.header && (!k.text || [].concat(k.text).some(t => d.header.toLowerCase().includes(t.toLowerCase())));
      case 'footer': return !!d.footer && (!k.text || [].concat(k.text).some(t => d.footer.toLowerCase().includes(t.toLowerCase())));
      case 'pageNum': return !!d.pageNum && (!k.where || d.pageNum === k.where);
      case 'table': { const ts = d.blocks.filter(b => b.k === 'table'); return ts.some(t => (!k.rows || t.cells.length === k.rows) && (!k.cols || t.cells[0].length === k.cols) && (!k.style || eqv(t.style, k.style)) && (!k.cell || [].concat(k.cell[2]).some(v => String(t.cells[k.cell[0]][k.cell[1]]).trim().toLowerCase() === v.toLowerCase()))); }
      case 'pic': return d.blocks.some(b => b.k === 'pic' && (!k.wrap || b.wrap === k.wrap));
      case 'shape': return d.blocks.some(b => b.k === 'shape' && (!k.shape || b.shape === k.shape));
      case 'break': { const rg = find(d, k.after); if (!rg) return false; const nx = d.blocks[rg.a.p + 1]; return !!nx && nx.k === 'break'; }
      case 'breakBefore': { const rg = find(d, k.find); if (!rg) return false; for (let i = rg.a.p - 1; i >= 0; i--) { const b = d.blocks[i]; if (b.k === 'p' && !text(b).trim()) continue; return b.k === 'break'; } return false; }
      case 'toc': return d.blocks.some(b => b.k === 'toc') && (!k.first || d.blocks.findIndex(b => b.k === 'toc') <= d.blocks.findIndex(b => b.k === 'p' && /^Heading/.test(b.style)));
      case 'track': return d.track === k.eq;
      case 'note': return d.notes.length > 0 && (!k.text || d.notes.some(n => [].concat(k.text).some(t => n.t.toLowerCase().includes(t.toLowerCase()))));
      case 'view': return d.view === k.eq;
    }
    return false;
  }
  const check = (d, checks) => { const fails = checks.filter(k => !check1(d, k)); return { ok: !fails.length, fails }; };

  return { doc, op, check, text, allText, words, find, wordAt, order, propsAt, para, RUNP };
})();
if (typeof module !== 'undefined') module.exports = WDM;
