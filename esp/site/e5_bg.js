/* the background of Spanish: the Sagrada Familia as a dither (ordered Bayer 4x4, cell 2), the same method as Political Science's hemicycle
   (pol/site/p5_bg.js): drawn once, no motion, so reduced motion needs nothing. In the course colour and white. By day the dark parts take
   dense coral dots on the pale room; at Night the lit parts (the golden towers, the sunset sky) take dense white dots on the dark room.
   Shape edges take dots too. It fades out in an irregular oval and under the header. The data is in e4_photo.js. Behind the content (z-index -1). */
(function spaDither() {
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
  // the course colour is the page's --app token; at Night it is lifted toward white, as Political Science lifts its blue
  const appColour = () => {
    const hex = getComputedStyle(document.documentElement).getPropertyValue('--app').trim().replace('#', '') || 'e0552b';
    return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  };
  const lift = c => c.map(v => Math.round(v + (255 - v) * 0.3));
  let cols = 0, rows = 0, img = null, mask = null, tone = null, rt = 0, night = false;
  const smooth = t => t * t * (3 - 2 * t);
  const clamp01 = t => Math.min(1, Math.max(0, t));
  function bytesOf(p) {
    const bin = atob(p.b64), u = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    return u;
  }
  // the picture covers the screen (as object-fit: cover, the towers kept in view on a tall screen); each cell takes its nearest picture pixel
  function picture() {
    const E = window.SPA_PICTURE;
    if (!E) return;
    const P = bytesOf(E), n = E.w * E.h;
    const L = new Float32Array(n), G = new Float32Array(n);
    for (let k = 0; k < n; k++) L[k] = (P[3 * k] + P[3 * k + 1] + P[3 * k + 2]) / 765;
    for (let y = 0; y < E.h; y++) {
      for (let x = 0; x < E.w; x++) {
        const xl = Math.max(0, x - 1), xr = Math.min(E.w - 1, x + 1), yu = Math.max(0, y - 1), yd = Math.min(E.h - 1, y + 1);
        G[y * E.w + x] = Math.abs(L[y * E.w + xr] - L[y * E.w + xl]) + Math.abs(L[yd * E.w + x] - L[yu * E.w + x]);
      }
    }
    const W = cols * CELL, H = rows * CELL;
    const s = Math.max(W / E.w, H / E.h), ox = (W - E.w * s) * 0.6, oy = (H - E.h * s) / 2;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const X = (x + 0.5) * CELL, Y = (y + 0.5) * CELL;
        const ix = Math.min(E.w - 1, Math.max(0, Math.floor((X - ox) / s)));
        const iy = Math.min(E.h - 1, Math.max(0, Math.floor((Y - oy) / s)));
        const k = iy * E.w + ix;
        const lum = L[k], grad = G[k];
        const l = clamp01((lum - 0.08) / 0.7);
        const base = (night ? Math.pow(l, 1.7) : Math.pow(1 - l, 2.2)) * 0.97;
        const edge = clamp01((grad - 0.04) * 4) * 0.95;
        // the sides and the corners fade in an irregular oval
        const u = (X - W / 2) / (W * 0.56), v = (Y - H / 2) / (H * 0.6);
        const r = Math.hypot(u, v) * (1 + 0.05 * Math.sin(3 * Math.atan2(v, u) + 1.3));
        const fe = 1 - smooth(clamp01((r - 0.98) / 0.5));
        // the top: it comes in below the header over a long, wavy ramp (no straight line)
        const ramp = 200 + 60 * Math.sin(X * 0.011 + 1.1) + 35 * Math.sin(X * 0.029 + 0.4) + 20 * Math.sin(X * 0.067);
        const ft = smooth(clamp01((Y - 60) / ramp));
        const c = y * cols + x;
        mask[c] = Math.max(base, edge) * fe * ft;
        tone[c] = l;
      }
    }
  }
  function draw() {
    const d = img.data, app = appColour(), accent = night ? lift(app) : app;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = y * cols + x;
        const v = Math.min(1, mask[c]);
        const thr = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        const i = c * 4;
        if (v > thr) {
          const col = tone[c] < 0.45 ? accent : WHITE;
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
  // Night / Day: draw the picture again the right way round
  new MutationObserver(() => { clearTimeout(rt); rt = setTimeout(size, 30); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mood'] });
  size();
})();
