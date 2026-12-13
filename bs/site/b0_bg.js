/* the picture behind Word and Excel, turned into a dither (ordered Bayer 4x4) like the other courses. The pictures are the user's own (grey levels, 320x180, in b0_word_img.js and b0_excel_img.js);
   without them a drawn one is used. Word: sheets of paper with their text and a table over a blue ground. Excel: a spreadsheet with its grid, a bar chart and a pie, on green.
   Three tones, as everywhere: the darkest parts take charcoal, the middle the software's colour, the lightest white. By day the dark parts of the
   picture take the dense dots on the pale room; at Night the lit parts do. It fades out in an irregular shape, under the header too.
   Behind the content (z-index -1). Drawn once, with no motion. */
(function bsDither() {
  const APP_ = '{{APP}}';
  const W0 = 320, H0 = 180;
  /* ---------- the picture: a luminance map, 1 = white, 0.1 = charcoal, 0.3 = the software's colour ---------- */
  const L = new Float32Array(W0 * H0).fill(1);
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const put = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W0 && y < H0) L[y * W0 + x] = v; };
  const rect = (x0, y0, x1, y1, v) => { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H0, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W0, x1); x++) L[y * W0 + x] = v; };
  const frame = (x0, y0, x1, y1, v) => { rect(x0, y0, x1, y0 + 1.2, v); rect(x0, y1 - 1.2, x1, y1, v); rect(x0, y0, x0 + 1.2, y1, v); rect(x1 - 1.2, y0, x1, y1, v); };
  // a rotated area: fn(u, v) is called for each pixel inside it with the local coordinates (u across, v down, from the centre)
  function turned(cx, cy, w, h, deg, fn) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), R = Math.hypot(w, h) / 2 + 2;
    for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H0, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W0, cx + R); x++) {
      const dx = x - cx, dy = y - cy, u = dx * c + dy * s, v = -dx * s + dy * c;
      if (Math.abs(u) <= w / 2 && Math.abs(v) <= h / 2) { const r = fn(u, v); if (r != null) L[y * W0 + x] = r; }
    }
  }
  const disc = (cx, cy, r, v) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) put(x, y, v); };
  const line = (x0, y0, x1, y1, v, t = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t / 2, v); };

  // a ground that thickens downwards: from white at y0 to the software's colour at the bottom (drawn first, the objects go over it)
  function ground(y0) { for (let y = y0; y < H0; y++) { const t = (y - y0) / (H0 - y0), v = 1 - 0.7 * t * t * (3 - 2 * t); for (let x = 0; x < W0; x++) L[y * W0 + x] = v + (hash(x * 3 + y * 7) - 0.5) * 0.06; } }
  function word() {
    ground(70);   // the ground: the software's colour, fading up into the paper
    // three sheets of paper, a little turned, with a heading, lines of text and a table on the middle one
    const sheet = (cx, cy, w, h, deg, seed, table) => turned(cx, cy, w, h, deg, (u, v) => {
      const eu = u + w / 2, ev = v + h / 2;
      if (eu < 1.3 || eu > w - 1.3 || ev < 1.3 || ev > h - 1.3) return 0.1;
      if (ev > 7 && ev < 12 && eu > 8 && eu < w * 0.55) return 0.1;   // the heading
      if (table && ev > 54 && ev < 86 && eu > 8 && eu < w - 8) {   // a table: grid and a shaded header row
        const gx = (eu - 8) % ((w - 16) / 3), gy = (ev - 54) % 8;
        if (ev < 62) return 0.3;
        return gx < 1.2 || gy < 1.2 || eu > w - 9.2 || ev > 85 ? 0.1 : 0.95;
      }
      const row = Math.floor((ev - 18) / 6.5), f = (ev - 18) - row * 6.5;
      if (row >= 0 && f < 2.4 && eu > 8 && eu < w - 8 - hash(seed + row) * 24 && !(table && ev > 50 && ev < 90)) return row % 7 === 6 ? 0.95 : 0.3;
      return 0.95;
    });
    sheet(86, 108, 82, 112, -9, 3, false);
    sheet(244, 112, 82, 112, 8, 11, false);
    sheet(165, 100, 96, 128, -1.5, 7, true);
    // a cursor and a few marks over the middle sheet, like text being typed
    rect(196, 66, 197.6, 76, 0.1);
  }
  function excel() {
    ground(80);
    // the spreadsheet: a grid of cells, the column letters and row numbers shaded, a selected range, numbers as short bars
    turned(150, 92, 232, 124, -3.5, (u, v) => {
      const eu = u + 116, ev = v + 62;
      if (eu < 1.3 || eu > 230.7 || ev < 1.3 || ev > 122.7) return 0.1;
      if (ev < 9 || eu < 14) return 0.3;   // the headers
      const cx = Math.floor((eu - 14) / 31), cy = Math.floor((ev - 9) / 9.5), fx = (eu - 14) - cx * 31, fy = (ev - 9) - cy * 9.5;
      if (fx < 0.9 || fy < 0.9) return 0.3;   // the grid
      if (cx >= 2 && cx <= 4 && cy >= 3 && cy <= 6) return fx < 1.8 || fy < 1.8 || fx > 29.6 || fy > 8.4 ? 0.1 : 0.55;   // the selected range
      if (cy < 11 && fx > 4 && fx < 4 + 8 + hash(cx * 17 + cy) * 15 && fy > 3 && fy < 6) return 0.1;   // a value
      return 0.95;
    });
    // a bar chart in a white card over the lower right, and a pie over the lower left
    turned(238, 118, 78, 56, 4, (u, v) => {
      const eu = u + 39, ev = v + 28;
      if (eu < 1.3 || eu > 76.7 || ev < 1.3 || ev > 54.7) return 0.1;
      const k = Math.floor((eu - 8) / 12), top = 48 - [14, 22, 17, 30, 38][k] || 0;
      if (k >= 0 && k < 5 && (eu - 8) % 12 < 9 && ev > top && ev < 49) return k === 4 ? 0.1 : 0.3;
      return ev > 48 && ev < 49.4 ? 0.1 : 0.95;
    });
    turned(76, 126, 56, 56, -6, (u, v) => {
      const r = Math.hypot(u, v);
      if (r > 27) return 0.95;
      if (r > 25.6) return 0.1;
      const a = (Math.atan2(v, u) + Math.PI) / (2 * Math.PI);
      return a < 0.18 ? 0.1 : a < 0.5 ? 0.3 : 0.95;
    });
    line(16, 152, 60, 138, 0.1, 1.2);
  }
  if (window.BS_BG) {   // the supplied picture (b0_word_img.js / b0_excel_img.js: grey levels); the drawn one above is the fallback
    const E = window.BS_BG, bin = atob(E.b64);
    for (let k = 0; k < W0 * H0; k++) L[k] = bin.charCodeAt(k) / 255;
  } else (APP_ === 'excel' ? excel : word)();

  /* ---------- the dither ---------- */
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.95';
  document.body.prepend(cv);
  document.body.style.position = 'relative';
  document.body.style.zIndex = '0';
  const g = cv.getContext('2d');
  const off = document.createElement('canvas');
  const og = off.getContext('2d');
  const CELL = 2;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const WHITE = [255, 255, 255];
  const MAIN = APP_ === 'excel' ? [16, 124, 65] : [43, 95, 196], MAIN_NIGHT = APP_ === 'excel' ? [70, 205, 125] : [120, 170, 255];   // the software's own colour: deep on the pale Day room, bright at Night
  const CONTRAST = [38, 44, 54], CONTRAST_NIGHT = [118, 128, 146];   // charcoal, for the darkest parts
  let cols = 0, rows = 0, img = null, mask = null, tone = null, rt = 0, night = false;
  const smooth = t => t * t * (3 - 2 * t);
  const clamp01 = t => Math.min(1, Math.max(0, t));
  const G = new Float32Array(W0 * H0);
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
    const xl = Math.max(0, x - 1), xr = Math.min(W0 - 1, x + 1), yu = Math.max(0, y - 1), yd = Math.min(H0 - 1, y + 1);
    G[y * W0 + x] = Math.abs(L[y * W0 + xr] - L[y * W0 + xl]) + Math.abs(L[yd * W0 + x] - L[yu * W0 + x]);
  }
  // the picture covers the screen (centred, as object-fit: cover); each cell takes its nearest picture pixel
  function picture() {
    const Wp = cols * CELL, Hp = rows * CELL;
    const s = Math.max(Wp / W0, Hp / H0), ox = (Wp - W0 * s) / 2, oy = (Hp - H0 * s) / 2;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const X = (x + 0.5) * CELL, Y = (y + 0.5) * CELL;
        const ix = Math.min(W0 - 1, Math.max(0, Math.floor((X - ox) / s)));
        const iy = Math.min(H0 - 1, Math.max(0, Math.floor((Y - oy) / s)));
        const k = iy * W0 + ix;
        const lum = L[k], grad = G[k];
        const l = clamp01((lum - 0.08) / 0.7);
        const base = night ? Math.pow(smooth(clamp01((l - 0.3) / 0.6)), 1.7) * 0.5 : Math.pow(1 - l, 2.2) * 0.95;   // at Night only the lit parts glow, the dark of the picture stays the room: no grey static under the cards
        const edge = clamp01((grad - 0.04) * 4) * (night ? 0.3 * clamp01((l - 0.15) / 0.4) : 0.95);
        const u = (X - Wp / 2) / (Wp * 0.56), v = (Y - Hp / 2) / (Hp * 0.6);
        const r = Math.hypot(u, v) * (1 + 0.05 * Math.sin(3 * Math.atan2(v, u) + 1.3));
        const fe = 1 - smooth(clamp01((r - 0.98) / 0.5));
        const ramp = 200 + 60 * Math.sin(X * 0.011 + 1.1) + 35 * Math.sin(X * 0.029 + 0.4) + 20 * Math.sin(X * 0.067);
        const ft = smooth(clamp01((Y - 60) / ramp));
        const c = y * cols + x;
        mask[c] = Math.max(base, edge) * fe * ft;
        tone[c] = l;
      }
    }
  }
  function draw() {
    const d = img.data, main = night ? MAIN_NIGHT : MAIN, dark = night ? CONTRAST_NIGHT : CONTRAST;
    const dim = main.map(v => Math.round(v * 0.42)), bright = main.map(v => Math.round(v * 0.8 + 30));   // Night: the software's colour, deep in the middle tones and brighter in the highlights (no grey, nothing pale: the cards' text sits over it)
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = y * cols + x;
        const v = Math.min(1, mask[c]);
        const thr = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        const i = c * 4;
        if (v > thr) {
          const t = tone[c], col = night ? (t < 0.55 ? dim : bright) : t < 0.2 ? dark : t < 0.5 ? main : WHITE;
          d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        } else d[i + 3] = 0;
      }
    }
    og.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(off, 0, 0, cols * CELL, rows * CELL);
  }
  function size() {
    night = document.documentElement.getAttribute('data-mood') === 'night';
    cv.width = innerWidth;
    cv.height = innerHeight;
    cols = Math.ceil(innerWidth / CELL);
    rows = Math.ceil(innerHeight / CELL);
    off.width = cols;
    off.height = rows;
    img = og.createImageData(cols, rows);
    mask = new Float32Array(cols * rows);
    tone = new Float32Array(cols * rows).fill(0.5);
    picture();
    draw();
  }
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 150); });
  new MutationObserver(() => { clearTimeout(rt); rt = setTimeout(size, 30); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mood'] });
  size();
})();
