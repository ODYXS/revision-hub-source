
/* ================= CAUSAL DIAGRAM ENGINE ================= */
const SIGN = v => v > 0 ? '+' : '−';
function lc(label) { return /^[A-Z]{2,}|^CO₂/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1); }
function ekey(e) { return e[0] + '>' + e[1]; }

function findCycles(nodes, edges) {
  const ids = nodes.map(n => n[0]); const idx = Object.fromEntries(ids.map((id, i) => [id, i]));
  const out = {}; edges.forEach(e => (out[e[0]] = out[e[0]] || []).push(e));
  const cycles = [];
  ids.forEach((start, si) => {
    const path = [];
    const visited = new Set([start]);
    (function dfs(u) {
      for (const e of out[u] || []) {
        const v = e[1];
        if (idx[v] < si) continue;
        if (v === start) { cycles.push([...path, e]); continue; }
        if (visited.has(v) || path.length > 10) continue;
        visited.add(v); path.push(e); dfs(v); path.pop(); visited.delete(v);
      }
    })(start);
  });
  return cycles.sort((a, b) => a.length - b.length);
}
function loopType(cyc) { const neg = cyc.filter(e => e[2] < 0).length; return { neg, type: neg % 2 ? 'B' : 'R' }; }
function cycleKey(cyc) { return cyc.map(e => e[0]).sort().join('|'); }

function propagate(nodes, edges, start) {
  const out = {}; edges.forEach(e => (out[e[0]] = out[e[0]] || []).push(e));
  const res = {}; const back = new Set();
  const visited = new Set([start]);
  (function dfs(u, sign, depth) {
    if (depth > 12) return;
    for (const e of out[u] || []) {
      const v = e[1], sg = sign * e[2];
      if (v === start) { back.add(sg); continue; }
      if (visited.has(v)) continue;
      const r = res[v] = res[v] || { signs: new Set(), depth: 99 };
      r.signs.add(sg); r.depth = Math.min(r.depth, depth + 1);
      visited.add(v); dfs(v, sg, depth + 1); visited.delete(v);
    }
  })(start, 1, 0);
  return { res, back };
}

