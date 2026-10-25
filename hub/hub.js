// Revision Hub room: a WebGL corridor of courses (the middle card faces you, its neighbours melt into the
// screen corners), the course dock, Night/Day through RH.theme, and two views laid over the melted room:
// Review & Contact (#reviews) and Pricing (#pricing).
// Without WebGL the same room shows flat glass cards side by side.
(() => {
  const $ = id => document.getElementById(id);
  const COURSES = [
    // Political Science and Business Software take the places of CCS and SGC; ccs.html and sgc.html stay online, unlinked.
    // An href starting with # opens a view of the hub (Business Software: Word or Excel) instead of a page.
    { id: 'pol', course: 'Political Science', color: '#3d5cff', href: null, soon: 'Work in progress for now' },
    { id: 'fa', course: 'Financial Accounting', color: '#0f9d6b', href: 'accounting.html' },
    { id: 'bs', course: 'Business Software', color: '#c23a7c', href: '#software' },
    { id: 'macro', course: 'Macroeconomics', color: '#d99a1e', href: null, soon: 'Coming soon' },
  ];
  // the cards are painted, out of reach of the page translation: they ask for the visitor's language (i18n/i18n.js)
  const shown = s => window.uiT ? window.uiT(s) : s;
  const MOODS = {
    night: { room: '#0a0d1a', ink: '#f1f3fb', muted: '#a3abc6', day: 0 },
    day:   { room: '#e6e9f1', ink: '#10152a', muted: '#4f5873', day: 1 },
  };
  const LAST = 'rh-hub-v1';
  const N = COURSES.length, PAD = 48, BTN_H = 48;
  const root = document.documentElement, stage = $('stage'), more = $('more'), pricing = $('pricing'), account = $('account'), software = $('software'), cv = $('gl'), enterBtn = $('enterBtn'), live = $('live'), flatRow = $('flat');
  const reduce = RH.reduced;
  root.dataset.view = 'hub';
  if (navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chromium/.test(b.brand))) root.classList.add('refract');

  const remembered = () => { try { return (JSON.parse(localStorage.getItem(LAST)) || {}).last; } catch (e) { return null; } };
  const remember = id => { try { localStorage.setItem(LAST, JSON.stringify({ last: id })); } catch (e) {} };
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
  function geom() {
    const W = innerWidth, H = innerHeight, narrow = W < 700, short = H < 540 && W > H;
    const top = 14 + 44, T = short ? Math.max(40, Math.min(H * 0.12, 56)) : Math.min(Math.max(H * 0.15, 76), 160);
    let Wb = narrow ? Math.min(W * 0.64, 290) : Math.max(300, Math.min(W * 0.25, 400));
    const below = short ? 14 + 50 + 12 : 22 + 50 + 16 + 48 + 16, under = short ? 14 : 22;
    const Hb = short ? Math.max(150, H - top - T - below - 4) : Math.max(220, Math.min(Wb * (narrow ? 1.34 : 1.12), H - top - T - below - 8, H * 0.56));
    if (short) Wb = Math.min(Wb, Hb * 1.15);
    const group = T + 4 + Hb + under + 50, shift = short ? 0 : Math.max(0, (H - top - 80 - group) * 0.4);
    const cy = top + shift + T + 4 + Hb / 2, gap = narrow ? 10 : Math.max(22, W * 0.02);
    const x0 = Wb / 2 + gap, sMax = Math.max(cy, H - cy) * 1.12 / (Hb / 2);
    const titleFs = Math.round(Math.min(Math.max(Math.min(W * (narrow ? 0.135 : 0.085), T * 0.66), short ? 30 : 34), 104));
    return { W, H, Wb, Hb, cy, gap, x0, sMax, short, R: Math.min(30, Wb * 0.1), pitch: Wb + gap, bp: Math.round(Math.max(14, Math.min(Wb * 0.06, 22))),
             titleY: top + shift + T * 0.48, titleFs, dockY: cy + Hb / 2 + under + 25 };
  }
  // DOM positions only: runs at once, before fonts and WebGL are ready
  function place() {
    G = geom();
    stage.classList.toggle('short', G.short);
    const st = stage.style;
    st.setProperty('--title-y', G.titleY + 'px'); st.setProperty('--title-fs', G.titleFs + 'px');
    st.setProperty('--dock-y', G.dockY + 'px'); st.setProperty('--cy', G.cy + 'px'); st.setProperty('--bp', G.bp + 'px');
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
  const titleFont = (c, fs) => { if ('letterSpacing' in c) c.letterSpacing = (-0.03 * fs) + 'px'; c.font = `560 ${fs}px "Geist"`; };
  const plainFont = c => { if ('letterSpacing' in c) c.letterSpacing = '0px'; };
  const titleRoom = (h, bp) => h - bp - BTN_H - 10 - bp;   // height left above the button
  function titleSize(c, w, h, bp) {
    const inner = w * 0.84, room = titleRoom(h, bp);
    let fs = Math.round(Math.min(w * 0.15, 56));
    for (; fs > 18; fs--) {
      titleFont(c, fs);
      if (COURSES.every(k => { const ls = wrapText(c, shown(k.course), inner); return ls.every(l => c.measureText(l).width <= inner) && ls.length * fs * 1.08 <= room * 0.82; })) break;
    }
    plainFont(c); return fs;
  }
  // the same glass pill the HTML button draws, so a card looks identical whether it is in the middle or on a wall
  function drawPill(c, x, y, w, h, label, md, open) {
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
    c.font = '600 16px "Geist"'; c.fillStyle = open ? md.ink : md.muted;
    const tw = c.measureText(label).width;   // a long label ("Not available at the moment") shrinks to fit a narrow card
    if (tw > w - 28) c.font = `600 ${Math.floor(16 * (w - 28) / tw)}px "Geist"`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, y + h / 2 + 1);
    plainFont(c);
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
    const lines = wrapText(c, shown(k.course), w * 0.84), lh = fs * 1.08;
    let y = bp + (titleRoom(h, bp) - lines.length * lh) / 2;
    c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = md.ink;
    for (const l of lines) { c.fillText(l, w / 2, y); y += lh; }
    plainFont(c);
    drawPill(c, bp, h - bp - BTN_H, w - 2 * bp, BTN_H, shown(k.href ? 'Enter course' : k.soon), md, !!k.href);
    c.textAlign = 'left';
  }

  // ---------- WebGL ----------
  const FS_BODY = `
uniform vec2 uRes; uniform float uDpr, uTs, uCy, uWb, uHb, uR, uX0, uSMax, uPitch, uN, uOff, uTime, uVel, uPad, uDay, uMix, uDis, uPop;
uniform vec2 uCell, uAtlas, uPopC; uniform sampler2D uTexN, uTexD; uniform vec3 uRoom, uGlow;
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
  vec2 c = vec2(i*uCell.x + uPad + lx + uWb*0.5, uPad + s.y + uHb*0.5);
  c.x = clamp(c.x, i*uCell.x + 1.0, (i + 1.0)*uCell.x - 1.0);
  c.y = clamp(c.y, 1.0, uCell.y - 1.0);
  float cov = clamp(0.5 - boxSd(lx, s.y)/aa, 0.0, 1.0);
  return tint(c/uAtlas, baseLod + bias)*cov;
}
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y)/uDpr;
  vec2 p = fc - vec2(uRes.x*0.5, uCy);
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
  vec2 q = p/vec2(uRes.x*0.46, uRes.y*0.42);
  float glow = exp(-dot(q, q)*1.3);
  vec3 bg = mix(uRoom, uGlow, glow*mix(0.36, 0.24, uDay));
  vec3 outc = bg*(1.0 - col.a) + col.rgb + vec3(rim + caus - shade + popLight);
  outc = mix(outc, uRoom, uDis*0.55);
  FRAG = vec4(outc, 1.0);
}`;
  const UNIFORMS = ['uRes', 'uDpr', 'uTs', 'uCy', 'uWb', 'uHb', 'uR', 'uX0', 'uSMax', 'uPitch', 'uN', 'uOff', 'uTime', 'uVel', 'uPad', 'uDay', 'uMix', 'uDis', 'uPop', 'uPopC', 'uCell', 'uAtlas', 'uTexN', 'uTexD', 'uRoom', 'uGlow'];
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
    g.uniform2f(U.uCell, 1, 1); g.uniform2f(U.uAtlas, 1, 1); g.uniform1f(U.uPad, PAD); g.uniform1f(U.uTs, 0);
    gl = g;
  }
  const pot = v => 2 ** Math.ceil(Math.log2(Math.max(1, v)));
  function paintAtlas(cvs, md, cw, ch, ts) {
    cvs.width = pot(Math.ceil(N * cw * ts)); cvs.height = pot(Math.ceil(ch * ts));
    const c = cvs.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cvs.width, cvs.height); c.setTransform(ts, 0, 0, ts, 0, 0);
    const fs = titleSize(c, G.Wb, G.Hb, G.bp);
    COURSES.forEach((k, i) => { c.save(); c.translate(i * cw + PAD, PAD); drawCard(c, k, G.Wb, G.Hb, fs, md, G.bp); c.restore(); });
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
    while ((pot(N * cw * ts) > max || pot(ch * ts) > max) && ts > 0.5) ts -= 0.25;
    paintAtlas(atlases.night, MOODS.night, cw, ch, ts); upload(texs.night, atlases.night, 0);
    paintAtlas(atlases.day, MOODS.day, cw, ch, ts); upload(texs.day, atlases.day, 1);
    gl.uniform2f(U.uCell, cw, ch); gl.uniform2f(U.uAtlas, atlases.night.width / ts, atlases.night.height / ts);
    gl.uniform1f(U.uTs, ts); atlasTs = ts; ready = true;
  }
  function sizeGL() {
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(G.W * dpr); cv.height = Math.round(G.H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uRes, G.W, G.H); gl.uniform1f(U.uDpr, cv.width / G.W);
    gl.uniform1f(U.uCy, G.cy); gl.uniform1f(U.uWb, G.Wb); gl.uniform1f(U.uHb, G.Hb); gl.uniform1f(U.uR, G.R); gl.uniform1f(U.uX0, G.x0);
    gl.uniform1f(U.uSMax, G.sMax); gl.uniform1f(U.uPitch, G.pitch); gl.uniform1f(U.uN, N);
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
        b = document.createElement('a'); b.href = k.href; b.className = 'pill lg irid'; b.textContent = 'Enter course'; b.setAttribute('aria-label', 'Enter ' + k.course);
        b.onclick = e => {
          if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { remember(k.id); return; }
          e.preventDefault();
          if (k.href[0] === '#') { openView(k.href.slice(1)); return; }
          root.classList.add('rh-leaving'); RH.go(k.href, { course: k.id, delay: reduce ? 0 : 500 });
        };
      }
      else { b = document.createElement('button'); b.type = 'button'; b.className = 'pill lg'; b.disabled = true; b.textContent = k.soon; b.setAttribute('aria-label', k.course + ', ' + k.soon.toLowerCase()); }
      card.append(h, b); card.dataset.i = i; return card;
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
    });
  }

  // ---------- carousel state ----------
  const wrap = v => ((v + N / 2) % N + N) % N - N / 2;
  const mod = v => ((v % N) + N) % N;
  const track = $('track'), ind = $('ind'), SLOT = 36;
  const dots = COURSES.map((k, i) => {
    const b = document.createElement('button'); b.className = 'dot'; b.type = 'button';
    b.setAttribute('aria-label', 'Show ' + k.course); b.style.setProperty('--dc', k.color); b.append(document.createElement('i'));
    b.onclick = () => goTo(i); track.append(b); return b;
  });
  let glow = unit(COURSES[START].color);
  function setActive(a) {
    active = a;
    const k = COURSES[a];
    dots.forEach((d, i) => d.setAttribute('aria-current', i === a ? 'true' : 'false'));
    enterBtn.hidden = !k.href;   // the courses not open yet: the card's own label shows (Work in progress / Coming soon), nothing to enter
    if (k.href) enterBtn.href = k.href;
    enterBtn.setAttribute('aria-label', 'Enter ' + k.course);
    root.style.setProperty('--rh-accent', k.color);
    live.textContent = k.course + (k.href ? '' : ', ' + k.soon.toLowerCase()) + '. Course ' + (a + 1) + ' of ' + N + '.';
    if (flat) {
      const c = flatRow.children[a], mid = flatRow.scrollLeft + flatRow.clientWidth / 2;
      if (c && Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) > 4) c.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  // The bubble follows the carousel. Between the last course and the first it sweeps back across
  // the whole dock instead of vanishing on one side; its own springy lag makes it stretch and wobble.
  let indX = null, indV = 0;
  const IK = 420, IC = 2 * Math.sqrt(IK) * 0.6;
  function moveIndicator(dt) {
    const m = mod(offset), lastDot = N - 1;
    const pos = m <= lastDot ? m : lastDot * (N - m);
    const tx = SLOT / 2 + SLOT * pos;
    if (indX === null || reduce) { indX = tx; indV = 0; }
    else for (let left = dt; left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      indV += (IK * (tx - indX) - IC * indV) * h; indX += indV * h;
    }
    const i0 = Math.floor(m) % N, c = mix(COURSES[i0].color, COURSES[(i0 + 1) % N].color, m - Math.floor(m));
    const sp = Math.abs(indV), sx = 1 + Math.min(sp / 380, 0.9), sy = 1 - Math.min(sp / 2600, 0.22);
    ind.style.transform = `translateX(${indX.toFixed(2)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    ind.style.setProperty('--c1', css(c));
    ind.style.setProperty('--c2', css(c.map(v => Math.round(v + (255 - v) * 0.45))));
    return Math.abs(tx - indX) < 0.05 && Math.abs(indV) < 1;
  }
  // a dot goes straight to its course, in the dots' own order (the arrows are the ones that loop round)
  const goTo = i => { const base = Math.round(target); target = base + (i - mod(base)); wake(); };
  const step = d => { target = Math.round(target) + d; wake(); };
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
  const UI = '.dock,.down,.enter-btn';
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

  // ---------- views: the room melts, Review & Contact, Pricing or Account surfaces on top (no page scroll in between) ----------
  const PANES = { more, pricing, account, software }, BACK = { more: 'backUp', pricing: 'priceBack', account: 'acctBack', software: 'swBack' };
  const OPENER = { more: 'down', pricing: 'pricingLink', account: 'accountLink', software: 'enterBtn' };   // where focus goes back to
  function showView(v, instant) {
    const was = root.dataset.view;
    if (was === v) return;
    root.dataset.view = v;
    const away = v !== 'hub';
    stage.inert = away;
    for (const k in PANES) PANES[k].inert = k !== v;
    // going to a view: the room pushes in and melts while the view waits; coming back: the view sinks away first.
    // From one view to the other the room stays melted.
    if (instant) { dis = away ? 1 : 0; melt = null; }
    else if (away !== (was !== 'hub')) melt = { t0: performance.now() + (away ? 0 : 250), dur: away ? 1000 : 1200, from: dis, to: away ? 1 : 0 };
    if (away) PANES[v].scrollTop = 0;
    wake();
    if (!instant) setTimeout(() => $(away ? BACK[v] : OPENER[was]).focus({ preventScroll: true }), reduce ? 0 : away ? 900 : 1400);
  }
  // cascade order inside each view: in from the top, out from the bottom
  for (const k in PANES) {
    const anim = [...PANES[k].querySelectorAll('[data-anim]')];
    anim.forEach((el, i) => { el.style.setProperty('--i', i); el.style.setProperty('--k', anim.length - 1 - i); });
  }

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
    e.preventDefault(); pop(enterBtn, e);
    if (k.href[0] === '#') openView(k.href.slice(1)); else leave(k);   // the room melts while the button bounces (Business Software: its Word / Excel view)
  };
  // Enter course: as for Review & Contact, the controls lift away and the room melts; then the course opens
  let leaving = false;
  function leave(k) {
    leaving = true; stage.inert = true; root.classList.add('rh-leaving');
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
  // then settles like Back to Course; on a view's link (#pricing…) the room stays melted and the view rises in
  const returning = root.classList.contains('rh-returning');
  if (returning) {
    dis = 1;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.remove('rh-returning');
      const v = viewOf(location.hash);
      if (v !== 'hub') showView(v);
      else { melt = { t0: performance.now() + 250, dur: 1200, from: 1, to: 0 }; wake(); }
    }));
  }
  // #reviews is the Review & Contact view, #pricing the Pricing view, #account the Account view, #software Business
  // Software's Word / Excel: a link or a reload opens them, and the browser Back button closes them
  let pushed = false;
  const viewOf = h => ({ '#reviews': 'more', '#pricing': 'pricing', '#account': 'account', '#software': 'software' })[h] || 'hub';
  function openView(v) { if (root.dataset.view !== v) { pushed = true; location.hash = v; } }
  addEventListener('hashchange', () => showView(viewOf(location.hash)));
  $('down').onclick = () => { pushed = true; location.hash = 'reviews'; };
  for (const [id, v] of [['pricingLink', 'pricing'], ['accountLink', 'account']])
    $(id).addEventListener('click', e => { e.preventDefault(); openView(v); });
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
  for (const k in BACK) $(BACK[k]).onclick = backToRoom;
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.dataset.view !== 'hub' && !document.querySelector('.fb-ov')) backToRoom(); });

  const shareBtn = $('hubShare'), shareMsg = $('hubMsg');
  shareBtn.addEventListener('click', async () => {
    const url = location.origin + location.pathname.replace(/[^/]*$/, '');
    try { window.trackEvent && window.trackEvent('share-hub', 'Share: hub button'); } catch (e) {}
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'Revision sites', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); shareMsg.textContent = 'Link copied: paste it in a message.'; }
    catch (e) { shareMsg.textContent = 'Copy this link: ' + url; }
  });

  // ---------- Account: log in or register on one card. Accounts are not open yet: nothing typed is sent or kept ----------
  const acct = $('acctCard'), acctMode = $('acctMode'), acctMsg = $('acctMsg');
  const setMode = m => {
    acct.dataset.mode = m;
    acctMode.classList.toggle('is-2', m === 'register');
    acctMode.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
    $('acctNameRow').inert = m !== 'register';
    acctMsg.textContent = '';
  };
  acctMode.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  acctMode.addEventListener('keydown', e => {
    const m = e.key === 'ArrowLeft' ? 'login' : e.key === 'ArrowRight' ? 'register' : null;
    if (m) { e.preventDefault(); setMode(m); acctMode.querySelector(`[data-mode=${m}]`).focus(); }
  });
  $('acctForm').addEventListener('submit', e => {
    e.preventDefault();
    acctMsg.textContent = '';   // said again on every try
    requestAnimationFrame(() => { acctMsg.textContent = 'Accounts open soon. Nothing you typed was sent or saved.'; });
  });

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
    // after a change of language only the blur plays: the view is already open behind it, nothing rises in
    const still = root.classList.contains('rh-lang-in');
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
  const fonts = ['600 40px "Geist"', '560 40px "Geist"', '600 16px "Geist"'];
  const fontsIn = Promise.all(fonts.map(f => document.fonts.load(f))).catch(() => {});
  Promise.race([fontsIn, new Promise(r => setTimeout(r, 2500))]).then(() => { buildAtlases(); wake(); });
  // if the fonts arrive after the time limit, paint the cards again with them
  fontsIn.then(() => { if (ready) { buildAtlases(); wake(); } });
  // the French dictionary can arrive after the first paint
  addEventListener('i18n:ready', () => { if (ready) { buildAtlases(); wake(); } });
})();
