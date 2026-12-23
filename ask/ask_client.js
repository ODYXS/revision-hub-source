(() => {
  /* Ask AI panel: text only. Talks to the site's own function at /api/ask. */
  const me = document.currentScript; if (!me || !/^https?:$/.test(location.protocol)) return;
  const COURSE = me.dataset.course, NAME = me.dataset.name || 'this course';
  let EX = []; try { EX = JSON.parse(me.dataset.examples || '{}')[document.documentElement.lang === 'fr' ? 'fr' : 'en'] || []; } catch (e) {}   // two example questions, in the page's language
  const DAILY = 30, KEY = 'ask-ai-v1';
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } kids.flat().forEach(c => c != null && e.append(c)); return e; };
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} } };
  const today = () => new Date().toISOString().slice(0, 10);
  const used = () => { const s = store.get(); return s.day === today() ? s.n || 0 : 0; };
  const bump = () => { const s = store.get(); store.set({ day: today(), n: (s.day === today() ? s.n || 0 : 0) + 1 }); };
  const track = (p, t) => { try { window.trackEvent && window.trackEvent(p, t); } catch (e) {} };

  /* ---- safe mini-markdown: escape everything, then add a few tags ---- */
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/(^|[\s(])\*([^*\n]+?)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  const isNum = s => /^[-−(]?€?\s?[\d.,\s]+%?\)?$/.test(s.trim()) && /\d/.test(s);
  /* ---- LaTeX → plain text (the model sometimes writes \[ \frac{..}{..} \]) ---- */
  const TEX_SYM = { times: '×', div: '÷', cdot: '·', approx: '≈', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠', pm: '±', to: '→', rightarrow: '→', Rightarrow: '⇒', leftarrow: '←',
    ldots: '…', dots: '…', cdots: '…', euro: '€', '%': '%', ',': ' ', ';': ' ', ':': ' ', '!': '', quad: ' ', qquad: ' ', ' ': ' ', left: '', right: '', big: '', Big: '', '{': '{', '}': '}', '$': '$', '&': '&', '_': '_', '#': '#', '\\': ' ' };
  const TEX_TXT = ['text', 'mathrm', 'textbf', 'mathbf', 'textit', 'mathit', 'operatorname', 'mbox', 'textrm', 'boxed'];
  function group(s, i) { while (s[i] === ' ') i++; if (s[i] !== '{') { const m = s.slice(i).match(/^\\?[^\s{}]/); return m ? [m[0], i + m[0].length] : ['', i]; } let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && !--d) break; } return [s.slice(i + 1, j), j + 1]; }
  const wrapT = x => (x = x.trim(), /[\s+\-−–×÷]/.test(x) && !/^\(.*\)$/.test(x) && !/^[\d\s.,]+$/.test(x) ? `(${x})` : x);
  function tex(s) {
    let out = '', i = 0;
    while (i < s.length) {
      if (s[i] === '\\') {
        const m = s.slice(i).match(/^\\([a-zA-Z]+|.)/); if (!m) { i++; continue; } i += m[0].length; const c = m[1];
        if (c === 'frac' || c === 'dfrac' || c === 'tfrac') { const [a, j] = group(s, i); const [b, k] = group(s, j); i = k; out += wrapT(tex(a)) + ' ÷ ' + wrapT(tex(b)); continue; }
        if (TEX_TXT.includes(c)) { const [a, j] = group(s, i); i = j; out += tex(a); continue; }
        if (c === 'sqrt') { const [a, j] = group(s, i); i = j; out += '√' + wrapT(tex(a)); continue; }
        out += c in TEX_SYM ? TEX_SYM[c] : c; continue;
      }
      if (s[i] === '{' || s[i] === '}') { i++; continue; }
      out += s[i++];
    }
    return out.replace(/[ \t]+/g, ' ').trim();
  }
  function untex(src) {
    return String(src)
      .replace(/\\\[([\s\S]*?)\\\]/g, (_, x) => '\n\u0001' + tex(x) + '\n')
      .replace(/\$\$([\s\S]*?)\$\$/g, (_, x) => '\n\u0001' + tex(x) + '\n')
      .replace(/\\\(([\s\S]*?)\\\)/g, (_, x) => tex(x))
      .replace(/\$([^$\n]*\\[^$\n]*)\$/g, (_, x) => tex(x));
  }
  function md(src) {
    const L = untex(String(src).replace(/\r/g, '')).split('\n'), out = []; let i = 0, para = [];
    const flush = () => { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } };
    while (i < L.length) {
      const line = L[i], t = line.trim();
      if (!t) { flush(); i++; continue; }
      if (t.startsWith('|')) {
        flush(); const rows = [];
        while (i < L.length && L[i].trim().startsWith('|')) { rows.push(L[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())); i++; }
        const body = rows.filter(r => !r.every(c => /^:?-{2,}:?$/.test(c)));
        const head = rows.length > 1 && rows[1].every(c => /^:?-{2,}:?$/.test(c)) ? body.shift() : null;
        out.push('<div class="ask-tw"><table>' + (head ? '<thead><tr>' + head.map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead>' : '') + '<tbody>' +
          body.map(r => '<tr>' + r.map(c => `<td${isNum(c) ? ' class="num"' : ''}>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>');
        continue;
      }
      const ul = /^[-*•]\s+(.*)$/, ol = /^\d+[.)]\s+(.*)$/;
      if (ul.test(t) || ol.test(t)) {
        flush(); const re = ul.test(t) ? ul : ol, tag = re === ul ? 'ul' : 'ol', items = [];
        while (i < L.length && re.test(L[i].trim())) { items.push(L[i].trim().match(re)[1]); i++; }
        out.push(`<${tag}>` + items.map(x => `<li>${inline(x)}</li>`).join('') + `</${tag}>`); continue;
      }
      if (t[0] === '\u0001') { flush(); out.push('<p class="ask-formula">' + inline(t.slice(1).trim()) + '</p>'); i++; continue; }
      const hd = t.match(/^#{1,6}\s+(.*)$/); if (hd) { flush(); out.push(`<p><strong>${inline(hd[1])}</strong></p>`); i++; continue; }
      para.push(t); i++;
    }
    flush(); return out.join('');
  }

  /* ---- UI ---- */
  const icon = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    // a round speech bubble (centre 12, 11.5) and a sparkle centred inside it: AI, not help. The same drawing is in hub/hub.js (nbToAsk)
    s.innerHTML = '<path d="M12 3a8.5 8.5 0 1 1-3.9 16.06L3.6 20.4l1.3-4.2A8.5 8.5 0 0 1 12 3z"/><path d="M12 8.4c.35 2 1.1 2.75 3.1 3.1-2 .35-2.75 1.1-3.1 3.1-.35-2-1.1-2.75-3.1-3.1 2-.35 2.75-1.1 3.1-3.1z" fill="currentColor"/>'; return s; };
  const fab = el('button', { class: 'ask-fab', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Ask the AI a question about ${NAME}` }, icon(), el('span', { class: 'ask-lbl', text: 'Ask AI' }));
  const log = el('div', { class: 'ask-log', 'aria-live': 'polite' });
  const ta = el('textarea', { rows: '1', maxlength: '500', placeholder: 'Type your question…', 'aria-label': 'Your question', dir: 'auto' });
  const send = el('button', { class: 'ask-send', type: 'submit', text: 'Send' });
  const left = el('span');
  const newBtn = el('button', { class: 'ask-new', type: 'button', text: 'New chat', onclick: () => { hist = []; intro(); ta.focus(); } });
  const close = el('button', { class: 'ask-x', type: 'button', 'aria-label': 'Close', text: '×' });
  const form = el('form', { class: 'ask-form' }, ta, send);
  const panel = el('div', { class: 'ask-panel', role: 'dialog', 'aria-label': `Ask about ${NAME}`, hidden: true },
    el('div', { class: 'ask-head' }, el('div', { class: 'ask-ttl' }, el('b', { text: `Ask about ${NAME}` }), el('span', { text: 'Answers based on this site\'s course notes · AI can make mistakes' })), newBtn, close),
    log, form, el('div', { class: 'ask-foot' }, left, el('span', { text: 'Ask in any language' })));
  document.body.append(fab, panel);
  let hist = [], busy = false, back = null;
  const showLeft = () => { const n = Math.max(0, DAILY - used()); left.textContent = `${n} question${n === 1 ? '' : 's'} left today`; };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function intro() {
    log.replaceChildren(el('div', { class: 'ask-msg bot' }, el('div', { class: 'ask-intro', text: document.documentElement.lang === 'fr' ? 'Une définition, une méthode, un exercice : je réponds à partir des notes du cours. Ne partage pas d\'informations personnelles.' : 'A definition, a method, an exercise: I answer from the course notes. Don\'t share personal information.' })),
      // a chip sends its question as shown (in French when the page is)
      EX.length ? el('div', { class: 'ask-chips' }, EX.map(q => el('button', { type: 'button', text: q, onclick: e => { ta.value = e.currentTarget.textContent; ask(); } }))) : null);
    showLeft();
  }
  function bubble(cls, html, text) { const b = el('div', { class: 'ask-msg ' + cls, dir: 'auto' }); if (html != null) b.innerHTML = html; else b.textContent = text; log.append(b); scroll(); return b; }
  /* The panel rises from its button and sinks back into it, on opacity and transform alone: no size is animated, so nothing is laid out while it moves.
     Reduced motion: it is simply there. */
  let closing = false;
  const ONE = 'cubic-bezier(.22,1,.36,1)', HERE = { opacity: 1, transform: 'none' }, AWAY = { opacity: 0, transform: 'translate3d(0,8px,0) scale(.98)' };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function open() {
    if (!panel.hidden || closing) return;
    back = document.activeElement;
    panel.hidden = false; fab.hidden = true; document.documentElement.classList.add('ask-lock');
    if (!log.childElementCount) intro(); showLeft();
    if (!calm()) {
      panel.getAnimations().forEach(a => a.cancel());
      panel.animate([AWAY, HERE], { duration: 240, easing: ONE });
    }
    setTimeout(() => ta.focus(), 30); track('ask-open', 'Ask AI: opened');
  }
  function shut() {
    if (panel.hidden || closing) return;
    closing = true; panel.style.pointerEvents = 'none';
    const finish = () => { closing = false; panel.hidden = true; panel.getAnimations().forEach(a => a.cancel()); panel.style.pointerEvents = ''; fab.hidden = false; document.documentElement.classList.remove('ask-lock'); (back && back.focus ? back : fab).focus(); };
    if (calm()) { finish(); return; }
    fab.hidden = false; panel.animate([HERE, AWAY], { duration: 160, easing: ONE, fill: 'forwards' }).finished.then(finish, finish);
  }
  fab.addEventListener('click', open); close.addEventListener('click', shut);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); shut(); } });
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight + 2) + 'px'; };
  ta.addEventListener('input', grow);
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(); } });
  form.addEventListener('submit', e => { e.preventDefault(); ask(); });

  async function ask(retryQ) {
    if (busy) return;
    const q = (retryQ || ta.value).trim(); if (q.length < 2) return;
    if (used() >= DAILY) { bubble('err', null, `You have used your ${DAILY} questions for today. Come back tomorrow!`); return; }
    const chips = log.querySelector('.ask-chips'); if (chips) chips.remove();
    if (!retryQ) { bubble('user', null, q); ta.value = ''; grow(); }
    busy = true; send.disabled = true;
    const wait = bubble('bot', '<span class="ask-dots" aria-label="Thinking"><i></i><i></i><i></i></span>');
    try {
      const answer = await call(q, hist);
      wait.innerHTML = md(answer);
      hist.push({ role: 'user', content: q }, { role: 'assistant', content: answer }); hist = hist.slice(-6);
      showLeft();
    } catch (e) {
      wait.remove();
      const b = bubble('err', null, whyNot(e));
      if (e.retry !== false) b.append(el('br'), el('button', { type: 'button', text: 'Try again', onclick: () => { b.remove(); ask(q); } }));
    } finally { busy = false; send.disabled = false; scroll(); if (!panel.hidden && !matchMedia('(hover: none)').matches) ta.focus({ preventScroll: true }); }
  }
  /* One question to /api/ask: the panel above and the Ask AI strips of the Learn views (base/learnkit.js) both use it, so they share
     the daily count. context = { t, x }: the title and text of the section being read. Resolves to the answer, or throws an Error with `retry`. */
  const call = (q, history, context) => post({ question: q, history: history.slice(-4), context: context || undefined }).then(d => d.answer);
  // one POST to /api/ask, counted in the same daily number: a question, or the dock's Say it All (dock/dock.js), which may cancel it
  async function post(part, ac = new AbortController(), ms = 20000) {
    if (used() >= DAILY) throw Object.assign(new Error(`You have used your ${DAILY} questions for today. Come back tomorrow!`), { retry: false });
    let late = false; const timer = setTimeout(() => { late = true; ac.abort(); }, ms);
    try {
      const headers = { 'content-type': 'application/json' };
      try { const tok = window.RH && RH.auth && await RH.auth.token(); if (tok) headers.authorization = 'Bearer ' + tok; } catch (e) {}
      const r = await fetch('/api/ask', { method: 'POST', signal: ac.signal, headers, body: JSON.stringify({ course: COURSE, ...part }) });
      let data = null; try { data = await r.json(); } catch (e) {}
      if (!r.ok || !data || !(data.answer || data.result)) {
        const msg = data && data.error === 'daily' ? data.message
          : r.status === 429 ? 'Too many questions in a short time. Wait a minute and try again.'
          : r.status === 404 ? 'The assistant is not available on this copy of the site. Open the website version to use it.'
          : (data && data.message) || 'Something went wrong. Try again in a moment.';
        throw Object.assign(new Error(msg), { retry: r.status !== 404 && !(data && data.error === 'config') });
      }
      bump(); track('ask-question', 'Ask AI: question');
      return data;
    } catch (e) {
      if (e.name === 'AbortError' && !late) throw e;   // cancelled by the student
      if (e.name === 'AbortError') throw Object.assign(new Error('The answer took too long. Try again.'), { retry: true });
      throw e;
    } finally { clearTimeout(timer); }
  }
  const whyNot = e => (e.retry === undefined ? 'No connection. Check your internet and try again.' : e.message);
  window.RHAsk = { call, send: post, md, whyNot, left: () => Math.max(0, DAILY - used()) };
})();