let cldUid = 0;
const r1 = v => Math.round(v * 10) / 10;
function roundPoly(pts, rad = 14) {
  let d = `M${r1(pts[0][0])},${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(cx - px, cy - py) || 1, l2 = Math.hypot(nx - cx, ny - cy) || 1, rr = Math.min(rad, l1 / 2, l2 / 2);
    d += ` L${r1(cx - (cx - px) / l1 * rr)},${r1(cy - (cy - py) / l1 * rr)} Q${cx},${cy} ${r1(cx + (nx - cx) / l2 * rr)},${r1(cy + (ny - cy) / l2 * rr)}`;
  }
  const L = pts[pts.length - 1];
  return d + ` L${r1(L[0])},${r1(L[1])}`;
}
function labOnLast(pts) {
  const p = pts[pts.length - 2], q = pts[pts.length - 1], t = .7;
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
  return [p[0] + (q[0] - p[0]) * t + nx * 12, p[1] + (q[1] - p[1]) * t + ny * 12];
}
function renderCLD(d, opt = {}) {
  const uid = 'c' + (++cldUid);
  const W = d.w, H = d.h, NW = d.nw || 160, NH = d.nh || 48;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': d.title || 'Causal diagram', class: 'cld', style: (opt.fit || d.fit) ? null : `min-width:${Math.round(W * .82)}px` });
  const state = { cycle: null, shock: null, edge: null, node: null, focus: null };
  const mk = (id, color, user) => s('marker', { id: `${uid}-${id}`, viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: user ? '9' : '6', markerHeight: user ? '9' : '6', markerUnits: user ? 'userSpaceOnUse' : null, orient: 'auto-start-reverse' },
    s('path', { d: 'M0,0.5 L10,5 L0,9.5 L2.5,5 z', style: `fill:var(--${color})` }));
  const defs = s('defs', null, mk('def', 'cld-edge'), mk('acc', 'accent'), mk('R', 'rein'), mk('B', 'bal'), mk('lR', 'rein', 1), mk('lB', 'bal', 1));
  const edgeLayer = s('g'), loopLayer = s('g'), nodeLayer = s('g'), shockLayer = s('g', { class: 'shock' });
  svg.append(defs, edgeLayer, loopLayer, nodeLayer, shockLayer);
  const byId = () => Object.fromEntries(d.nodes.map(n => [n[0], n]));
  function bp(n, tx, ty, pad = 4) {
    const cx = n[3], cy = n[4], dx = tx - cx, dy = ty - cy;
    if (!dx && !dy) return [cx, cy];
    const hw = NW / 2 + pad, hh = NH / 2 + pad;
    const k = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    return [cx + dx * k, cy + dy * k];
  }
  function geom(e, N) {
    const a = N[e[0]], b = N[e[1]], o = e[3] || {};
    if (o.path) return { d: roundPoly(o.path), lab: o.labAt || labOnLast(o.path) };
    if (o.via && o.via.length) {
      const ep = (n, vx, vy) => { const inX = Math.abs(vx - n[3]) < NW / 2, inY = Math.abs(vy - n[4]) < NH / 2;
        if (inY && !inX) return [n[3] + Math.sign(vx - n[3]) * (NW / 2 + 4), vy]; if (inX && !inY) return [vx, n[4] + Math.sign(vy - n[4]) * (NH / 2 + 4)]; return bp(n, vx, vy); };
      const pts = [ep(a, ...o.via[0]), ...o.via, ep(b, ...o.via[o.via.length - 1])];
      return { d: roundPoly(pts), lab: o.labAt || labOnLast(pts) };
    }
    const bend = o.bend || 0;
    const mx = (a[3] + b[3]) / 2, my = (a[4] + b[4]) / 2, dx = b[3] - a[3], dy = b[4] - a[4], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const c = [mx + nx * bend * 2, my + ny * bend * 2];
    const p1 = bend ? bp(a, ...c) : bp(a, b[3], b[4]), p2 = bend ? bp(b, ...c) : bp(b, a[3], a[4]);
    const t = .58;
    const lx = (1 - t) ** 2 * p1[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0], ly = (1 - t) ** 2 * p1[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1];
    const side = bend >= 0 ? 1 : -1;
    const fx = bend ? lx : (1 - t) * p1[0] + t * p2[0], fy = bend ? ly : (1 - t) * p1[1] + t * p2[1];
    return { d: bend ? `M${r1(p1[0])},${r1(p1[1])} Q${r1(c[0])},${r1(c[1])} ${r1(p2[0])},${r1(p2[1])}` : `M${r1(p1[0])},${r1(p1[1])} L${r1(p2[0])},${r1(p2[1])}`, lab: [fx + nx * 13 * side, fy + ny * 13 * side] };
  }
  function wrap(label) {
    const max = Math.max(8, Math.floor((NW - 18) / 6.9)); const words = label.split(' '); const out = []; let cur = '';
    words.forEach(w => { if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) out.push(cur); return out;
  }
  const focusOn = () => state.cycle || state.focus;
  function draw() { svg.classList.toggle('dim', !!focusOn()); drawEdges(); drawLoops(); drawNodes(); drawShock(); }
  function drawEdges() {
    const N = byId(); edgeLayer.replaceChildren();
    const cyc = state.cycle, onE = cyc ? new Set(cyc.map(ekey)) : null, fe = state.focus && state.focus.e;
    const ct = cyc ? loopType(cyc).type : null;
    d.edges.forEach(e => {
      if (!N[e[0]] || !N[e[1]]) return;
      const g = geom(e, N), k = ekey(e);
      const on = onE ? onE.has(k) : fe ? fe.has(k) : false, sel = state.edge === k;
      const kind = onE ? ct : 'F';
      const m = on ? (onE ? ct : 'acc') : sel ? 'acc' : 'def';
      const sg = e[2] > 0 ? 'plus' : 'minus';
      const grp = s('g', { class: 'cld-edge ' + sg + (on ? ' on ' + kind : '') + (sel ? ' sel' : ''), tabindex: opt.onEdge ? '0' : null, role: opt.onEdge ? 'button' : null, 'aria-label': `${N[e[0]][1]} to ${N[e[1]][1]}, sign ${SIGN(e[2])}` },
        s('path', { class: 'vis', d: g.d, 'marker-end': `url(#${uid}-${m})` }),
        s('path', { class: 'hit', d: g.d }),
        s('circle', { class: 'sbg', cx: r1(g.lab[0]), cy: r1(g.lab[1]), r: 9.5 }),
        s('text', { class: 'sgn', x: r1(g.lab[0]), y: r1(g.lab[1]) + .5, text: SIGN(e[2]) }));
      if (opt.onEdge) { grp.addEventListener('click', ev => { ev.stopPropagation(); opt.onEdge(e); }); grp.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); opt.onEdge(e); } }); }
      edgeLayer.append(grp);
    });
  }
  function drawLoops() {
    loopLayer.replaceChildren();
    if (!opt.loops) return;
    const cur = state.cycle ? cycleKey(state.cycle) : null;
    opt.loops.forEach((L, idx) => {
      const [x, y] = L.pos, R = 13, a0 = -1.15, a1 = 3.6;
      const p0 = [x + R * Math.cos(a0), y + R * Math.sin(a0)], p1 = [x + R * Math.cos(a1), y + R * Math.sin(a1)];
      const g = s('g', { class: `loopbadge ${L.type}` + (cur === L.key ? ' on' : ''), tabindex: '0', role: 'button', 'aria-label': `Loop ${L.name}: ${L.type === 'R' ? 'reinforcing' : 'balancing'}` },
        s('circle', { class: 'lbg', cx: x, cy: y, r: 19 }),
        s('path', { class: 'larc', d: `M${r1(p0[0])},${r1(p0[1])} A${R},${R} 0 1 1 ${r1(p1[0])},${r1(p1[1])}`, 'marker-end': `url(#${uid}-l${L.type})` }),
        s('text', { x, y: y + .5, text: L.name }));
      const go = () => opt.onLoop && opt.onLoop(idx);
      g.addEventListener('click', ev => { ev.stopPropagation(); go(); });
      g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
      loopLayer.append(g);
    });
  }
  function drawNodes() {
    nodeLayer.replaceChildren();
    const cyc = state.cycle, onN = cyc ? new Set(cyc.map(e => e[0])) : state.focus ? state.focus.n : null;
    d.nodes.forEach(n => {
      const ls = wrap(n[1]); const fs = ls.length > 3 ? 11.2 : 12.6, lh = fs + 2.4;
      const g = s('g', { class: `cld-node ${n[2]}` + (onN && onN.has(n[0]) ? ' on' : '') + (state.node === n[0] ? ' sel' : ''), tabindex: '0', role: 'button', 'aria-label': n[1], 'data-id': n[0] },
        s('rect', { x: n[3] - NW / 2, y: n[4] - NH / 2, width: NW, height: NH, rx: 10 }),
        s('rect', { class: 'strip', x: n[3] - NW / 2 + 1, y: n[4] - NH / 2 + 8, width: 4, height: NH - 16, rx: 2 }),
        s('text', { x: n[3] + 2, y: n[4] - (ls.length - 1) * lh / 2, style: `font-size:${fs}px` }, ls.map((l, i) => s('tspan', { x: n[3] + 2, dy: i ? lh : 0, text: l }))));
      if (opt.onNode) g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); opt.onNode(n[0]); } });
      if (opt.drag) attachDrag(g, n); else if (opt.onNode) g.addEventListener('click', () => opt.onNode(n[0]));
      nodeLayer.append(g);
    });
  }
  function drawShock() {
    shockLayer.replaceChildren();
    if (!state.shock) return;
    const N = byId();
    const badge = (n, cls, txt, delay) => { const x = n[3] + NW / 2 - 4, y = n[4] - NH / 2 + 2; shockLayer.append(s('g', { class: cls, style: `animation-delay:${delay}ms;transform-origin:${x}px ${y}px` }, s('circle', { cx: x, cy: y, r: 11 }), s('text', { x, y, text: txt }))); };
    if (N[state.shock.start]) badge(N[state.shock.start], 'src', '↑', 0);
    Object.entries(state.shock.res).forEach(([id, r]) => { if (!N[id]) return; const up = r.signs.has(1), dn = r.signs.has(-1); badge(N[id], up && dn ? 'amb' : up ? 'up' : 'down', up && dn ? '↕' : up ? '↑' : '↓', r.depth * 140); });
  }
  function svgPoint(ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  function attachDrag(g, n) {
    let start = null, moved = 0;
    g.classList.add('drag');
    g.addEventListener('pointerdown', ev => { ev.preventDefault(); try { g.setPointerCapture(ev.pointerId); } catch (e) {} start = svgPoint(ev); moved = 0; start.ox = n[3]; start.oy = n[4]; });
    g.addEventListener('pointermove', ev => { if (!start) return; const p = svgPoint(ev); moved = Math.max(moved, Math.hypot(p.x - start.x, p.y - start.y));
      n[3] = Math.round(Math.min(W - NW / 2 - 4, Math.max(NW / 2 + 4, start.ox + p.x - start.x))); n[4] = Math.round(Math.min(H - NH / 2 - 4, Math.max(NH / 2 + 4, start.oy + p.y - start.y)));
      g.setAttribute('transform', `translate(${n[3] - start.ox},${n[4] - start.oy})`); drawEdges(); drawShock(); });
    const end = () => { if (!start) return; start = null; drawNodes(); if (moved < 5) opt.onNode && opt.onNode(n[0]); else opt.onMove && opt.onMove(); };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  }
  draw();
  return {
    el: svg,
    redraw: draw,
    setCycle(c) { state.cycle = c; state.shock = null; state.focus = null; state.node = null; draw(); },
    setShock(id) { state.cycle = null; state.edge = null; state.focus = null; state.shock = id ? { start: id, ...propagate(d.nodes, d.edges, id) } : null; state.node = id; draw(); return state.shock; },
    setEdge(k) { state.edge = k; state.cycle = null; state.focus = null; state.shock = null; state.node = null; draw(); },
    setFocus(ns, es) {
      state.cycle = null; state.shock = null; state.edge = null; state.node = null;
      if (!ns) { state.focus = null; draw(); return; }
      const n = new Set(ns), e = new Set(es || d.edges.filter(x => n.has(x[0]) && n.has(x[1])).map(ekey));
      state.focus = { n, e }; draw();
    },
    clear() { state.cycle = null; state.shock = null; state.edge = null; state.node = null; state.focus = null; draw(); }
  };
}

