// The hub's opening: the liquid-glass logo video (hub/intro/revision-hub-intro.mp4, 2.65 s) plays over the page, then melts
// away into the hub. A demo, not live (asked on 10 November 2026). It plays once for a tab, on the bare address only: not on
// a link to a view (#legal…), not when coming back from a course or changing the language (rh-enter-v1), not with reduced
// motion or Save-Data, and not in the tests (navigator.webdriver). An address with ?intro plays it anyway. A tap, Escape,
// Enter, Space or the Skip button ends it; if the video cannot start within 3 s, the page simply opens.
(() => {
  const root = document.documentElement, KEY = 'rh-intro-v1', force = /[?&]intro\b/.test(location.search);
  let seen = false, handoff = false;
  try { seen = !!sessionStorage.getItem(KEY); handoff = !!sessionStorage.getItem('rh-enter-v1'); } catch (e) {}
  const conn = navigator.connection;
  if (!force && (seen || handoff || navigator.webdriver || (location.hash && location.hash !== '#') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches || (conn && conn.saveData))) return;
  try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  const ov = document.createElement('div'), v = document.createElement('video'), skip = document.createElement('button');
  ov.id = 'introOv';
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('aria-hidden', 'true'); v.src = 'intro/revision-hub-intro.mp4';
  skip.type = 'button'; skip.className = 'intro-skip'; skip.textContent = 'Skip intro';
  ov.append(v, skip); root.classList.add('intro-on'); root.append(ov);
  let gone = false, started = false;
  const done = () => {
    if (gone) return; gone = true;
    ov.classList.add('out'); root.classList.remove('intro-on');
    removeEventListener('keydown', key, true);
    setTimeout(() => ov.remove(), 900);
  };
  const key = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } };
  addEventListener('keydown', key, true);
  ov.addEventListener('click', done);
  v.addEventListener('playing', () => { started = true; });
  v.addEventListener('ended', done); v.addEventListener('error', done);
  const go = v.play(); if (go && go.catch) go.catch(done);
  setTimeout(() => { if (!started) done(); }, 3000);
  setTimeout(done, 7000);
})();
