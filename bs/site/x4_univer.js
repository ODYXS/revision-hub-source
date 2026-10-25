/* ================= Excel tasks in Univer, a real spreadsheet =================
   The tasks open in Univer (bundled by the build into vendor/univer.js, loaded the first time a task shows). Its workbook
   is read through Univer's API when the student validates: cell values and formulas from the active sheet
   (getRange(row, column).getValue() / getFormula()), the rest (formats, merges, frozen panes, filters, conditional formats)
   from the workbook's snapshot. The result becomes an XLM workbook, so every task keeps its checks (XLM.check).
   Univer knows English function names only: a French formula (=SOMME(C2:C7), ;) is rewritten in English after each edit. */
const XLU = (() => {
  let loading = null;
  function load() {
    if (window.BSUniver) return Promise.resolve();
    return loading || (loading = new Promise((ok, ko) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/univer.css'; document.head.append(css);
      const s = document.createElement('script'); s.src = 'vendor/univer.js'; s.onload = ok; s.onerror = () => { loading = null; ko(new Error('univer')); }; document.head.append(s);
    }));
  }
  const lang = () => document.documentElement.lang === 'fr' ? 'fr' : 'en';
  // what the student typed, in Univer's English: =SOMME(C2:C7) → =SUM(C2:C7), =SI(A1>1;"a";"b") → =IF(A1>1,"a","b"), 12,5 → 12.5
  function english(text) {
    if (typeof text !== 'string') return null;
    const t = text.trim();
    if (t[0] === '=') { try { return '=' + XLM.text(XLM.parse(t.slice(1), lang()), 'en'); } catch (e) { return null; } }
    if (lang() === 'fr' && /^-?\d+,\d+$/.test(t)) return Number(t.replace(',', '.'));
    return null;
  }
  const HALIGN = { 1: 'left', 2: 'center', 3: 'right' };
  const hex = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('') : String(c || '').toLowerCase(); };
  function numFormat(pattern) {
    if (!pattern || pattern === 'General') return {};
    const dec = ((/\.(0+)/.exec(pattern.split(';')[0]) || [])[1] || '').length;
    if (/%/.test(pattern)) return { nf: 'Percentage', dec };
    if (/[€$£]|\[\$/.test(pattern)) return { nf: 'Currency', dec };
    if (/[dmy]{2}/i.test(pattern)) return { nf: 'Date' };
    return { nf: 'Number', dec };
  }
  function fmtOf(style) {
    if (!style) return null;
    const f = {};
    if (style.bl) f.b = true; if (style.it) f.i = true; if (style.ul && style.ul.s) f.u = true;
    if (style.bg && style.bg.rgb) f.fill = hex(style.bg.rgb); if (style.cl && style.cl.rgb) f.color = hex(style.cl.rgb);
    if (HALIGN[style.ht]) f.align = HALIGN[style.ht]; if (style.tb === 3) f.wrap = true; if (style.fs) f.size = style.fs;
    if (style.n && style.n.pattern) Object.assign(f, numFormat(style.n.pattern));
    return Object.keys(f).length ? f : null;
  }
  const A1 = (r, c) => XLM.refName(r, c);
  // the student's workbook, as an XLM workbook the checks can read
  function toXLM(api) {
    const fwb = api.getActiveWorkbook(), data = fwb.save(), computed = new Map();
    const res = Object.fromEntries((data.resources || []).map(x => { try { return [x.name, JSON.parse(x.data || '{}')]; } catch (e) { return [x.name, {}]; } }));
    const specs = data.sheetOrder.map(id => {
      const s = data.sheets[id], ws = fwb.getSheetBySheetId(id), cells = {}, fmt = {};
      for (const [r, row] of Object.entries(s.cellData || {})) for (const [c, cell] of Object.entries(row || {})) {
        const ref = A1(+r, +c), rg = ws.getRange(+r, +c), f = rg.getFormula(), v = rg.getValue();   // through Univer's API
        if (f) { cells[ref] = f; if (v != null) computed.set(s.name + '!' + ref, v); }
        else if (v != null && v !== '') cells[ref] = v;
        const st = typeof cell.s === 'string' ? data.styles[cell.s] : cell.s, x = fmtOf(st); if (x) fmt[ref] = x;
      }
      const spec = { name: s.name, cells, rows: s.rowCount, cols: Math.min(s.columnCount, 26), merges: (s.mergeData || []).map(m => XLM.rangeName({ r1: m.startRow, c1: m.startColumn, r2: m.endRow, c2: m.endColumn })) };
      if (s.freeze && (s.freeze.ySplit || s.freeze.xSplit)) spec.freeze = { r: s.freeze.ySplit || 0, c: s.freeze.xSplit || 0 };
      return [spec, fmt, s, id];
    });
    const wb = XLM.book({ sheets: specs.map(([spec]) => spec) });
    specs.forEach(([, fmt, s, id], i) => {
      const sh = wb.sheets[i]; sh.fmt = fmt; sh.grid = s.showGridlines !== 0;
      const flt = (res.SHEET_FILTER_PLUGIN || {})[id];
      if (flt && flt.ref) { sh.filter = { range: XLM.rangeName({ r1: flt.ref.startRow, c1: flt.ref.startColumn, r2: flt.ref.endRow, c2: flt.ref.endColumn }), show: {} };
        for (const col of flt.filterColumns || []) { const vals = col.filters && col.filters.filters; if (vals) sh.filter.show[flt.ref.startColumn + col.colId] = vals.map(String); } }
      for (const rule of (res.SHEET_CONDITIONAL_FORMATTING_PLUGIN || {})[id] || []) {
        const rg = (rule.ranges || [])[0]; if (!rg) continue; const range = XLM.rangeName({ r1: rg.startRow, c1: rg.startColumn, r2: rg.endRow, c2: rg.endColumn }), x = rule.rule || {};
        const op = { greaterThan: 'gt', lessThan: 'lt', between: 'between', equal: 'eq' }[x.operator];
        if (x.type === 'dataBar') sh.cf.push({ range, kind: 'bars' });
        else if (x.subType === 'duplicateValues') sh.cf.push({ range, kind: 'dup' });
        else if (x.subType === 'rank' && !x.isBottom) sh.cf.push({ range, kind: 'top', v: x.value });
        else if (x.subType === 'text') sh.cf.push({ range, kind: 'text', v: x.value });
        else if (op) sh.cf.push({ range, kind: op, v: Array.isArray(x.value) ? x.value[0] : x.value, v2: Array.isArray(x.value) ? x.value[1] : undefined });
      }
    });
    // tables (Data › Table): one entry per table, with its range
    for (const [i, [, , , id]] of specs.entries()) { const t = (res.SHEET_TABLE_PLUGIN || {})[id]; const list = t ? (Array.isArray(t) ? t : t.tables || Object.values(t)) : [];
      for (const x of list) { const rg = x && (x.range || x.tableRange || (x.options && x.options.range)); if (rg && rg.startRow != null) wb.sheets[i].tables.push({ range: XLM.rangeName({ r1: rg.startRow, c1: rg.startColumn, r2: rg.endRow, c2: rg.endColumn }) }); } }
    computed.forEach((v, k) => wb._c.set(k, v));   // Univer's own results win: it knows more functions than XLM
    return wb;
  }
  function mount(host, start, opts = {}) {
    const box = document.createElement('div'); box.className = 'xlu'; box.setAttribute('data-noi18n', ''); host.append(box);
    const wait = document.createElement('p'); wait.className = 'xlu-wait'; wait.textContent = lang() === 'fr' ? 'Ouverture d\'Excel…' : 'Opening Excel…'; box.append(wait);
    let u = null, dead = false;
    const handle = {
      root: box, ready: null,
      model: () => u ? toXLM(u.api) : XLM.book(start),
      cell(ref) { const { r, c } = XLM.parseRef(ref); const rg = u.api.getActiveWorkbook().getActiveSheet().getRange(r, c); return { value: rg.getValue(), formula: rg.getFormula() }; },
      api: () => u && u.api,
      async commit() { try { if (u) await u.api.getActiveWorkbook().endEditingAsync(true); } catch (e) {} },   // a cell still being typed counts
      reset() { if (!u) return; const old = u; u = null; old.dispose(); box.replaceChildren(); open(); },
      destroy() { dead = true; if (u) u.dispose(); box.remove(); },
    };
    const open = () => { const el = document.createElement('div'); el.className = 'xlu-app'; box.append(el); u = window.BSUniver.mount(el, { start, lang: lang(), dark: document.documentElement.dataset.mood === 'night', onEdit: english }); };
    handle.ready = load().then(() => { if (dead) return; wait.remove(); open(); }).catch(() => { wait.textContent = lang() === 'fr' ? 'Excel n\'a pas pu s\'ouvrir. Vérifie ta connexion et recharge la page.' : 'Excel could not open. Check your connection and reload the page.'; });
    return handle;
  }
  return { mount, load, english, toXLM };
})();