function edgeSentence(d, e) {
  const N = Object.fromEntries(d.nodes.map(n => [n[0], n]));
  return `All else being equal, the higher the ${lc(N[e[0]][1])}, the ${e[2] > 0 ? 'higher' : 'lower'} the ${lc(N[e[1]][1])}.`;
}
function loopText(d, cyc) {
  const N = Object.fromEntries(d.nodes.map(n => [n[0], n]));
  return cyc.map(e => `${N[e[0]][1]} →(${SIGN(e[2])})`).join(' ') + ' back to ' + N[cyc[0][0]][1];
}
function shockText(d, id, sh) {
  const N = Object.fromEntries(d.nodes.map(n => [n[0], n]));
  const up = [], dn = [], amb = [];
  Object.entries(sh.res).sort((a, b) => a[1].depth - b[1].depth).forEach(([k, r]) => { const u = r.signs.has(1), m = r.signs.has(-1); (u && m ? amb : u ? up : dn).push(N[k][1]); });
  const f = document.createDocumentFragment();
  f.append(h('b', { text: `If ${lc(N[id][1])} increases (all else being equal):` }));
  if (!up.length && !dn.length && !amb.length) f.append(h('div', { text: 'It influences no other variable in this diagram.' }));
  if (up.length) f.append(h('div', null, h('span', { class: 'sign', style: 'color:var(--rein)', text: '↑ ' }), up.join(', ')));
  if (dn.length) f.append(h('div', null, h('span', { class: 'sign', style: 'color:var(--bal)', text: '↓ ' }), dn.join(', ')));
  if (amb.length) f.append(h('div', null, h('span', { class: 'sign', text: '↕ ' }), amb.join(', '), h('span', { class: 'muted', text: ' — pushed in opposite directions by different paths: the net effect depends on the strength of each path.' })));
  if (sh.back.size) f.append(h('div', { style: 'margin-top:6px' }, sh.back.has(1) && sh.back.has(-1) ? 'The change comes back to it through both reinforcing and balancing loops.' : sh.back.has(1) ? 'The change comes back and pushes it further up: a reinforcing loop.' : 'The change comes back and pushes it down again: a balancing loop.'));
  return f;
}

