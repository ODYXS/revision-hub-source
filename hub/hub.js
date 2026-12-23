// Revision Hub room: a WebGL corridor of courses (the middle card faces you, its neighbours melt into the
// screen corners), the course dock, Night/Day through RH.theme, and two views laid over the melted room:
// Review & Contact (#reviews) and Pricing (#pricing).
// Without WebGL the same room shows flat glass cards side by side.
(() => {
  const $ = id => document.getElementById(id);
  const COURSES = [
    // An href starting with # opens a view of the hub (Business Software: Word or Excel) instead of a page.
    { id: 'pol', course: 'Political Science', color: '#3d5cff', href: 'polsci.html' },
    { id: 'fa', course: 'Financial Accounting', color: '#0f9d6b', href: 'accounting.html' },
    { id: 'bs', course: 'Business Software', color: '#c23a7c', href: '#software' },
    { id: 'macro', course: 'Macroeconomics', color: '#d99a1e', href: 'macro.html' },
    { id: 'spa', course: 'Spanish', color: '#e0552b', href: 'spanish.html' },
    // The six subjects of Nexus, the partner site (asked on 21 December 2026: a card each). ext: it opens there, in a new tab; no progress of
    // ours, so an arrow takes the ring's place, and a pill over the name says whose it is.
    ...[['mgmt', 'Management', '#2f8fd0'], ['sgc', 'Societal & Global Challenges', '#2aa39a'], ['comm', 'Composition & Communication', '#e3b008'],
      ['mkt', 'Marketing Diagnosis', '#d6455d'], ['math', 'Mathematics', '#7a5ae0'], ['fre', 'French, Intermediate', '#5b7a99']]
      .map(([s, course, color]) => ({ id: 'nx-' + s, course, color, href: '{{NEXUS_URL}}?s=' + s, ext: true, tag: 'Partner · Nexus', cta: 'Open on Nexus' })),
  ];
  // how far a course is, in percent: the ticks of its Learn sections, kept by the course page in its own saved object (a course with no ticks yet reads 0, so every card shows its ring)
  const PROG_KEY = { pol: ['pol-lab-v1'], macro: ['macro-lab-v1'], fa: ['it4u-ledger-lab-v1'], spa: ['spa-lab-v1'], bs: ['bs-word-v1', 'bs-excel-v1'] };   // Business Software is two pages (Word, Excel): its card shows their average
  const progOf = id => {
    if (COURSES.find(k => k.id === id).ext) return null;
    const one = key => { try { const o = JSON.parse(localStorage.getItem(key) || 'null'); return o ? Math.max(0, Math.min(100, Math.round(o.pct || 0))) : 0; } catch (e) { return 0; } };
    const keys = PROG_KEY[id] || []; return keys.length ? Math.round(keys.reduce((s, k) => s + one(k), 0) / keys.length) : 0;
  };
  // the cards are painted, out of reach of the page translation: they ask for the visitor's language (i18n/i18n.js)
  const shown = s => window.uiT ? window.uiT(s) : s;
  const MOODS = {
    night: { room: '#0a0d1a', ink: '#f1f3fb', muted: '#a3abc6', day: 0 },
    day:   { room: '#e6e9f1', ink: '#10152a', muted: '#4f5873', day: 1 },
  };
  const LAST = 'rh-hub-v1';
  const N = COURSES.length, PAD = 48, BTN_H = 48;
  const root = document.documentElement, stage = $('stage'), more = $('more'), pricing = $('pricing'), about = $('about'), services = $('services'), account = $('account'), software = $('software'), legal = $('legal'), patches = $('patches'), cv = $('gl'), enterBtn = $('enterBtn'), live = $('live'), flatRow = $('flat');
  const reduce = RH.reduced;
  // fluted glass behind the cards on both sides of the room, rings round the card on phones (asked on 13 November 2026):
  // its reeds' width in px (half that on phones) and how strongly each bends the light behind it
  // LOOK 1 (16 December 2026): crisper reeds after fluted-glass references: stronger lens, light with a sharp edge cut into fins by every reed,
  // wider rainbow fringes, a thin bright line at each seam. LOOK 0 is the look before it, kept whole: open /?flute=classic for it, or set LOOK = 0 here.
  const LOOK = /[?&]flute=classic\b/.test(location.search) ? 0 : 1;
  const FLUTE = { w: 40, k: LOOK ? 1.0 : 0.6 };
  root.dataset.view = 'hub';
  // Pricing is closed to visitors while the user and partners work on it (asked on 2 November 2026): it has no link in the
  // bar for now (About holds the slot) and #pricing shows the room. An address with
  // ?pricing opens it for the rest of the visit in that tab (rh-preview-v1). PRICING_OPEN = true opens it to everyone.
  const PRICING_OPEN = false;
  const pricingOn = PRICING_OPEN || (() => { try {
    if (new URLSearchParams(location.search).has('pricing')) sessionStorage.setItem('rh-preview-v1', 'pricing');
    return sessionStorage.getItem('rh-preview-v1') === 'pricing'; } catch (e) { return false; } })();
  if (!pricingOn) {
    if (location.hash === '#pricing') history.replaceState(history.state, '', location.pathname + location.search);
  }

  const remembered = () => { try { return (JSON.parse(localStorage.getItem(LAST)) || {}).last; } catch (e) { return null; } };
  const remember = id => { if (RH.cookies.canRemember()) try { localStorage.setItem(LAST, JSON.stringify({ last: id })); } catch (e) {} };   // optional storage: only after the cookie choice allows it
  const lastOpen = COURSES.findIndex(k => k.href && k.id === remembered());
  const START = lastOpen >= 0 ? lastOpen : COURSES.findIndex(k => k.id === 'fa');
  let offset = START, target = START, active = -1, G = null, vel = 0, spd = 0, dis = 0, melt = null, fade = null;
  let mixT = RH.theme.mood() === 'day' ? 1 : 0;

  // ---------- colour helpers ----------
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t));
  const css = (c, al = 1) => `rgba(${c[0]},${c[1]},${c[2]},${al})`;
  const hexA = (h, al) => css(rgb(h), al);
  const unit = h => rgb(h).map(v => v / 255);
  const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // ---------- geometry ----------
  // Top to bottom: theme dock, title, the course in the middle, carousel dock, Review & Contact.
  // A short screen (a phone turned sideways) gets a smaller card, a smaller title, and the dock and
  // Review & Contact side by side on one row under the card.
  // A phone held upright shows one wide, compact card at a time (its name only, as on bigger screens): the others wait
  // just past the screen edges and slide in with a swipe. Review & Contact sits low on the screen, as wide as Enter course.
  function geom() {
    const W = innerWidth, H = innerHeight, narrow = W < 700, short = H < 540 && W > H, phone = narrow && !short;
    const top = 14 + 44, T = short ? Math.max(40, Math.min(H * 0.12, 56)) : phone ? Math.min(Math.max(H * 0.12, 70), 112) : Math.min(Math.max(H * 0.15, 76), 160);
    let Wb = phone ? Math.min(W - 2 * Math.max(20, Math.min(W * 0.06, 28)), 380) : narrow ? Math.min(W * 0.64, 290) : Math.max(300, Math.min(W * 0.25, 400));
    const gap = phone ? (W - Wb) / 2 + 32 : narrow ? 10 : Math.max(22, W * 0.02);   // a phone's neighbours start 32 px off the screen
    const below = short ? 14 + 50 + 12 : phone ? 24 + 50 + 12 + 46 + 16 : 24 + 50 + 40 + 48 + 16, under = short ? 14 : 24;
    const Hb = short ? Math.max(150, H - top - T - below - 4)
      : phone ? Math.max(190, Math.min(Wb * 0.76, H - top - T - below - 8))
      : Math.max(220, Math.min(Wb * (narrow ? 1.34 : 1.12), H - top - T - below - 8, H * 0.56));
    if (short) Wb = Math.min(Wb, Hb * 1.15);
    const group = T + 4 + Hb + under + 50 + (phone ? 12 + 46 : 0), shift = short ? 0 : Math.max(0, (H - top - (phone ? 16 : 104) - group) * 0.4);
    const cy = top + shift + T + 4 + Hb / 2;
    const x0 = Wb / 2 + gap, sMax = Math.max(cy, H - cy) * 1.12 / (Hb / 2);
    const titleFs = Math.round(Math.min(Math.max(Math.min(W * (narrow ? 0.135 : 0.085), T * 0.66), short ? 30 : 34), 104));
    const dockY = cy + Hb / 2 + under + 25;
    return { W, H, Wb, Hb, cy, gap, x0, sMax, short, phone, R: Math.min(28, Wb * 0.1), pitch: Wb + gap, bp: Math.round(Math.max(16, Math.min(Wb * 0.0625, 24))),
             titleY: top + shift + T * 0.48, titleFs, dockY, downY: dockY + 25 + 12 };
  }
  // DOM positions only: runs at once, before fonts and WebGL are ready
  function place() {
    G = geom();
    stage.classList.toggle('short', G.short); stage.classList.toggle('phone', G.phone);
    const st = stage.style;
    st.setProperty('--title-y', G.titleY + 'px'); st.setProperty('--title-fs', G.titleFs + 'px');
    // the title is set in wide Archivo Black: scale it down until it fits 88% of the screen and stays modest (about 0.62 of its old size at most)
    const tt = stage.querySelector('.title');
    if (tt) {
      let fs = Math.round(G.titleFs * 0.66); st.setProperty('--title-fs', fs + 'px');
      const room = G.W * 0.88;
      if (tt.scrollWidth > room) { fs = Math.max(18, Math.floor(fs * room / tt.scrollWidth)); st.setProperty('--title-fs', fs + 'px'); }
    }
    { const room = G.H - (G.phone ? 20 : 16) - 48 - (G.dockY + 24); stage.classList.toggle('no-rev', G.short || room < 36); st.setProperty('--rev-gap', (room - 28) / 2 + 'px'); }   // the rating pill stands half way between the carousel dock and Review & Contact
    st.setProperty('--dock-y', G.dockY + 'px'); st.setProperty('--down-y', G.downY + 'px'); st.setProperty('--cy', G.cy + 'px'); st.setProperty('--bp', G.bp + 'px');
    root.style.setProperty('--btn-w', (G.Wb - 2 * G.bp) + 'px');
    { const dn = $('down'), dh = dn && dn.offsetHeight; if (dh) root.style.setProperty('--down-h', dh + 'px'); }   // the carousel dock takes Review & Contact's height too   // the Enter course button: the phones' top bar and Review & Contact take its width
    st.setProperty('--wb', G.Wb + 'px'); st.setProperty('--hb', G.Hb + 'px'); st.setProperty('--gap', G.gap + 'px'); st.setProperty('--r', G.R + 'px');
    Object.assign($('hit').style, { left: (G.W - G.Wb) / 2 + 'px', top: (G.cy - G.Hb / 2) + 'px', width: G.Wb + 'px', height: G.Hb + 'px' });
  }

  // ---------- card artwork: glass tint, the subject name and its button, painted into one atlas per theme ----------
  const wrapText = (c, text, max) => {
    const out = []; let line = '';
    for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  // the course look's type (13 December 2026): the names of the courses in Archivo Black, expanded, in capitals; the text in Familjen Grotesk
  const titleFont = (c, fs) => { if ('letterSpacing' in c) c.letterSpacing = (0.01 * fs) + 'px'; if ('fontStretch' in c) c.fontStretch = 'semi-expanded'; c.font = `900 ${fs}px "Archivo"`; };
  const plainFont = c => { if ('letterSpacing' in c) c.letterSpacing = '0px'; if ('fontStretch' in c) c.fontStretch = 'normal'; };
  const shownT = s => shown(s).toUpperCase();
  const titleRoom = (h, bp) => h - bp - BTN_H - 16 - bp;   // height left above the button: the card's padding on top, 16 px of air over the button
  function titleSize(c, w, h, bp) {
    const inner = w * 0.84, room = titleRoom(h, bp);
    let fs = Math.round(Math.min(w * 0.15, 56));
    for (; fs > 18; fs--) {
      titleFont(c, fs);
      if (COURSES.every(k => { const ls = wrapText(c, shownT(k.course), inner); return ls.every(l => c.measureText(l).width <= inner) && ls.length * fs * 1.08 <= room * 0.82; })) break;
    }
    plainFont(c); return fs;
  }
  // the same glass pill the HTML button draws, so a card looks identical whether it is in the middle or on a wall
  function drawPill(c, x, y, w, h, label, md, open, ring) {
    const r = h / 2, day = md.day;
    rr(c, x, y, w, h, r);
    c.fillStyle = `rgba(255,255,255,${day ? (open ? 0.55 : 0.32) : (open ? 0.12 : 0.06)})`; c.fill();
    const sheen = c.createLinearGradient(0, y, 0, y + h);
    sheen.addColorStop(0, `rgba(255,255,255,${day ? 0.6 : 0.16})`); sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
    rr(c, x, y, w, h, r); c.fillStyle = sheen; c.fill();
    if (open) {
      const g = c.createLinearGradient(x, y, x + w, y + h);
      ['#ffb3e1', '#9fe8ff', '#c4ffb0', '#ffe9a3', '#cdb4ff'].forEach((s, i) => g.addColorStop(i / 4, s));
      c.strokeStyle = g;
    } else c.strokeStyle = `rgba(255,255,255,${day ? 0.7 : 0.22})`;
    c.lineWidth = 1.2; rr(c, x + 0.6, y + 0.6, w - 1.2, h - 1.2, r - 0.6); c.stroke();
    if ('letterSpacing' in c) c.letterSpacing = '-0.16px';
    c.font = '600 16px "Familjen Grotesk"'; c.fillStyle = open ? md.ink : md.muted;
    const tw = c.measureText(label).width;   // a long label ("Not available at the moment") shrinks to fit a narrow card
    const room = w - 28 - (ring ? 2 * h : 0);   // a progress ring sits at the right end: the centred label leaves room for it
    if (tw > room) c.font = `600 ${Math.floor(16 * room / tw)}px "Familjen Grotesk"`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, y + h / 2 + 1);
    plainFont(c);
    if (ring && ring.arrow) {   // a course on another site: an arrow out, in a disc where the ring would be
      const R = h / 2 - 4, cx = x + w - h / 2, cy = y + h / 2, a = 4.6;
      c.fillStyle = day ? hexA(md.ink, 0.1) : 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fill();
      c.strokeStyle = md.ink; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(cx - a, cy + a); c.lineTo(cx + a, cy - a); c.moveTo(cx - a * 0.7, cy - a); c.lineTo(cx + a, cy - a); c.lineTo(cx + a, cy + a * 0.7); c.stroke();
      c.lineCap = 'butt'; c.lineJoin = 'miter';
    } else if (ring) {   // the course's progress: a ring in the pill's right end, concentric with it and 4 px in; the percentage in its middle
      const lw = 4, R = h / 2 - 4 - lw / 2, cx = x + w - h / 2, cy = y + h / 2, a0 = -Math.PI / 2;
      c.lineWidth = lw; c.lineCap = 'round';
      c.strokeStyle = day ? hexA(md.ink, 0.14) : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.stroke();
      if (ring.pc > 0) { c.strokeStyle = css(day ? mix(ring.color, md.ink, 0.45) : mix(ring.color, '#ffffff', 0.72)); c.beginPath(); c.arc(cx, cy, R, a0, a0 + 2 * Math.PI * ring.pc / 100); c.stroke(); }
      c.lineCap = 'butt';
      c.font = '600 12px "Familjen Grotesk"';
      const txt = c.measureText(ring.pc + '%').width > 2 * R - lw - 4 ? String(ring.pc) : ring.pc + '%';   // 100% does not fit at 12 px: the sign goes
      c.fillStyle = md.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, cx, cy + 1);
      plainFont(c);
    }
  }
  function drawCard(c, k, w, h, fs, md, bp) {
    const day = md.day, ext = PAD * 0.8;
    // the tint runs past the card edges; the shader cuts the rounded shape itself, at screen resolution
    c.fillStyle = css(mix(md.room, k.color, day ? 0.14 : 0.2), day ? 0.8 : 0.86); c.fillRect(-ext, -ext, w + 2 * ext, h + 2 * ext);
    let g = c.createRadialGradient(w * 0.12, -h * 0.05, 0, w * 0.12, -h * 0.05, w * 1.1);
    g.addColorStop(0, hexA(k.color, 0.6)); g.addColorStop(1, hexA(k.color, 0)); c.fillStyle = g; c.fillRect(-ext, -ext, w + 2 * ext, h + 2 * ext);
    g = c.createRadialGradient(w * 1.05, h * 1.05, 0, w * 1.05, h * 1.05, w * 0.95);
    g.addColorStop(0, hexA(k.color, 0.75)); g.addColorStop(1, hexA(k.color, 0)); c.fillStyle = g; c.fillRect(-ext, -ext, w + 2 * ext, h + 2 * ext);
    g = c.createLinearGradient(0, 0, w * 0.35, h);
    g.addColorStop(0, `rgba(255,255,255,${day ? 0.7 : 0.16})`); g.addColorStop(0.46, `rgba(255,255,255,${day ? 0.26 : 0.03})`); g.addColorStop(1, `rgba(255,255,255,${day ? 0.45 : 0.09})`);
    c.fillStyle = g; c.fillRect(-ext, -ext, w + 2 * ext, h + 2 * ext);
    // subject name, centred in the space above the button
    titleFont(c, fs);
    const lines = wrapText(c, shownT(k.course), w * 0.84), lh = fs * 1.08;
    let y = bp + (titleRoom(h, bp) - lines.length * lh) / 2;
    if (k.tag && h < 320) y = bp + 20 + (h - 2 * bp - BTN_H - 20 - lines.length * lh) / 2;   // a short card on a phone: the name is centred between the header and the button
    c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = md.ink;
    const top = y; for (const l of lines) { c.fillText(l, w / 2, y); y += lh; }
    plainFont(c);
    if (k.tag) {   // the partner site: a quiet header along the card's top, its rules reaching the button's two edges
      c.font = '600 14px "Familjen Grotesk"'; const t = shown(k.tag), tw = c.measureText(t).width, ty = bp + 10, gap = 12, x1 = (w - tw) / 2 - gap;
      c.fillStyle = hexA(md.ink, 0.8); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, ty + 1);
      c.strokeStyle = hexA(md.ink, 0.22); c.lineWidth = 1; c.beginPath(); c.moveTo(bp + 4, ty + 0.5); c.lineTo(x1, ty + 0.5); c.moveTo(w - x1, ty + 0.5); c.lineTo(w - bp - 4, ty + 0.5); c.stroke(); plainFont(c);
    }
    const pc = k.href ? progOf(k.id) : null;   // a course with ticks shows its progress as a ring in the button
    drawPill(c, bp, h - bp - BTN_H, w - 2 * bp, BTN_H, shown(k.cta || (k.href ? 'Enter course' : k.soon)), md, !!k.href, k.ext ? { arrow: true } : pc != null ? { pc, color: k.color } : null);
    c.textAlign = 'left';
  }

  // ---------- WebGL ----------
  const FS_BODY = `
uniform vec2 uRes; uniform float uDpr, uTs, uCy, uWb, uHb, uR, uX0, uSMax, uPitch, uN, uOff, uTime, uVel, uPad, uDay, uMix, uDis, uPop;
uniform vec2 uCell, uAtlas, uPopC; uniform sampler2D uTexN, uTexD; uniform vec3 uRoom, uGlow, uFl; uniform float uRing, uLook, uCols;
float baseLod;
float slotX(vec2 s, out float i){ float x = s.x + uOff; float k = floor((x + uPitch*0.5)/uPitch); i = mod(k, uN); return x - k*uPitch; }
float boxSd(float lx, float ly){ vec2 q = abs(vec2(lx, ly)) - vec2(uWb, uHb)*0.5 + uR; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uR; }
float cardSd(vec2 s){ float i; float lx = slotX(s, i); return boxSd(lx, s.y); }
vec4 tint(vec2 uv, float lod){
  if (uMix < 0.002) return TEX(uTexN, uv, lod);
  if (uMix > 0.998) return TEX(uTexD, uv, lod);
  return mix(TEX(uTexN, uv, lod), TEX(uTexD, uv, lod), uMix);
}
vec4 strip(vec2 s, float bias, float aa){
  float i; float lx = slotX(s, i);
  vec2 cell = vec2(mod(i, uCols), floor(i/uCols + 0.001))*uCell;   // the atlas is a grid, uCols cards a row
  vec2 c = clamp(vec2(uPad + lx + uWb*0.5, uPad + s.y + uHb*0.5), vec2(1.0), uCell - 1.0) + cell;
  float cov = clamp(0.5 - boxSd(lx, s.y)/aa, 0.0, 1.0);
  return tint(c/uAtlas, baseLod + bias)*cov;
}
// how far q is out into the reeds, in px, and how far they reach: straight reeds from uFl.x off the middle on both sides,
// or (uRing, phones held upright, with no room beside the card) rings that follow the middle card's outline from uFl.x off it
float flDist(vec2 q){ return uRing > 0.5 ? boxSd(q.x, q.y) - uFl.x : abs(q.x) - uFl.x; }
float flSpan(){ return max(uRing > 0.5 ? max(uCy, uRes.y - uCy) - uHb*0.5 - uFl.x : uRes.x*0.5 - uFl.x, 1.0); }
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233)))*43758.5453); }
// how much light is behind the reeds at q: none where they start, full at the screen's edge, its edge a slow wave
float lightAt(vec2 q){
  float side = uRing > 0.5 ? q.x/uRes.x : q.x < 0.0 ? -1.0 : 1.0;   // rings run across the middle: no seam there
  float o = clamp(flDist(q)/flSpan(), 0.0, 1.0);
  float y = q.y/uRes.y;
  float wave = sin(y*3.4 + o*2.6 + uTime*0.22 + side*1.3) + 0.45*sin(y*7.3 - uTime*0.31 + o*4.0 - side);
  return smoothstep(0.0, 0.8, o)*(0.3 + 0.7*smoothstep(mix(-0.7, -0.12, uLook), mix(0.9, 0.3, uLook), wave));   // look 1: a sharp edge, so every reed cuts it into a fin
}
// the light seen through the reed at fe (px out into the reeds): each channel through a slightly different lens
vec3 reedI(vec2 pp, vec2 fn, float fe, float fw0){
  float t = fract(max(fe, 0.0)/uFl.y) - 0.5;
  float ln = sin(3.14159*t)*uFl.y*uFl.z*fw0;
  vec2 b = pp - fn*ln;
  float ch = mix(0.14, 0.3, uLook);   // how far apart the three colours are seen
  return vec3(lightAt(b + fn*ln*ch), lightAt(b), lightAt(b - fn*ln*ch));
}
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y)/uDpr;
  vec2 p = fc - vec2(uRes.x*0.5, uCy);
  // fluted glass behind the cards: reeds uFl.y wide (straight on both sides, or rings round the card on phones,
  // see flDist), every one a small cylinder lens that mirrors and squeezes the room behind it (uFl.z: how strongly). They
  // grow in over half their reach (fw), so the clear middle melts into them. fn points outward across the reeds; pb is
  // where the room is seen through them.
  vec2 pb = p, fn = vec2(p.x < 0.0 ? -1.0 : 1.0, 0.0); float fw = 0.0, ft = 0.0, lens = 0.0;
  if (uFl.x > 0.0) {
    float fe = flDist(p);
    fw = smoothstep(0.0, max(uFl.y*2.5, flSpan()*0.5), fe);
    ft = fract(max(fe, 0.0)/uFl.y) - 0.5;
    if (uRing > 0.5) fn = normalize(vec2(flDist(p + vec2(1.0, 0.0)) - flDist(p - vec2(1.0, 0.0)), flDist(p + vec2(0.0, 1.0)) - flDist(p - vec2(0.0, 1.0))) + 1e-5);
    lens = sin(3.14159*ft)*uFl.y*uFl.z*fw; pb -= fn*lens;
  }
  float ax = abs(p.x), side = p.x < 0.0 ? -1.0 : 1.0;
  float span = max(uRes.x*0.5 - uX0, 1.0);
  float uu = max(ax - uX0, 0.0)/span, u = clamp(uu, 0.0, 1.0);
  float a = span/uWb;
  float sx = ax <= uX0 ? ax : uX0 + uWb*(a*uu + (1.0 - a)*uu*uu);
  float sc = 1.0 + (uSMax - 1.0)*pow(u, 2.2);
  vec2 s = vec2(side*sx, p.y/sc);
  float dsx = ax <= uX0 ? 1.0 : (uWb/span)*(a + 2.0*(1.0 - a)*uu);
  float foot = max(dsx, 1.0/sc)/uDpr;
  baseLod = log2(max(uTs*foot, 1.0));
  float gapW = uX0 - uWb*0.5;
  // uDis melts the whole room, the middle card included, when the reviews open
  float d = max(smoothstep(uX0 - gapW*0.5, uX0 + 36.0, ax), uDis);
  float w = (0.35*d + u*u + uDis*0.9)*(1.0 + uVel*1.4);
  if (uFl.x > 0.0) w *= 0.4;   // with the reeds, the cards' liquid wobble is calmer
  s.x += (sin(p.y*0.021 + uTime*1.3 + p.x*0.004)*5.5 + sin(p.y*0.047 - uTime*1.9)*2.0)*w;
  s.y += sin(p.x*0.017 - uTime*0.9 + p.y*0.006)*4.5*w;
  // Enter course splash: a ring of liquid runs out from the click point across the room
  float popLight = 0.0;
  if (uPop < 1.6) {
    vec2 dv = p - uPopC; float dist = length(dv);
    float ring = exp(-pow((dist - uPop*640.0)/64.0, 2.0))*exp(-uPop*2.2);
    s += dv/max(dist, 1.0)*ring*11.0;
    popLight = ring*0.09;
  }
  float bias = d*1.4 + u*3.0 + uVel*0.8 + uDis*4.2;
  float rad = d*4.5 + u*12.0 + uVel*(3.0 + 7.0*d) + uDis*30.0;
  float aa = max(foot*1.2, rad*0.6);
  vec4 col;
  if (d > 0.001 || uVel > 0.02) {
    vec4 acc = strip(s, bias, aa);
    for (int k = 1; k <= 2; k++) { float f = float(k)*0.5*rad; acc += strip(s + vec2(f, f*0.2), bias, aa) + strip(s - vec2(f, f*0.2), bias, aa); }
    col = acc/5.0;
    vec2 ca = vec2(p.x/max(ax, 60.0)*(d*0.8 + u*4.0 + uVel*2.0), -p.y/max(abs(p.y), 60.0)*u*u*3.0);
    float r = (strip(s + ca, bias, aa).r + strip(s + ca*1.6, bias, aa).r)*0.5;
    float b = (strip(s - ca, bias, aa).b + strip(s - ca*1.6, bias, aa).b)*0.5;
    col.r = mix(col.r, r, 0.6); col.b = mix(col.b, b, 0.6);
  } else {
    col = strip(s, 0.0, foot*1.2);
  }
  float sd = cardSd(s);
  vec2 n = vec2(cardSd(s + vec2(1.0, 0.0)) - cardSd(s - vec2(1.0, 0.0)), cardSd(s + vec2(0.0, 1.0)) - cardSd(s - vec2(0.0, 1.0)));
  n /= length(n) + 1e-4;
  float lw = foot*1.3 + rad*0.4;
  float line = 1.0 - smoothstep(lw*0.5, lw*0.5 + foot*1.2 + rad*0.5, abs(sd + lw*0.5));
  float lit = clamp(dot(n, vec2(-0.55, -0.83)), 0.0, 1.0);
  float inner = (1.0 - smoothstep(0.0, 14.0, -sd))*step(sd, 0.0);
  float rim = (line*(0.2 + 0.55*lit) + inner*0.045)*(1.0 - uDis*0.6)*step(0.5, uTs);
  float shade = line*(1.0 - lit)*0.08*uDay*step(0.5, uTs);
  float caus = pow(0.5 + 0.5*sin(p.y*0.028 + sin(p.x*0.018 + uTime*0.8)*2.2 + uTime*0.6), 10.0)*u*0.05*col.a;
  vec2 q = pb/vec2(uRes.x*0.46, uRes.y*0.42);
  float glow = exp(-dot(q, q)*1.3);
  vec3 bg = mix(uRoom, uGlow, glow*mix(0.36, 0.24, uDay)), bg0 = bg;
  if (fw > 0.0) {
    // behind the reeds: the course colour rises from the screen's edges and fades, duller and dimmer, towards the middle;
    // each channel is seen through a slightly different lens (the rainbow fringes of real glass)
    vec3 I = reedI(p, fn, flDist(p), fw);
    // where two reeds meet the lens flips side, a hard step in the light: a few taps across the seam (within about a pixel of it) give it a clean, anti-aliased edge
    float px = 1.0/uDpr;
    if ((0.5 - abs(ft))*uFl.y < px*1.5) {
      float fe0 = flDist(p); vec3 acc = vec3(0.0);
      for (int k = 0; k < 4; k++) { float dd = (float(k) - 1.5)*px*0.7; acc += reedI(p + fn*dd, fn, fe0 + dd, fw); }
      I = acc*0.25;
    }
    float o = smoothstep(0.0, 1.0, clamp(flDist(p)/flSpan(), 0.0, 1.0));
    vec3 grey = vec3(dot(uGlow, vec3(0.3, 0.59, 0.11)));
    vec3 tone = mix(mix(grey, uGlow, 0.3 + 0.7*o), mix(uGlow, vec3(1.0), 0.3), I*I*0.7);
    bg = mix(mix(bg, tone, I*0.95), mix(bg, mix(tone, vec3(1.0), 0.3), I*0.5), uDay);
    // the reeds' own light: lit in their middle, darker at their sides, a fine bright line where two meet, and just enough grain (about 1.5 levels of 255) to keep the soft gradients from banding
    float prof = cos(3.14159*ft);
    float hair = 1.0 - smoothstep(0.0, mix(1.3, 0.9, uLook), (0.5 - abs(ft))*uFl.y);
    float spec = pow(clamp(1.0 - abs(ft + 0.18*fn.x)*3.0, 0.0, 1.0), 4.0);
    bg *= mix(1.0, mix(0.42 + 0.72*prof, 0.84 + 0.2*prof, uDay), fw);
    bg += fw*(hair*mix(0.08, 0.12, uDay)*(1.0 + 1.6*uLook) + spec*mix(0.05, 0.08, uDay)*(0.4 + I.g)) + (hash(fc) - 0.5)*0.012*fw;
  }
  if (uFl.x > 0.0) {   // with the reeds: the glass cards less see-through, and the reeds' light kept out from behind them
    float a2 = min(1.0, col.a*1.3); col.rgb *= a2/max(col.a, 1e-3); col.a = a2;
    bg = mix(bg, bg0, clamp(col.a*1.5, 0.0, 1.0));
  }
  vec3 outc = bg*(1.0 - col.a) + col.rgb + vec3(rim + caus - shade + popLight);
  outc = mix(outc, uRoom, uDis*0.55);
  FRAG = vec4(outc, 1.0);
}`;
  const UNIFORMS = ['uCols', 'uLook', 'uRes', 'uDpr', 'uTs', 'uCy', 'uWb', 'uHb', 'uR', 'uX0', 'uSMax', 'uPitch', 'uN', 'uOff', 'uTime', 'uVel', 'uPad', 'uDay', 'uMix', 'uDis', 'uPop', 'uPopC', 'uCell', 'uAtlas', 'uTexN', 'uTexD', 'uRoom', 'uGlow', 'uFl', 'uRing'];
  const atlases = { night: document.createElement('canvas'), day: document.createElement('canvas') };
  let gl = null, U = {}, texs = null, ready = false, atlasTs = 1;

  // Builds the program, the full-screen triangle and two empty textures (the room shows at once, cards follow).
  function initGL() {
    const opts = { antialias: false, premultipliedAlpha: true, alpha: false, preserveDrawingBuffer: false };
    let g = cv.getContext('webgl2', opts), head, VS;
    if (g) {
      head = '#version 300 es\nprecision highp float;\n#define TEX(s,uv,l) textureLod(s,uv,l)\nout vec4 fragOut;\n#define FRAG fragOut\n';
      VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    } else {
      g = cv.getContext('webgl', opts);
      if (!g) throw new Error('no WebGL');
      const lodExt = g.getExtension('EXT_shader_texture_lod');
      head = (lodExt ? '#extension GL_EXT_shader_texture_lod : enable\n' : '') +
        '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
        (lodExt ? '#define TEX(s,uv,l) texture2DLodEXT(s,uv,l)\n' : '#define TEX(s,uv,l) texture2D(s,uv,l)\n') + '#define FRAG gl_FragColor\n';
      VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    }
    const sh = (t, src) => { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s)); return s; };
    const prog = g.createProgram();
    g.attachShader(prog, sh(g.VERTEX_SHADER, VS)); g.attachShader(prog, sh(g.FRAGMENT_SHADER, head + FS_BODY)); g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(prog));
    g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    U = {}; UNIFORMS.forEach(n => U[n] = g.getUniformLocation(prog, n));
    texs = { night: g.createTexture(), day: g.createTexture() };
    const empty = new Uint8Array(4);
    [texs.night, texs.day].forEach((t, i) => {
      g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, empty);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    });
    g.uniform1i(U.uTexN, 0); g.uniform1i(U.uTexD, 1);
    g.uniform2f(U.uCell, 1, 1); g.uniform1f(U.uCols, 1); g.uniform2f(U.uAtlas, 1, 1); g.uniform1f(U.uPad, PAD); g.uniform1f(U.uTs, 0);
    gl = g;
  }
  const pot = v => 2 ** Math.ceil(Math.log2(Math.max(1, v)));
  const COLS = 4, LINES = Math.ceil(N / COLS);   // the cards are painted in a grid: eleven in one row would be too wide an image to stay sharp
  const texSize = v => gl.texStorage2D ? Math.ceil(v) : pot(Math.ceil(v));   // WebGL 1 can only shrink an image whose sides are powers of two
  function paintAtlas(cvs, md, cw, ch, ts) {
    cvs.width = texSize(COLS * cw * ts); cvs.height = texSize(LINES * ch * ts);
    const c = cvs.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cvs.width, cvs.height); c.setTransform(ts, 0, 0, ts, 0, 0);
    const fs = titleSize(c, G.Wb, G.Hb, G.bp);
    COURSES.forEach((k, i) => { c.save(); c.translate(i % COLS * cw + PAD, Math.floor(i / COLS) * ch + PAD); drawCard(c, k, G.Wb, G.Hb, fs, md, G.bp); c.restore(); });
  }
  function upload(t, cvs, unitNo) {
    gl.activeTexture(gl.TEXTURE0 + unitNo); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function buildAtlases() {
    if (!gl || gl.isContextLost()) return;
    const cw = G.Wb + 2 * PAD, ch = G.Hb + 2 * PAD, max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    let ts = Math.min(devicePixelRatio || 1, 2);
    while ((texSize(COLS * cw * ts) > max || texSize(LINES * ch * ts) > max || texSize(COLS * cw * ts) * texSize(LINES * ch * ts) > 16.7e6) && ts > 0.5) ts -= 0.25;   // 16.7 million: the largest canvas an iPhone paints
    paintAtlas(atlases.night, MOODS.night, cw, ch, ts); upload(texs.night, atlases.night, 0);
    paintAtlas(atlases.day, MOODS.day, cw, ch, ts); upload(texs.day, atlases.day, 1);
    gl.uniform2f(U.uCell, cw, ch); gl.uniform2f(U.uAtlas, atlases.night.width / ts, atlases.night.height / ts);
    gl.uniform1f(U.uTs, ts); gl.uniform1f(U.uCols, COLS); atlasTs = ts; ready = true;
  }
  function sizeGL() {
    if (!gl) return;
    // the screen's own resolution: up to 3 on a phone (a 3x screen was drawn at 2 and stretched, soft), but never so many pixels that the shader gets slow
    let dpr = Math.min(devicePixelRatio || 1, 3);
    if (G.W * G.H * dpr * dpr > 4.2e6) dpr = Math.min(dpr, 2);
    cv.width = Math.round(G.W * dpr); cv.height = Math.round(G.H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uRes, G.W, G.H); gl.uniform1f(U.uDpr, cv.width / G.W);
    gl.uniform1f(U.uCy, G.cy); gl.uniform1f(U.uWb, G.Wb); gl.uniform1f(U.uHb, G.Hb); gl.uniform1f(U.uR, G.R); gl.uniform1f(U.uX0, G.x0);
    gl.uniform1f(U.uSMax, G.sMax); gl.uniform1f(U.uPitch, G.pitch); gl.uniform1f(U.uN, N);
    gl.uniform1f(U.uLook, LOOK);
    gl.uniform3f(U.uFl, G.phone ? 6 : G.Wb / 2 + G.gap / 2, FLUTE.w * (G.phone ? 0.45 : 1), FLUTE.k);
    gl.uniform1f(U.uRing, G.phone ? 1 : 0);   // a phone has no room beside its card: there the reeds ring it
  }

  // ---------- no WebGL: flat glass cards ----------
  let flat = false;
  function goFlat() {
    if (flat) return;
    flat = true; root.classList.add('no-gl');
    flatRow.replaceChildren(...COURSES.map((k, i) => {
      const card = document.createElement('article');
      card.className = 'flat-card lg'; card.setAttribute('role', 'listitem'); card.style.setProperty('--c', k.color);
      const h = document.createElement('h2'); h.textContent = k.course;
      let b;
      if (k.href) {
        b = document.createElement('a'); b.href = k.href; b.className = 'pill lg irid'; b.textContent = k.cta || 'Enter course'; b.setAttribute('aria-label', enterName(k));
        if (k.ext) { b.target = '_blank'; b.rel = 'noopener noreferrer'; } else b.onclick = e => {
          if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { remember(k.id); return; }
          e.preventDefault();
          if (k.href[0] === '#') { openView(k.href.slice(1)); return; }
          root.classList.add('rh-leaving'); nbToAsk(); RH.go(k.href, { course: k.id, delay: reduce ? 0 : 700 });
        };
      }
      else { b = document.createElement('button'); b.type = 'button'; b.className = 'pill lg'; b.disabled = true; b.textContent = k.soon; b.setAttribute('aria-label', k.course + ', ' + k.soon.toLowerCase()); }
      const pc = k.href ? progOf(k.id) : null;
      if (pc != null) {   // the progress ring, in the button's right end (as on the painted cards)
        const ring = document.createElement('span'); ring.className = 'prg'; ring.style.setProperty('--rc', k.color); ring.setAttribute('role', 'img'); ring.setAttribute('aria-label', shown('Your progress') + ': ' + pc + '%');
        ring.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="pt" cx="20" cy="20" r="18"/><circle class="pf" cx="20" cy="20" r="18" pathLength="100"/></svg><b></b>';
        ring.lastChild.textContent = pc >= 100 ? '100' : pc + '%'; const pf = ring.querySelector('.pf'); pf.style.strokeDasharray = pc + ' 100'; if (!pc) pf.style.opacity = '0';
        b.append(ring);
      }
      if (k.tag) { const t = document.createElement('span'); t.className = 'flat-tag'; t.textContent = k.tag; h.append(t); }
      card.append(h, b);
      card.dataset.i = i; return card;
    }));
    requestAnimationFrame(() => flatRow.children[active] && flatRow.children[active].scrollIntoView({ inline: 'center', block: 'nearest' }));
    let st = 0;
    flatRow.addEventListener('scroll', () => {
      clearTimeout(st); st = setTimeout(() => {
        const mid = flatRow.scrollLeft + flatRow.clientWidth / 2;
        let best = 0, bd = Infinity;
        [...flatRow.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
        if (best !== mod(Math.round(target))) { target = offset = best; wake(); }
      }, 90);
    }, { passive: true });
  }

  // ---------- carousel state ----------
  const wrap = v => ((v + N / 2) % N + N) % N - N / 2;
  const mod = v => ((v % N) + N) % N;
  const enterName = k => k.ext ? k.course + ': open on Nexus' : 'Enter ' + k.course;
  const track = $('track'), ind = $('ind'), SHOWN = 5;   // the dock shows five dots, whatever the number of courses: it keeps Review & Contact's size
  const dots = COURSES.map((k, i) => {
    const b = document.createElement('button'); b.className = 'dot'; b.type = 'button';
    b.setAttribute('aria-label', 'Show ' + k.course); b.style.setProperty('--dc', k.color); b.append(document.createElement('i'));
    b.onclick = () => { if (!swiped) goTo(i); }; track.append(b); return b;
  });
  let glow = unit(COURSES[START].color);
  // the course's colour on the whole page: every element is styled again, so it waits until the cards are still, or a view opens (the cards and the dots carry their own)
  let tone = '', toneT = 0;
  const setTone = () => { clearTimeout(toneT); if (tone && root.style.getPropertyValue('--rh-accent') !== tone) root.style.setProperty('--rh-accent', tone); };
  function setActive(a) {
    active = a;
    const k = COURSES[a];
    dots.forEach((d, i) => { d.setAttribute('aria-current', i === a ? 'true' : 'false'); d.tabIndex = Math.abs(wrap(i - a)) > SHOWN / 2 ? -1 : 0; });
    enterBtn.hidden = !k.href;   // the courses not open yet: the card's own label shows (Work in progress / Coming soon), nothing to enter
    if (k.href) enterBtn.href = k.href;
    if (k.ext) { enterBtn.target = '_blank'; enterBtn.rel = 'noopener noreferrer'; } else { enterBtn.removeAttribute('target'); enterBtn.removeAttribute('rel'); }
    enterBtn.setAttribute('aria-label', enterName(k));
    tone = k.color; clearTimeout(toneT); toneT = setTimeout(setTone, live.textContent && root.dataset.view === 'hub' ? 1200 : 0);
    live.textContent = k.course + (k.href ? '' : ', ' + k.soon.toLowerCase()) + '. Course ' + (a + 1) + ' of ' + N + '.';
    if (flat) {
      const c = flatRow.children[a], mid = flatRow.scrollLeft + flatRow.clientWidth / 2;
      if (c && Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) > 4) c.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  // The dots slide round without end, as the Learn chapters: the open course's is always in the middle, the others fade out at the
  // edges (asked on 21 December 2026, when Nexus's subjects joined). The bubble stays in the middle; its springy lag makes it stretch and wobble.
  let indX = null, indV = 0;
  const IK = 420, IC = 2 * Math.sqrt(IK) * 0.6;
  let trackW = track.clientWidth || 180, slotW = 0, tint = '';   // measured when the dock changes size, never inside a frame
  if (window.ResizeObserver) new ResizeObserver(() => { trackW = track.clientWidth || 180; wake(); }).observe(track);
  function moveIndicator(dt) {
    const m = mod(offset), wide = trackW, slot = wide / SHOWN, tx = slot * offset;   // a dot's room: 36, less when the dock is narrow
    dots.forEach((d, i) => { d.style.transform = `translate3d(${(wide / 2 + slot * (wrap(i - m) - 0.5)).toFixed(2)}px,0,0)`; });
    if (slot !== slotW) { slotW = slot; dots.forEach(d => { d.style.width = slot + 'px'; }); }
    if (indX === null || reduce) { indX = tx; indV = 0; }
    else for (let left = dt; left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      indV += (IK * (tx - indX) - IC * indV) * h; indX += indV * h;
    }
    const i0 = Math.floor(m) % N, c = mix(COURSES[i0].color, COURSES[(i0 + 1) % N].color, m - Math.floor(m));
    const sp = Math.abs(indV), sx = 1 + Math.min(sp / 380, 0.9), sy = 1 - Math.min(sp / 2600, 0.22);
    const lag = Math.max(-slot * 0.7, Math.min(slot * 0.7, indX - tx));
    ind.style.transform = `translate3d(${(wide / 2 + lag).toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    if (css(c) !== tint) { tint = css(c); ind.style.setProperty('--c1', tint); ind.style.setProperty('--c2', css(c.map(v => Math.round(v + (255 - v) * 0.45)))); }
    return Math.abs(tx - indX) < 0.05 && Math.abs(indV) < 1;
  }
  // a dot goes to its course by the way it shows on
  const goTo = i => { const base = Math.round(target); target = base + wrap(i - mod(base)); wake(); };
  const step = d => { target = Math.round(target) + d; wake(); };
  // the dots are swiped or dragged too
  let swipe = null, swiped = false;
  track.addEventListener('pointerdown', e => { if (e.button === 0) swipe = { x: e.clientX, o: target, id: e.pointerId, on: false }; });
  track.addEventListener('pointermove', e => {
    if (!swipe) return; const dx = e.clientX - swipe.x;
    if (!swipe.on) { if (Math.abs(dx) < 6) return; swipe.on = true; track.setPointerCapture(swipe.id); }
    target = swipe.o - dx / (track.clientWidth / SHOWN); wake();
  });
  const endSwipe = () => { if (swipe && swipe.on) { swiped = true; setTimeout(() => { swiped = false; }, 0); target = Math.round(target); wake(); } swipe = null; };
  track.addEventListener('pointerup', endSwipe); track.addEventListener('pointercancel', endSwipe);
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  stage.addEventListener('keydown', e => {
    if (e.target !== stage) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  let lastStep = 0, snapT = 0;
  stage.addEventListener('wheel', e => {
    if (flat) return;
    e.preventDefault();
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const d = raw * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? G.H : 1);
    if (Math.abs(d) >= 40) { const now = performance.now(); if (now - lastStep > 240) { step(Math.sign(d)); lastStep = now; } return; }
    target += d / 360; wake();
    clearTimeout(snapT); snapT = setTimeout(() => { target = Math.round(target); wake(); }, 130);
  }, { passive: false });
  const UI = '.dock,.down,.home-rev,.enter-btn';
  let drag = null, justDragged = false;
  stage.addEventListener('pointerdown', e => {
    if (flat || e.button !== 0 || e.target.closest(UI)) return;
    drag = { x: e.clientX, y: e.clientY, o: target, moved: false, lx: e.clientX, lt: performance.now(), v: 0, id: e.pointerId };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.moved = true; stage.setPointerCapture(drag.id); stage.classList.add('dragging');
    }
    const now = performance.now(), dt = Math.max(now - drag.lt, 1);
    drag.v = (e.clientX - drag.lx) / dt; drag.lx = e.clientX; drag.lt = now;
    target = drag.o - dx / (G.pitch * 1.05); wake();
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.moved) { justDragged = true; setTimeout(() => justDragged = false, 0); target = Math.round(target - drag.v * 0.35); stage.classList.remove('dragging'); }
    drag = null; wake();
  };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('click', e => {
    if (justDragged) { e.preventDefault(); e.stopPropagation(); return; }
    if (flat || e.target.closest(UI)) return;
    const dx = e.clientX - G.W / 2;
    if (Math.abs(dx) > G.Wb / 2 + G.gap / 2) step(Math.sign(dx));
  }, true);

  // ---------- views: the room melts, Review & Contact, About, Pricing or Account surfaces on top (no page scroll in between) ----------
  const PANES = { more, pricing, about, services, account, software, legal, patches };
  const backMain = $('backMain');   // the top-left pill: Back to Main in the room, Back inside a view (html[data-view], hub.css)
  const OPENER = { more: 'down', pricing: 'down', about: 'aboutLink2', services: 'servicesLink', account: 'accountLink', software: 'enterBtn', legal: 'down', patches: 'down' };   // where focus goes back to
  // the rims' hue spin (main-thread style work) is paused for what nothing shows: a view's once it has gone hidden (.85 s) and the
  // room's once a view covers it; any change of view resumes them at once, from where they stopped
  let restT = 0;
  function restRims() {
    clearTimeout(restT); root.classList.remove('rh-away'); for (const k in PANES) PANES[k].classList.remove('rest');
    restT = setTimeout(() => { const v = root.dataset.view; for (const k in PANES) PANES[k].classList.toggle('rest', k !== v); root.classList.toggle('rh-away', v !== 'hub'); }, 1500);
  }
  function showView(v, instant) {
    const was = root.dataset.view;
    if (was === v) return;
    setTone(); root.dataset.view = v;
    restRims();
    const away = v !== 'hub';
    stage.inert = away;
    for (const k in PANES) PANES[k].inert = k !== v;
    // going to a view: the room pushes in and melts while the view waits; coming back: the view sinks away first.
    // From one view to the other the room stays melted.
    if (instant) { dis = away ? 1 : 0; melt = null; }
    else if (away !== (was !== 'hub')) melt = { t0: performance.now() + (away ? 0 : 250), dur: away ? 1000 : 1200, from: dis, to: away ? 1 : 0 };
    if (away) PANES[v].scrollTop = 0;
    wake();
    // back from Legal information: focus returns to the link that opened it (in Review & Contact, or on the account card)
    const back = was === 'legal' ? (v === 'more' ? 'legalLink' : v === 'account' && legalFrom) : was === 'patches' && v === 'more' ? 'patchLink' : null;
    if (was === 'legal') legalFrom = null;
    for (const [c, off] of [['bm-l', away], ['bm-b', !away]]) backMain.querySelector('.' + c).setAttribute('aria-hidden', off);   // its name: Back to Main, or Back
    const to = back || (away ? 'backMain' : OPENER[was]);
    if (!instant) setTimeout(() => $(to).focus({ preventScroll: !back }), reduce ? 0 : away ? 900 : 1400);
  }
  // cascade order inside each view: in from the top, out from the bottom
  for (const k in PANES) {
    const anim = [...PANES[k].querySelectorAll('[data-anim]')];
    anim.forEach((el, i) => { el.style.setProperty('--i', i); el.style.setProperty('--k', anim.length - 1 - i); });
  }

  restRims();

  // Enter course: the button squashes and bounces, an iridescent ring and droplets fly off, and a liquid
  // ring runs through the room from the click point; then the course opens.
  const IRIS = ['#ff9fd8', '#8fe3ff', '#b9ffa8', '#ffe39a', '#c6a8ff'];
  let popT = -1e9, popC = [0, 0];
  // pop() plays that click on a button: Enter course, and Enter Training in Word / Excel
  function pop(btn, e) {
    const r = btn.getBoundingClientRect();
    const x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2;
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    if (reduce) return;
    const ring = document.createElement('span'); ring.className = 'ring'; btn.append(ring);
    ring.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.12, 1.9)' }],
      { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => ring.remove();
    for (let i = 0; i < 12; i++) {
      const d = document.createElement('span'), col = IRIS[i % IRIS.length];
      d.className = 'drop'; d.style.background = col; d.style.boxShadow = `0 0 10px ${col}`;
      btn.append(d);
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4, far = 38 + Math.random() * 46, size = 0.55 + Math.random() * 0.75;
      d.animate([
        { transform: `translate(${x}px,${y}px) scale(${size})`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * far}px,${y + Math.sin(a) * far * 0.75 - 12}px) scale(0)`, opacity: 0 },
      ], { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.2,.85,.3,1)' }).onfinish = () => d.remove();
    }
    popT = performance.now(); popC = [r.left + x - G.W / 2, r.top + y - G.cy]; wake();
  }
  enterBtn.onclick = e => {
    const k = COURSES[active]; if (!k.href) return;
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab or window: a plain link
    if (k.ext) { pop(enterBtn, e); return; }   // the partner site: the link opens its new tab, the hub stays
    e.preventDefault(); pop(enterBtn, e);
    if (k.href[0] === '#') openView(k.href.slice(1)); else leave(k);   // the room melts while the button bounces (Business Software: its Word / Excel view)
  };
  // Enter course: as for Review & Contact, the controls lift away and the room melts; then the course opens
  let leaving = false;
  function leave(k) {
    leaving = true; stage.inert = true; root.classList.add('rh-leaving'); nbToAsk();
    melt = { t0: performance.now(), dur: 900, from: dis, to: 1 }; wake();
    RH.go(k.href, { course: k.id, delay: reduce ? 0 : 700 });
  }
  // back through the history after leaving: the hub as it was, at once
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false; stage.inert = root.dataset.view !== 'hub'; enterBtn.classList.remove('pop'); software.inert = root.dataset.view !== 'software';
    root.classList.add('rh-instant'); root.classList.remove('rh-leaving', 'rh-view-out');
    if (root.dataset.view === 'hub') { dis = 0; melt = null; }
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('rh-instant'))); wake();
  });
  // arriving from a course (All courses) or after a change of language: the room starts melted with the controls away,
  // then settles like Back; on a view's link (#pricing…) the room stays melted and the view rises in
  const returning = root.classList.contains('rh-returning');
  if (returning) {
    dis = 1;
    const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.remove('rh-returning');
      const v = viewOf(location.hash);
      if (v !== 'hub') showView(v);
      else { melt = { t0: performance.now() + 250, dur: 1200, from: 1, to: 0 }; wake(); }
    }));
    // the opening video (hub/intro.js) holds the hub melted behind it; when it ends the hub settles the same way
    if (root.classList.contains('intro-on')) addEventListener('rh-intro-end', settle, { once: true }); else settle();
  }
  // #reviews is the Review & Contact view, #pricing the Pricing view, #account the Account view, #software Business
  // Software's Word / Excel, #legal the legal information: a link or a reload opens them, and the browser Back button closes them
  let pushed = false, legalFrom = null;   // legalFrom: the account card's link that opened Legal information
  const viewOf = h => ({ '#reviews': 'more', '#pricing': pricingOn ? 'pricing' : 'hub', '#about': 'about', '#services': 'services', '#account': 'account', '#software': 'software', '#legal': 'legal', '#patches': 'patches' })[h] || 'hub';
  function openView(v) { if (root.dataset.view !== v) { pushed = true; location.hash = v; } }
  addEventListener('hashchange', () => {
    if (!pricingOn && location.hash === '#pricing') history.replaceState(history.state, '', location.pathname + location.search);   // closed
    showView(viewOf(location.hash));
  });
  $('down').onclick = () => { pushed = true; location.hash = 'reviews'; };
  for (const [id, v] of [['aboutLink2', 'about'], ['accountLink', 'account'], ['legalLink', 'legal'], ['patchLink', 'patches']])
    $(id).addEventListener('click', e => { e.preventDefault(); if (e.currentTarget.getAttribute('aria-disabled') !== 'true') openView(v); });
  // entering a course: the Updates bubble turns into the Ask AI button that waits at the same corner on the course page
  let toAsk = false;
  function nbToAsk() {
    const nb = $('notifyBubble'); if (!nb || toAsk || reduce) return; toAsk = true;
    const a = nb.getBoundingClientRect();
    let shut = false; try { shut = !!JSON.parse(localStorage.getItem('rh-dock-v1')).shut; } catch (e) {}   // the course's tools bar, open or folded: Ask AI has its words while it is open, from 900 px (dock/dock.css)
    nb.classList.add('nb-ask'); nb.classList.toggle('nb-wide', innerWidth >= 900 && !shut); nb.setAttribute('aria-hidden', 'true'); nb.tabIndex = -1;
    nb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a8.5 8.5 0 1 1-3.9 16.06L3.6 20.4l1.3-4.2A8.5 8.5 0 0 1 12 3z"/><path d="M12 8.4c.35 2 1.1 2.75 3.1 3.1-2 .35-2.75 1.1-3.1 3.1-.35-2-1.1-2.75-3.1-3.1 2-.35 2.75-1.1 3.1-3.1z" fill="currentColor"/></svg><span class="nb-lbl">' + shown('Ask AI') + '</span>';
    const b = nb.getBoundingClientRect(), one = 'cubic-bezier(.22,1,.36,1)';   // it takes its new shape at once and slides from its old corner: transform and opacity alone
    nb.animate([{ transform: `translate3d(${(a.left - b.left).toFixed(1)}px,${(a.bottom - b.bottom).toFixed(1)}px,0)` }, { transform: 'none' }], { duration: 420, easing: one });
    for (const c of nb.children) c.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: one, fill: 'backwards' });
  }
  // Services: Break (the click and collect) and Room (the school's booking form). The links are in one place each
  const BREAK_URL = 'https://allresto.moneweb.fr/external-auth/signin-saml2-customer';
  const ROOM_URL = 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=06OSlggqyE6gvR2zVetCMDu7mhSC14JMicFw_VxB0i5UN1ZKQUdYWDFYUkJWNUpQV0pHTEw0T0o3NCQlQCN0PWcu&origin=QRCode';
  $('brkBook').href = BREAK_URL; $('roomBook').href = ROOM_URL;
  const SVC = ['svcRoom', 'svcBreak'];
  const showSvc = id => { for (const k of SVC) $(k).hidden = k !== id; };
  // Services menu: a glass panel, as wide as the top bar, with Room and Break side by side; it fades in under the button
  const svcMenu = $('svcMenu'), svcLink = $('servicesLink'), svcItems = [...svcMenu.querySelectorAll('.svc-item')];
  let svcOpen = false, svcAnim = null;
  const barBox = () => (matchMedia('(max-width:700px)').matches ? document.querySelector('.hubbar') : document.querySelector('.topdock')).getBoundingClientRect();
  function svcPlace() { const b = barBox(); svcMenu.style.left = b.left + 'px'; svcMenu.style.top = (b.bottom + 8) + 'px'; svcMenu.style.width = b.width + 'px'; }
  function svcShow(on) {
    if (on === svcOpen) return; svcOpen = on;
    svcLink.setAttribute('aria-expanded', on); svcLink.classList.toggle('open', on);
    if (svcAnim) { svcAnim.cancel(); svcAnim = null; }
    if (on) {
      svcMenu.hidden = false; svcPlace();
      if (!reduce) svcAnim = svcMenu.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out', fill: 'both' });
      setTimeout(() => svcItems[0].focus({ preventScroll: true }), 40);
    } else if (reduce) svcMenu.hidden = true;
    else { svcAnim = svcMenu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-in', fill: 'both' }); svcAnim.onfinish = () => { if (!svcOpen) svcMenu.hidden = true; }; }
  }
  svcLink.addEventListener('click', e => { e.preventDefault(); svcShow(!svcOpen); });
  for (const it of svcItems) it.addEventListener('click', () => { showSvc(it.dataset.svc); svcShow(false); openView('services'); });
  addEventListener('pointerdown', e => { if (svcOpen && !svcMenu.contains(e.target) && !svcLink.contains(e.target)) svcShow(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && svcOpen) { svcShow(false); svcLink.focus(); } });
  addEventListener('hashchange', () => { if (svcOpen) svcShow(false); });   // Account, Legal, Review & Contact: the menu does not stay over them
  addEventListener('resize', RH.frame(() => { if (svcOpen) svcPlace(); }), { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { if (svcOpen) svcPlace(); }).observe(document.querySelector('.hubbar'));
  if (window.ResizeObserver) new ResizeObserver(() => { if (svcOpen) svcPlace(); }).observe(document.querySelector('.topdock'));
  // Room: the last moment to book is 48 hours before the time wanted
  const roomDay = $('roomDay'), roomTime = $('roomTime'), roomRes = $('roomRes');
  const pad = n => String(n).padStart(2, '0'), dnow = new Date(Date.now() + 3 * 864e5);
  roomDay.value = dnow.getFullYear() + '-' + pad(dnow.getMonth() + 1) + '-' + pad(dnow.getDate());
  const roomBtn = () => '<a class="pill lg irid svc-go" href="' + ROOM_URL + '" target="_blank" rel="noopener noreferrer"><span>' + shown('Book now') + '</span></a>';
  function roomCheck() {
    const loc = document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB';
    const fmt = d => d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }) + (loc === 'fr-FR' ? ' à ' : ', ') + d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
    const span = ms => { const h = Math.floor(ms / 36e5), d = Math.floor(h / 24), r = h % 24; return d ? d + ' ' + shown(d > 1 ? 'days' : 'day') + (r ? ' ' + shown('and') + ' ' + r + ' h' : '') : h + ' h'; };
    roomRes.className = 'svc-res on';
    if (!roomDay.value) { roomRes.textContent = shown('Pick a day first.'); return; }
    const p = roomDay.value.split('-'), t = (roomTime.value || '14:00').split(':'), want = new Date(+p[0], p[1] - 1, +p[2], +t[0], +t[1]), now = Date.now();
    if (want.getTime() <= now) { roomRes.textContent = shown('This time has already passed.'); return; }
    const lim = new Date(want.getTime() - 48 * 36e5);
    if (lim.getTime() <= now) {
      const f = new Date(now + 48 * 36e5); f.setMinutes(Math.ceil(f.getMinutes() / 15) * 15, 0, 0);
      roomRes.innerHTML = '<p></p>' + roomBtn(); roomRes.firstChild.textContent = shown('That is less than 48 hours away: too late for this time. The earliest you can still ask for is {first}.').replace('{first}', fmt(f)); return;
    }
    roomRes.innerHTML = '<p></p>' + roomBtn();
    roomRes.firstChild.textContent = shown('For a room on {when}, book before {limit}.').replace('{when}', fmt(want)).replace('{limit}', fmt(lim)) + ' ' + shown('You still have {left}.').replace('{left}', span(lim.getTime() - now));
  }
  roomDay.addEventListener('change', roomCheck); roomTime.addEventListener('change', roomCheck); roomCheck();
  addEventListener('i18n:ready', roomCheck);
  // Break: bookings are open Monday to Friday, 6:00 to 10:00, Paris time, whatever the visitor's zone
  const brkNow = $('brkNow'), brkTxt = brkNow.querySelector('span');
  const parisNow = () => {
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return { d: p.weekday, m: (+p.hour % 24) * 60 + (+p.minute) };
  };
  const paintBreak = () => {
    const t = parisNow(), wk = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].indexOf(t.d) >= 0, open = wk && t.m >= 360 && t.m < 600;
    brkNow.classList.toggle('open', open);
    let msg;
    if (open) { const l = 600 - t.m; msg = shown('Open now: book before 10:00 ({left} left).').replace('{left}', (l >= 60 ? Math.floor(l / 60) + ' h ' : '') + (l % 60) + ' min'); }
    else if (wk && t.m < 360) msg = shown('Closed for now: it opens today at 6:00.');
    else if (t.d === 'Fri' || t.d === 'Sat') msg = shown('Closed for the weekend: it opens again on Monday at 6:00.');
    else msg = shown('Closed for today: it opens again tomorrow at 6:00.');
    if (brkTxt.textContent !== msg) brkTxt.textContent = msg;
  };
  brkTxt.setAttribute('data-noi18n', '');
  paintBreak(); setInterval(paintBreak, 30000);
  addEventListener('i18n:ready', paintBreak);
  $('notifyBubble').addEventListener('click', () => { if (root.dataset.view !== 'patches') openView('patches'); });   // the round bubble at the bottom left: the update screen
  // Legal information: each pill scrolls its section into view (a #hash would close the view)
  const toSection = id => {
    const sec = $(id); sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    sec.setAttribute('tabindex', '-1'); sec.focus({ preventScroll: true });
  };
  try { const to = sessionStorage.getItem('rh-legal-to'); if (to && location.hash === '#legal') setTimeout(() => toSection(to), reduce ? 400 : 1500); sessionStorage.removeItem('rh-legal-to'); } catch (e) {}   // the cookie bar's "What is stored" from a course
  legal.querySelector('.legal-toc').addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) toSection(b.dataset.to); });
  // Enter Training (Word or Excel): as Enter course, the button bounces with its ring and droplets while the view lifts
  // away, then the training opens
  software.querySelectorAll('.sw-go').forEach(a => a.addEventListener('click', e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { remember('bs'); return; }   // new tab or window: a plain link
    e.preventDefault(); pop(a, e); software.inert = true; root.classList.add('rh-view-out');
    RH.go(a.getAttribute('href'), { course: 'bs', delay: reduce ? 0 : 700 });
  }));
  const backToRoom = () => {
    if (pushed) { pushed = false; history.back(); return; }
    history.replaceState(null, '', location.pathname + location.search); showView('hub');
  };
  backMain.addEventListener('click', e => { if (root.dataset.view !== 'hub') { e.preventDefault(); backToRoom(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.dataset.view !== 'hub' && !document.querySelector('.fb-ov')) backToRoom(); });

  // ---------- Account: log in, register, Continue with Google, a forgotten password (Supabase Auth through RH.auth);
  // logged in, the dashboard ----------
  // Supabase's e-mails link back here: #token_hash=…&type=email confirms a new account, …&type=recovery lets a new password
  // be chosen. Neither is used as the page loads (a mail scanner that opens the link first would use it up): the first
  // waits for Confirm my account, the second for the new password. Google comes back with ?code=… (or ?error=… and
  // #error=…). Each is taken out of the address at once, which then opens Account.
  const linkArgs = new URLSearchParams(location.hash.slice(1)), query = new URLSearchParams(location.search);
  const mailLink = linkArgs.get('token_hash') ? { hash: linkArgs.get('token_hash'), type: linkArgs.get('type') === 'recovery' ? 'recovery' : 'email' } : null;
  const googleBack = query.has('code') || query.has('error') || linkArgs.has('error') ? query.get('code') || '' : null;
  const backError = query.get('error_code') || linkArgs.get('error_code') || '';   // otp_expired: an e-mailed link that Supabase itself refused
  if (mailLink || googleBack !== null) {
    const rest = location.search.slice(1).split('&').filter(s => s && !/^(code|error|error_code|error_description)=/.test(s)).join('&');
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + '#account');
  }
  const acctView = $('account'), acct = $('acctCard'), acctMode = $('acctMode'), acctMsg = $('acctMsg'), acctForm = $('acctForm');
  const fld = n => acctForm.elements[n];
  const ROWS = { login: ['acctGoogleRow', 'acctEmailRow', 'acctPassRow'], register: ['acctGoogleRow', 'acctNameRow', 'acctEmailRow', 'acctPassRow', 'acctTermsRow', 'acctShareRow'], forgot: ['acctEmailRow'], reset: ['acctPassRow', 'acctPass2Row'], confirm: [] };
  // the terms of use in force (Legal information, "Last updated": change both together). Registering needs them ticked;
  // the account keeps this date (rh_terms), and Continue with Google saves it on an account that has none yet
  const TERMS = '2026-12-23';
  let resetting = false, busy = false;
  const say = (m, ...v) => { acctMsg.textContent = ''; requestAnimationFrame(() => { acctMsg.textContent = v.reduce((s, x, i) => s.replace('{' + i + '}', x), m); }); };   // said again on every try
  const setMode = (m, keepMsg) => {
    acct.dataset.mode = m;
    acctMode.classList.toggle('is-2', m === 'register');
    acctMode.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
    for (const id of ['acctGoogleRow', 'acctNameRow', 'acctEmailRow', 'acctPassRow', 'acctPass2Row', 'acctTermsRow', 'acctShareRow']) { const row = $(id); if (!row) continue; const on = ROWS[m].includes(id); row.inert = !on; row.classList.toggle('open', on); }
    fld('password').autocomplete = m === 'login' ? 'current-password' : 'new-password';
    if (!keepMsg) acctMsg.textContent = '';
  };
  acctMode.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  acctMode.addEventListener('keydown', e => {
    const m = e.key === 'ArrowLeft' ? 'login' : e.key === 'ArrowRight' ? 'register' : null;
    if (m) { e.preventDefault(); setMode(m); acctMode.querySelector(`[data-mode=${m}]`).focus(); }
  });
  $('acctForgot').addEventListener('click', () => { setMode('forgot'); fld('email').focus(); });
  $('acctToLogin').addEventListener('click', () => { resetting = false; setMode('login'); showAuth(); fld('email').focus(); });
  const TELL = {
    // a Google account has no password: both say where to go instead
    wrong: 'Wrong e-mail or password. If you signed up with Google, use Continue with Google.', unconfirmed: 'Confirm your e-mail first: open the link we sent you.',
    exists: 'This e-mail already has an account. Log in, or use Continue with Google.',
    weak: 'Use at least 8 characters for your password.', same: 'Choose a password different from your old one.', email: 'This e-mail address cannot be used. Check it, or use another one.',
    expired: 'This link has expired or was already used. Ask for a new one.', busy: 'Too many tries. Wait a minute, then try again.',
    google: 'Google sign-in did not finish. Try again.', off: 'Accounts are not available right now. Try again later.',
    network: 'No connection. Check your internet, then try again.', error: 'Something went wrong. Try again.',
    terms: 'Tick the box to accept the terms of use first.' };
  const working = on => { busy = on; acct.classList.toggle('busy', on); };
  const termsMissing = () => { if (acct.dataset.mode !== 'register' || fld('terms').checked) return false; say(TELL.terms); fld('terms').focus(); return true; };
  // Continue with Google: the page leaves for Google (through Supabase) and comes back to ?code=…
  $('acctGoogle').addEventListener('click', async () => {
    if (busy || termsMissing()) return; working(true); say('Opening Google…');
    try { await RH.auth.google(TERMS); } catch (err) { working(false); say(TELL[err.code] || TELL.google); }
  });
  // the links beside the tick box and under Google open Legal information at their section; its Back comes back here,
  // with what was typed still in place
  acct.querySelectorAll('.acct-legal').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); legalFrom = a.id; openView('legal');
    setTimeout(() => toSection(a.dataset.to), reduce ? 0 : 700);
  }));
  acctForm.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const m = acct.dataset.mode, name = fld('name').value.trim(), email = fld('email').value.trim(), pw = fld('password').value, pw2 = fld('password2').value;
    if (m === 'register' && !name) { say('Type your name.'); fld('name').focus(); return; }
    if (!['reset', 'confirm'].includes(m) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Type your e-mail address.'); fld('email').focus(); return; }
    if (!['forgot', 'confirm'].includes(m) && !pw) { say('Type your password.'); fld('password').focus(); return; }
    if ((m === 'register' || m === 'reset') && pw.length < 8) { say(TELL.weak); fld('password').focus(); return; }
    if (termsMissing()) return;
    if (m === 'reset' && pw !== pw2) { say('The two passwords are not the same.'); fld('password2').focus(); return; }
    working(true); say('Working…');
    try {
      if (m === 'login') { await RH.auth.login(email, pw); fld('password').value = ''; }
      else if (m === 'register') {
        const r = await RH.auth.signup(name, email, pw, TERMS); fld('password').value = ''; fld('terms').checked = false;
        if (r.confirm) { setMode('login', true); fld('email').value = email; say('Almost there: open the link we sent to {0} to confirm your account.', email); }
      }
      else if (m === 'forgot') { await RH.auth.recover(email); setMode('login', true); say('If this e-mail has an account, a link to choose a new password is on its way.'); }
      else if (m === 'confirm') { await RH.auth.verify('email', mailLink.hash); acctMsg.textContent = ''; showAuth(); dashNote('Your account is confirmed. Welcome!'); }
      else {
        // the e-mailed link is checked only now, so a scanner that opened it first has not used it up
        if (resetting && mailLink && !RH.auth.user()) {
          try { await RH.auth.verify('recovery', mailLink.hash); }
          catch (err) { resetting = false; setMode('forgot', true); fld('password').value = fld('password2').value = ''; say(TELL[['network', 'off', 'busy'].includes(err.code) ? err.code : 'expired']); return; }
        }
        await RH.auth.setPassword(pw); fld('password').value = fld('password2').value = ''; resetting = false; setMode('login', true); showAuth(); dashNote('Your new password is saved.');
      }
    } catch (err) { say(TELL[err.code] || TELL.error); if (m === 'confirm' && err.code === 'expired') setMode('login', true); }
    finally { working(false); }
  });

  /* ---------- the dashboard: time on the site and results over time, read from RH.progress ---------- */
  const COURSE_NAME = { fa: 'Financial Accounting', word: 'Word', excel: 'Excel', macro: 'Macroeconomics', pol: 'Political Science', spa: 'Spanish', ccs: 'CCS', sgc: 'SGC', hub: 'Hub' };
  const MODE_NAME = { mcq: 'MCQ', exam: 'Exam', case: 'Case', explain: 'Explain' };
  const SERIES = { mcq: 1, exam: 2, case: 3, explain: 2 };   // a test type keeps its colour on every course
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); for (const k of kids) if (k != null) e.append(k); return e; };
  const hd = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const loc = () => document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB';
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const span = s => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
  const niceMax = v => [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720, 1440].find(x => x >= v) || Math.ceil(v / 60) * 60;
  const tip = $('dashTip'), dash = $('dash');
  function showTip(target, value, label) {   // the value leads, the label follows
    tip.replaceChildren(hd('b', null, value), hd('span', null, label)); tip.hidden = false;
    const r = target.getBoundingClientRect(), d = dash.getBoundingClientRect();
    tip.style.left = Math.max(0, Math.min(r.left + r.width / 2 - d.left - tip.offsetWidth / 2, d.width - tip.offsetWidth)) + 'px';
    tip.style.top = (r.top - d.top - tip.offsetHeight - 8) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };
  const hover = (el, value, label) => { el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', value + ', ' + label);
    for (const ev of ['pointerenter', 'focus']) el.addEventListener(ev, () => showTip(el, value, label)); for (const ev of ['pointerleave', 'blur']) el.addEventListener(ev, hideTip); };
  // each course's colour and letter, for its badge (identity only: the charts keep the validated palette)
  const TINT = { fa: ['#0f9d6b', 'FA'], word: ['#2b5fc4', 'W'], excel: ['#107c41', 'E'], macro: ['#d99a1e', 'M'], pol: ['#3d5cff', 'P'], spa: ['#e0552b', 'S'], hub: ['#7a8199', 'H'] };
  const ICON = {
    week: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    all: '<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5v2.2a4 4 0 0 0 1.6 3.2L12 11l2.4-2.1A4 4 0 0 0 16 5.7V3.5M8 20.5v-2.2a4 4 0 0 1 1.6-3.2L12 13l2.4 2.1a4 4 0 0 1 1.6 3.2v2.2"/>',
    done: '<circle cx="12" cy="12" r="8.5"/><path d="m8.6 12.2 2.3 2.3 4.6-4.8"/>',
    days: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>' };
  const icon = k => { const s = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }); s.innerHTML = ICON[k]; return s; };
  // a figure with its units set small: "3 h 08 min" keeps its text, the h and min are drawn smaller
  const figure = (cls, s) => { const b = hd('b', cls); for (const p of String(s).split(/(\d+)/)) if (p) b.append(/\d/.test(p) || !p.trim() ? p : hd('small', null, p)); return b; };
  const daySum = (time, k) => Object.values(time[dayKey(Date.now() - k * 864e5)] || {}).reduce((a, b) => a + b, 0);
  const dfmt = t => new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'short' });
  // a tile: icon, figure, then its label (the figures line up when a label wraps)
  function tile(ic, label, value, foot) {
    const t = hd('div', 'dash-tile lg'), i = hd('span', 'dash-ic'); i.append(icon(ic));
    t.append(i, figure('dash-tv', value), hd('span', 'dash-tl', label)); if (foot) t.append(foot); return t;
  }
  // the last 30 days as squares, oldest first, darker the longer you studied that day
  function strip(time) {
    const s = hd('span', 'dash-strip'); s.setAttribute('aria-hidden', 'true');
    for (let k = 29; k >= 0; k--) { const m = daySum(time, k) / 60, i = hd('i'); if (m > 0) i.className = m < 20 ? 'l1' : m < 60 ? 'l2' : 'l3'; s.append(i); }
    return s;
  }
  // minutes a day over 14 days: one series, columns from one baseline, the highest labelled at its cap
  function timeChart(host, time) {
    const days = [...Array(14)].map((_, k) => { const t = Date.now() - (13 - k) * 864e5, v = time[dayKey(t)] || {}; return { t, s: Object.values(v).reduce((a, b) => a + b, 0) }; });
    const W = Math.max(280, host.clientWidth || 600), H = 190, L = 38, B = 24, T = 18, pw = W - L - 6, ph = H - B - T;
    const top = niceMax(Math.max(...days.map(d => d.s / 60), 1)), y = m => T + ph - m / top * ph, band = pw / 14, cw = Math.min(24, band * .62);
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Minutes a day, the last 14 days' });
    for (const g of [0, top / 2, top]) svg.append(sv('line', { x1: L, x2: W - 6, y1: y(g), y2: y(g), class: 'dash-grid' }), sv('text', { x: L - 6, y: y(g) + 4, class: 'dash-ax', 'text-anchor': 'end' }, String(Math.round(g))));
    const best = days.reduce((b, d) => d.s > b.s ? d : b, days[0]);
    days.forEach((d, k) => {
      const m = d.s / 60, x = L + k * band + (band - cw) / 2, yy = y(m), h = T + ph - yy, r = Math.min(4, h);
      if (h > .5) svg.append(sv('path', { class: 'dash-col', style: '--k:' + k, d: `M${x},${T + ph}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + cw - r}Q${x + cw},${yy} ${x + cw},${yy + r}V${T + ph}Z` }));
      if (d === best && d.s >= 60) svg.append(sv('text', { x: x + cw / 2, y: yy - 5, class: 'dash-val', 'text-anchor': 'middle' }, String(Math.round(m))));
      if (k % 2 === 1 || k === 13) svg.append(sv('text', { x: x + cw / 2, y: H - 6, class: 'dash-ax', 'text-anchor': 'middle' }, String(new Date(d.t).getDate())));
      const hit = sv('rect', { x: L + k * band, y: T, width: band, height: ph, class: 'dash-hit' }); svg.append(hit);
      hover(hit, span(d.s), new Date(d.t).toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'short' }));
    });
    host.replaceChildren(svg);
  }
  // the admin's infographics (/api/stats?insights, totals only). Visitors a day: a line from the first day counted, the full days' average dashed, today as its end dot
  const niceCount = v => { for (let p = 1; ; p *= 10) for (const n of [4, 10, 20, 50]) if (n * p >= v) return n * p; };
  function daysChart(host, d) {
    const at = k => { const x = new Date(d.today + 'T12:00Z'); x.setUTCDate(x.getUTCDate() - k); return x; }, got = Object.fromEntries(d.days.map(x => [x.day, x.n]));
    const all = [...Array(30)].map((_, i) => { const t = at(29 - i), key = t.toISOString().slice(0, 10); return { t, i, key, n: got[key] || 0 }; });
    const from = all.findIndex(x => x.key in got), days = from < 0 ? [] : all.slice(from), full = days.slice(0, -1);   // before the first day counted: nothing known, so nothing drawn
    if (!days.length) { $('insDaysN').replaceChildren(); host.replaceChildren(hd('p', 'dash-empty', 'No visitors counted yet.')); return; }
    const avg = full.length ? full.reduce((s, x) => s + x.n, 0) / full.length : null;
    $('insDaysN').replaceChildren(...(avg == null ? [] : [hd('b', null, String(Math.round(avg))), hd('span', null, 'a day on average')]));
    const W = Math.max(280, host.clientWidth || 600), H = 190, L = 38, B = 24, T = 18, pw = W - L - 6, ph = H - B - T, band = pw / 30;
    const top = niceCount(Math.max(...days.map(x => x.n), 1)), y = n => T + ph - n / top * ph, x = i => L + (i + .5) * band, every = W < 480 ? 7 : 4;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': shown('Visitors a day, the last 30 days') });
    for (const g of [0, top / 2, top]) svg.append(sv('line', { x1: L, x2: W - 6, y1: y(g), y2: y(g), class: 'dash-grid' }), sv('text', { x: L - 6, y: y(g) + 4, class: 'dash-ax', 'text-anchor': 'end' }, String(g)));
    for (const a of all) if ((29 - a.i) % every === 0) svg.append(sv('text', { x: x(a.i), y: H - 6, class: 'dash-ax', 'text-anchor': a.i === 29 ? 'end' : 'middle' }, dfmt(a.t)));
    if (avg != null) svg.append(sv('line', { x1: L, x2: W - 6, y1: y(avg), y2: y(avg), class: 'dash-avg' }));
    if (days.length > 1) svg.append(sv('polyline', { class: 'dash-line s1', pathLength: 1, points: days.map(p => x(p.i) + ',' + y(p.n)).join(' ') }));
    const end = days[days.length - 1]; svg.append(sv('circle', { class: 'dash-dot s1', style: '--k:9', cx: x(end.i), cy: y(end.n), r: 4 }));
    for (const p of days) { const hit = sv('rect', { x: L + p.i * band, y: T, width: band, height: ph, class: 'dash-hit' }); svg.append(hit); hover(hit, String(p.n), p.t.toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'short' })); }
    host.replaceChildren(svg);
  }
  function insightBars(host, rows, none) {   // rows: [name, number, its text, colour or none]
    const max = Math.max(...rows.map(r => r[1]), 1);
    host.replaceChildren(...(rows.length ? rows.map(([label, n, text, tint], k) => {
      const r = hd('div', 'dash-bar'), name = hd('span', 'dash-bn'), track = hd('div', 'dash-track'), fill = hd('i');
      if (tint) { r.style.setProperty('--cc', tint); name.append(hd('i')); }
      fill.style.width = (n ? Math.max(2, n / max * 100) : 0) + '%'; fill.style.setProperty('--k', k);
      name.append(hd('span', null, label)); track.append(fill); r.append(name, track, hd('span', 'dash-bv', text)); return r; }) : [hd('p', 'dash-empty', none)]));
  }
  let insData = null;
  function drawInsights() {
    const d = insData; $('dashInsights').hidden = !d; if (!d) return;
    daysChart($('insDays'), d);
    insightBars($('insCourses'), d.courses.filter(c => c.s >= 30).map(c => [COURSE_NAME[c.course] || c.course, c.s, span(c.s), (TINT[c.course] || TINT.hub)[0]]), 'No study time counted yet.');
    insightBars($('insAud'), [['Daily visits, 7 days', d.visits], ['Accounts with saved progress', d.saved], ['Accounts active, 7 days', d.active], ['Notifications on', d.push]].map(([l, n]) => [l, n, String(n)]));
  }
  async function loadInsights() {   // when the dashboard opens, not on the visitors card's every-minute refresh
    const t = await RH.auth.token(), r = t ? await fetch('/api/stats?insights', { headers: { authorization: 'Bearer ' + t }, cache: 'no-store' }).catch(() => null) : null;
    insData = r && r.ok ? await r.json().catch(() => null) : null; drawInsights();
  }
  // the courses, longest time first: a bar each, the time at its end
  function byCourse(host, time) {
    const sum = {}; for (let k = 0; k < 14; k++) for (const [c, s] of Object.entries(time[dayKey(Date.now() - k * 864e5)] || {})) sum[c] = (sum[c] || 0) + s;
    const rows = Object.entries(sum).filter(([, s]) => s >= 30).sort((a, b) => b[1] - a[1]), max = rows.length ? rows[0][1] : 1;
    host.replaceChildren(...(rows.length ? rows.map(([c, s], k) => {
      const r = hd('div', 'dash-bar'), name = hd('span', 'dash-bn'), track = hd('div', 'dash-track'), fill = hd('i');
      r.style.setProperty('--cc', (TINT[c] || TINT.hub)[0]); fill.style.width = Math.max(2, s / max * 100) + '%'; fill.style.setProperty('--k', k);
      name.append(hd('i'), hd('span', null, COURSE_NAME[c] || c)); track.append(fill); r.append(name, track, hd('span', 'dash-bv', span(s))); return r; })
      : [hd('p', 'dash-empty', 'No time counted yet: it adds up while you study on the hub.')]));
  }
  const modeName = (c, m) => c === 'fa' && m === 'case' ? 'Full case' : MODE_NAME[m];
  // one course: its badge, name and record, the latest score and how it moved since the one before, the chart (drawn once
  // the card is on the page and has its width) and the same results as a table
  function resultCard(c, list) {
    const tosa = c === 'word' || c === 'excel', val = a => tosa ? a.s : Math.round(a.s / a.x * 100), fmt = n => tosa ? String(n) : n + '%';
    const modes = [...new Set(list.map(a => a.m))].sort((a, b) => SERIES[a] - SERIES[b]), [tint, letter] = TINT[c] || TINT.hub;
    const card = hd('article', 'dash-course'), head = hd('div', 'dash-ch'), badge = hd('span', 'dash-badge', letter), who = hd('div', 'dash-cn'), meta = hd('p', 'dash-cm');
    card.style.setProperty('--cc', tint); badge.setAttribute('aria-hidden', 'true');
    meta.append(hd('span', null, list.length === 1 ? '1 result' : list.length + ' results'), ' · ', hd('span', null, 'best score ' + fmt(Math.max(...list.map(val)))));
    who.append(hd('h4', null, COURSE_NAME[c] || c), meta); head.append(badge, who);
    if (modes.length > 1) { const lg = hd('div', 'dash-legend'); for (const m of modes) { const k = hd('span', 'dash-key s' + SERIES[m]); k.append(hd('i'), document.createTextNode(modeName(c, m))); lg.append(k); } head.append(lg); }
    const last = list[list.length - 1], prev = list.filter(a => a.m === last.m).at(-2), now = hd('div', 'dash-now'), big = hd('b', 'dash-big', fmt(val(last)));
    if (tosa) big.append(hd('small', null, ' / 1000'));
    now.append(big);
    if (prev && val(prev) !== val(last)) {
      const d = val(last) - val(prev), ch = hd('span', 'dash-delta ' + (d > 0 ? 'up' : 'down'));
      ch.title = 'Compared with the one before';
      ch.append(sv('svg', { viewBox: '0 0 12 12', 'aria-hidden': 'true' }, sv('path', { d: d > 0 ? 'M6 9.5V2.5M2.8 5.6 6 2.4l3.2 3.2' : 'M6 2.5v7M2.8 6.4 6 9.6l3.2-3.2' })), (d > 0 ? '+' : '−') + Math.abs(d) + ' pts');
      now.append(ch);
    }
    now.append(hd('span', 'dash-when', 'Latest: ' + modeName(c, last.m) + ', ' + dfmt(last.t)));
    const plot = hd('div', 'dash-plot'), det = hd('details', 'dash-table'), tb = hd('table'), tr = hd('tr');
    det.append(hd('summary', null, 'Show the results as a table'));
    for (const h of ['Date', 'Test', 'Score']) tr.append(hd('th', null, h)); tb.append(tr);
    for (const a of list.slice().reverse()) { const r = hd('tr'); r.append(hd('td', null, new Date(a.t).toLocaleDateString(loc())), hd('td', null, modeName(c, a.m)), hd('td', 'num', (tosa ? a.s + ' / 1000' : a.s + ' / ' + a.x) + (a.lv ? ' · ' + a.lv : ''))); tb.append(r); }
    det.append(tb); card.append(head, now, plot, det);
    return { card, draw: () => resultChart(plot, c, list, modes, tosa, val) };
  }
  // the chart: a line per test type over the dates, a dot per result, the last value labelled at the end
  function resultChart(host, c, list, modes, tosa, val) {
    const top = tosa ? 1000 : 100, W = Math.max(240, host.clientWidth || 400), H = 170, L = 40, R = 56, T = 14, B = 24, pw = W - L - R, ph = H - T - B;
    const t0 = list[0].t, t1 = list[list.length - 1].t, x = t => t1 === t0 ? L + pw / 2 : L + (t - t0) / (t1 - t0) * pw, y = v => T + ph - v / top * ph;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': (COURSE_NAME[c] || c) + ': results over time' });
    for (const g of [0, top / 2, top]) svg.append(sv('line', { x1: L, x2: L + pw, y1: y(g), y2: y(g), class: 'dash-grid' }), sv('text', { x: L - 6, y: y(g) + 4, class: 'dash-ax', 'text-anchor': 'end' }, tosa ? String(g) : g + '%'));
    svg.append(sv('text', { x: L, y: H - 6, class: 'dash-ax' }, dfmt(t0)));
    if (t1 !== t0) svg.append(sv('text', { x: L + pw, y: H - 6, class: 'dash-ax', 'text-anchor': 'end' }, dfmt(t1)));
    const ends = [];
    for (const m of modes) {
      const pts = list.filter(a => a.m === m), cls = 's' + SERIES[m];
      if (pts.length > 1) svg.append(sv('polyline', { class: 'dash-line ' + cls, pathLength: 1, points: pts.map(a => x(a.t) + ',' + y(val(a))).join(' ') }));
      pts.forEach((a, k) => {
        svg.append(sv('circle', { class: 'dash-dot ' + cls, style: '--k:' + k, cx: x(a.t), cy: y(val(a)), r: 4 }));
        const hit = sv('circle', { class: 'dash-hit', cx: x(a.t), cy: y(val(a)), r: 12 }); svg.append(hit);
        hover(hit, (tosa ? val(a) : val(a) + '%') + (a.lv ? ' · ' + a.lv : ''), modeName(c, m) + ' · ' + new Date(a.t).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }));
      });
      const last = pts[pts.length - 1]; ends.push({ y: y(val(last)), x: x(last.t), text: tosa ? String(val(last)) : val(last) + '%' });
    }
    // the last value at each line's end, unless two ends would collide (then the legend and the tooltips carry them)
    if (!ends.some((e, i) => ends.some((f, j) => j > i && Math.abs(e.y - f.y) < 14))) for (const e of ends) svg.append(sv('text', { x: e.x + 9, y: e.y + 4, class: 'dash-val' }, e.text));
    host.replaceChildren(svg);
  }
  let dashData = null, dashMsg = '', introT = 0;
  const dashNote = m => { dashMsg = m; drawDash(); };
  // the admin's card (visitors now and today): /api/stats answers 403 to every account but the admin's, so the card stays hidden for the others
  // the dropdown in the header, for the admin only: User info (what every account sees, its own progress) or Admin info (#dashOwner).
  // The same button and glass panel as Services: it drops under its button, as wide as the button and Log out together
  const viewBtn = $('dashView'), viewMenu = $('dashMenu'), viewItems = [...viewMenu.querySelectorAll('.svc-item')], owner = () => !$('dashOwner').hidden;
  let viewOpen = false, viewAnim = null;
  function viewPlace() {
    const a = viewBtn.getBoundingClientRect(), b = $('dashOut').getBoundingClientRect(), l = Math.min(a.left, b.left), r = Math.max(a.right, b.right);
    Object.assign(viewMenu.style, { left: l + 'px', top: a.bottom + 8 + 'px', width: r - l + 'px' });
  }
  function viewDrop(on) {
    if (on === viewOpen) return; viewOpen = on;
    viewBtn.setAttribute('aria-expanded', on); viewBtn.classList.toggle('open', on);
    if (viewAnim) { viewAnim.cancel(); viewAnim = null; }
    if (on) {
      viewMenu.hidden = false; viewPlace();
      if (!reduce) viewAnim = viewMenu.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out', fill: 'both' });
      setTimeout(() => { if (viewOpen) viewItems.find(i => i.getAttribute('aria-checked') === 'true').focus({ preventScroll: true }); }, 40);
    } else if (reduce) viewMenu.hidden = true;
    else { viewAnim = viewMenu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-in', fill: 'both' }); viewAnim.onfinish = () => { if (!viewOpen) viewMenu.hidden = true; }; }
  }
  viewBtn.addEventListener('click', () => viewDrop(!viewOpen));
  for (const it of viewItems) it.addEventListener('click', () => { viewDrop(false); viewBtn.focus({ preventScroll: true }); if (it.getAttribute('aria-checked') !== 'true') { dashShow(it.dataset.view); drawDash(); } });   // a chart takes its card's width: drawn once it shows
  viewMenu.addEventListener('keydown', e => {
    const k = viewItems.indexOf(document.activeElement), to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: viewItems.length - 1 }[e.key];
    if (to != null) { e.preventDefault(); viewItems[(to + viewItems.length) % viewItems.length].focus(); } else if (e.key === 'Tab') { e.preventDefault(); viewDrop(false); viewBtn.focus(); }
  });
  viewBtn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); viewDrop(true); } });
  addEventListener('pointerdown', e => { if (viewOpen && !viewMenu.contains(e.target) && !viewBtn.contains(e.target)) viewDrop(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && viewOpen) { e.stopImmediatePropagation(); viewDrop(false); viewBtn.focus(); } }, true);   // first, and alone: Escape also closes the hub's open page
  addEventListener('scroll', RH.frame(() => { if (viewOpen) viewPlace(); }), { capture: true, passive: true });   // the header scrolls with the page: the panel stays with its button
  addEventListener('resize', RH.frame(() => { if (viewOpen) viewPlace(); }), { passive: true });
  addEventListener('hashchange', () => viewDrop(false));
  function dashShow(v) {
    const own = v === 'admin'; for (const i of viewItems) i.setAttribute('aria-checked', String(i.dataset.view === v));
    viewBtn.querySelector('svg').innerHTML = viewItems[own ? 1 : 0].querySelector('svg').innerHTML; viewBtn.querySelector('span').textContent = own ? 'Admin info' : 'User info';
    $('dashOwner').hidden = !own; $('dashUser').hidden = own; $('dashH').textContent = own ? 'Your website' : 'Your progress'; hideTip();
  }
  const noAdmin = () => { viewDrop(false); $('dashPick').hidden = $('dashAdmin').hidden = $('dashPush').hidden = true; insData = null; dashShow('user'); };
  dashShow('user');   // the button's word and icon, for a visitor who arrives logged in
  async function adminCard() {
    const box = $('dashAdmin'), t = await RH.auth.token();
    const r = t ? await fetch('/api/stats', { headers: { authorization: 'Bearer ' + t }, cache: 'no-store' }).catch(() => null) : null;
    if (!t || (r && [401, 403].includes(r.status))) return noAdmin();
    if (!r || !r.ok) return;   // a passing failure: what shows stays
    $('dashPush').hidden = $('dashPick').hidden = false;
    const d = await r.json();
    $('adminNo').textContent = String(d.notnow.people); $('adminNoN').textContent = 'Clicks: ' + d.notnow.clicks + ' · this week: ' + d.notnow.week;
    $('adminDown').textContent = String(d.downloads.total); $('adminDownN').textContent = 'This week: ' + d.downloads.week;
    $('adminNow').textContent = String(d.now); $('adminToday').textContent = String(d.today); $('adminWeek').textContent = String(d.week); box.hidden = false;
  }
  setInterval(() => { if (owner()) adminCard(); }, 60000);
  /* ---- browser notifications for new big updates (hub/sw.js, /api/push) ---- */
  (() => {
    const row = $('pushRow'), seg = $('pushSeg'), msg = $('pushMsg'), key = row && row.dataset.vapid;
    const ok = !!key && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && /^https?:$/.test(location.protocol) && (location.protocol === 'https:' || location.hostname === 'localhost');
    if (!ok) return;
    row.hidden = false;
    const btns = [...seg.querySelectorAll('button')];
    const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let say = '', on = false;
    const draw = () => { msg.textContent = say ? shown(say) : ''; };
    const talk = t => { say = t; draw(); };
    // the switch shows the state: the thumb sits on On or Off, and the line under the title says it in words
    const set = v => { on = v; seg.classList.toggle('is-2', v); btns.forEach(b => b.setAttribute('aria-checked', String(!!+b.dataset.on === v))); talk(v ? 'On: you get a notification for each big update.' : 'Off: you will not be notified.'); };
    addEventListener('i18n:ready', draw);
    const reg = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready);
    const post = body => fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    set(false);
    navigator.serviceWorker.getRegistration('/sw.js').then(r => r && r.pushManager.getSubscription()).then(s => { if (s && Notification.permission === 'granted') set(true); }).catch(() => {});
    setTimeout(() => reg().catch(() => {}), 1500);   // the worker is ready by the time someone says yes
    // turn them on: the permission is asked first, straight from the click (some browsers show nothing otherwise), then the
    // subscription and the server. Returns a message when something is wrong, '' when it worked.
    async function turnOn() {
      if (Notification.permission === 'denied') return 'Notifications are blocked in your browser settings.';
      const asked = Notification.permission === 'granted' ? Promise.resolve('granted') : Notification.requestPermission();
      const r = await reg();
      if ((await asked) !== 'granted') return 'No notification was turned on.';
      const sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) });
      const res = await post({ action: 'subscribe', sub: sub.toJSON() });
      if (!res.ok) { await sub.unsubscribe(); throw 0; }
      set(true); return '';
    }
    async function turnOff() {
      const r = await reg(), cur = await r.pushManager.getSubscription();
      if (cur) { await post({ action: 'unsubscribe', endpoint: cur.endpoint }); await cur.unsubscribe(); }
      set(false);
    }
    seg.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || seg.classList.contains('busy')) return;
      const want = !!+b.dataset.on; if (want === on) return;
      seg.classList.add('busy');
      try {
        if (want) { const m = await turnOn(); if (m) { set(false); talk(m); } }
        else await turnOff();
      } catch (x) { set(on); talk('Could not change it. Try again.'); }
      seg.classList.remove('busy');
    });
    seg.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 0 : null; if (d !== null) { e.preventDefault(); btns[d].focus(); btns[d].click(); } });
    // the pop-up on the main screen: the Review & Contact button opens into it, once, a few seconds in, for someone who has not
    // decided. The answer is a reminder on this device (rh-push-v1), so it does not come back; the button closes it again.
    const KEY = 'rh-push-v1';
    const asked = () => { try { return !!localStorage.getItem(KEY) || !!sessionStorage.getItem(KEY); } catch (e) { return true; } };
    const mark = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { try { sessionStorage.setItem(KEY, '1'); } catch (x) {} } };
    async function offer() {
      const down = $('down');
      if (asked() || Notification.permission !== 'default' || document.documentElement.dataset.view !== 'hub' || !down || down.getClientRects().length === 0) return;
      const r = await navigator.serviceWorker.getRegistration('/sw.js').catch(() => null);
      if (r && await r.pushManager.getSubscription()) return;
      const box = document.createElement('div'); box.className = 'push-ask lg'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', shown('Notifications'));
      const ic = document.createElement('span'); ic.className = 'push-ic'; ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>';
      const h = document.createElement('b'); h.textContent = shown('Never miss an update');
      const p = document.createElement('p'); p.textContent = shown('Get a notification when a big update comes out.');
      const row = document.createElement('div'); row.className = 'push-ask-row';
      const yes = document.createElement('button'); yes.type = 'button'; yes.className = 'push-b primary'; yes.textContent = shown('Yes, notify me');
      const no = document.createElement('button'); no.type = 'button'; no.className = 'push-b'; no.textContent = shown('Not now');
      row.append(no, yes); const face = document.createElement('div'); face.className = 'push-face'; face.append(ic, h, p, row); box.append(face);
      const from = down.getBoundingClientRect();
      box.style.visibility = 'hidden'; box.style.width = from.width + 'px'; box.style.left = from.left + 'px'; box.style.transform = 'none'; document.body.append(box);   // as wide as the button it grows from
      const open = box.getBoundingClientRect();   // the open size, and the button it grows out of
      const to = { left: from.left, width: from.width, height: open.height, top: Math.max(8, from.bottom - open.height) };   // open upward from the button: both share the bottom edge
      const place = q => Object.assign(box.style, { left: q.left + 'px', top: q.top + 'px', width: q.width + 'px', height: q.height + 'px', bottom: 'auto', transform: 'none' });
      place(to); box.style.visibility = ''; down.style.visibility = 'hidden';
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const move = (from, to, ms, then) => { if (still) { if (then) then(); return; } box.animate([from, to], { duration: ms, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished.then(then || (() => {}), () => {}); };
      const away = { opacity: 0, transform: 'translate3d(0,8px,0) scale(.98)' }, there = { opacity: 1, transform: 'none' };
      box.style.transformOrigin = '50% 100%'; move(away, there, 260);
      let closing = false;
      const close = () => {
        if (closing) return; closing = true; mark();
        const back = () => { box.remove(); down.style.visibility = ''; };
        move(there, away, 160, back);
        setTimeout(back, still ? 0 : 700);   // whatever the animation does, the button is back
        document.removeEventListener('keydown', esc);
      };
      const esc = e => { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', esc);
      no.addEventListener('click', close);
      yes.addEventListener('click', async () => {
        yes.disabled = true; no.disabled = true;
        const m = await turnOn().catch(() => 'Could not turn notifications on. Try again.');   // the permission is asked inside this click
        h.textContent = shown(m ? 'Notifications' : 'All set'); p.textContent = shown(m || 'Notifications are on.');
        row.style.visibility = 'hidden';
        setTimeout(close, m ? 2400 : 1500);
      });
      setTimeout(() => yes.focus({ preventScroll: true }), still ? 0 : 520);
    }
    // one pop-up at a time (21 December 2026): the cookie choice comes first, and nothing else (a review dialog or card) may be up
    let tries = 0;
    const calm = () => { const c = document.querySelector('.cc'); return (!c || c.dataset.view === 'dot') && !document.querySelector('.fb-ask, .fb-ov'); };
    const later = () => { if (asked()) return; if (!calm() && ++tries < 90) return void setTimeout(later, 4000); offer().catch(() => {}); };
    setTimeout(later, 6000);
  })();
  // the admin's "Notify users" card: sends in batches until every subscriber has been pushed
  $('dashPushGo').addEventListener('click', async () => {
    const go = $('dashPushGo'), note = $('dashPushN'), title = $('dashPushTitle').value.trim(), body = $('dashPushBody').value.trim();
    if (!title) { note.textContent = shown('Write a title first.'); return; }
    if (!confirm(shown('Send this notification to everyone who turned them on?'))) return;
    go.disabled = true; let sent = 0, left = 1, first = true;
    try {
      while (left > 0) {
        const t = await RH.auth.token();
        const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify(first ? { action: 'send', title, body } : { action: 'send' }) });
        const d = await r.json(); if (!r.ok) throw new Error(d.message || 'Failed');
        first = false; sent += d.sent; left = d.remaining; note.textContent = shown('Sent to') + ' ' + sent + ' ' + shown('browsers') + (left ? ' · ' + left + ' ' + shown('to go') : '');
        if (!d.sent && !d.gone && !d.failed) break;
      }
    } catch (e) { note.textContent = e.message || shown('Failed'); }
    go.disabled = false;
  });
  function drawDash() {
    const u = RH.auth.user(); if (!u || !dashData) return;
    adminCard(); drawInsights();
    $('dashWho').textContent = u.name ? u.name + ' · ' + u.email : u.email;
    $('dashAv').textContent = (u.name ? u.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('') : u.email[0] || '').toUpperCase();
    const v = dashData, days = (a, b) => { let s = 0; for (let k = a; k < b; k++) s += daySum(v.time, k); return s; };
    const all = Object.values(v.time).reduce((s, d) => s + Object.values(d).reduce((a, b) => a + b, 0), 0);
    const first = Object.keys(v.time).filter(k => Object.values(v.time[k]).some(s => s > 0)).sort()[0];
    const came = [...Array(30)].filter((_, k) => daySum(v.time, k) > 0).length, recent = v.att.filter(a => a.t > Date.now() - 7 * 864e5).length;
    $('dashTiles').replaceChildren(
      tile('week', 'This week', span(days(0, 7)), hd('span', 'dash-ts', span(days(7, 14)) + ' last week')),
      tile('all', 'All time', span(all), first ? hd('span', 'dash-ts', 'since ' + dfmt(first + 'T12:00')) : null),
      tile('done', 'Tests finished', String(v.att.length), hd('span', 'dash-ts', recent + ' this week')),
      tile('days', 'Days you studied, the last 30', String(came), strip(v.time)));
    $('dashTotal').replaceChildren(figure(null, span(days(0, 14))), hd('span', null, 'in 14 days'));
    timeChart($('dashTime'), v.time); byCourse($('dashBy'), v.time);
    const per = {}; for (const a of v.att) (per[a.c] ||= []).push(a);
    const cards = ['fa', 'word', 'excel', 'macro', 'pol', 'spa'].filter(c => per[c]).map(c => resultCard(c, per[c].sort((a, b) => a.t - b.t)));
    $('dashRes').replaceChildren(...(cards.length ? cards.map(k => k.card) : [hd('p', 'dash-empty', 'No results yet. Finish an MCQ, an exam or a case: it shows here.')]));
    for (const k of cards) k.draw();
    $('dashSync').textContent = dashMsg || (v.synced ? 'Saved to your account: every device you log in on adds up here.' : 'Not synced right now: this shows this device only. It syncs when you are back online.');
    $('dashSync').classList.toggle('off', !v.synced);
  }
  async function loadDash() {   // opening: the charts grow in once
    if (!RH.auth.user()) return; insData = null; loadInsights(); dashData = await RH.progress.view();
    dash.classList.add('intro'); drawDash(); clearTimeout(introT); introT = setTimeout(() => dash.classList.remove('intro'), 1800);
  }
  function showAuth() {   // logged in: the dashboard; logged out (or choosing a new password): the card
    const on = !!RH.auth.user() && !resetting;
    acctView.dataset.auth = on ? 'in' : 'out'; if (!on) noAdmin();
    if (on && location.hash === '#account') loadDash();
  }
  addEventListener('rh:auth', showAuth);
  addEventListener('hashchange', () => { if (location.hash === '#account') showAuth(); });
  $('dashOut').addEventListener('click', async () => { dashMsg = ''; dashData = null; await RH.auth.logout(); setMode('login'); fld('email').focus(); });
  // a secret on the dashboard (asked on 3 November 2026): ↑ ↑ ↓ ↓ ← → ← → ↓ ↑ opens the review dialog's glass with one
  // question in nine languages, the page's own first. Each line is worded so that it does not guess who is reading
  const EGG = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'];
  const EGG_LINES = [   // [language, its own name for itself, the question]
    ['en', 'English', 'How did you even get there?'], ['fr', 'Français', 'Mais comment tu as fait pour arriver ici ?'],
    ['es', 'Español', '¿Pero cómo llegaste hasta aquí?'], ['it', 'Italiano', 'Ma come hai fatto ad arrivare fin qui?'],
    ['ru', 'Русский', 'Как вообще сюда можно попасть?'], ['ar', 'العربية', 'كيف وصلت إلى هنا أصلًا؟'],
    ['hi', 'हिन्दी', 'यहाँ तक कोई पहुँचता कैसे है?'], ['zh', '中文', '你到底是怎么到这里来的？'], ['ko', '한국어', '도대체 여기까지 어떻게 온 거야?']];
  let eggKeys = [];
  addEventListener('keydown', e => {
    if (root.dataset.view !== 'account' || acctView.dataset.auth !== 'in' || document.querySelector('.fb-ov') || e.target.closest?.('input, textarea, select')) return;
    eggKeys = eggKeys.concat(e.key).slice(-EGG.length);
    if (eggKeys.join() === EGG.join()) { eggKeys = []; egg(); }
  });
  function egg() {
    const back = document.activeElement, mine = document.documentElement.lang === 'fr' ? 'fr' : 'en';
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc, true); removeEventListener('hashchange', close); back && back.focus && back.focus({ preventScroll: true }); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const line = ([lang, name, text], i) => {
      const li = hd('li'); li.lang = lang; li.dir = lang === 'ar' ? 'rtl' : 'ltr'; li.style.setProperty('--i', i);
      li.append(hd('span', 'egg-lang', name), hd('b', '', text)); return li;
    };
    const [first] = EGG_LINES.filter(l => l[0] === mine), title = hd('h2', '', first[2]), x = hd('button', 'fb-x', '×');
    title.id = 'eggTitle'; title.lang = mine; title.dataset.noi18n = ''; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
    const list = hd('ul', 'egg-list'); list.dataset.noi18n = ''; list.append(...EGG_LINES.filter(l => l[0] !== mine).map(line));
    const head = hd('div', 'fb-dlg-head'), dlg = hd('div', 'fb-dlg'), ov = hd('div', 'fb-ov egg');
    head.append(title, x); dlg.append(head, list); ov.append(dlg);
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'eggTitle');
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    document.addEventListener('keydown', esc, true); addEventListener('hashchange', close);
    document.body.append(ov); x.focus();
  }
  // Delete my saved progress, Delete my account: each asks first, in the page, under the two links
  let asking = null;
  function confirmFirst(btn, question, yesText, act) {
    if (asking) return;
    const yes = hd('button', 'pill', yesText), no = hd('button', 'pill', 'Cancel'); yes.type = no.type = 'button';
    asking = hd('span', 'dash-ask'); asking.append(hd('span', null, question), yes, no);
    btn.parentNode.append(asking); no.focus();
    const close = () => { asking.remove(); asking = null; };
    no.onclick = () => { close(); btn.focus(); };
    yes.onclick = async () => { yes.disabled = no.disabled = true; await act(); close(); };
  }
  $('dashForget').addEventListener('click', e => confirmFirst(e.currentTarget, 'Delete every result and minute saved for this account and on this device?', 'Delete', async () => {
    const ok = await RH.progress.forget(); await loadDash(); dashNote(ok ? 'Your saved progress is deleted.' : 'Could not delete it right now. Try again later.');
  }));
  // the account is shared with the partner site (data-partner, from the build): deleting it closes it there too
  $('dashDelete').addEventListener('click', e => {
    const partner = e.currentTarget.dataset.partner;
    confirmFirst(e.currentTarget, partner ? 'Delete your account? It is also closed on ' + partner + ', and your saved progress is erased. You cannot undo this.'
      : 'Delete your account? Your saved progress is erased too. You cannot undo this.', 'Delete my account', async () => {
      try { await RH.auth.deleteAccount(); dashMsg = ''; dashData = null; setMode('login'); say('Your account is deleted.'); }
      catch (err) { dashNote(err.code === 'network' ? TELL.network : 'Could not delete your account right now. Try again later, or write to support@revision-hub.fr.'); }
    });
  });
  let dashRz = 0; addEventListener('resize', () => { clearTimeout(dashRz); dashRz = setTimeout(() => { if (acctView.dataset.auth === 'in' && root.dataset.view === 'account') drawDash(); }, 150); });
  setMode('login');
  if (mailLink && mailLink.type === 'recovery') { resetting = true; setMode('reset', true); say('Type your new password twice.'); }
  else if (mailLink) setMode('confirm');
  else if (googleBack !== null) {   // back from Google: trade the code for a session, then the dashboard
    working(true); say('Working…');
    RH.auth.exchange(googleBack)
      .then(() => { acctMsg.textContent = ''; showAuth(); })
      .catch(err => say(TELL[backError === 'otp_expired' ? 'expired' : ['network', 'off', 'busy'].includes(err.code) ? err.code : 'google']))
      .finally(() => working(false));
  }
  showAuth();

  // ---------- theme: CSS colours glide (base), the canvas cross-fades between its two atlases ----------
  const themeMeta = document.querySelector('meta[name=theme-color]');
  const syncMeta = m => { if (themeMeta) themeMeta.content = MOODS[m].room; };
  syncMeta(RH.theme.mood());
  addEventListener('rh:theme', e => {
    const to = e.detail.mood === 'day' ? 1 : 0;
    syncMeta(e.detail.mood);
    fade = { t0: performance.now(), from: mixT, to }; wake();
  });
  RH.mountThemeControl($('themeHost'));
  RH.mountLangControl($('langHost'));
  // Back to Main takes the width of English / French, whatever the language and the screen (not in the phones' capsule)
  {
    const lang = $('langHost'), main = document.querySelector('.maindock'), capsule = matchMedia('(max-width:699px)');
    const fit = () => { main.style.width = capsule.matches ? '' : lang.offsetWidth + 'px'; };
    if (main && window.ResizeObserver) new ResizeObserver(fit).observe(lang);
    capsule.addEventListener('change', fit); fit();
    // the middle of the top bar takes the width of Enter course too (the phones' capsule does in hub.css), dropping words
    // until its controls fit (.tight: Night / Day as icons, .tighter: Account and About too); when they never do, it keeps its own width
    const bar = document.querySelector('.topdock');
    const fitNow = () => {
      bar.classList.remove('tight', 'tighter'); bar.style.width = '';
      if (capsule.matches || !G) return;
      bar.style.width = (G.Wb - 2 * G.bp) + 'px';
      // too narrow: the bar overflows, or Account's or About's words overflow their equal cells
      // a word fits when it, the icon (18 px) and the gap (8 px) leave 2 px of air each side in its cell; layout widths,
      // not screen ones, since the page's arrival animation moves the bar while this runs
      const spills = e => { const t = e.querySelector('span'); return t.offsetWidth > 1 && t.offsetWidth + 18 + 8 + 4 > e.clientWidth; };
      const over = () => bar.scrollWidth > bar.clientWidth + 1 || spills($('accountLink')) || spills($('servicesLink'));
      for (const c of ['tight', 'tighter']) { if (!over()) break; bar.classList.add(c); }
      if (over()) { bar.classList.remove('tight', 'tighter'); bar.style.width = ''; }
    };
    // not while the language morph plays (a change of class then cancelled the morph in English, whose page loads first); base.js asks for one fit
    // (rh:fit-now) just before the morph takes its picture, so the new bar is already the right one, and again (rh:fit) when it ends
    const fitBar = () => { if (!root.classList.contains('rh-lang-vt')) fitNow(); };
    addEventListener('rh:fit-now', fitNow);
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(fitBar)); [...bar.children].forEach(k => ro.observe(k)); }
    addEventListener('resize', () => setTimeout(fitBar, 160)); capsule.addEventListener('change', fitBar); fitBar();   // after place() (120 ms)
    // again once the fonts and the translation are in: the words' widths change then
    if (document.fonts) document.fonts.ready.then(fitBar);
    addEventListener('load', fitBar); addEventListener('i18n:ready', fitBar); addEventListener('rh:fit', fitBar);
  }

  // ---------- render loop: follows the screen's refresh rate; sleeps once the room is still or melted ----------
  const K = 46, C = 2 * Math.sqrt(K), NROOM = unit(MOODS.night.room), DROOM = unit(MOODS.day.room);
  let last = performance.now(), t0 = last, raf = 0;
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (reduce) { offset = target; spd = 0; }
    else for (let left = dt; left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      spd += (K * (target - offset) - C * spd) * h; offset += spd * h;
    }
    const still = Math.abs(target - offset) < 0.0008 && Math.abs(spd) < 0.02 && !drag;
    if (still) { offset = target; spd = 0; }
    vel += (Math.min(Math.abs(spd) / 3, 1) - vel) * (reduce ? 1 : 0.08);
    if (fade) {
      const t = reduce ? 1 : Math.min((now - fade.t0) / 700, 1);
      mixT = fade.from + (fade.to - fade.from) * easeInOut(t);
      if (t >= 1) fade = null;
    }
    if (melt) {
      const t = reduce ? 1 : Math.min(Math.max((now - melt.t0) / melt.dur, 0), 1);
      dis = melt.from + (melt.to - melt.from) * easeInOut(t);
      if (t >= 1) melt = null;
    }
    const a = mod(Math.round(offset)); if (a !== active) setActive(a);
    stage.classList.toggle('moving', Math.abs(target - offset) > 0.004 || !!drag);
    const indStill = moveIndicator(dt);
    glow = glow.map((g, i) => g + (unit(COURSES[a].color)[i] - g) * Math.min(1, dt * 4));
    if (gl && !flat && !gl.isContextLost()) {
      const room = lerp3(NROOM, DROOM, mixT);
      gl.uniform3f(U.uRoom, room[0], room[1], room[2]); gl.uniform1f(U.uDay, mixT); gl.uniform1f(U.uMix, mixT);
      gl.uniform3f(U.uGlow, glow[0], glow[1], glow[2]);
      gl.uniform1f(U.uOff, mod(offset) * G.pitch);
      gl.uniform1f(U.uTime, reduce ? 0 : (now - t0) / 1000);
      gl.uniform1f(U.uVel, reduce ? 0 : vel);
      gl.uniform1f(U.uDis, dis);
      gl.uniform1f(U.uPop, reduce ? 99 : (now - popT) / 1000); gl.uniform2f(U.uPopC, popC[0], popC[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // the room ripples while it is in view; the melted backdrop behind the reviews is frozen
      if ((root.dataset.view === 'hub' && !reduce) || melt || fade || !still || !indStill) raf = requestAnimationFrame(frame);
    } else if (melt || fade || !still || !indStill) raf = requestAnimationFrame(frame);
  }

  // ---------- start: positions at once, the room as soon as WebGL is up, the cards once the fonts are in ----------
  place();
  setActive(mod(START));
  if (viewOf(location.hash) !== 'hub' && !returning) {
    // after a change of language only the blur or the morph plays: the view is already open behind it, nothing rises in
    const still = root.classList.contains('rh-lang-in') || root.classList.contains('rh-lang-vt');
    if (still) root.classList.add('rh-instant');
    showView(viewOf(location.hash), true);
    if (still) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('rh-instant')));
  }
  try { initGL(); sizeGL(); } catch (e) { gl = null; goFlat(); }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; goFlat(); });
  cv.addEventListener('webglcontextrestored', () => {
    try { initGL(); sizeGL(); buildAtlases(); flat = false; root.classList.remove('no-gl'); flatRow.replaceChildren(); wake(); } catch (e) {}
  });
  wake();
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { place(); sizeGL(); buildAtlases(); wake(); }, 120); });
  const fonts = ['900 40px "Archivo"', '600 16px "Familjen Grotesk"'];
  const fontsIn = Promise.all(fonts.map(f => document.fonts.load(f))).catch(() => {});
  const atlasesIn = Promise.race([fontsIn, new Promise(r => setTimeout(r, 2500))]).then(() => { buildAtlases(); wake(); });
  // if the fonts arrive after the time limit, paint the cards again with them
  fontsIn.then(() => { if (ready) { buildAtlases(); wake(); } });
  // the French dictionary can arrive after the first paint
  addEventListener('i18n:ready', () => { if (ready) { buildAtlases(); wake(); } });
  // Patch notes: each date is written in the page's language
  { const f = new Intl.DateTimeFormat(document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); document.querySelectorAll('.pn time[datetime]').forEach(t => { t.textContent = f.format(new Date(t.dateTime + 'T12:00:00Z')); }); }
  // Earlier patches: the button sits at the end of the card; the older patches unfold above it while the view follows the growing end
  { const b = document.getElementById('pnToggle'), f = document.getElementById('pnOlder'); if (b && f) b.addEventListener('click', () => {
    const on = !f.classList.contains('open'); f.classList.toggle('open', on); f.inert = !on; b.setAttribute('aria-expanded', String(on));
    if (on && !reduce) { const t0 = performance.now(), follow = () => { patches.scrollTop = patches.scrollHeight; if (performance.now() - t0 < 750) requestAnimationFrame(follow); }; follow(); }
    else if (on) patches.scrollTop = patches.scrollHeight; }); }
  root.classList.add('rh-placed');   // geometry and controls are in: the bar and the stage show (hub.css)
  // the veil (head script, hub.css) lifts once the fonts and the translation are in, the top bar is fitted again and
  // the room has drawn its first frame with the cards; the head script's own timer lifts it after 1.2 s at most
  if (window.rhUnveil) {
    const dict = root.classList.contains('i18n-wait') ? new Promise(r => addEventListener('i18n:ready', r, { once: true })) : 0;
    Promise.all([atlasesIn, document.fonts && document.fonts.ready, dict]).then(() => {
      dispatchEvent(new Event('rh:fit'));
      let n = 3; const lift = () => --n ? requestAnimationFrame(lift) : window.rhUnveil(); requestAnimationFrame(lift);   // fitted, drawn, then shown
    });
  }
})();
