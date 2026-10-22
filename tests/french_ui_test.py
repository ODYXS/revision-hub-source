"""French interface test: every page and view in French, widgets, menu, phone widths, English default."""
import os, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
SHOTS = str(pathlib.Path(__file__).parent / 'shots') + os.sep; os.makedirs(SHOTS, exist_ok=True)
import json, re, sys
from playwright.sync_api import sync_playwright
B = BASE
R = str(pathlib.Path(__file__).parent.parent) + os.sep
FR = json.load(open(R + 'i18n/out/fr.json', encoding='utf-8'))   # only meaningful with I18N_ON = True in build_site.py
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
# English keys whose French differs and that are not templates: if one is visible, translation failed
LEFT = {norm(k) for k, v in FR.items() if '{' not in k and norm(k) != norm(v) and len(norm(k)) > 2}
res = []; errs = []
def ok(name, cond, extra=''):
    res.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ') + name + (' · ' + str(extra) if extra and not cond else ''))
VIS = r"""() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) { const v = n.nodeValue.replace(/\s+/g,' ').trim(); if (!v) continue; const el = n.parentElement;
    if (!el || el.closest('script,style,[data-noi18n]')) continue; const r = el.getBoundingClientRect(); if (!r.width && !r.height) continue; out.push(v); }
  document.querySelectorAll('[placeholder],[aria-label]').forEach(e => { if (e.closest('[data-noi18n]')) return; ['placeholder','aria-label'].forEach(a => { const v = e.getAttribute(a); if (v) out.push(v.replace(/\s+/g,' ').trim()); }); });
  return out; }"""