/* ================= GENERATED QUESTIONS ================= */
const ALL_EDGES = DIAGRAMS.flatMap(d => d.edges.map(e => ({ d, e })));
const COURSE_CYCLES = DIAGRAMS.flatMap(d => findCycles(d.nodes, d.edges).map(c => ({ d, c })));
function miniLoopDiagram(names, signs) {
  if (window.innerWidth < 600) {
    const n = names.length; let nodes;
    if (n === 2) nodes = [['v0', names[0], 'neu', 200, 50], ['v1', names[1], 'neu', 200, 230]];
    else { const cy = n === 3 ? 165 : 190, ry = n === 3 ? 115 : 140; nodes = names.map((nm, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return ['v' + i, nm, 'neu', Math.round(200 + 125 * Math.cos(a)), Math.round(cy + ry * Math.sin(a))]; }); }
    const edges = names.map((_, i) => ['v' + i, 'v' + ((i + 1) % n), signs[i], { bend: n === 2 ? 34 : 16 }]);
    return { title: 'Loop', w: 400, h: n === 2 ? 280 : n === 3 ? 330 : 380, nw: 132, nh: 54, nodes, edges, fit: true };
  }
  const n = names.length, R = n === 2 ? 120 : 150, cx = 320, cy = n === 2 ? 110 : 175;
  const nodes = names.map((nm, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return ['v' + i, nm, 'neu', Math.round(cx + R * Math.cos(a) * 1.35), Math.round(cy + R * Math.sin(a))]; });
  if (n === 2) { nodes[0][3] = 160; nodes[0][4] = 110; nodes[1][3] = 480; nodes[1][4] = 110; }
  const edges = names.map((_, i) => ['v' + i, 'v' + ((i + 1) % n), signs[i], n === 2 ? { bend: 34 } : { bend: 18 }]);
  return { title: 'Loop', w: 640, h: n === 2 ? 220 : 350, nw: 150, nh: 46, nodes, edges };
}
const CLD_GEN = {
  signs(n) {
    return shuffle(ALL_EDGES).slice(0, n).map(({ d, e }) => {
      const N = Object.fromEntries(d.nodes.map(x => [x[0], x]));
      const A = N[e[0]][1], B = N[e[1]][1], dec = Math.random() < .3;
      const sameDir = e[2] > 0;
      const upB = dec ? !sameDir : sameDir;
      const a = `${B} ${upB ? 'increases' : 'decreases'}`;
      return { t: 'cld', src: TOPICS.cld, prompt: `${d.title} — all else being equal, if «${A}» ${dec ? 'decreases' : 'increases'}, what happens to «${B}»?`,
        a, opts: [`${B} increases`, `${B} decreases`], ex: `The link has a "${SIGN(e[2])}" sign: ${sameDir ? 'same' : 'opposite'} direction. ${d.notes && d.notes[ekey(e)] ? d.notes[ekey(e)] : ''}` };
    });
  },
  loops(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      let names, signs, note = '';
      if (Math.random() < .45 && COURSE_CYCLES.length) {
        const { d, c } = pick(COURSE_CYCLES); const N = Object.fromEntries(d.nodes.map(x => [x[0], x]));
        names = c.map(e => N[e[0]][1]); signs = c.map(e => e[2]); note = (d.loopNotes || {})[cycleKey(c)] || '';
      } else {
        const len = 2 + Math.floor(Math.random() * 4); names = shuffle(VAR_POOL).slice(0, len); signs = names.map(() => Math.random() < .45 ? -1 : 1);
      }
      const neg = signs.filter(x => x < 0).length, R = neg % 2 === 0;
      const txt = names.map((nm, k) => `${nm} →(${SIGN(signs[k])})`).join(' ') + ' back to ' + names[0];
      out.push({ t: 'cld', src: TOPICS.cld, prompt: `What type of feedback loop is this?\n${txt}`, a: R ? 'Reinforcing (positive) loop' : 'Balancing (negative) loop',
        opts: ['Reinforcing (positive) loop', 'Balancing (negative) loop'],
        ex: `${neg} "−" sign${neg === 1 ? '' : 's'}: ${neg === 0 ? 'only "+" signs' : neg % 2 ? 'odd number' : 'even number'} → ${R ? 'reinforcing' : 'balancing'}. ${note}`,
        visual: () => { const dg = miniLoopDiagram(names, signs); const r = renderCLD(dg); return h('div', { class: 'canvas' }, r.el); } });
    }
    return out;
  },
  chains(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const len = 3 + Math.floor(Math.random() * 3); const names = shuffle(VAR_POOL).slice(0, len); const signs = names.slice(1).map(() => Math.random() < .45 ? -1 : 1);
      const prod = signs.reduce((a, b) => a * b, 1), dec = Math.random() < .3, last = names[len - 1];
      const up = dec ? prod < 0 : prod > 0;
      const txt = names.slice(0, -1).map((nm, k) => `${nm} →(${SIGN(signs[k])})`).join(' ') + ' ' + last;
      const neg = signs.filter(x => x < 0).length;
      out.push({ t: 'cld', src: TOPICS.cld, prompt: `Follow the chain (all else being equal):\n${txt}\nIf «${names[0]}» ${dec ? 'decreases' : 'increases'}, what happens to «${last}»?`,
        a: `${last} ${up ? 'increases' : 'decreases'}`, opts: [`${last} increases`, `${last} decreases`],
        ex: `Multiply the signs: ${neg} "−" → the chain as a whole is "${prod > 0 ? '+' : '−'}" (${prod > 0 ? 'same' : 'opposite'} direction).` });
    }
    return out;
  }
};
function CLD_DRILLS() {
  return [
    { id: 'cld-sign', t: 'cld', title: 'Read the arrow', desc: 'Links from the course diagrams: same direction (+) or opposite (−)?', gen: CLD_GEN.signs },
    { id: 'cld-loop', t: 'cld', title: 'Reinforcing or balancing?', desc: 'Count the "−" signs in the loop: even → reinforcing, odd → balancing.', gen: CLD_GEN.loops },
    { id: 'cld-chain', t: 'cld', title: 'Follow the chain', desc: 'Multiply the signs along a chain of causes.', gen: CLD_GEN.chains },
    { id: 'cld-unint', t: 'cld', title: 'Desired effect or unintended consequence?', desc: 'An unintended consequence is an undesirable, even counterproductive effect of a measure.', opts: ['Desired effect', 'Unintended consequence'], items: [
      ['Air conditioning → lower indoor temperatures', 'Desired effect', 'The balancing loop that AC is used for.'],
      ['Air conditioning → more CO₂ emissions → more global warming → more heatwaves', 'Unintended consequence', 'The course example of an effet pervers.'],
      ['Subsidising air conditioners → more electricity use and CO₂ emissions', 'Unintended consequence', 'Why the course flags this measure\'s major drawback.'],
      ['Energy vouchers → lower energy poverty among low-income households', 'Desired effect', ''],
      ['Building insulation and solar shading → cooler homes without extra emissions', 'Desired effect', 'A lower-emission alternative to AC.'],
      ['Agroforestry on cocoa farms → more resilient cocoa production', 'Desired effect', 'One of Lindt\'s measures.'],
      ['Banning older cars from city centres → low-income drivers who can\'t afford a new car lose access to the city', 'Unintended consequence', 'Illustrates why the course called such measures "not that simple".'],
      ['Decarbonising electricity → AC use adds fewer CO₂ emissions', 'Desired effect', 'It weakens the unintended loop.']] }
  ];
}

/* ================= CAUSAL DIAGRAMS VIEW ================= */
let loopsSub = 'learn', exploreId = 'heat';
VIEWS.loops = function () {
  const wrap = h('section', null);
  const subs = [['learn', 'Learn the rules'], ['explore', 'Explore the course diagrams'], ['build', 'Build your own'], ['train', 'Loop trainer']];
  function draw() {
    keyHandler = null;
    const body = { learn: learnPane, explore: explorePane, build: buildPane, train: trainPane }[loopsSub]();
    wrap.replaceChildren(
      h('div', { class: 'stack' }, h('h2', { text: 'Causal diagrams' }),
        h('p', { class: 'muted', text: 'The key systems-thinking tool of the course: variables, signed arrows, feedback loops and unintended consequences.' })),
      h('div', { class: 'subtabs' }, subs.map(([k, l]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(loopsSub === k), onclick: () => { loopsSub = k; draw(); } }, l))),
      body);
  }
  draw();
  return wrap;
};

