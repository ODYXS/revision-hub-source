/* Listen bar for the Learn view (Macroeconomics, Political Science): a round Listen / Pause / Resume button, a stop control, a speed menu
   and a Man / Woman switch. The speech is pre-made Opus (audio/<course>/<lang>/<homme|femme>/<chapter>.opus, see tools/voice/); the language
   is the site's, the voice is the switch's. One audio element at a time, made at the first press (nothing is fetched before). The speed is
   the browser's playback rate (the pitch stays). The menu follows ODYXS's Select: a glass body grows from the button and the options arrive
   one after another. Reduced motion: no animation. */
(() => {
  const KEY = 'voice-gender-v1', SPEED_KEY = 'voice-speed-v1', SPEEDS = [0.75, 1, 1.25, 1.5];
  const getSpeed = () => { try { const v = parseFloat(localStorage.getItem(SPEED_KEY)); return SPEEDS.includes(v) ? v : 1; } catch (e) { return 1; } };
  const setSpeed = v => { try { localStorage.setItem(SPEED_KEY, String(v)); } catch (e) {} };
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5h11v11h-11z"/></svg>',
    chev: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>'
  };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const token = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const ms = name => parseFloat(token(name)) * (token(name).endsWith('ms') ? 1 : 1000) || 300;
  const EASE = () => token('--ease') || 'ease';
  const lang = () => (window.UI_LANG || document.documentElement.lang || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en';
  const getGender = () => { try { return localStorage.getItem(KEY) === 'femme' ? 'femme' : 'homme'; } catch (e) { return 'homme'; } };
  const setGender = g => { try { localStorage.setItem(KEY, g); } catch (e) {} };
  let cur = null;   // { bar, stop }: the bar on the page and what ends its sound
  const stopCur = () => { if (cur) cur.stop(); };
  // the bar leaves the page when the view changes (a new chapter draws a new bar and stops the old one; another tab does not)
  addEventListener('hashchange', () => setTimeout(() => { if (cur && !cur.bar.isConnected) { cur.stop(); cur = null; } }));   // after render() has run
  addEventListener('pagehide', stopCur);

  // the width of an element changes from its old size to its new one (the Listen button becomes Pause or Resume and back)
  const morphWidth = (el, change) => {
    const a = el.getBoundingClientRect().width; change();
    if (reduced() || !el.animate) return;
    const b = el.getBoundingClientRect().width;
    if (Math.abs(a - b) > 1) el.animate([{ width: a + 'px' }, { width: b + 'px' }], { duration: ms('--dur-2'), easing: EASE() });
  };
  // an element appears or disappears: it grows from its own middle, or shrinks back into it, and is then hidden
  const show = (el, on) => {
    if (on) { el.hidden = false; if (!reduced() && el.animate) el.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: ms('--dur-2'), easing: EASE() }); return; }
    if (el.hidden) return;
    if (reduced() || !el.animate) { el.hidden = true; return; }
    const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.5)' }], { duration: ms('--dur-1'), easing: EASE(), fill: 'forwards' });
    a.onfinish = () => { el.hidden = true; a.cancel(); };
  };

  function mount(course, chap) {
    stopCur();
    let audio = null, state = 'idle', gender = getGender(), speed = getSpeed(), menuOpen = false;   // state: idle, playing, paused
    const wrap = document.createElement('div'); wrap.className = 'voice';
    wrap.innerHTML = '<div class="vbar lg">' +
      '<button type="button" class="vplay" aria-pressed="false"><span class="vic"></span><span class="vt">Listen</span></button>' +
      '<button type="button" class="vstop" aria-label="Stop" title="Stop" hidden>' + ICON.stop + '</button>' +
      '<div class="vspd"><button type="button" class="vspdbtn" aria-haspopup="listbox" aria-expanded="false" aria-label="Speed"><span class="vspdv"></span><span class="vspdc">' + ICON.chev + '</span></button>' +
      '<ul class="vlist" role="listbox" aria-label="Speed" hidden>' + SPEEDS.map(v => '<li role="option" tabindex="-1" data-v="' + v + '" aria-selected="false">' + v + 'x</li>').join('') + '</ul></div>' +
      '<div class="seg voice-seg' + (gender === 'femme' ? ' is-2' : '') + '" role="radiogroup" aria-label="Voice"><span class="thumb" aria-hidden="true"></span>' +
      '<button type="button" role="radio" data-g="homme">Man</button><button type="button" role="radio" data-g="femme">Woman</button></div></div>' +
      '<p class="vmsg" role="status" hidden>The audio could not be loaded. Try again later.</p>';
    const bar = wrap.firstChild, play = bar.querySelector('.vplay'), stopBtn = bar.querySelector('.vstop'), seg = bar.querySelector('.seg'),
      spdBox = bar.querySelector('.vspd'), spdBtn = bar.querySelector('.vspdbtn'), spdVal = bar.querySelector('.vspdv'), list = bar.querySelector('.vlist'),
      opts = [...list.querySelectorAll('li')], radios = [...seg.querySelectorAll('button')], msg = wrap.lastChild;
    const paintSpeed = () => { spdVal.textContent = speed + 'x'; opts.forEach(li => li.setAttribute('aria-selected', String(Number(li.dataset.v) === speed))); };
    const paint = () => {
      const label = state === 'playing' ? 'Pause' : state === 'paused' ? 'Resume' : 'Listen';
      morphWidth(play, () => {
        play.querySelector('.vic').innerHTML = state === 'playing' ? ICON.pause : ICON.play;
        play.querySelector('.vt').textContent = label; play.setAttribute('aria-label', label);
        play.setAttribute('aria-pressed', String(state === 'playing'));
      });
      if (!reduced() && play.querySelector('.vt').animate) play.querySelector('.vt').animate([{ opacity: 0, transform: 'translateX(-4px)' }, { opacity: 1, transform: 'none' }], { duration: ms('--dur-1'), easing: EASE() });
      show(stopBtn, state !== 'idle');
      seg.classList.toggle('is-2', gender === 'femme');
      radios.forEach(b => { b.setAttribute('aria-checked', String(b.dataset.g === gender)); b.tabIndex = b.dataset.g === gender ? 0 : -1; });
    };
    const fail = () => { state = 'idle'; msg.hidden = false; paint(); };
    const reset = () => {   // back to the beginning, nothing loaded
      if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
      state = 'idle'; paint();
    };
    const start = () => {
      msg.hidden = true;
      audio = new Audio(); audio.preload = 'none';
      audio.addEventListener('ended', reset); audio.addEventListener('error', fail);
      audio.src = `audio/${course}/${lang()}/${gender}/${chap}.opus`; audio.playbackRate = speed;
      state = 'playing'; paint();
      audio.play().catch(e => { if (e.name !== 'AbortError') fail(); });
    };
    play.onclick = () => {
      if (state === 'idle') start();
      else if (state === 'playing') { audio.pause(); state = 'paused'; paint(); }
      else { audio.play().catch(fail); state = 'playing'; paint(); }
    };
    stopBtn.onclick = () => { reset(); play.focus(); };

    // the speed menu: Enter, Space or arrows open it; arrows move; Enter picks; Escape and Tab close
    const setMenu = on => {
      if (on === menuOpen) return;
      menuOpen = on; spdBtn.setAttribute('aria-expanded', String(on));
      if (on) {
        list.hidden = false;
        const li = opts.find(x => Number(x.dataset.v) === speed) || opts[0];
        li.focus();
        if (!reduced() && list.animate) {
          list.animate([{ opacity: 0, transform: 'translateY(-6px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: ms('--dur-2'), easing: EASE() });
          opts.forEach((o, i) => o.animate && o.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: ms('--dur-1'), delay: 60 + i * 35, easing: EASE(), fill: 'backwards' }));
        }
      } else {
        const done = () => { list.hidden = true; };
        if (reduced() || !list.animate) done();
        else { const a = list.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms('--dur-1'), easing: EASE(), fill: 'forwards' }); a.onfinish = () => { done(); a.cancel(); }; }
      }
    };
    const pickSpeed = v => {
      speed = v; setSpeed(v); paintSpeed();
      if (audio) audio.playbackRate = speed;   // the sound carries on at the new speed
      setMenu(false); spdBtn.focus();
    };
    spdBtn.onclick = () => setMenu(!menuOpen);
    spdBtn.onkeydown = e => {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); setMenu(true); }
      else if (e.key === 'Escape') setMenu(false);
    };
    opts.forEach((li, k) => {
      li.onclick = () => pickSpeed(Number(li.dataset.v));
      li.onkeydown = e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); opts[(k + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length].focus(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickSpeed(Number(li.dataset.v)); }
        else if (e.key === 'Escape' || e.key === 'Tab') { setMenu(false); spdBtn.focus(); }
      };
    });
    // a click outside the menu closes it
    const outside = e => { if (menuOpen && !spdBox.contains(e.target)) setMenu(false); };
    document.addEventListener('pointerdown', outside);

    const pick = g => {   // a new voice starts again from the beginning (playing carries on, paused or idle waits for Listen)
      if (g === gender) return;
      const was = state === 'playing'; reset(); gender = g; setGender(g); paint();
      if (was) start();
    };
    radios.forEach((b, k) => {
      b.onclick = () => pick(b.dataset.g);
      b.onkeydown = e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault(); const n = radios[(k + d + 2) % 2]; pick(n.dataset.g); n.focus();
      };
    });
    paintSpeed(); paint();
    cur = { bar: wrap, stop: () => { reset(); document.removeEventListener('pointerdown', outside); } };
    return wrap;
  }
  (window.RH = window.RH || {}).voice = { mount };
})();