def leftovers(pg):
    return sorted({t for t in pg.evaluate(VIS) if t in LEFT})
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- desktop, French ----------
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, locale='fr-FR')
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(pg.url + ' ' + str(e))); pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto(B); pg.wait_for_timeout(900)
    ok('hub auto-detects French from the browser', pg.evaluate('document.documentElement.lang') == 'fr')
    ok('hub hero in French', 'Révise plus malin' in pg.inner_text('body'))
    ok('hub: no English interface left', not leftovers(pg), leftovers(pg))
    pg.click('.lang-btn'); items = pg.locator('.lang-menu button').all_inner_texts()
    ok('language menu has exactly English + Français', items == ['English', 'Français'], items)
    pg.keyboard.press('Escape')
    for page in ['ccs.html', 'sgc.html', 'accounting.html']:
        pg.goto(B + page); pg.wait_for_timeout(900)
        views = pg.eval_on_selector_all('.tab[data-view]', 'b=>b.map(x=>x.dataset.view)'); bad = {}
        for v in views:
            pg.evaluate(f"location.hash='{v}'"); pg.wait_for_timeout(250)
            l = leftovers(pg)
            if l: bad[v] = l[:6]
        ok(f'{page}: all {len(views)} views without English interface', not bad, bad)
        tabs = pg.locator('.tab[data-view]').all_inner_texts()
        print('     tabs:', ' | '.join(t.strip() for t in tabs))
        # Ask AI panel
        pg.click('.ask-fab'); pg.wait_for_timeout(200)
        ph = pg.get_attribute('.ask-panel textarea', 'placeholder'); intro = pg.inner_text('.ask-intro')
        ok(f'{page}: Ask panel placeholder + intro in French', ph == 'Écris ta question…' and intro.startswith('Salut'), (ph, intro[:40]))
        pg.fill('.ask-panel textarea', 'Explique le PIE'); pg.click('.ask-send'); pg.wait_for_timeout(1500)
        msgs = pg.locator('.ask-msg.bot').count()
        ok(f'{page}: Ask answer arrives', msgs >= 2, msgs)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        # review dialog
        pg.locator('.fb-strip .fb-btn').first.click(); pg.wait_for_timeout(200)
        ta = pg.get_attribute('.fb-ov textarea', 'placeholder'); head = pg.inner_text('.fb-dlg-head')
        ok(f'{page}: review dialog in French', ta.startswith('Qu’est-ce qui te plaît') and head.startswith('Noter'), (ta, head))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    # runner title + survey card (accounting MCQ finish event)
    pg.goto(B + 'ccs.html#quiz'); pg.wait_for_timeout(700)
    pg.get_by_role('button', name='Lancer le QCM blanc').first.click(); pg.wait_for_timeout(300)
    lab = pg.locator('.label.grow').first.inner_text()
    ok('runner counter: "QCM blanc · 1 / 50"', lab.strip().lower() == 'qcm blanc · 1 / 50', lab)
    pg.evaluate("window.trackEvent('ccs-mock-mcq','Finished: test')"); pg.wait_for_timeout(1400)
    card = pg.locator('.fb-card')
    ok('survey card shows in French', card.count() and 'Combien paierais-tu' in card.inner_text(), card.inner_text()[:80] if card.count() else 'no card')
    # switch to English through the menu
    pg.goto(B + 'accounting.html'); pg.wait_for_timeout(800)
    pg.click('.lang-btn'); pg.click('.lang-menu button:has-text("English")'); pg.wait_for_timeout(1200)
    ok('menu switch to English works', pg.evaluate('document.documentElement.lang') == 'en' and 'Full cases' in pg.inner_text('nav, .tabs, body'))
    ok('choice remembered', pg.evaluate("localStorage.getItem('ui-lang')") == 'en')
    pg.goto(B); pg.wait_for_timeout(700)
    ok('English stays after reload on the hub', 'Revise smarter' in pg.inner_text('body'))
    ctx.close()
    # ---------- English browser: no dictionary download ----------
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, locale='en-GB'); pg = ctx.new_page(); pg.route('**/fonts.g*/**', lambda r: r.abort())
    reqs = []; pg.on('request', lambda r: reqs.append(r.url))
    pg.goto(B + 'sgc.html'); pg.wait_for_timeout(800)
    ok('English browser: English page, no dictionary fetched', pg.evaluate('document.documentElement.lang') == 'en' and not any('i18n/' in u for u in reqs))
    ok('English browser: page not hidden', not pg.evaluate("document.documentElement.classList.contains('i18n-wait')"))
    pg.goto(B + 'sgc.html?lang=es'); pg.wait_for_timeout(500)
    ok('removed language (?lang=es) falls back to English', pg.evaluate('document.documentElement.lang') == 'en')
    ctx.close()
    # ---------- phones, French ----------
    for w in [360, 390]:
        ctx = b.new_context(viewport={'width': w, 'height': 800}, is_mobile=True, has_touch=True, locale='fr-FR')
        m = ctx.new_page(); m.on('pageerror', lambda e: errs.append(m.url + ' ' + str(e))); m.route('**/fonts.g*/**', lambda r: r.abort())
        issues = []
        for page in ['', 'ccs.html', 'sgc.html', 'accounting.html']:
            m.goto(B + page); m.wait_for_timeout(800)
            views = m.eval_on_selector_all('.tab[data-view]', 'b=>b.map(x=>x.dataset.view)') or ['']
            for v in views:
                if v: m.evaluate(f"location.hash='{v}'"); m.wait_for_timeout(200)
                sw = m.evaluate('[document.documentElement.scrollWidth, innerWidth]')
                if sw[0] > sw[1]: issues.append((page or 'hub', v, sw))
            tb = m.evaluate("(()=>{const t=document.querySelector('.topbtns,.share-hub');return t?[...t.querySelectorAll('button,a')].map(e=>e.getBoundingClientRect().right):[]})()")
            if any(r > w + 0.5 for r in tb): issues.append((page, 'top buttons off screen', tb))
            if page:
                fab = m.evaluate("(()=>{const r=document.querySelector('.ask-fab').getBoundingClientRect();return [r.left,r.right,innerWidth]})()")
                if fab[0] < 0 or fab[1] > fab[2]: issues.append((page, 'ask button', fab))
            if w == 390: m.screenshot(path=SHOTS + f'fr_{page or "hub"}_{w}.png')
        m.goto(B + 'accounting.html#full'); m.wait_for_timeout(600)
        m.get_by_role('button', name=re.compile('^(Ouvrir|Continuer)$')).first.click(); m.wait_for_timeout(400)
        btn = m.get_by_role('button', name='Commencer')
        if btn.count(): btn.first.click(); m.wait_for_timeout(500)
        sw = m.evaluate('[document.documentElement.scrollWidth, innerWidth]')
        if sw[0] > sw[1]: issues.append(('full case run', sw))
        if w == 390: m.screenshot(path=SHOTS + 'fr_fullcase_390.png')
        ok(f'phone {w}px: no overflow in French (all pages, all views, full case)', not issues, issues)
        ctx.close()
    b.close()
ok('no page errors', not errs, errs[:5])
print(sum(r for _, r in res), '/', len(res), 'passed')