function mini(parts) { return h('div', { class: 'mini' }, parts.map(p => typeof p === 'string' ? h('span', { class: 'a' + (p.includes('−') ? ' m' : ''), text: p }) : h('span', { class: 'v ' + (p[1] || ''), text: p[0] }))); }
function learnPane() {
  const curve = (pts, color) => s('svg', { viewBox: '0 0 120 60', width: '120', height: '60', role: 'img', 'aria-label': 'trend' }, s('line', { x1: 6, y1: 54, x2: 116, y2: 54, style: 'stroke:var(--line);stroke-width:1.5' }), s('line', { x1: 6, y1: 4, x2: 6, y2: 54, style: 'stroke:var(--line);stroke-width:1.5' }), s('path', { d: pts, style: `fill:none;stroke:var(--${color});stroke-width:2.5` }));
  return h('div', { class: 'stack' },
    h('div', { class: 'rule' },
      h('div', { class: 'rulecard' }, h('span', { class: 'tag', text: '1 · Arrows and signs' }), h('h3', { text: 'Read every link "all else being equal"' }),
        mini([['Attention level in class'], '→ +', ['Grades achieved']]), h('p', { class: 'muted', text: '"+" : same direction. The more attentive, the higher the grades; the less attentive, the lower.' }),
        mini([['Exam difficulty'], '→ −', ['Grades achieved']]), h('p', { class: 'muted', text: '"−" : opposite direction. The harder the exam, the lower the grades.' }),
        h('p', null, h('b', { text: 'The sign is about direction, never about good or bad.' }))),
      h('div', { class: 'rulecard' }, h('span', { class: 'tag', text: '2 · Feedback loops' }), h('h3', { text: 'Count the "−" signs' }),
        h('div', { class: 'row' }, h('span', { class: 'pill R', text: 'R · reinforcing' }), h('span', { class: 'muted', text: 'none or an even number of "−": amplifies the change' })),
        mini([['Global average temperature', 'env'], '→ +', ['Soil drying', 'env'], '→ + back']),
        h('div', { class: 'row' }, h('span', { class: 'pill B', text: 'B · balancing' }), h('span', { class: 'muted', text: 'odd number of "−": attenuates the change' })),
        mini([['Electricity consumption', 'eco'], '→ +', ['Electricity price', 'eco'], '→ − back'])),
      h('div', { class: 'rulecard' }, h('span', { class: 'tag', text: '3 · Unintended consequence' }), h('h3', { text: 'When the fix feeds the problem' }),
        mini([['Air-conditioning use', 'soc'], '→ −', ['Indoor temperatures', 'soc']]), h('p', { class: 'muted', text: 'Desired effect: a balancing loop that cools the room.' }),
        mini([['Air-conditioning use', 'soc'], '→ +', ['CO₂ emissions', 'env'], '→ + … →', ['Global average temperature', 'env']]), h('p', { class: 'muted', text: 'Unintended consequence (effet pervers): a reinforcing loop that feeds global warming.' }))),
    h('div', { class: 'side' },
      h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Method · drawing a causal diagram in the exam' }),
        h('ol', { style: 'margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px' },
          h('li', { text: 'Start from the key indicator of the phenomenon (e.g. heatwave frequency and severity).' }),
          h('li', { text: 'List its causes and consequences across the three pillars: environmental, social, economic.' }),
          h('li', { text: 'Name each variable as a quantity that can rise or fall: "Level of soil drying", "Electricity price", "Energy poverty rate".' }),
          h('li', { text: 'Draw an arrow for each direct cause → effect and sign it "+" or "−", all else being equal.' }),
          h('li', { text: 'Detail a link with intermediate variables, or expand it with other causes, when that helps.' }),
          h('li', { text: 'Look for loops, classify them with the sign rule, and check measures for unintended consequences.' })),
        h('p', { class: 'muted', text: 'Steps 1–6 summarise how the course builds its diagrams. In class the signs are treated as fixed whatever the values (no bell-shaped relationships); some links only hold beyond a threshold, like harvesting beyond the forest\'s MSY.' })),
      h('div', { class: 'sheet stack' }, h('span', { class: 'label', text: 'Why it matters · the Meadows method (1972)' }),
        h('p', null, h('b', { text: 'Causal loop diagram → parameterisation → simulation.' }), ' Parameterising means setting the form of each relationship (linear, non-linear, thresholds), its strength, and its causal delay (the time a cause takes to produce its effect).'),
        h('p', { text: 'Population depends on two loops: births (+, reinforcing) and deaths (−, balancing). Which one dominates decides the trajectory:' }),
        h('div', { class: 'row', style: 'gap:18px' },
          h('div', { class: 'stack', style: 'gap:2px' }, curve('M6,52 C50,50 80,40 116,6', 'rein'), h('span', { class: 'label', text: '(+) ≫ (−) growth' })),
          h('div', { class: 'stack', style: 'gap:2px' }, curve('M6,30 C40,28 80,32 116,30', 'accent'), h('span', { class: 'label', text: '(+) ≈ (−) stable' })),
          h('div', { class: 'stack', style: 'gap:2px' }, curve('M6,8 C40,30 80,46 116,52', 'bal'), h('span', { class: 'label', text: '(−) ≫ (+) decline' }))))),
    h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { loopsSub = 'explore'; render(); } }, 'Explore the course diagrams'),
      h('button', { class: 'btn', type: 'button', onclick: () => { loopsSub = 'train'; render(); } }, 'Train on loops')));
}

function loopsOf(d) {
  const order = d.loopOrder || [], N = Object.fromEntries(d.nodes.map(n => [n[0], n]));
  const rank = c => { const i = order.indexOf(cycleKey(c)); return i < 0 ? 99 : i; };
  const cyc = findCycles(d.nodes, d.edges).sort((a, b) => rank(a) - rank(b) || loopType(b).type.localeCompare(loopType(a).type));
  const cnt = { R: 0, B: 0 };
  return cyc.map(c => {
    const lt = loopType(c), key = cycleKey(c); cnt[lt.type]++;
    const ns = c.map(e => N[e[0]]).filter(Boolean);
    const pos = (d.loopPos || {})[key] || [ns.reduce((a, n) => a + n[3], 0) / ns.length, ns.reduce((a, n) => a + n[4], 0) / ns.length];
    return { c, key, type: lt.type, neg: lt.neg, name: lt.type + cnt[lt.type], pos, note: (d.loopNotes || {})[key] };
  });
}
function diagramPanel(d, editable, onChange) {
  const panel = { onReset: null };
  const hint = editable ? 'Click an arrow to read it or a variable to push it up. Drag variables to move them.' : 'Click an arrow to read it, a variable to push it up, or a loop badge (R / B) to highlight its loop.';
  const readout = h('div', { class: 'readout' }, h('span', { class: 'muted', text: hint }));
  const loopsEl = h('div', { class: 'looplist' });
  let r = null, activeLoop = null;
  const fixed = editable ? null : loopsOf(d);
  const loopsNow = () => fixed || loopsOf(d);
  const setRead = node => readout.replaceChildren(node);
  const reset = () => { activeLoop = null; paintLoops(); panel.onReset && panel.onReset(); };
  const onNode = id => { reset(); const sh = r.setShock(id); setRead(shockText(d, id, sh)); };
  const onEdge = e => { reset(); r.setEdge(ekey(e)); const note = d.notes && d.notes[ekey(e)];
    setRead(h('div', { class: 'stack', style: 'gap:6px' }, h('b', { text: edgeSentence(d, e) }), note ? h('div', { text: note }) : null)); };
  function toggleLoop(k) {
    const L = loopsNow(); panel.onReset && panel.onReset();
    activeLoop = activeLoop === k ? null : k; paintLoops(); r.setCycle(activeLoop == null ? null : L[k].c);
    if (activeLoop == null) return setRead(h('span', { class: 'muted', text: hint }));
    const x = L[k];
    setRead(h('div', { class: 'stack', style: 'gap:6px' },
      h('div', { class: 'row', style: 'gap:8px' }, h('span', { class: 'pill ' + x.type, text: `${x.name} · ${x.type === 'R' ? 'reinforcing' : 'balancing'}` }),
        h('b', { text: `${x.neg} "−" sign${x.neg === 1 ? '' : 's'} → ${x.neg === 0 ? 'only "+"' : x.neg % 2 ? 'odd' : 'even'}` })),
      x.note ? h('div', { text: x.note }) : null,
      h('div', { class: 'muted', text: loopText(d, x.c) })));
  }
  r = renderCLD(d, { drag: editable, onNode, onEdge, onLoop: k => { toggleLoop(k); readout.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, loops: fixed, onMove: () => { onChange && onChange(); } });
  const canvas = h('div', { class: 'canvas' }, r.el);
  const fitBtn = h('button', { class: 'btn small', type: 'button', onclick: () => { const on = canvas.classList.toggle('fit'); fitBtn.textContent = on ? 'Zoom in' : 'Fit to screen'; } }, 'Fit to screen');
  const tools = h('div', { class: 'canvas-tools' }, h('span', { class: 'grow', text: 'Swipe sideways inside the diagram to see all of it.' }), fitBtn);
  const NN = Object.fromEntries(d.nodes.map(n => [n[0], n]));
  const toRead = () => readout.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const linkEdges = d.edges.filter(e => NN[e[0]] && NN[e[1]]);
  const lists = h('details', { class: 'sheet lists', open: window.innerWidth <= 820 ? true : null },
    h('summary', null, h('b', { text: `Every arrow explained (${linkEdges.length})` }), h('span', { class: 'muted', text: ' · and the variables as a list' })),
    h('span', { class: 'label', text: 'Tap a variable to push it up' }),
    h('div', { class: 'filters' }, d.nodes.map(n => h('button', { class: 'chip', type: 'button', onclick: () => { onNode(n[0]); toRead(); } }, n[1]))),
    h('span', { class: 'label', text: 'Arrows' }),
    h('div', { class: 'looplist' }, linkEdges.map(e => { const note = d.notes && d.notes[ekey(e)];
      return h('button', { class: 'loopbtn linkbtn', type: 'button', onclick: () => { onEdge(e); toRead(); } },
        h('span', { class: 'sgnchip ' + (e[2] > 0 ? 'plus' : 'minus'), text: SIGN(e[2]) }),
        h('span', { class: 'stack', style: 'gap:3px' }, h('span', { class: 'path' }, h('b', { text: NN[e[0]][1] }), ' → ', h('b', { text: NN[e[1]][1] })), note ? h('span', { class: 'lnote', text: note }) : null)); })));
  function paintLoops() {
    const L = loopsNow();
    loopsEl.replaceChildren(...(L.length ? L.map((x, k) => h('button', { class: 'loopbtn', type: 'button', 'aria-pressed': String(activeLoop === k), onclick: () => toggleLoop(k) },
      h('span', { class: 'pill ' + x.type, text: x.name }),
      h('span', { class: 'stack', style: 'gap:4px' }, h('b', { text: x.type === 'R' ? 'Reinforcing loop (positive)' : 'Balancing loop (negative)' }),
        x.note ? h('span', { class: 'lnote', text: x.note }) : null, h('span', { class: 'path muted', text: loopText(d, x.c) }))))
      : [h('p', { class: 'muted', text: 'No feedback loop in this diagram: it is a chain of causes and effects.' })]));
  }
  paintLoops();
  return Object.assign(panel, { canvas: h('div', { class: 'stack', style: 'gap:8px' }, tools, canvas), canvasEl: canvas, readout, loopsEl, lists, r, hint,
    refresh() { r.clear(); activeLoop = null; paintLoops(); } });
}

let tourStep = {};
function explorePane() {
  const d = DIAGRAMS.find(x => x.id === exploreId);
  const p = diagramPanel(d, false);
  const tour = d.tour || [];
  const stepBox = h('div', { class: 'tour-body' });
  const stepNav = h('div', { class: 'tour-steps' });
  const N = Object.fromEntries(d.nodes.map(n => [n[0], n]));
  function centre(ids) {
    const c = p.canvasEl, svg = p.r.el; if (c.scrollWidth <= c.clientWidth + 2 || !ids.length) return;
    const xs = ids.map(id => N[id][3]); const mid = (Math.min(...xs) + Math.max(...xs)) / 2, k = svg.clientWidth / d.w;
    c.scrollTo({ left: Math.max(0, mid * k - c.clientWidth / 2), behavior: 'smooth' });
  }
  function show(k, user) {
    tourStep[d.id] = k;
    stepNav.replaceChildren(...tour.map((t, j) => h('button', { class: 'tstep' + (j === k ? ' on' : ''), type: 'button', 'aria-pressed': String(j === k), onclick: () => { show(j, true); } }, h('span', { class: 'tn', text: String(j + 1) }), h('span', { text: t.t }))));
    if (k == null) {
      p.r.setFocus(null);
      stepBox.replaceChildren(h('p', { class: 'muted', text: `Follow the ${tour.length} steps to see how the diagram is built, one part at a time. The rest of the diagram fades out while you read.` }),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => show(0, true) }, 'Start the guided tour')));
      return;
    }
    const t = tour[k];
    p.refresh(); p.r.setFocus(t.n, t.e);
    p.readout.replaceChildren(h('span', { class: 'muted', text: p.hint }));
    stepBox.replaceChildren(h('h4', { text: `${k + 1}. ${t.t}` }), h('p', { text: t.x }),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', type: 'button', disabled: k === 0, onclick: () => show(k - 1, true) }, '← Previous'),
        k < tour.length - 1 ? h('button', { class: 'btn small primary', type: 'button', onclick: () => show(k + 1, true) }, 'Next step →') : h('button', { class: 'btn small primary', type: 'button', onclick: () => show(null) }, 'Show the whole diagram'),
        h('span', { class: 'muted', style: 'font-size:.85rem', text: `Step ${k + 1} of ${tour.length}` })));
    centre(t.n);
    if (user && window.innerWidth <= 820) { const top = document.querySelector('.top'), y = p.canvasEl.getBoundingClientRect().top + window.scrollY - ((top && top.offsetHeight) || 0) - 8; window.scrollTo({ top: y, behavior: 'smooth' }); }
  }
  p.onReset = () => { if (tourStep[d.id] != null) { tourStep[d.id] = null; stepNav.querySelectorAll('.tstep').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); stepBox.replaceChildren(h('p', { class: 'muted', text: 'Tour paused. Pick a step to continue.' })); } };
  const view = h('div', { class: 'stack xp' },
    h('div', { class: 'filters' }, DIAGRAMS.map(x => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(x.id === exploreId), onclick: () => { exploreId = x.id; render(); } }, x.title))),
    h('div', { class: 'dg-head' },
      h('div', { class: 'stack', style: 'gap:8px' }, h('h3', { text: d.title }), h('p', { class: 'dg-intro', text: d.intro })),
      d.takeaway ? h('div', { class: 'takeaway' }, h('span', { class: 'label', text: 'Key takeaway' }), h('p', { text: d.takeaway })) : null),
    tour.length ? h('div', { class: 'tour sheet' }, h('div', { class: 'row' }, h('span', { class: 'label grow', text: 'Guided tour · read the diagram step by step' })), stepNav, stepBox) : null,
    h('div', { class: 'legend' }, h('span', null, h('i', { class: 'env' }), 'Environmental'), h('span', null, h('i', { class: 'soc' }), 'Social'), h('span', null, h('i', { class: 'eco' }), 'Economic'),
      h('span', null, h('b', { class: 'lg-sign plus', text: '+' }), 'same direction'), h('span', null, h('b', { class: 'lg-sign minus', text: '−' }), 'opposite direction'),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { p.refresh(); show(null); p.readout.replaceChildren(h('span', { class: 'muted', text: 'Cleared. ' + p.hint })); } }, 'Clear highlights')),
    p.canvas,
    h('div', { class: 'side' },
      h('div', { class: 'stack' }, h('span', { class: 'label', text: 'Reading' }), p.readout),
      h('div', { class: 'stack' }, h('span', { class: 'label', text: 'Feedback loops in this diagram' }), p.loopsEl)), p.lists);
  show(tourStep[d.id] != null ? tourStep[d.id] : null);
  return view;
}

function buildPane() {
  const base = S.builder ? JSON.parse(JSON.stringify(S.builder)) : JSON.parse(JSON.stringify(BUILDER_SEED));
  const d = { title: 'Your causal diagram', w: 900, h: 520, nw: 160, nh: 48, nodes: base.nodes, edges: base.edges, notes: {}, loopNotes: {} };
  const persist = () => { S.builder = { nodes: d.nodes, edges: d.edges }; save(); };
  let p;
  const holder = h('div', { class: 'stack' });
  function rebuild() {
    p = diagramPanel(d, true, persist);
    const N = Object.fromEntries(d.nodes.map(n => [n[0], n]));
    const nameIn = h('input', { type: 'text', id: 'bName', placeholder: 'e.g. Urban greening', maxlength: '60' });
    const typeSel = h('select', { id: 'bType', 'aria-label': 'Variable type' }, [['env', 'Environmental'], ['soc', 'Social'], ['eco', 'Economic'], ['neu', 'Other']].map(([v, l]) => h('option', { value: v, text: l })));
    const opts = () => d.nodes.map(n => h('option', { value: n[0], text: n[1] }));
    const fromSel = h('select', { id: 'bFrom', 'aria-label': 'Cause' }, opts()), toSel = h('select', { id: 'bTo', 'aria-label': 'Effect' }, opts());
    if (d.nodes[1]) toSel.value = d.nodes[1][0];
    const signSel = h('select', { id: 'bSign', 'aria-label': 'Sign' }, h('option', { value: '1', text: '+ same direction' }), h('option', { value: '-1', text: '− opposite direction' }));
    const msg = h('span', { class: 'toast' });
    function addNode() {
      const name = nameIn.value.trim(); if (!name) { msg.textContent = 'Type a variable name first.'; return; }
      const slots = []; for (let y = 60; y <= 460; y += 100) for (let x = 110; x <= 790; x += 170) slots.push([x, y]);
      const free = slots.find(([x, y]) => d.nodes.every(n => Math.abs(n[3] - x) > 150 || Math.abs(n[4] - y) > 60)) || [450, 260];
      d.nodes.push(['n' + Date.now().toString(36), name, typeSel.value, free[0], free[1]]); persist(); rebuild();
    }
    function addEdge() {
      const a = fromSel.value, b = toSel.value; if (!a || !b) return;
      if (a === b) { msg.textContent = 'A link needs two different variables.'; return; }
      if (d.edges.some(e => e[0] === a && e[1] === b)) { msg.textContent = 'That link already exists — flip its sign below instead.'; return; }
      const rev = d.edges.find(e => e[0] === b && e[1] === a);
      const o = rev ? { bend: 26 } : undefined; if (rev) rev[3] = { bend: 26 };
      d.edges.push(o ? [a, b, Number(signSel.value), o] : [a, b, Number(signSel.value)]); persist(); rebuild();
    }
    let confirmBox = null;
    const clearBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
      if (confirmBox) return;
      confirmBox = h('span', { class: 'confirm' }, 'Delete every variable and link?',
        h('button', { class: 'btn small', type: 'button', onclick: () => { d.nodes.length = 0; d.edges.length = 0; persist(); rebuild(); } }, 'Delete all'),
        h('button', { class: 'btn small ghost', type: 'button', onclick: () => { confirmBox.remove(); confirmBox = null; } }, 'Cancel'));
      clearBtn.after(confirmBox);
    } }, 'Clear all');
    holder.replaceChildren(
      h('p', { class: 'muted', text: 'Draft your own diagram for any challenge from the course. Drag variables to arrange them; loops are detected and classified automatically. Your diagram is saved in this browser.' }),
      p.canvas,
      h('div', { class: 'side' },
        h('div', { class: 'stack' }, h('span', { class: 'label', text: 'Reading' }), p.readout),
        h('div', { class: 'stack' }, h('span', { class: 'label', text: 'Feedback loops' }), p.loopsEl)),
      p.lists,
      h('div', { class: 'sheet stack' },
        h('div', { class: 'builder-form' },
          h('div', { class: 'stack', style: 'gap:8px' }, h('span', { class: 'label', text: 'Add a variable' }),
            h('div', { class: 'field' }, h('label', { for: 'bName', text: 'Name (a quantity that can rise or fall)' }), nameIn),
            h('div', { class: 'row' }, typeSel, h('button', { class: 'btn primary small', type: 'button', onclick: addNode }, 'Add variable'))),
          h('div', { class: 'stack', style: 'gap:8px' }, h('span', { class: 'label', text: 'Add a link' }),
            h('div', { class: 'field' }, h('label', { for: 'bFrom', text: 'Cause' }), fromSel),
            h('div', { class: 'field' }, h('label', { for: 'bTo', text: 'Effect' }), toSel),
            h('div', { class: 'row' }, signSel, h('button', { class: 'btn primary small', type: 'button', onclick: addEdge }, 'Add link')))),
        msg),
      h('div', { class: 'sheet stack' },
        h('div', { class: 'row' }, h('span', { class: 'label grow', text: `Links (${d.edges.length}) and variables (${d.nodes.length})` }),
          h('button', { class: 'btn ghost small', type: 'button', onclick: () => { const sd = JSON.parse(JSON.stringify(BUILDER_SEED)); d.nodes.splice(0, d.nodes.length, ...sd.nodes); d.edges.splice(0, d.edges.length, ...sd.edges); persist(); rebuild(); } }, 'Load the example'), clearBtn),
        d.edges.length ? h('div', null, d.edges.map((e, k) => h('div', { class: 'linkrow' },
          h('span', { class: 'grow' }, `${N[e[0]] ? N[e[0]][1] : '?'} `, h('span', { class: 'sign', style: e[2] < 0 ? 'color:var(--soc)' : '', text: `→(${SIGN(e[2])})` }), ` ${N[e[1]] ? N[e[1]][1] : '?'}`),
          h('button', { class: 'btn small', type: 'button', onclick: () => { e[2] = -e[2]; persist(); rebuild(); } }, 'Flip sign'),
          h('button', { class: 'btn small ghost', type: 'button', 'aria-label': 'Delete link', onclick: () => { d.edges.splice(k, 1); const rev = d.edges.find(x => x[0] === e[1] && x[1] === e[0]); if (rev) rev.length = 3; persist(); rebuild(); } }, 'Delete')))) : h('p', { class: 'muted', text: 'No links yet.' }),
        d.nodes.length ? h('div', { class: 'filters' }, d.nodes.map(n => h('button', { class: 'chip', type: 'button', title: 'Delete this variable and its links', onclick: () => {
          d.nodes.splice(d.nodes.indexOf(n), 1); for (let k = d.edges.length - 1; k >= 0; k--) if (d.edges[k][0] === n[0] || d.edges[k][1] === n[0]) d.edges.splice(k, 1); persist(); rebuild(); } }, '× ' + n[1]))) : null));
  }
  rebuild();
  return holder;
}

function trainPane() {
  const box = h('div', { class: 'stack' });
  let cur = null, answered = false;
  function nextQ() {
    cur = CLD_GEN.loops(1)[0]; answered = false; paint(null);
  }
  function paint(choice) {
    const fb = choice == null ? null : h('div', { class: 'feedback ' + (choice === cur.a ? 'ok' : 'no') }, h('b', { text: choice === cur.a ? 'Correct. ' : 'Not quite. ' }), cur.ex);
    box.replaceChildren(
      h('div', { class: 'row' }, h('span', { class: 'label grow', text: 'Loop trainer · endless' }), h('span', { class: 'label', text: `Streak ${S.loopStreak} · best ${S.loopBest}` })),
      cur.visual(), h('div', { class: 'prompt' }, lines(cur.prompt.split('\n')[1])),
      h('div', { class: 'row' }, cur.opts.map((o, k) => h('button', { class: 'opt' + (choice != null ? (o === cur.a ? ' right' : o === choice ? ' wrong' : '') : ''), style: 'width:auto;flex:1 1 220px', type: 'button', disabled: choice != null, onclick: () => answer(o) }, h('span', { class: 'k', text: String(k + 1) }), o))),
      fb, choice != null ? h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: nextQ }, 'Next loop')) : null,
      h('p', { class: 'muted', text: 'Some loops come from the course diagrams, others are random practice loops: what matters is the sign rule.' }));
  }
  function answer(o) {
    if (answered) return; answered = true;
    if (o === cur.a) { S.loopStreak++; S.loopBest = Math.max(S.loopBest, S.loopStreak); } else S.loopStreak = 0;
    save(); paint(o);
  }
  onKeys(e => { if (!answered && (e.key === '1' || e.key === '2')) answer(cur.opts[Number(e.key) - 1]); else if (answered && e.key === 'Enter') nextQ(); });
  nextQ();
  return h('div', { class: 'stack' }, h('div', { class: 'sheet' }, box),
    h('div', { class: 'row' }, h('span', { class: 'muted', text: 'More practice:' }), h('button', { class: 'btn small', type: 'button', onclick: () => go('drills') }, 'Causal-diagram drills')));
}
