"""Liquid-glass redesign, phase 2: the shared course shell (RH.shell), the Accounting views, CCS and SGC on the base."""
import os, sys, re, json
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
import asyncio
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)

ERRS = []

# Pricing is closed to visitors for now; the checks of the Pricing page open it as the user's preview does (?pricing)
PREVIEW = "try { sessionStorage.setItem('rh-preview-v1', 'pricing') } catch (e) {}"

async def page(b, w, h=860, mood=None, pricing=True, **ctx):
    """A fresh page at w×h (phone-like under 500 px), the site theme preset to mood when given, Pricing previewed
    unless pricing=False."""
    if w < 500: ctx.setdefault('is_mobile', True); ctx.setdefault('has_touch', True)
    c = await b.new_context(viewport={'width': w, 'height': h}, **ctx)
    await c.add_init_script("try { localStorage.setItem('rh-cookies-v1', JSON.stringify({ v: 1, preferences: true, at: new Date().toISOString() })) } catch (e) {}")   # the cookie choice allows remembering the last course (rh-hub-v1), and the surface rests as its dot
    if mood: await c.add_init_script(f"try {{ localStorage.setItem('rh-theme-v1', '{mood}') }} catch (e) {{}}")
    if pricing: await c.add_init_script(PREVIEW)
    p = await c.new_page(); p.on('pageerror', lambda e: ERRS.append(str(e)))
    return p

def _lum(c):
    v = [float(x) for x in re.findall(r'[\d.]+', c)[:3]]
    v = [x / 255 for x in v]
    v = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]

def contrast(a, b):
    """WCAG contrast ratio of two computed colours ('rgb(...)' / 'rgba(...)'; alpha ignored)."""
    la, lb = sorted((_lum(a), _lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)

# a colour token as the browser resolves it (custom properties come back as written, so paint a probe)
TOKEN = "(n => { const d = document.createElement('i'); d.style.color = `var(${n})`; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })"

async def shell_api(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    ok(await p.evaluate("typeof RH.shell === 'function'"), 'RH.shell in the base')
    await p.click('.tab[data-view=learn]'); await p.wait_for_timeout(120)
    ok(await p.evaluate("document.querySelector('#app > .view').classList.contains('rh-view-in')"), 'changing tab: the new view fades in')
    await p.reload(); await p.wait_for_timeout(400)
    ok(not await p.evaluate("document.querySelector('#app > .view').classList.contains('rh-view-in')"), 'first view of a visit: no entrance motion')
    ok(await p.get_attribute('.tab[data-view=learn]', 'aria-selected') == 'true' and await p.get_attribute('.tab[data-view=home]', 'aria-selected') == 'false', 'the active tab is marked')
    await p.context.close()

async def no_view_motion_inside_a_quiz(b, errs):
    for mood in ('night', 'day'):
        p = await page(b, 1280, mood=mood); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
        await p.evaluate("window.__v = document.querySelector('#app > .view')")   # the MCQ is an exam: every question on one page
        await p.click('.mq >> nth=0 >> .opt >> nth=0'); await p.click('.mq >> nth=1 >> .opt >> nth=0'); await p.wait_for_timeout(60)
        ok(await p.locator('.mq .opt.picked').count() == 2, f'{mood}: answers are taken')
        ok(await p.evaluate("document.querySelector('#app > .view') === window.__v && window.__v.getAnimations().length === 0"),
           f'{mood}: answering in a timed test keeps the view still')
        t = await p.evaluate("getComputedStyle(document.querySelector('.fx-clock')).color"); sh = await p.evaluate(TOKEN + "('--sheet')")
        ok(contrast(t, sh) >= 4.5, f'{mood}: the clock stays legible ({contrast(t, sh):.2f})')
        await p.context.close()

async def active_tab_fully_visible(b, errs):
    for v in ('spot', 'mcq', 'flash'):
        p = await page(b, 360, 740); await p.goto(BASE + 'accounting.html#' + v); await p.wait_for_timeout(500)
        r = await p.evaluate("""() => { const d = document.getElementById('tabs'), t = d.querySelector('[aria-selected=true]'), a = d.getBoundingClientRect(), b = t.getBoundingClientRect(),
            f = d.dataset.fade || ''; return [b.left - (a.left + (f.includes('l') ? 36 : 0)), (a.right - (f.includes('r') ? 36 : 0)) - b.right]; }""")
        ok(min(r) >= 0, f'360 px #{v}: the active tab is clear of the edge fades {r}')
        await p.context.close()

async def scrolled_dock_rim(b, errs):
    for site, v in (('ccs.html', 'essay'), ('accounting.html', 'flash')):
        p = await page(b, 390, 844); await p.goto(BASE + site + '#' + v); await p.wait_for_timeout(500)
        r = await p.evaluate("(d => [d.scrollLeft, getComputedStyle(d, '::before').content, getComputedStyle(d).boxShadow.includes('inset')])(document.getElementById('tabs'))")
        ok(r[0] > 0 and r[1] == 'none' and r[2], f'{site} 390 px: the scrolled tabs dock keeps its rim in place (no ring that scrolls with the tabs) {r}')
        await p.context.close()

async def short_screen_header(b, errs):
    for w, h in ((740, 360), (915, 412)):
        p = await page(b, w, h, is_mobile=True, has_touch=True); await p.goto(BASE + 'accounting.html#learn'); await p.wait_for_timeout(500)
        hh = await p.evaluate("document.querySelector('.top').offsetHeight")
        ok(hh <= 100, f'{w}×{h}: the sticky header stays low ({hh} px)')
        ok(await p.evaluate("document.documentElement.scrollWidth <= innerWidth"), f'{w}×{h}: no horizontal scroll')
        await p.context.close()

# every view of Accounting, opened as far as its study surfaces: (hash, steps to click)
FA_VIEWS = [('learn', []), ('full', ['.fx-tile .btn >> nth=0', '.btn.primary']), ('spot', []), ('mcq', []), ('flash', [])]
CARDS = '.kcard,.chap,.idea,.fx-tile,.fx-sheet,.fx-card,.mq,.tacc,.dbtn,.qcard,.face,.kcalc,.sheet'
OLD_FACES = ('bitter', 'source sans', 'ibm plex', 'jetbrains', 'archivo', 'bricolage', 'mona sans')
SURFACES = """card => [...document.querySelectorAll('#app :is(""" + CARDS + """)')].filter(e => e.offsetParent).map(e => { const s = getComputedStyle(e);
    return { c: e.className, bg: s.backgroundColor, sh: s.boxShadow, bf: s.backdropFilter }; })"""
NESTED = """card => [...document.querySelectorAll('#app *')].filter(e => getComputedStyle(e).backgroundColor === card && e.parentElement.closest('#app') &&
    (() => { for (let a = e.parentElement; a && a.id !== 'app'; a = a.parentElement) if (getComputedStyle(a).backgroundColor === card) return true; return false; })()).map(e => e.className)"""

async def fa_views_on_base(b, errs):
    for mood in ('night', 'day'):
        p = await page(b, 1280, mood=mood)
        for v, steps in FA_VIEWS:
            await p.goto(BASE + 'accounting.html#' + v); await p.wait_for_timeout(400)
            for s in steps: await p.click(s); await p.wait_for_timeout(300)
            card = await p.evaluate(TOKEN + "('--card')")
            sheet = await p.evaluate(TOKEN + "('--sheet')")
            faces = await p.evaluate("[...new Set([...document.querySelectorAll('#app *')].map(e => getComputedStyle(e).fontFamily.toLowerCase()))]")
            ok(not [f for f in faces if any(o in f for o in OLD_FACES)], f'{mood} #{v}: only the base typefaces')
            surf = await p.evaluate(SURFACES, card)
            bad = [x['c'] for x in surf if x['bg'] != card or x['sh'] == 'none' or x['bf'] != 'none']
            ok(surf and not bad, f'{mood} #{v}: study cards are content glass (no blur) {bad[:3]}')
            nested = await p.evaluate(NESTED, card)
            ok(not nested, f'{mood} #{v}: no glass card inside a glass card {nested[:3]}')
            if await p.locator('.jt td.n').count():
                f = await p.evaluate("(() => { const s = getComputedStyle(document.querySelector('.jt td.n')); return [s.fontFamily, s.fontVariantNumeric, s.textAlign]; })()")
                ok('Geist' in f[0] and 'Mono' not in f[0] and 'tabular-nums' in f[1] and f[2] == 'right', f'{mood} #{v}: amounts in Geist, tabular, right-aligned {f}')
                for k in ('d', 'c'):
                    if await p.locator(f'.jt td.n.{k}').count():
                        col = await p.evaluate(f"getComputedStyle(document.querySelector('.jt td.n.{k}')).color")
                        ok(contrast(col, sheet) >= 4.5, f'{mood} #{v}: {"debit" if k == "d" else "credit"} ink readable ({contrast(col, sheet):.2f})')
            if await p.locator('.jt tr.tot td').count():
                ok(await p.evaluate("getComputedStyle(document.querySelector('.jt tr.tot td')).borderBottomStyle") == 'double', f'{mood} #{v}: double rule under totals')
        await p.context.close()

async def fa_calc_docks_opaque(b, errs):
    p = await page(b, 390, 844); await p.goto(BASE + 'accounting.html#spot'); await p.wait_for_timeout(400)
    if not await p.locator('.kcalc:not([hidden])').count(): await p.click('.calcbtn'); await p.wait_for_timeout(200)
    a = await p.evaluate("getComputedStyle(document.querySelector('.kcalc')).backgroundColor")
    ok(a.startswith('rgb(') or a.endswith(', 1)'), f'phone: the docked calculator is opaque ({a})')
    await p.context.close()

FA_SAVED = {'fxVer': 2, 'theme': 'system', 'fc': {'f0': 2, 'f1': 0, 'f2': 4},
            'fx': {'brightpixel': {'sec': 754, 'st': {}, 'ans': {
                '1': {'rows': [['Cash', '30000', ''], ['Capital', '', '30000']], 'none': False, 'done': True, 'pts': 2, 'skip': False},
                '2': {'rows': [['Rent Expense', '1500', ''], ['Cash', '', '1500']], 'none': False, 'done': True, 'pts': 1, 'skip': False},
                '3': {'rows': [], 'none': True, 'done': True, 'pts': 0, 'skip': False}}}},
            'fxLast': None}

# read from the build before the restyle: 2 + 1 + 0 of 64 points = 5%, 754 s = 12:34; 53 cards, one per box
FA_COVER = 'In progress: 3 of 21 parts submitted, 5% so far, 12:34 spent.'
FA_BOXES = 'New 50\nLearning 1\nKnown 1\nMastered 1'

async def fa_state_survives(b, errs):
    p = await page(b, 1280)
    await p.add_init_script("localStorage.setItem('it4u-ledger-lab-v1', " + json.dumps(json.dumps(FA_SAVED)) + ")")
    await p.goto(BASE + 'accounting.html#full'); await p.wait_for_timeout(400)
    await p.click('.fx-tile .btn >> nth=0'); await p.wait_for_timeout(300)
    ok(FA_COVER in await p.inner_text('.fx-status'), 'a half-done full case keeps its parts, score and time')
    await p.goto(BASE + 'accounting.html#flash'); await p.wait_for_timeout(300)
    ok(await p.inner_text('.boxes') == FA_BOXES, 'flashcard boxes carry over')
    await p.context.close()

async def full_case_sheet_jump(b, errs):
    for w, h in ((1280, 900), (1440, 760)):
        p = await page(b, w, h); await p.goto(BASE + 'accounting.html#full'); await p.wait_for_timeout(400)
        await p.click('.fx-tile .btn >> nth=0'); await p.wait_for_timeout(200); await p.click('.btn.primary'); await p.wait_for_timeout(500)
        await p.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)'); await p.wait_for_timeout(500)
        # every case-sheet item that lights up while the page travels to the card
        await p.evaluate("""window.__lit = []; new MutationObserver(ms => ms.forEach(m => { const t = m.target;
            if (t.matches('.fx-tx.on') && !window.__lit.includes(t.getAttribute('aria-label'))) window.__lit.push(t.getAttribute('aria-label')); }))
            .observe(document.querySelector('.fx-sheet'), { subtree: true, attributes: true, attributeFilter: ['class'] })""")
        await p.locator('.fx-tx[aria-label*="transaction 10"]').click(); await p.wait_for_timeout(250)
        r = await p.evaluate("[document.getElementById('fxc-10').getBoundingClientRect().top, document.querySelector('.fx-score').getBoundingClientRect().bottom]")
        ok(r[1] <= r[0] < 400, f'{w}×{h}: a far card is in view at once, below the score bar (top {r[0]:.0f}, bar {r[1]:.0f})')
        await p.wait_for_timeout(1000)
        lit = await p.evaluate('window.__lit')
        ok(len(lit) == 1 and 'transaction 10' in lit[0], f'{w}×{h}: only the chosen item lights up in the case sheet {lit[:4]}')
        await p.context.close()

async def bubble_under(p, view):
    return await p.evaluate(f"""(() => {{ const b = document.querySelector('#tabs .dock-bubble').getBoundingClientRect(), t = document.querySelector('.tab[data-view={view}]').getBoundingClientRect();
      return Math.abs((b.left + b.right) / 2 - (t.left + t.right) / 2); }})()""")

async def course_shell(b, site, name, n_tabs, view, course):
    p = await page(b, 1280); await p.goto(BASE + site); await p.wait_for_timeout(700)
    ok(await p.locator('html.rh').count() == 1 and await p.locator('.rh-top .rh-back[href="./"]').count() == 1 and await p.locator('#tabs.dock .tab[data-view]').count() == n_tabs,
       f'{name}: on the base, with the top bar and the tabs dock')
    ok(await p.locator('#themeBtn').count() == 0 and await p.locator('#themeHost .seg[role=radiogroup]:not(.lang)').count() == 1, f'{name}: Night/Day control replaces the old theme button')
    await p.evaluate(f"location.hash='{view}'"); await p.wait_for_timeout(900)
    d = await bubble_under(p, view)
    ok(d <= 4, f'{name}: bubble sits under the active tab ({d:.1f}px)')
    await p.click('#themeHost [data-mood=day]'); ok(await p.evaluate("document.documentElement.dataset.mood") == 'day', f'{name}: Night/Day control')
    ok(await p.evaluate("JSON.parse(localStorage.getItem('rh-hub-v1')).last") == course, f'{name} remembered as last course')
    fonts = await p.evaluate("[...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href).join(' ')")
    ok('Geist' in fonts and not any(f in fonts for f in ('Bricolage', 'JetBrains', 'Archivo', 'IBM+Plex')), f'{name}: only the base fonts are requested')
    await p.context.close()

async def ccs_shell(b, errs):
    await course_shell(b, 'ccs.html', 'CCS', 5, 'quiz', 'ccs')

async def ccs_seed_from_legacy(b, errs):
    p = await page(b, 1280, color_scheme='light'); await p.goto(BASE + 'ccs.html')
    await p.evaluate("localStorage.clear(); localStorage.setItem('ccs-revision-desk-v1', JSON.stringify({theme:'dark', quizBest: 72}))")
    await p.reload(); await p.wait_for_timeout(600)
    ok(await p.evaluate("document.documentElement.dataset.mood") == 'night', 'CCS: old dark theme carries over')
    s = await p.evaluate("JSON.parse(localStorage.getItem('ccs-revision-desk-v1'))")
    ok(s['theme'] == 'dark' and s['quizBest'] == 72, 'CCS: saved progress untouched')
    await p.evaluate("location.hash='quiz'"); await p.wait_for_timeout(400)
    ok('Best: 72%' in await p.inner_text('#app'), 'CCS: the quiz shows the saved best')
    await p.context.close()

CCS_SAVED = {'theme': 'system', 'fc': {}, 'drills': {}, 'quizBest': None, 'mockInstant': False,
             'mock': [{'score': 41, 'at': '2026-10-12'}, {'score': 37, 'at': '2026-10-15'}],
             'essay': {'claim': 'Remote work helps focus', 'sup1': 'fewer interruptions', 'essayText': 'One two three four five six seven.'}}
# hand-derived: the last attempts newest first, a 7-word draft, the thesis built from claim + reason
CCS_MOCKS = 'Last attempts: 37/50 · 41/50'
CCS_WC = '7 words'
CCS_THESIS = 'Remote work helps focus because fewer interruptions.'

async def ccs_state_survives(b, errs):
    p = await page(b, 1280)
    await p.add_init_script("localStorage.setItem('ccs-revision-desk-v1', " + json.dumps(json.dumps(CCS_SAVED)) + ")")
    await p.goto(BASE + 'ccs.html'); await p.wait_for_timeout(500)
    ok('41 / 50' in await p.inner_text('#app .progress'), 'CCS: Today keeps the best mock score')
    await p.goto(BASE + 'ccs.html#quiz'); await p.wait_for_timeout(400)
    t = await p.inner_text('#app')
    ok(CCS_MOCKS in t, 'CCS: the mock history is listed as before')
    await p.goto(BASE + 'ccs.html#essay'); await p.wait_for_timeout(400)
    ok(await p.evaluate("[...document.querySelectorAll('#app textarea')].some(t => t.value === 'One two three four five six seven.')"), 'CCS: the essay draft is still there')
    ok(CCS_WC in await p.inner_text('.wc'), 'CCS: the word count reads the saved draft')
    ok(await p.inner_text('.thesis-out') == CCS_THESIS, 'CCS: the thesis is rebuilt from the saved claims')
    await p.context.close()

async def hero_clear_of_ask(b, site, name, sel):
    for w, hgt in ((360, 640), (360, 740), (390, 844)):
        p = await page(b, w, hgt); await p.goto(BASE + site); await p.wait_for_timeout(600)
        hit = await p.evaluate("""sel => { const f = document.querySelector('.ask-fab').getBoundingClientRect();
          return [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect();
          return r.width && r.top < innerHeight && !(r.right <= f.left || r.left >= f.right || r.bottom <= f.top || r.top >= f.bottom); }).map(e => e.textContent.trim().slice(0, 24)); }""", sel)
        ok(not hit, f'{name} {w}x{hgt}: Ask AI button clear of the first view\'s buttons {hit or ""}')
        await p.context.close()

async def ccs_hero_clear_of_ask(b, errs):
    await hero_clear_of_ask(b, 'ccs.html', 'CCS', '#hero a, #hero button')

async def enter_morph(b, course, url, name):
    p = await page(b, 1280)
    await p.context.add_init_script("addEventListener('DOMContentLoaded', () => sessionStorage.setItem('arrived', String(document.documentElement.classList.contains('rh-arrive'))))")
    await p.goto(BASE)
    await p.evaluate(f"localStorage.setItem('rh-hub-v1', JSON.stringify({{last:'{course}'}}))"); await p.reload(); await p.wait_for_timeout(900)
    await p.click('#enterBtn'); await p.wait_for_url('**/' + url, timeout=3000)
    ok(await p.locator('#hero.rh-hero').count() == 1, f'{name}: Enter course lands on the first view')
    ok(await p.evaluate("sessionStorage.getItem('arrived')") == 'true', f'{name}: and the page rises in with the cascade')
    await p.context.close()

async def fa_enter_morph(b, errs):
    await enter_morph(b, 'fa', 'accounting.html', 'Accounting')

async def sgc_shell(b, errs):
    await course_shell(b, 'sgc.html', 'SGC', 8, 'loops', 'sgc')
    p = await page(b, 1280); await p.goto(BASE + 'sgc.html'); await p.wait_for_timeout(500)
    ok(await p.locator('#tabs .tab.star[data-view=loops]').count() == 1, 'SGC: the Causal diagrams tab keeps its dot')
    await p.context.close()

async def sgc_seed_from_legacy(b, errs):
    p = await page(b, 1280, color_scheme='dark'); await p.goto(BASE + 'sgc.html')
    await p.evaluate("localStorage.clear(); localStorage.setItem('sgc-loop-lab-v1', JSON.stringify({theme:'light', loopBest: 9}))")
    await p.reload(); await p.wait_for_timeout(600)
    ok(await p.evaluate("document.documentElement.dataset.mood") == 'day', 'SGC: old light theme carries over')
    s = await p.evaluate("JSON.parse(localStorage.getItem('sgc-loop-lab-v1'))")
    ok(s['theme'] == 'light' and s['loopBest'] == 9, 'SGC: saved progress untouched')
    ok('9' in await p.inner_text('.tiles .tile:nth-child(4) .v'), 'SGC: Overview shows the saved loop streak')
    await p.context.close()

# a builder the student extended: the course seed plus one variable and one link of their own
SGC_SAVED = {'theme': 'system', 'loopBest': 4, 'builder': {
    'nodes': [['n1', 'Global average temperature', 'env', 150, 70], ['n2', 'Indoor temperatures', 'soc', 430, 70], ['n3', 'Air-conditioning use', 'soc', 430, 230],
              ['n4', 'CO₂ emissions', 'env', 150, 230], ['n5', 'Urban greening', 'env', 700, 150]],
    'edges': [['n1', 'n2', 1], ['n2', 'n3', 1, {'bend': 26}], ['n3', 'n2', -1, {'bend': 26}], ['n3', 'n4', 1], ['n4', 'n1', 1], ['n5', 'n1', -1]]}}
SGC_TO_BUILDER = ['.subtabs .chip:has-text("Build your own")']
SGC_NODE, SGC_EDGES = 'Urban greening', 6

async def sgc_state_survives(b, errs):
    p = await page(b, 1280)
    await p.add_init_script("localStorage.setItem('sgc-loop-lab-v1', " + json.dumps(json.dumps(SGC_SAVED)) + ")")
    await p.goto(BASE + 'sgc.html#loops'); await p.wait_for_timeout(400)
    for s in SGC_TO_BUILDER:
        await p.click(s); await p.wait_for_timeout(300)
    labels = await p.evaluate("[...document.querySelectorAll('.canvas .cld-node text')].map(t => t.textContent).join('|')")
    ok(SGC_NODE in labels, f'SGC: the saved builder reloads with its own variable ({labels[:80]})')
    ok(await p.locator('.canvas .cld-edge').count() == SGC_EDGES, 'SGC: and with its links')
    await p.context.close()

async def sgc_diagram_legible(b, errs):
    for mood in ('night', 'day'):
        p = await page(b, 1280, mood=mood); await p.goto(BASE + 'sgc.html#loops'); await p.wait_for_timeout(400)
        await p.click('.subtabs .chip:has-text("Explore the course diagrams")'); await p.wait_for_timeout(500)
        canvas = await p.evaluate("getComputedStyle(document.querySelector('.canvas')).backgroundColor")
        ok(canvas.startswith('rgb(') or canvas.endswith(', 1)'), f'{mood}: the diagram sits on an opaque panel ({canvas})')
        stroke = await p.evaluate("getComputedStyle(document.querySelector('.cld-edge path.vis')).stroke")
        ok(stroke.startswith('rgb(') and contrast(stroke, canvas) >= 3, f'{mood}: links are solid and visible ({stroke}, {contrast(stroke, canvas):.2f})')
        head = await p.evaluate("getComputedStyle(document.querySelector('.canvas marker[id$=\"-def\"] path')).fill")
        ok(head.startswith('rgb(') and contrast(head, canvas) >= 3, f'{mood}: arrowheads are solid and visible ({head}, {contrast(head, canvas):.2f})')
        strips = await p.evaluate("['env','soc','eco'].map(k => { const r = document.querySelector('.cld-node.' + k + ' rect.strip'); return r && getComputedStyle(r).fill; })")
        ok(all(strips) and len(set(strips)) == 3, f'{mood}: environmental, social and economic strips keep three colours {strips}')
        badges = await p.evaluate("""[...document.querySelectorAll('.loopbadge')].map(g => [getComputedStyle(g.querySelector('text')).fill, getComputedStyle(g.querySelector('.lbg')).fill])""")
        low = [round(contrast(t, f), 2) for t, f in badges if contrast(t, f) < 4.5]
        ok(badges and not low, f'{mood}: loop badges readable ({len(badges)} badges, low {low})')
        signs = await p.evaluate("""[...document.querySelectorAll('.cld-edge')].slice(0, 6).map(e => [getComputedStyle(e.querySelector('text.sgn')).fill, getComputedStyle(e.querySelector('.sbg')).fill])""")
        low = [round(contrast(t, f), 2) for t, f in signs if contrast(t, f) < 4.5]
        ok(signs and not low, f'{mood}: link signs readable (low {low})')
        await p.context.close()

async def sgc_hero_clear_of_ask(b, errs):
    await hero_clear_of_ask(b, 'sgc.html', 'SGC', '#hero a, #hero button')

async def sgc_enter_morph(b, errs):   # SGC and CCS are hidden for now: the hub cannot enter them, even when one was the last course
    for last in ('sgc', 'ccs'):
        p = await page(b, 1280); await p.goto(BASE)
        await p.evaluate("localStorage.setItem('rh-hub-v1', JSON.stringify({last:'" + last + "'}))"); await p.reload(); await p.wait_for_timeout(900)
        ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting' and await p.locator('#enterBtn').is_visible(),
           f'{last} last entered: the hub reopens on a course that can be entered (Financial Accounting)')
        await p.context.close()

# timed tests in exam mode: answer, go back, rest the pointer on the answer you picked
EXAMS = [('accounting.html#mcq', None, []),
         ('ccs.html#quiz', {'mockInstant': False}, ['button:has-text("Start mock MCQ")']),
         ('sgc.html#quiz', None, ['button:has-text("Start the mixed test")'])]

async def picked_answer_stays_marked_on_hover(b, errs):
    for url, saved, steps in EXAMS:
        p = await page(b, 1280)
        if saved: await p.add_init_script("localStorage.setItem('ccs-revision-desk-v1', " + json.dumps(json.dumps(saved)) + ")")
        await p.goto(BASE + url); await p.wait_for_timeout(500)
        for s in steps: await p.click(s); await p.wait_for_timeout(400)
        await p.click('.opt >> nth=0'); await p.wait_for_timeout(150)
        if await p.locator('button:has-text("Previous"):not([disabled])').count(): await p.click('button:has-text("Previous")'); await p.wait_for_timeout(150)
        await p.mouse.move(5, 5); await p.wait_for_timeout(700)   # pointer away, transitions over: the picked answer at rest
        rest = await p.evaluate("(s => [s.borderTopColor, s.backgroundColor])(getComputedStyle(document.querySelector('.opt.picked')))")
        await p.hover('.opt.picked'); await p.wait_for_timeout(700)
        hov = await p.evaluate("(s => [s.borderTopColor, s.backgroundColor])(getComputedStyle(document.querySelector('.opt.picked')))")
        ok(rest[0] == hov[0] and 'rgba(0, 0, 0, 0)' not in hov[0], f'{url.split(".")[0]}: the picked answer stays marked under the pointer {rest} → {hov}')
        await p.context.close()

def _over(fg, bg):   # an rgba colour laid over an opaque one
    f = [float(x) for x in re.findall(r'[\d.]+', fg)]; g = [float(x) for x in re.findall(r'[\d.]+', bg)][:3]
    a = f[3] if len(f) > 3 else 1
    return 'rgb(%d, %d, %d)' % tuple(round(f[i] * a + g[i] * (1 - a)) for i in range(3))

async def right_wrong_pills_readable(b, errs):
    for site, steps in (('accounting.html#mcq', ['.mq >> nth=0 >> .opt >> nth=0', '.mq-foot button:has-text("Submit")', 'button:has-text("Submit anyway")']), ('ccs.html#quiz', ['button:has-text("Start practice")']), ('sgc.html#drills', ['.dbtn >> nth=0'])):
        for mood in ('day', 'night'):
            p = await page(b, 1280, mood=mood); await p.goto(BASE + site); await p.wait_for_timeout(400)
            for s in steps: await p.click(s); await p.wait_for_timeout(300)
            if not await p.locator('.pill-ok').count(): await p.click('.opt >> nth=0'); await p.wait_for_timeout(200)
            if not await p.locator('.pill-ok').count(): ok(True, f'{site} {mood}: no tally pills on this runner'); await p.context.close(); continue
            r = await p.evaluate("""(e => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, getComputedStyle(document.documentElement).backgroundColor]; })(document.querySelector('.pill-ok'))""")
            c = contrast(r[0], _over(r[1], r[2]))
            ok(c >= 4.5, f'{site} {mood}: the "✓ right" tally is readable ({c:.2f})')
            await p.context.close()

async def theme_control_same_everywhere(b, errs):
    for site in ('', 'accounting.html', 'ccs.html', 'sgc.html'):
        p = await page(b, 1280); await p.goto(BASE + site); await p.wait_for_timeout(400)
        sh = await p.evaluate("getComputedStyle(document.querySelector('#themeHost .seg[role=radiogroup]')).boxShadow")
        ok(sh == 'none', f'{site or "hub"}: the Night/Day control carries no extra ring from the site styles ({sh[:40]})')
        await p.context.close()

async def generic_names(b, errs):
    for site, name in (('accounting.html', 'Financial Accounting'), ('ccs.html', 'Composition & Communication Skills')):
        p = await page(b, 1280); await p.goto(BASE + site); await p.wait_for_timeout(400)
        r = await p.evaluate("[document.title, document.querySelector('.rh-brand b').textContent, document.querySelectorAll('.rh-brand span').length]")
        ok(r == [name, name, 0], f'{site}: named "{name}" everywhere a student sees the site name {r}')
        await p.context.close()
        for w in (360, 390):
            p = await page(b, w, 740); await p.goto(BASE + site); await p.wait_for_timeout(400)
            fit = await p.evaluate("(e => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight, e.getBoundingClientRect().height])(document.querySelector('.rh-brand b'))")
            ok(fit[0] <= 1 and fit[1] <= 1, f'{site} {w} px: the full name shows in the top bar, not cut off {fit}')
            await p.context.close()

async def fa_tabs(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(400)
    tabs = await p.evaluate("[...document.querySelectorAll('#tabs .tab[data-view]')].map(t => [t.dataset.view, t.textContent])")
    ok(tabs == [['home', 'Overview'], ['learn', 'Learn'], ['full', 'Full cases'], ['spot', 'Spot the error'], ['mcq', 'MCQ'], ['flash', 'Flashcards']], f'Accounting tabs {tabs}')
    for gone in ('cases', 'trainer', 'drills'):
        await p.goto(BASE + 'accounting.html#' + gone); await p.wait_for_timeout(250)
        ok(await p.get_attribute('.tab[data-view=home]', 'aria-selected') == 'true', f'#{gone} (removed) opens the Overview')
    await p.context.close()

MQ_STATE = "(() => { const s = JSON.parse(localStorage.getItem('it4u-ledger-lab-v1') || '{}'); return s.mcqx || null; })()"

async def fa_mcq_exam(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    await p.evaluate("window.__ev = []; { const t = window.trackEvent; window.trackEvent = (id, ...a) => { window.__ev.push(id); return t && t(id, ...a); }; }")
    n_tx = await p.locator('.fx-sheet .fx-tx').count(); n_q = await p.locator('.mq').count()
    ok(n_tx >= 15 and n_q == n_tx * 2 + 10, f'MCQ: the case sheet lists every transaction ({n_tx}) and every question is on the page ({n_q})')
    before = await p.evaluate("['.bar', '.split', '.pill-ok', '.verdict', '.opt.right', '.opt.wrong', '.score'].filter(s => document.querySelector('#app ' + s))")
    ok(not before, f'MCQ: no score, bar or correction while answering {before}')
    await p.click('.mq >> nth=0 >> .opt >> nth=0'); await p.click('.mq >> nth=0 >> .opt >> nth=1'); await p.wait_for_timeout(100)
    ok(await p.locator('.mq >> nth=0 >> .opt.picked').count() == 1 and await p.locator('.mq .opt.picked').count() == 1, 'MCQ: one answer per question, it can be changed')
    ok(f'1 / {n_q}' in await p.inner_text('.mq-foot'), 'MCQ: the bar counts the answered questions')
    await p.click('.fx-tx[data-k="5"]'); await p.wait_for_timeout(250)
    r = await p.evaluate("[document.querySelector('.mq[data-tn=\"5\"]').getBoundingClientRect().top, parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toph')) || 0]")
    ok(r[1] <= r[0] < 400, f'MCQ: a transaction in the case sheet leads to its questions {r}')
    await p.click('.mq-foot button:has-text("Submit")'); await p.wait_for_timeout(150)
    ok(await p.locator('.mq-foot', has_text='not answered').count() == 1 and not await p.locator('#app .score').count(), 'MCQ: submitting with blanks asks first')
    await p.click('button:has-text("Submit anyway")'); await p.wait_for_timeout(300)
    sc = await p.inner_text('#app .score')
    ok(sc.endswith(f'/ {n_q}'), f'MCQ: the score shows after Submit ({sc})')
    ok(await p.locator('.mq .opt.right').count() == n_q, 'MCQ: every question shows its right answer')
    ok(await p.locator('button:has-text("Show the solution")').count() == 1, 'MCQ: the full solution is offered')
    best = await p.evaluate("JSON.parse(localStorage.getItem('it4u-ledger-lab-v1')).mcqBestPct")
    ok(best is not None and f'{best}%' in await p.inner_text('#app .mq-result'), f'MCQ: the best % is saved ({best})')
    ok('fa-mcq' in await p.evaluate('window.__ev'), 'MCQ: finishing is tracked as fa-mcq')
    await p.context.close()

async def fa_mcq_survives_reload(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    name = await p.inner_text('.fx-sheet .fx-sname')
    for k in (0, 3, 7): await p.click(f'.mq >> nth={k} >> .opt >> nth=1')
    picked = await p.evaluate("[...document.querySelectorAll('.mq')].map(m => (m.querySelector('.opt.picked') || {}).textContent || '')")
    await p.reload(); await p.wait_for_timeout(500)
    again = await p.evaluate("[...document.querySelectorAll('.mq')].map(m => (m.querySelector('.opt.picked') || {}).textContent || '')")
    ok(await p.inner_text('.fx-sheet .fx-sname') == name and again == picked and sum(1 for x in again if x) == 3, 'MCQ: a reload keeps the same case and the answers given')
    await p.context.close()

async def fa_mcq_phone(b, errs):
    p = await page(b, 390, 844); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    ok(await p.locator('.fx-switch .fx-sw').count() == 2 and await p.locator('.fx-sheet').is_visible(), 'MCQ phone: the case sheet first, a switch to the questions')
    await p.click('.fx-switch .fx-sw >> nth=1'); await p.wait_for_timeout(200)
    ok(await p.locator('.mq >> nth=0').is_visible() and not await p.locator('.fx-sheet').is_visible(), 'MCQ phone: the questions pane')
    ok(await p.evaluate("document.documentElement.scrollWidth - innerWidth") <= 0, 'MCQ phone: no horizontal scroll')
    await p.context.close()

async def ccs_tabs(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'ccs.html'); await p.wait_for_timeout(400)
    tabs = await p.evaluate("[...document.querySelectorAll('#tabs .tab[data-view]')].map(t => [t.dataset.view, t.textContent])")
    ok(tabs == [['today', 'Overview'], ['learn', 'Learn'], ['flash', 'Flashcards'], ['quiz', 'Quiz & mock MCQ'], ['essay', 'Essay trainer']], f'CCS tabs {tabs}')
    await p.goto(BASE + 'ccs.html#cards'); await p.wait_for_timeout(250)
    ok(await p.get_attribute('.tab[data-view=learn]', 'aria-selected') == 'true', 'an old link to Key cards opens Learn')
    for gone in ('drills', 'lab'):
        await p.goto(BASE + 'ccs.html#' + gone); await p.wait_for_timeout(250)
        ok(await p.get_attribute('.tab[data-view=today]', 'aria-selected') == 'true', f'#{gone} (removed) opens Today')
    await p.context.close()

async def ccs_learn_chapters(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'ccs.html#learn'); await p.wait_for_timeout(400)
    r = await p.evaluate("""[KEYCARDS.length, document.querySelectorAll('#app details.chap').length,
        [...document.querySelectorAll('#app details.chap')].every((d, i) => d.querySelector('summary .ckey').textContent === KEYCARDS[i].must && d.querySelector('summary .ctitle').textContent === KEYCARDS[i].title)]""")
    ok(r[0] == r[1] and r[2], f'CCS Learn: one chapter per key card, its title and "must know" line in the summary {r}')
    await p.click('#app details.chap >> nth=1 >> summary'); await p.wait_for_timeout(150)
    box = await p.inner_text('#app details.chap >> nth=1 >> .ckeybox')
    must = await p.evaluate('KEYCARDS[1].must')
    ok(must in box and await p.locator('#app details.chap >> nth=1 >> .ll li').count() > 0, 'CCS Learn: an open chapter starts with the rule, then the details')
    ok(await p.locator('#app .kcard').count() == 0, 'CCS Learn: no key cards left')
    await p.context.close()

async def ccs_original_questions_only(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'ccs.html#quiz'); await p.wait_for_timeout(400)
    ok(await p.locator('.seg.src').count() == 0, 'CCS quiz: no choice of question source any more')
    # a question taken from the PDFs = same stem and same right answer as one in QUIZ (generic stems like "Choose the correct sentence." recur)
    r = await p.evaluate("""(() => { const pdf = new Set(QUIZ.map(q => q[1] + '|' + q[2])), mine = new Set(QUIZ_NEW.map(q => q[1] + '|' + q[2])), mock = buildMock();
        return [mock.length, mock.filter(q => pdf.has(q.prompt + '|' + q.a)).length, mock.filter(q => !mine.has(q.prompt + '|' + q.a)).length]; })()""")
    ok(r[1] == 0 and r[2] == 0 and r[0] >= 50, f'CCS mock MCQ: only the original practice questions [count, from PDFs, other] = {r}')
    await p.click('button:has-text("Start practice")'); await p.wait_for_timeout(300)
    q = await p.inner_text('.qcard .prompt')
    ok(await p.evaluate("q => QUIZ_NEW.some(x => x[1] === q)", q), 'CCS practice quiz: a question from the original bank')
    await p.context.close()

async def overview_hero_and_progress(b, errs):
    for site, saved, key, expect in (('accounting.html', {'mcqBestPct': 80, 'fc': {'f0': 2, 'f1': 3}}, 'it4u-ledger-lab-v1', ['80%', '2 / 53']),
                                     ('ccs.html', {'quizBest': 64, 'mock': [{'score': 41, 'at': '2026-10-12'}]}, 'ccs-revision-desk-v1', ['64%', '41 / 50'])):
        for w in (1280, 390):
            p = await page(b, w, 844)
            await p.add_init_script("localStorage.setItem('" + key + "', " + json.dumps(json.dumps(saved)) + ")")
            await p.goto(BASE + site); await p.wait_for_timeout(500)
            r = await p.evaluate("""(() => { const a = document.querySelector('#app > .view').getBoundingClientRect(), h = document.getElementById('hero'), hr = h.getBoundingClientRect();
                return [hr.width / a.width, getComputedStyle(h).textAlign, [...document.querySelectorAll('#app > .view > *')].length,
                        ['.tiles', '.steps', '.plan', '.count', '.verbs', '.arc', '.tile', '.step'].filter(s => document.querySelector('#app ' + s))]; })()""")
            ok(r[0] >= .9 and r[1] == 'center' and r[2] == 2 and not r[3], f'{site} {w} px: the first view is the hero, large and centred, then one progress line {r}')
            prog = await p.inner_text('#app .progress')
            ok(all(x in prog for x in expect), f'{site} {w} px: the progress line shows the saved results ({prog})')
            await p.context.close()

# ---- phase 3 review fixes ----
async def fa_mcq_phone_context(b, errs):
    # on a phone the questions pane shows each transaction's text, so the student never has to switch back to the sheet
    p = await page(b, 390, 844); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    tx = await p.evaluate("[...document.querySelectorAll('.fx-sheet .fx-tx')].map(e => [e.dataset.k, e.querySelector('p').textContent])")
    await p.click('.fx-switch .fx-sw >> nth=1'); await p.wait_for_timeout(200)
    r = await p.evaluate("""tx => tx.map(([k, text]) => { const c = document.querySelector('.mq[data-tn="' + k + '"] .fx-ctext');
        return !!c && c.textContent === text && getComputedStyle(c).display !== 'none'; })""", tx)
    ok(len(tx) >= 15 and all(r), f'MCQ phone: the first question on each transaction shows its text ({sum(r)} / {len(tx)})')
    ok(await p.locator('.mq[data-tn="bs"] .fx-ctext').count() == 0, 'MCQ phone: the balance-sheet questions carry no transaction text')
    # tapping a transaction on the sheet lands on its questions with the header in view, below the pane switch
    await p.click('.fx-switch .fx-sw >> nth=0'); await p.wait_for_timeout(200)
    await p.click('.fx-tx[data-k="9"]'); await p.wait_for_timeout(400)
    r = await p.evaluate("""[document.querySelector('.fx-switch').getBoundingClientRect().bottom,
        document.querySelector('.mq[data-tn="9"] .mq-head').getBoundingClientRect().top]""")
    ok(r[1] >= r[0], f'MCQ phone: after a jump the question header is clear of the pane switch {r}')
    await p.context.close()
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(400)
    ok(await p.evaluate("[...document.querySelectorAll('.mq .fx-ctext')].every(e => getComputedStyle(e).display === 'none')"),
       'MCQ desktop: the transaction text stays on the case sheet beside the questions')
    await p.context.close()

async def fa_mcq_foot_clear_of_ask(b, errs):
    for w in (390, 601, 768, 820):
        p = await page(b, w, 844); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
        if await p.locator('.fx-switch').is_visible(): await p.click('.fx-switch .fx-sw >> nth=1'); await p.wait_for_timeout(200)
        await p.click('.mq >> nth=0 >> .opt >> nth=0'); await p.click('.mq-foot button:has-text("Submit")'); await p.wait_for_timeout(200)
        r = await p.evaluate("""(() => { const a = document.querySelector('.ask-fab').getBoundingClientRect();
            return [...document.querySelectorAll('.mq-foot > *')].filter(e => { const r = e.getBoundingClientRect();
              return r.width && r.right > a.left && r.left < a.right && r.bottom > a.top && r.top < a.bottom; }).map(e => e.textContent.slice(0, 30)); })()""")
        ok(not r, f'MCQ {w} px: the Ask AI button covers nothing in the answer bar {r}')
        await p.context.close()

async def fa_mcq_focus_and_labels(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    name = await p.evaluate("""(() => { const g = document.querySelector('.mq .opts'), ids = (g.getAttribute('aria-labelledby') || '').split(' ').filter(Boolean);
        return ids.map(i => (document.getElementById(i) || {}).textContent || '').join(' '); })()""")
    q = await p.inner_text('.mq >> nth=0 >> .mq-q')
    ok(q in name and 'Transaction 1' in name, f'MCQ: each answer group is named by its question ({name[:60]})')
    await p.click('.mq >> nth=0 >> .opt >> nth=0')
    await p.click('.mq-foot button:has-text("Submit")'); await p.click('button:has-text("Submit anyway")'); await p.wait_for_timeout(300)
    ok(await p.evaluate("!!document.activeElement.closest('.mq-result')"), 'MCQ: after Submit, focus moves to the result')
    await p.click('.mq-result button:has-text("New case")'); await p.wait_for_timeout(300)
    ok(await p.evaluate("document.activeElement !== document.body && !!document.activeElement.closest('#app')"), 'MCQ: after New case, focus stays in the exercise')
    await p.context.close()

async def fa_mcq_generator_version(b, errs):
    # an exam saved by another version of the question generator would remap the answers: it starts a fresh case instead
    p = await page(b, 1280)
    await p.add_init_script("""if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
        localStorage.setItem('it4u-ledger-lab-v1', JSON.stringify({ mcqx: { seed: 12345, ans: { 0: 'x' }, sec: 40, done: false } })); }""")
    await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    st = await p.evaluate(MQ_STATE)
    ok(st['seed'] != 12345 and not st['ans'] and st.get('v') is not None, f'MCQ: an exam saved without a generator version starts afresh {st}')
    await p.click('.mq >> nth=2 >> .opt >> nth=0'); await p.reload(); await p.wait_for_timeout(500)
    again = await p.evaluate(MQ_STATE)
    ok(again['seed'] == st['seed'] and len(again['ans']) == 1, 'MCQ: an exam saved by this version is kept')
    await p.context.close()

async def fa_mcq_cards_no_stripe(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#mcq'); await p.wait_for_timeout(500)
    await p.click('.mq-foot button:has-text("Submit")'); await p.click('button:has-text("Submit anyway")'); await p.wait_for_timeout(300)
    # a side stripe = an inset shadow pushed sideways (the card's own top highlight is an inset shadow with no x offset)
    r = await p.evaluate("""[...document.querySelectorAll('.mq.ok, .mq.no, .mq.skip')].slice(0, 3).map(m => [
        [...getComputedStyle(m).boxShadow.matchAll(/\\) (-?[\\d.]+)px (-?[\\d.]+)px[^,)]*inset/g)].some(x => parseFloat(x[1]) !== 0), getComputedStyle(m).borderTopStyle])""")
    ok(r and all(not x[0] for x in r) and all(x[1] == 'dashed' for x in r), f'MCQ corrections: no side stripe, a dashed border on the questions not answered {r}')
    await p.context.close()

async def fa_spot_result_links(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#spot'); await p.wait_for_timeout(400)
    for _ in range(10):
        await p.keyboard.press('1'); await p.wait_for_timeout(40); await p.keyboard.press('Enter'); await p.wait_for_timeout(60)
    btns = await p.evaluate("[...document.querySelectorAll('#app .runner .btn')].map(b => b.textContent)")
    ok(btns and 'Write entries yourself' not in btns, f'Spot the error result: no button to a removed exercise {btns}')
    other = [x for x in btns if x != 'New round']
    if other:
        await p.click(f'#app .runner .btn:has-text("{other[0]}")'); await p.wait_for_timeout(300)
        ok(await p.get_attribute('.tab[aria-selected=true]', 'data-view') != 'home', f'Spot the error result: "{other[0]}" opens an exercise')
    await p.context.close()

async def no_removed_features_in_copy(b, errs):
    for site, gone in (('accounting.html', ['mini-case', 'journal trainer', 'drills']), ('ccs.html', ['key cards', 'drills', 'paragraph lab'])):
        p = await page(b, 1280); await p.goto(BASE + site); await p.wait_for_timeout(300)
        meta = (await p.evaluate("[...document.querySelectorAll('meta[name=description], meta[property=\"og:description\"]')].map(m => m.content).join(' | ')")).lower()
        ok(meta and not [g for g in gone if g in meta], f'{site}: the link preview names only the exercises still there ({meta[:90]})')
        await p.context.close()
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html#learn'); await p.wait_for_timeout(300)
    ok('mini-case' not in (await p.evaluate("document.querySelector('#app').textContent")).lower(), 'Accounting Learn: no tip points to the Mini-cases')
    await p.context.close()

VERBS = "['reveals', 'develops', 'directs', 'organizes', 'tests']"

async def ccs_headline_one_line(b, errs):
    # the verb that changes in the CCS headline never wraps it onto a second line, so the hero keeps its size
    for w in (1280, 390, 360):
        p = await page(b, w, 844); await p.goto(BASE + 'ccs.html'); await p.wait_for_timeout(500)
        r = await p.evaluate("""(() => { const h1 = document.querySelector('#hero h1'), ins = h1.querySelector('.ins'), hero = document.getElementById('hero'), hs = getComputedStyle(hero);
            const room = hero.clientWidth - parseFloat(hs.paddingLeft) - parseFloat(hs.paddingRight), lh = parseFloat(getComputedStyle(h1).lineHeight);
            return """ + VERBS + """.map(v => { ins.textContent = v; const r = h1.getBoundingClientRect();
              return [Math.round(r.height), Math.round(hero.getBoundingClientRect().height), r.width <= room + 1, r.height < lh * 1.5]; }); })()""")
        ok(len({x[0] for x in r}) == 1 and len({x[1] for x in r}) == 1 and all(x[2] and x[3] for x in r),
           f'CCS {w} px: every verb keeps the headline on one line and the hero the same size {r}')
        ok(await p.evaluate("document.documentElement.scrollWidth - innerWidth") <= 0, f'CCS {w} px: the one-line headline causes no sideways scroll')
        await p.context.close()

async def ccs_deck_picker(b, errs):
    for w, mood in ((1280, 'night'), (1280, 'day'), (360, 'night')):
        p = await page(b, w, 844, mood=mood); await p.goto(BASE + 'ccs.html#flash'); await p.wait_for_timeout(500)
        r = await p.evaluate("""(() => { const s = document.getElementById('fcTopic'), w = s.parentElement;
            return [w.classList.contains('rh-pick'), getComputedStyle(s).appearance, getComputedStyle(w).borderRadius, !!w.querySelector('.rh-chev'),
                    Math.round(s.getBoundingClientRect().height), w.getBoundingClientRect().right <= innerWidth]; })()""")
        ok(r[0] and r[1] == 'none' and r[2] == '999px' and r[3] and r[4] >= 44 and r[5], f'CCS flashcards {w} px {mood}: the deck picker is a glass pill with its own chevron {r}')
        await p.select_option('#fcTopic', index=1); await p.wait_for_timeout(200)
        opt = await p.evaluate("document.getElementById('fcTopic').selectedOptions[0].textContent")
        lab = await p.inner_text('.flash-area .label')
        ok(lab.endswith(opt.rsplit('(', 1)[1].rstrip(')')), f'CCS flashcards {w} px: choosing a deck still changes the cards ({opt} / {lab})')
        ok(await p.evaluate("document.documentElement.scrollWidth - innerWidth") <= 0, f'CCS flashcards {w} px: no sideways scroll')
        await p.context.close()

# ---- hub and course batch (October 24): work-in-progress courses, Pricing, Back to Main, English / French ----
async def hub_wip_courses(b, errs):
    p = await page(b, 1280); await p.goto(BASE); await p.wait_for_timeout(900)
    ok(await p.locator('#track .dot').count() == 4 and await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'hub: four courses, it opens on Financial Accounting')
    for btn, name in (('#prev', 'Political Science'), ('#next', 'Financial Accounting'), ('#next', 'Business Software')):
        await p.click(btn); await p.wait_for_timeout(1300)
        live = await p.inner_text('#live')
        if name == 'Political Science':
            ok(name in live and await p.evaluate("[document.getElementById('enterBtn').hidden, document.getElementById('enterBtn').getAttribute('href')]") == [False, 'polsci.html'],
               f'hub: {name} has Enter course, which opens polsci.html ({live})')
        if name == 'Business Software':
            ok(await p.evaluate("[document.getElementById('enterBtn').hidden, document.getElementById('enterBtn').getAttribute('href')]") == [False, '#software'],
               'hub: Business Software has Enter course, which opens Word / Excel')
    ok(not await p.evaluate("/Composition|Societal/.test(document.body.innerText + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '))"),
       'hub: the old course names are gone from the hub')
    await p.context.close()
    b2 = await b.browser_type.launch(args=['--disable-webgl', '--disable-3d-apis'])
    p = await b2.new_page(); await p.goto(BASE); await p.wait_for_timeout(600)
    r = await p.evaluate("[...document.querySelectorAll('.hub-flat .flat-card')].map(c => [c.querySelector('h2').textContent, c.querySelector('.pill').textContent, c.querySelector('.pill').disabled === true])")
    ok(r == [['Political Science', 'Enter course', False], ['Financial Accounting', 'Enter course', False], ['Business Software', 'Enter course', False], ['Macroeconomics', 'Enter course', False]],
       f'no WebGL: the four cards and their buttons {r}')
    await b2.close()

# an element on its way out: already fading, or its fade (opacity, blur or lift) started. Late in a long run headless frames
# come late, so a set moment can still show the first frame; the transition itself is there from the click on
LIFT = "(e => +getComputedStyle(e).opacity < 1 || e.getAnimations().some(a => /opacity|filter|translate/.test(a.transitionProperty || '')))"

async def settle(p, timeout=8000):
    """The open view has risen in: none of its rising parts still moving. On a busy computer headless frames lag behind
    the clock, so a view is read once it has settled rather than after a set time (the set time stays as the least wait)."""
    try:
        await p.wait_for_function("""(v => !v || [...v.querySelectorAll('[data-anim]')].every(e => e.getAnimations().every(a =>
            a.playState !== 'running' || !isFinite(a.effect.getComputedTiming().endTime))))(document.getElementById(document.documentElement.dataset.view))""", timeout=timeout)
    except Exception: pass   # the checks that follow then say what is wrong

async def hub_pricing_view(b, errs):
    p = await page(b, 1280); await p.goto(BASE); await p.wait_for_timeout(900)
    await p.evaluate("location.hash = 'pricing'"); await p.wait_for_timeout(300)   # no link in the bar for now
    r = await p.evaluate(f"[document.documentElement.dataset.view, location.hash, {LIFT}(document.querySelector('.stage > .title')), +getComputedStyle(document.querySelector('#pricing .plan')).opacity]")
    ok(r[0] == 'pricing' and r[1] == '#pricing' and r[2] and r[3] < 1, f'Pricing: the hub controls lift away first, like Review & Contact {r}')
    await p.wait_for_timeout(1500); await settle(p)
    plans = await p.evaluate("""[...document.querySelectorAll('#pricing .plan')].map(c => { const r = c.getBoundingClientRect();
        return [c.querySelector('h3').textContent, c.querySelectorAll('li').length, !!c.querySelector('.plan-cta'), Math.round(r.top), +getComputedStyle(c).opacity]; })""")
    ok([x[0] for x in plans] == ['Entry Plan', 'Premium Plan'] and plans[0][1] == 0 and plans[1][1] >= 3 and all(x[2] and x[4] == 1 for x in plans),
       f'Pricing: an Entry Plan (its list left out for now) and a Premium Plan with what it includes {plans}')
    pr = [await p.evaluate(f"(c => [c.querySelector('.plan-price').textContent, c.querySelector('.plan-tax').textContent])(document.querySelectorAll('#pricing .plan')[{i}])") for i in (0, 1)]
    ok(pr == [['Free', 'No charge'], ['5.99€/ month', 'All taxes included']], f'Pricing: the Entry Plan free, the Premium Plan 5.99€ a month (the € after the price), all taxes included {pr}')
    foot = await p.evaluate("[...document.querySelectorAll('#pricing .plan')].map(c => Math.round(c.getBoundingClientRect().bottom - c.querySelector('.plan-cta').getBoundingClientRect().bottom))")
    ok(foot[0] == foot[1], f'Pricing: both buttons sit at the foot of their card {foot}')
    ok(len(plans) == 2 and plans[0][3] == plans[1][3], 'Pricing 1280 px: the two plans side by side')
    ok(await p.evaluate("document.activeElement.id") == 'backMain', 'Pricing: focus on the way back')
    await p.click('#backMain'); await p.wait_for_timeout(1600)
    ok(await p.evaluate("[document.documentElement.dataset.view, location.hash]") == ['hub', ''], 'Pricing: Back returns to the room')
    await p.goto(BASE + '#pricing'); await p.wait_for_timeout(700)
    ok(await p.evaluate("document.documentElement.dataset.view") == 'pricing', 'Pricing: a link to #pricing opens it')
    await p.keyboard.press('Escape'); await p.wait_for_timeout(300)
    ok(await p.evaluate("document.documentElement.dataset.view") == 'hub', 'Pricing: Escape closes it')
    await p.context.close()
    for w in (390, 360):
        p = await page(b, w, 800); await p.goto(BASE + '#pricing'); await p.wait_for_timeout(900)
        r = await p.evaluate("""(() => { const c = [...document.querySelectorAll('#pricing .plan')].map(e => e.getBoundingClientRect());
            return [c[1].top >= c[0].bottom - 1, c.every(x => x.left >= 0 && x.right <= innerWidth), document.documentElement.scrollWidth - innerWidth]; })()""")
        ok(r[0] and r[1] and r[2] <= 0, f'Pricing {w} px: the plans stack and fit the screen {r}')
        await p.context.close()

async def hub_about_view(b, errs):
    # About holds Pricing's slot in the bar; Pricing has no link, and stays behind ?pricing
    p = await page(b, 1280, pricing=False); await p.goto(BASE); await p.wait_for_timeout(900)
    r = await p.evaluate("(a => [a.textContent.trim(), a.getAttribute('href'), !!a.querySelector('svg'), document.getElementById('pricingLink')])(document.getElementById('aboutLink'))")
    ok(r == ['About', '#about', True, None], f'About: the link with its icon is in the bar, Pricing has none {r}')
    await p.click('#aboutLink'); await p.wait_for_timeout(300)
    r = await p.evaluate(f"[document.documentElement.dataset.view, location.hash, {LIFT}(document.querySelector('.stage > .title')), +getComputedStyle(document.querySelector('#about .about-card')).opacity]")
    ok(r[0] == 'about' and r[1] == '#about' and r[2] and r[3] < 1, f'About: the hub controls lift away first, like Review & Contact {r}')
    await p.wait_for_timeout(1500); await settle(p)
    r = await p.evaluate("""(() => { const h = document.querySelector('#about h2'), n = document.getElementById('aboutNexus');
        return [document.querySelector('#about .eyebrow span').textContent, h.textContent, getComputedStyle(h.querySelector('b')).fontWeight, getComputedStyle(h.querySelector('.lite')).fontWeight,
          getComputedStyle(h.querySelector('em')).color != getComputedStyle(h).color, n.getAttribute('href'), n.target, getComputedStyle(document.querySelector('.acct-link')).backgroundColor != getComputedStyle(document.getElementById('aboutLink')).backgroundColor]; })()""")
    ok(r[:6] == ['Who we are', 'Two students, two labs.', '700', '300', True, 'https://nexusandhub.com/'] and r[6] == '', f'About: the eyebrow, the headline in two weights with an accent word, the Nexus Hub link in the same tab {r}')
    ok(await p.evaluate("document.activeElement.id") == 'backMain', 'About: focus on the way back')
    await p.click('#backMain'); await p.wait_for_timeout(1600)
    ok(await p.evaluate("[document.documentElement.dataset.view, location.hash, document.activeElement.id]") == ['hub', '', 'aboutLink'], 'About: Back returns to the room, focus on the link')
    await p.click('#aboutLink'); await p.wait_for_timeout(900)
    await p.keyboard.press('Escape'); await p.wait_for_timeout(2200)
    r = await p.evaluate("[document.documentElement.dataset.view, document.activeElement.id]")
    ok(r == ['hub', 'aboutLink'], f'About: Escape closes it, focus on the link {r}')
    await p.click('#aboutLink'); await p.wait_for_timeout(900); await p.go_back(); await p.wait_for_timeout(900)
    ok(await p.evaluate("document.documentElement.dataset.view") == 'hub', 'About: the browser Back closes it')
    # Pricing closed: no link, #pricing shows the room; the preview (?pricing) opens it
    await p.goto(BASE + '#pricing'); await p.wait_for_timeout(900)
    ok(await p.evaluate("[document.documentElement.dataset.view, location.hash, !!document.getElementById('pricing').inert]") == ['hub', '', True],
       'Pricing closed: a link to #pricing shows the room')
    await p.goto(BASE + '?pricing#pricing'); await p.wait_for_timeout(900)
    ok(await p.evaluate("document.documentElement.dataset.view") == 'pricing', 'Pricing preview: ?pricing#pricing still opens it')
    await p.context.close()
    for w in (390, 360):
        p = await page(b, w, 800); await p.goto(BASE + '#about'); await p.wait_for_timeout(900)
        r = await p.evaluate("[document.documentElement.scrollWidth - innerWidth, document.getElementById('about').scrollWidth - innerWidth]")
        ok(r[0] <= 0 and r[1] <= 0, f'About {w} px: no sideways scroll {r}')
        await p.context.close()

async def hub_back_to_main(b, errs):
    p = await page(b, 1280); await p.goto(BASE); await p.wait_for_timeout(900)
    r = await p.evaluate("""(() => { const d = document.querySelector('.topdock'), kids = [...d.children].filter(e => !e.classList.contains('sep')), bm = document.querySelector('.back-main');
        return [!!bm.closest('.maindock'), Math.round(bm.getBoundingClientRect().left) <= 24, kids.indexOf(d.querySelector('.acct-link')), bm.querySelector('.bm-l').textContent.trim(), bm.tagName, bm.getAttribute('href'), bm.target]; })()""")
    ok(r == [True, True, 0, 'Back to Main', 'A', 'https://nexusandhub.com/', ''], f'hub: "Back to Main" in the top-left corner, a link to the main page (MAIN_PAGE_URL), Account first in the top bar {r}')
    await p.route('https://nexusandhub.com/**', lambda route: route.fulfill(body='the main page', content_type='text/html'))   # the test never leaves the machine
    for w, lang in ((1280, 'en'), (1280, 'fr'), (800, 'en'), (800, 'fr')):   # the two corners always match
        q = await page(b, w); await q.goto(BASE + '?lang=' + lang); await q.wait_for_timeout(900)
        m, l = await q.evaluate("[document.querySelector('.maindock').offsetWidth, document.querySelector('.langdock').offsetWidth]")
        fits = await q.evaluate("(a => a.scrollWidth <= a.clientWidth + 1)(document.querySelector('.back-main'))")
        ok(m == l and fits, f'hub {w} px {lang}: Back to Main is as wide as English / French ({m} / {l}), its name fits')
        await q.context.close()
    # inside a view the same pill morphs into Back / Retour (same place, same width), closes the view, and turns back
    for lang, word in (('en', 'Back'), ('fr', 'Retour')):
        q = await page(b, 1280); await q.goto(BASE + '?lang=' + lang); await q.wait_for_timeout(900)
        w0 = await q.evaluate("document.getElementById('backMain').getBoundingClientRect().width")
        await q.click('#down'); await q.wait_for_timeout(1800)
        r = await q.evaluate("""(() => { const b = document.getElementById('backMain'), o = s => +getComputedStyle(b.querySelector(s)).opacity;
            return [Math.round(b.getBoundingClientRect().width), o('.bm-b'), o('.bm-l'), +getComputedStyle(b.querySelector('svg+svg')).opacity]; })()""")
        ok(abs(r[0] - w0) <= 1 and r[1:] == [1, 0, 1] and await q.get_by_role('link', name=word, exact=True).count() == 1, f'hub {lang}: in Review & Contact the pill reads {word}, same width, arrow icon ({w0} {r})')
        await q.click('#backMain')
        try: await q.wait_for_function("document.documentElement.dataset.view === 'hub' && +getComputedStyle(document.querySelector('#backMain .bm-l')).opacity === 1", timeout=5000)
        except Exception: pass
        r = await q.evaluate("[document.documentElement.dataset.view, location.href.includes('nexusandhub'), +getComputedStyle(document.querySelector('#backMain .bm-l')).opacity]")
        ok(r == ['hub', False, 1], f'hub {lang}: the pill closes the view and goes back to Back to Main {r}')
        await q.context.close()
    q = await page(b, 390, 800); await q.goto(BASE + '#reviews'); await q.wait_for_timeout(1800)
    ok(await q.get_by_role('link', name='Back', exact=True).count() == 1 and await q.evaluate("document.getElementById('backMain').getBoundingClientRect().width") < 40, 'hub 390 px: in a view the capsule keeps its icon, now named Back')
    await q.context.close()
    await p.click('.maindock .back-main'); await p.wait_for_timeout(600)
    ok(p.url == 'https://nexusandhub.com/' and len(p.context.pages) == 1, f'hub: Back to Main opens the main page in the same tab {p.url}')
    await p.context.close()

# the top bar's own buttons, Account to About (on phones Back to Main and English / French sit on the same glass, at its ends)
BAR_BUTTONS = """(() => { const a = document.querySelector('.acct-link').getBoundingClientRect(), b = document.querySelector('.about-link').getBoundingClientRect();
    return [a.left, Math.min(a.top, b.top), b.right, Math.max(a.bottom, b.bottom)]; })()"""

# phones: Back to Main, Account, Night / Day, About and EN / FR on one bar with one gap between them; one card on the screen
# (its neighbours start past the edges); Review & Contact low on the screen; the bar and Review & Contact as wide as Enter course
PHONE_HUB = """(() => { const R = s => document.querySelector(s).getBoundingClientRect(), t = R('.hubbar'), row = ['.back-main', '.acct-link', '.topdock .seg', '.about-link', '.langdock .seg'].map(R),
    card = R('#hit'), d = R('.stage>.dock'), dn = R('#down'), gap = parseFloat(document.getElementById('stage').style.getPropertyValue('--gap')), gaps = row.slice(1).map((x, i) => x.left - row[i].right);
  return { oneBar: row.every(x => Math.abs(x.top + x.height / 2 - (t.top + t.height / 2)) < 2 && x.left >= t.left && x.right <= t.right),
           evenGaps: Math.min(...gaps) >= (innerWidth < 375 ? 6 : 8) && Math.max(...gaps) - Math.min(...gaps) <= 2,   // the smallest phones: a tighter bar, as wide as Enter course
           fits: t.left >= 0 && t.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth,
           oneCard: card.left >= 16 && innerWidth / 2 + card.width / 2 + gap >= innerWidth + 16, compact: card.height < card.width,
           down: dn.top >= d.bottom + 12 && innerHeight - dn.bottom >= 12 && innerHeight - dn.bottom <= 40,
           asWide: [t, dn].every(x => Math.abs(x.width - (card.width - 2 * parseFloat(document.getElementById('stage').style.getPropertyValue('--bp')))) <= 1.5) }; })()"""

async def hub_phone_layout(b, errs):
    for w, hgt in ((390, 844), (360, 740), (360, 640)):
        for lang in ('en', 'fr'):
            p = await page(b, w, hgt); await p.goto(BASE + '?lang=' + lang); await p.wait_for_timeout(900)
            r = await p.evaluate(PHONE_HUB)
            ok(all(r.values()), f'hub {w}x{hgt} {lang}: one top bar with even gaps, one compact card at a time, Review & Contact under the dock {r}')
            if lang == 'en':
                ok(await p.get_by_role('link', name='Account', exact=True).count() == 1 and await p.get_by_role('link', name='Back to Main', exact=True).count() == 1,
                   f'hub {w} px: Back to Main and Account keep their names behind their icons')
            await p.context.close()
    b2 = await b.browser_type.launch(args=['--disable-webgl', '--disable-3d-apis'])
    for w in (390, 1280):
        c = await b2.new_context(viewport={'width': w, 'height': 844}); p = await c.new_page(); await p.goto(BASE); await p.wait_for_timeout(600)
        r = await p.evaluate("[...document.querySelectorAll('.flat-card')].map(c => [...c.children].map(e => e.tagName).join(' '))")
        ok(len(r) == 4 and all(x in ('H2 A', 'H2 SPAN', 'H2 BUTTON') for x in r), f'no WebGL {w} px: each card shows its name and its button, no line under the name {r}')
        await c.close()
    await b2.close()

# Back to Main, the top bar's buttons and English / French: one line, apart and on the screen
TOP_ROW = """(() => { const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    const row = [r('.maindock .back-main'), """ + BAR_BUTTONS + """, r('.langdock .seg')], mid = x => (x[1] + x[3]) / 2;
    return { line: row.every(x => Math.abs(mid(x) - mid(row[0])) < 3), apart: row[1][0] - row[0][2] >= 6 && row[2][0] - row[1][2] >= 6,
             inside: row[0][0] >= 0 && row[2][2] <= innerWidth && row.every(x => x[1] >= 0 && x[3] < 70), over: document.documentElement.scrollWidth - innerWidth }; })()"""

async def hub_top_one_line(b, errs):
    bad = []
    for w in (360, 430, 600, 699, 700, 768, 820, 899, 900, 1024, 1280):
        for lang in ('en', 'fr'):
            p = await page(b, w, 820); await p.goto(BASE + '?lang=' + lang); await p.wait_for_timeout(700)
            for view in ('', 'reviews', 'pricing', 'about', 'account', 'software', 'legal'):
                if view: await p.evaluate(f"location.hash = '{view}'"); await p.wait_for_timeout(150)
                r = await p.evaluate(TOP_ROW)
                if not (r['line'] and r['apart'] and r['inside'] and r['over'] <= 0): bad.append((w, lang, view or 'hub', r))
            await p.context.close()
    ok(not bad, f'hub, every width from 360 to 1280 px, English and French, every view: Back to Main, the top bar and EN / FR on one line {bad[:4]}')

async def hub_legal_view(b, errs):
    p = await page(b, 1280); await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500)
    foot = await p.evaluate("[...document.querySelectorAll('#more .legal-foot .official')].map(e => e.textContent)")
    ok(len(foot) == 2 and 'Not an official EDHEC website' in foot[0] and re.fullmatch(r'© 20\d\d Zadig Colin\. All rights reserved\.', foot[1]),
       f'Review & Contact: under the contact, the disclaimer and the copyright {foot}')
    await p.click('#legalLink'); await p.wait_for_timeout(1500); await settle(p)   # the sections rise one after the other
    r = await p.evaluate("""[document.documentElement.dataset.view, location.hash, [...document.querySelectorAll('#legal .legal-card h3')].map(e => e.textContent),
        +getComputedStyle(document.querySelector('#lgAbout')).opacity, document.activeElement.id]""")
    ok(r[0] == 'legal' and r[1] == '#legal' and r[3] > 0.99 and r[4] == 'backMain', f'Legal information: opens from Review & Contact, focus on the way back {r[:2] + r[3:]}')
    ok(r[2] == ['About the project', 'Legal notice', 'Terms of use', 'Your data', 'Copyright', 'Prices and sales'], f'Legal information: its six sections {r[2]}')
    joint = await p.evaluate("Object.fromEntries([...document.querySelectorAll('#lgAbout dt')].map(d => [d.textContent, d.nextElementSibling.textContent]))")
    ok(list(joint)[:3] == ['Main page', 'Partner site', 'Its publisher'] and all(joint.values()), f'About the project: the joint project, its main page and the partner site (MAIN_PAGE_URL, PARTNER_… in build_site.py) {joint}')
    notice = await p.evaluate("Object.fromEntries([...document.querySelectorAll('#lgNotice dt')].map(d => [d.textContent, d.nextElementSibling.textContent]))")
    ok(notice.get('Publisher', '').startswith('Zadig Colin') and notice.get('Contact') == 'support@revision-hub.fr' and re.search(r'^(Netlify|Cloudflare), Inc\., .+, United States$', notice.get('Host', ''))
       and notice.get("Host's website", '').startswith('www.'), f'Legal notice: publisher, contact and host (LEGAL_HOST in build_site.py) {notice}')
    data = await p.evaluate("[...document.querySelectorAll('#lgData dt')].map(d => d.textContent)")
    ok(data == ['On your device', 'Ask AI', 'Explain (Political Science)', 'Reviews', 'Accounts', 'Google sign-in', 'Hosting and fonts', 'Why, and on what basis', 'Outside the EU', 'Your rights']
       and 'data controller' in await p.inner_text('#lgData') and 'tick a box' in await p.inner_text('#lgTerms'),
       f'Your data: what is kept and where, why and on what basis, transfers, rights; the terms are ticked to register {data}')
    await p.click('.legal-toc [data-to=lgData]'); await p.wait_for_timeout(900)
    top = await p.evaluate("Math.round(document.getElementById('lgData').getBoundingClientRect().top)")
    ok(60 <= top <= 140 and await p.evaluate("location.hash") == '#legal', f'Legal information: a pill scrolls to its section and keeps the view open ({top} px)')
    await p.click('#backMain'); await p.wait_for_timeout(1600)
    ok(await p.evaluate("[document.documentElement.dataset.view, location.hash, document.activeElement.id]") == ['more', '#reviews', 'legalLink'],
       'Legal information: Back returns to Review & Contact, focus on Legal information')
    await p.goto(BASE + '#legal'); await p.wait_for_timeout(900)
    ok(await p.evaluate("document.documentElement.dataset.view") == 'legal', 'Legal information: a link to #legal opens it')
    await p.keyboard.press('Escape'); await p.wait_for_timeout(300)
    ok(await p.evaluate("document.documentElement.dataset.view") == 'hub', 'Legal information: Escape closes it')
    await p.context.close()
    # the pills: every row ends where the sheets end; one line on big screens
    bad = []
    for w in (360, 390, 459, 460, 600, 799, 800, 1024, 1280):
        for lang in ('en', 'fr'):
            p = await page(b, w, 800); await p.goto(BASE + '?lang=' + lang + '#legal'); await p.wait_for_timeout(1300)
            r = await p.evaluate("""(() => { const c = document.querySelector('#lgAbout').getBoundingClientRect(), ps = [...document.querySelectorAll('.legal-toc .pill')].map(e => e.getBoundingClientRect());
                const rows = [...new Set(ps.map(x => Math.round(x.top)))].map(t => ps.filter(x => Math.round(x.top) === t));
                return { rows: rows.length, edges: rows.every(r => Math.abs(Math.min(...r.map(x => x.left)) - c.left) <= 1 && Math.abs(Math.max(...r.map(x => x.right)) - c.right) <= 1),
                         fit: [...document.querySelectorAll('.legal-toc .pill')].every(e => e.scrollWidth <= e.clientWidth) }; })()""")
            want = 1 if w >= 800 else 2 if w >= 460 else 3
            if r['rows'] != want or not r['edges'] or not r['fit']: bad.append((w, lang, r))
            await p.context.close()
    ok(not bad, f'Legal information: the pills\' rows end where the sheets end, one line from 800 px, two rows from 460 px, three below, the names inside their pills {bad[:4]}')
    for w in (390, 360):
        p = await page(b, w, 800); await p.goto(BASE + '#legal'); await p.wait_for_timeout(1200)
        r = await p.evaluate("""(() => { const c = [...document.querySelectorAll('#legal .legal-card')].map(e => e.getBoundingClientRect()), d = document.querySelector('#lgNotice dl');
            return [c.every(x => x.left >= 0 && x.right <= innerWidth), getComputedStyle(d).gridTemplateColumns.split(' ').length, document.documentElement.scrollWidth - innerWidth,
                    Math.round(document.querySelector('#legal .price-head').getBoundingClientRect().top)]; })()""")
        ok(r[0] and r[1] == 1 and r[2] <= 0 and r[3] >= 62, f'Legal information {w} px: the sheets fit, the notice in one column, below the top bar {r}')
        await p.context.close()

LANG = """(() => { const g = document.querySelector('.seg.lang'); if (!g) return null; const r = g.getBoundingClientRect();
    return { role: g.getAttribute('role'), label: g.getAttribute('aria-label'), opts: [...g.querySelectorAll('[role=radio]')].map(x => [x.getAttribute('aria-label'), x.getAttribute('aria-checked')]),
             box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], w: innerWidth, over: document.documentElement.scrollWidth - innerWidth }; })()"""

async def lang_switch_everywhere(b, errs):
    for w in (1280, 390, 360):
        p = await page(b, w, 800); await p.goto(BASE); await p.wait_for_timeout(900)
        g = await p.evaluate(LANG)
        ok(g and g['role'] == 'radiogroup' and g['label'] == 'Language' and g['opts'] == [['English', 'true'], ['French', 'false']], f'hub {w} px: an English / French switch {g and g["opts"]}')
        dock = await p.evaluate(f"({BAR_BUTTONS}).map(Math.round)")   # on phones the switch shares the top bar's glass, not its buttons
        clear = g and (g['box'][0] >= dock[2] or g['box'][1] >= dock[3])
        end = await p.evaluate("Math.round(document.querySelector('.hubbar').getBoundingClientRect().right)") if w < 700 else w   # phones: the end of the one bar
        ok(g and g['box'][2] >= end - 40 and g['box'][1] < 120 and clear and g['over'] <= 0 and dock[0] >= 0 and dock[2] <= w,
           f'hub {w} px: the switch sits at the right end of the top, clear of the top bar\'s buttons {g and g["box"]} {dock}')
        await p.context.close()
        for site in ('accounting.html', 'ccs.html'):
            p = await page(b, w, 800); await p.goto(BASE + site); await p.wait_for_timeout(600)
            g = await p.evaluate(LANG)
            inacts = await p.evaluate("!!document.querySelector('.rh-acts .seg.lang') && !!document.querySelector('.rh-acts .seg:not(.lang)')")
            ok(g and g['opts'] == [['English', 'true'], ['French', 'false']] and inacts and g['over'] <= 0, f'{site} {w} px: the switch sits beside Night / Day {g and g["box"]}')
            await p.context.close()
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(600)
    async with p.expect_navigation(): await p.click('.seg.lang [data-lang=fr]')
    await p.wait_for_timeout(600)
    ok(await p.evaluate("[localStorage.getItem('ui-lang'), document.documentElement.lang, document.querySelector('.seg.lang [data-lang=fr]').getAttribute('aria-checked')]") == ['fr', 'fr', 'true'],
       'French chosen: saved, the page in French, the switch shows it')
    await p.goto(BASE); await p.wait_for_timeout(700)
    ok(await p.evaluate("document.documentElement.lang") == 'fr', 'the choice holds on the hub too')
    async with p.expect_navigation(): await p.click('.seg.lang [data-lang=en]')
    await p.wait_for_timeout(600)
    ok(await p.evaluate("[localStorage.getItem('ui-lang'), document.documentElement.lang]") == ['en', 'en'], 'English chosen: back to English')
    await p.context.close()

DOCKS = """(() => { const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const m = r('.maindock'), t = """ + BAR_BUTTONS + """, l = r('.langdock');
    return { main: m.map(Math.round), clear: !hit(m, t) && !hit(l, t) && !hit(m, l), over: document.documentElement.scrollWidth - innerWidth }; })()"""

async def hub_account_view(b, errs):
    p = await page(b, 1280); await p.goto(BASE); await p.wait_for_timeout(900)
    d = await p.evaluate(DOCKS)
    ok(d['main'][0] <= 20 and d['main'][1] <= 20 and d['clear'] and await p.inner_text('.topdock #accountLink') == 'Account', f'hub 1280 px: "Account" in the top bar, Back to Main in the top-left corner, clear of each other {d}')
    sent = []; p.on('request', lambda r: sent.append(r.url) if r.method != 'GET' else None)
    await p.click('#accountLink'); await p.wait_for_timeout(300)
    r = await p.evaluate(f"[document.documentElement.dataset.view, location.hash, {LIFT}(document.querySelector('.stage > .title')), +getComputedStyle(document.querySelector('#acctCard')).opacity]")
    ok(r[0] == 'account' and r[1] == '#account' and r[2] and r[3] < 1, f'Account: the hub controls lift away first, like Review & Contact {r}')
    await p.wait_for_timeout(1500); await settle(p)
    card = await p.evaluate("""(() => { const c = document.getElementById('acctCard'), s = getComputedStyle(c);
        return [+s.opacity, c.dataset.mode, [...c.querySelectorAll('input')].filter(i => i.offsetHeight > 30 && !i.closest('[inert]')).map(i => i.name), c.querySelector('.acct-go').classList.contains('irid'), s.borderRadius]; })()""")
    ok(card[0] == 1 and card[1] == 'login' and card[2] == ['email', 'password'] and card[3] and card[4] == '28px',
       f'Account: one card like the course cards, Log in first (e-mail, password, an iridescent button) {card}')
    ok(await p.evaluate("document.activeElement.id") == 'backMain', 'Account: focus on the way back')
    await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(700)
    reg = await p.evaluate("""(() => { const c = document.getElementById('acctCard'), vis = e => getComputedStyle(e).visibility === 'visible';
        return [c.dataset.mode, [...c.querySelectorAll('input')].filter(i => i.offsetHeight > 30 && !i.closest('[inert]')).map(i => i.name),
                [...c.querySelectorAll('h2 > *')].filter(vis).map(e => e.textContent), [...c.querySelectorAll('.acct-go .swap > *')].filter(vis).map(e => e.textContent),
                document.querySelector('#acctMode [data-mode=register]').getAttribute('aria-checked')]; })()""")
    ok(reg == ['register', ['name', 'email', 'password'], ['Create your account'], ['Create account'], 'true'], f'Account: Register adds the name and changes the title and the button {reg}')
    await p.fill('#acctForm [name=email]', 'student@example.com'); await p.fill('#acctForm [name=password]', 'not-a-real-one')
    await p.click('#acctForm .acct-go'); await p.wait_for_timeout(300)
    msg = await p.inner_text('#acctMsg')
    ok('Type your name' in msg and not sent and await p.evaluate("location.hash") == '#account', f'Account: Register without a name asks for it, and sends nothing ({msg!r}, {sent})')
    await p.focus('#acctMode [data-mode=register]'); await p.keyboard.press('ArrowLeft'); await p.wait_for_timeout(100)
    ok(await p.evaluate("[document.getElementById('acctCard').dataset.mode, document.getElementById('acctMsg').textContent]") == ['login', ''], 'Account: arrow keys switch back to Log in')
    await p.click('#backMain')   # focus comes back once the room has settled (1.4 s): wait for it rather than for a set time
    try: await p.wait_for_function("document.activeElement && document.activeElement.id === 'accountLink'", timeout=4000)
    except Exception: pass
    r = await p.evaluate("[document.documentElement.dataset.view, location.hash, document.activeElement.id]")
    ok(r == ['hub', '', 'accountLink'], f'Account: Back returns to the room, focus on Account {r}')
    await p.context.close()
    for w in (820, 700, 390, 360):
        p = await page(b, w, 800); await p.goto(BASE + '#account'); await p.wait_for_timeout(1500)
        d = await p.evaluate(DOCKS)
        fit = await p.evaluate("(r => [r.left >= 0 && r.right <= innerWidth, Math.round(r.top) >= 62])(document.getElementById('acctCard').getBoundingClientRect())")
        ok(d['clear'] and d['over'] <= 0 and all(fit), f'Account {w} px: the docks do not overlap, the card fits below them {d} {fit}')
        await p.context.close()

async def hub_account_holds_still(b, errs):
    # with real (Windows) scrollbars: Register's longer card makes the view scroll, and nothing may jump sideways
    b2 = await b.browser_type.launch(ignore_default_args=['--hide-scrollbars'])
    p = await (await b2.new_context(viewport={'width': 1280, 'height': 760})).new_page(); await p.goto(BASE + '#account'); await p.wait_for_timeout(1800)
    M = "(c => [+c.left.toFixed(1), (v => v.scrollHeight > v.clientHeight)(document.getElementById('account'))])(document.getElementById('acctCard').getBoundingClientRect())"
    a = await p.evaluate(M); await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(1000); r = await p.evaluate(M)
    ok(r[1] and a[0] == r[0], f'Account 1280x760: Register makes the view scroll, and the card does not move sideways {a} {r}')
    await b2.close()

BLUR = "(m => m && m !== 'none' ? parseFloat(m.replace(/[^0-9.]/g, '')) : 0)(getComputedStyle(document.documentElement, '::after').backdropFilter)"
# how opaque the frost over the page is (the alpha of its colour, 'oklab(… / 0.7)' or 'rgba(…, 0.7)')
VEIL = r"(c => { const m = c.match(/\/\s*([\d.]+)\s*\)$/) || c.match(/^rgba\([^)]*,\s*([\d.]+)\)$/); return m ? +m[1] : c === 'transparent' ? 0 : 1; })(getComputedStyle(document.documentElement, '::after').backgroundColor)"

# a browser that cannot carry a view transition from one page to the next (Firefox): the language change is the frost
NO_VT = "delete window.CSSViewTransitionRule"

async def lang_switch_blur(b, errs):
    # the hub: the page blurs where it is (nothing moves), then comes back sharp in French
    p = await page(b, 1280); await p.add_init_script(NO_VT); await p.goto(BASE); await p.wait_for_timeout(1200)
    # the page notes what it looks like the moment the blur starts (the blur's own animation, not its value at a set time:
    # headless frames come late); sessionStorage carries the note through the reload
    await p.evaluate("""new MutationObserver((_, mo) => { const h = document.documentElement; if (!h.classList.contains('rh-lang-out')) return; mo.disconnect();
        const a = document.getAnimations().find(x => x.animationName === 'rh-blur-out');
        sessionStorage.setItem('t-blur', JSON.stringify([h.className, a ? a.effect.getTiming().duration : 0, +getComputedStyle(document.querySelector('.stage > .title')).opacity,
            getComputedStyle(document.querySelector('.topdock')).translate, h.lang])); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })""")
    async with p.expect_event('load'):   # the reload, once the page has blurred
        await p.click('.seg.lang [data-lang=fr]')
    r = await p.evaluate("JSON.parse(sessionStorage.getItem('t-blur') || 'null')") or ['', 0, 0, '', '']
    ok('rh-lang-out' in r[0] and 'rh-leaving' not in r[0] and r[1] >= 400 and r[2] == 1 and r[3] == 'none' and r[4] == 'en', f'language change, hub: the page blurs gradually, nothing moves {r}')
    await p.wait_for_timeout(60)
    a = await p.evaluate(f"[document.documentElement.lang, document.documentElement.className, {BLUR}, {VEIL}]")
    ok(a[0] == 'fr' and 'rh-lang-in' in a[1] and 'rh-returning' not in a[1] and a[2] > 15, f'language change, hub: the page comes back in French under the full blur {a}')
    ok(a[3] >= 0.6, f'language change, hub: under a deep frost, so the titles do not show as shapes that jump from one language to the other {a[3]}')
    await p.wait_for_timeout(2600)
    s = await p.evaluate(f"[document.documentElement.className, {BLUR}, +getComputedStyle(document.querySelector('.stage > .title')).opacity, document.documentElement.dataset.view]")
    ok(not any(c in s[0] for c in ('rh-lang', 'rh-leav', 'rh-return')) and s[1] == 0 and s[2] > .99 and s[3] == 'hub', f'language change, hub: then sharp {s}')
    # from a view: it stays where it is, blurs, and comes back open
    await p.goto(BASE + '#pricing'); await p.wait_for_timeout(1500)
    async with p.expect_event('load'):
        await p.click('.seg.lang [data-lang=en]'); await p.wait_for_timeout(400)
        o = await p.evaluate("+getComputedStyle(document.querySelector('#pricing .plan')).opacity")
    await p.wait_for_timeout(60)
    n = await p.evaluate("[+getComputedStyle(document.querySelector('#pricing .plan')).opacity, ...['#pricing .plan', '#pricing .price-head', '#gl', '.stage > .title'].map(s => document.querySelector(s).getAnimations().length)]")
    ok(n == [1, 0, 0, 0, 0], f'language change from Pricing: only the blur plays, the view does not open again {n}')
    await p.wait_for_timeout(1800)
    v = await p.evaluate("[document.documentElement.lang, document.documentElement.dataset.view, +getComputedStyle(document.querySelector('#pricing .plan')).opacity]")
    ok(o == 1 and v[:2] == ['en', 'pricing'] and v[2] > .99, f'language change from Pricing: the plans stay put, Pricing comes back in English ({o}, {v})')
    # Account: the same
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1500)
    async with p.expect_event('load'):
        await p.click('.seg.lang [data-lang=fr]'); await p.wait_for_timeout(400)
    await p.wait_for_timeout(60)
    n = await p.evaluate("[document.documentElement.lang, document.documentElement.dataset.view, +getComputedStyle(document.getElementById('acctCard')).opacity, document.getElementById('acctCard').getAnimations().length]")
    ok(n == ['fr', 'account', 1, 0], f'language change from Account: only the blur plays {n}')
    await p.context.close()
    # a course: the content stays put and blurs, then comes back sharp in French on the same tab
    p = await page(b, 1280); await p.add_init_script(NO_VT); await p.goto(BASE + 'accounting.html#learn'); await p.wait_for_timeout(900)
    async with p.expect_event('load'):
        await p.click('.seg.lang [data-lang=fr]'); await p.wait_for_timeout(350)
        c = await p.evaluate(f"[document.documentElement.classList.contains('rh-leave'), +getComputedStyle(document.querySelector('.top')).opacity, {BLUR}]")
    await p.wait_for_timeout(100)
    d = await p.evaluate("[document.documentElement.lang, document.documentElement.classList.contains('rh-arrive'), document.documentElement.classList.contains('rh-lang-in'), location.hash]")
    ok(not c[0] and c[1] == 1 and c[2] > 3 and d == ['fr', False, True, '#learn'], f'language change, course: a blur, no movement, back in French on the same tab {c} {d}')
    await p.wait_for_timeout(2600)
    ok(await p.evaluate(f"[{BLUR}, /rh-lang/.test(document.documentElement.className)]") == [0, False], 'language change, course: then sharp')
    await p.context.close()
    # reduced motion: a plain reload
    p = await page(b, 1280, reduced_motion='reduce'); await p.goto(BASE); await p.wait_for_timeout(900)
    async with p.expect_navigation(): await p.click('.seg.lang [data-lang=fr]')
    await p.wait_for_timeout(300)
    ok(await p.evaluate("[document.documentElement.lang, /rh-(lang|return)/.test(document.documentElement.className)]") == ['fr', False], 'language change, reduced motion: a plain reload')
    await p.context.close()

# what the new page sees when it is first shown, then once its view transition is over (sessionStorage 't-morph')
MORPH_REC = r"""try { sessionStorage.length;
addEventListener('pagereveal', e => {
  const h = document.documentElement, vt = e.viewTransition;
  const rec = { vt: !!vt, lang: h.lang, title: document.title, bar: (document.querySelector('.topdock') || document.querySelector('.rh-top') || document.body).innerText.replace(/\s+/g, ' ').trim(),
                frost: getComputedStyle(h, '::after').backdropFilter, hidden: getComputedStyle(document.body).visibility };
  const put = () => sessionStorage.setItem('t-morph', JSON.stringify(rec));
  if (!vt) { rec.done = true; put(); return; }
  put();
  vt.ready.then(() => { rec.named = document.querySelectorAll('[data-vt]').length;
    // the boxes whose words did not change, with the animations of their new picture
    rec.same = [...document.querySelectorAll('[data-vt]')].filter(b => b.style.viewTransitionClass === 'rh-vt-same').map(b => [b.textContent.trim().slice(0, 30),
      document.getAnimations().filter(a => a.effect && a.effect.pseudoElement === '::view-transition-new(' + b.style.viewTransitionName + ')').map(a => a.animationName).join()]);
    put(); });
  vt.finished.then(() => setTimeout(() => { Object.assign(rec, { after: document.querySelectorAll('[data-vt]').length, cls: h.className, url: location.search + location.hash,
    view: h.dataset.view || '', y: Math.round(scrollY), done: true }); put(); }, 60));
});
} catch (e) {}"""
SWAP_REC = "sessionStorage.removeItem('t-morph'); addEventListener('pageswap', e => sessionStorage.setItem('t-swap', JSON.stringify([!!e.viewTransition, document.querySelectorAll('[data-vt]').length])))"

async def lang_switch_morph(b, errs):
    # where the browser carries a view transition from one page to the next (Chromium here), the change is a morph: the
    # page loads again in the new language, already translated at its first paint, and both pages pair their text boxes
    async def switch(p, to):
        await p.evaluate(SWAP_REC)
        async with p.expect_event('load'):
            await p.click(f'.seg.lang [data-lang={to}]')
        await p.wait_for_function("(JSON.parse(sessionStorage.getItem('t-morph') || '{}')).done", timeout=8000)
        return await p.evaluate("[JSON.parse(sessionStorage.getItem('t-swap')), JSON.parse(sessionStorage.getItem('t-morph'))]")
    p = await page(b, 1280); await p.add_init_script(MORPH_REC); await p.goto(BASE + '#pricing'); await p.wait_for_timeout(1500)
    swap, m = await switch(p, 'fr')
    ok(swap[0] and swap[1] >= 5 and m['vt'] and m.get('named', 0) >= 5, f'language change, hub: a view transition, the text boxes paired on both pages (old {swap}, new {m.get("named")})')
    ok(m['lang'] == 'fr' and 'Compte' in m['bar'] and 'À propos' in m['bar'] and m['hidden'] == 'visible' and m['frost'] == 'none',
       f'language change, hub: the new page is French from its first paint, with no frost over it {[m["lang"], m["bar"], m["hidden"], m["frost"]]}')
    ok(m['after'] == 0 and 'rh-lang' not in m['cls'] and m['url'] == '#pricing' and m['view'] == 'pricing',
       f'language change, hub: then the names are cleared, ?lang= leaves the address and Pricing is still open {[m["after"], m["cls"], m["url"], m["view"]]}')
    swap, m = await switch(p, 'en')
    ok(m['vt'] and m['lang'] == 'en' and 'Account' in m['bar'] and m['after'] == 0, f'language change, hub: and back to English the same way {[m["vt"], m["lang"], m["bar"]]}')
    await p.context.close()
    # the room, where the title shows: words that are the same in both languages blur too, without fading
    p = await page(b, 1280); await p.add_init_script(MORPH_REC); await p.goto(BASE); await p.wait_for_timeout(1500)
    swap, m = await switch(p, 'fr'); same = m.get('same', [])
    ok(any(t == 'Revision Hub' for t, _ in same) and all(a == 'rh-vt-soften' for _, a in same),
       f'language change, hub: words that stay the same (the title) blur and sharpen with the page {same}')
    await p.context.close()
    # a course: the page comes back where it was scrolled (a load, unlike a reload, would start at the top)
    p = await page(b, 1280); await p.add_init_script(MORPH_REC); await p.goto(BASE + 'accounting.html#learn'); await p.wait_for_timeout(1200)
    await p.evaluate("scrollTo(0, 400)"); await p.wait_for_timeout(200)
    swap, m = await switch(p, 'fr')
    ok(m['vt'] and m['lang'] == 'fr' and 'Comptabilité' in m['title'] and m['url'] == '#learn' and abs(m['y'] - 400) <= 4,
       f'language change, course: a morph, in French at once, on the same tab and scrolled as before {[m["vt"], m["title"], m["url"], m["y"]]}')
    await p.context.close()

async def bs_training(b, errs):
    # the hub: Business Software opens Word and Excel, like Pricing
    p = await page(b, 1280); await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#next'); await p.wait_for_timeout(1300)
    await p.click('#enterBtn'); await p.wait_for_timeout(300)
    r = await p.evaluate(f"[document.documentElement.dataset.view, location.hash, {LIFT}(document.querySelector('.stage > .title')), +getComputedStyle(document.querySelector('#software .plan')).opacity]")
    ok(r[:2] == ['software', '#software'] and r[2] and r[3] < 1, f'Business Software: Enter course opens Word / Excel with the Review & Contact movement {r}')
    await p.wait_for_timeout(1500); await settle(p)
    cards = await p.evaluate("""[...document.querySelectorAll('#software .plan')].map(c => { const r = c.getBoundingClientRect(), n = c.querySelector('h3'), sub = c.querySelector('.sw-sub'), go = c.querySelector('.sw-go');
        return [n.textContent.trim(), !c.querySelector('svg, img'), sub && +getComputedStyle(sub).fontSize.slice(0, -2) < 14, c.querySelectorAll('li').length, go.textContent.trim(), go.getAttribute('href'), go.classList.contains('irid'), Math.round(r.top), +getComputedStyle(c).opacity]; })""")
    ok([c[0] for c in cards] == ['Word', 'Excel'] and all(c[1] and c[2] and c[3] >= 3 and c[4] == 'Enter Training' and c[6] and c[8] == 1 for c in cards)
       and [c[5] for c in cards] == ['word.html', 'excel.html'] and cards[0][7] == cards[1][7],
       f'Word / Excel: two cards like Pricing, each with its name (no Microsoft logo), a small line, what it covers and Enter Training {cards}')
    ok(await p.evaluate("document.activeElement.id") == 'backMain', 'Word / Excel: focus on the way back')
    async with p.expect_navigation():
        await p.click('.sw-word .sw-go'); await p.wait_for_timeout(350)
        out = await p.evaluate("""(b => [b.classList.contains('pop'), b.querySelectorAll('.drop').length, !!b.querySelector('.ring'), document.documentElement.classList.contains('rh-view-out'),
            """ + LIFT + """(document.querySelector('#software .plan')), getComputedStyle(document.querySelector('#software .plan')).filter])(document.querySelector('.sw-word .sw-go'))""")
    ok(out[0] and out[1] >= 8 and out[2] and out[3] and out[4] and 'blur' in out[5], f'Enter Training: the Enter course click (bounce, ring, droplets) while the view lifts away {out}')
    await p.wait_for_timeout(200)
    w = await p.evaluate("[location.pathname, document.documentElement.classList.contains('rh-arrive'), [...document.querySelectorAll('#tabs .tab')].map(t => t.textContent), document.querySelector('.rh-brand b').textContent, JSON.parse(localStorage.getItem('rh-hub-v1')).last]")
    ok(w == ['/word.html', True, ['Overview', 'Cases', 'MCQ', 'Exam'], 'Word', 'bs'], f'Word: a course page that rises in, with Overview, Cases, MCQ and Exam {w}')
    await p.wait_for_timeout(1500)
    for v in ('cases', 'mcq', 'exam', 'home'):
        await p.click(f'#tabs [data-view={v}]'); await p.wait_for_timeout(250)
        ok(await p.evaluate("[location.hash.slice(1), document.querySelector('#tabs [aria-selected=true]').dataset.view, !!document.querySelector('#app .view h1, #app .view h2')]") == [v, v, True], f'Word: the {v} tab opens its view')
    async with p.expect_navigation(): await p.click('.rh-back')
    await p.wait_for_timeout(1500); await settle(p)
    ok(await p.evaluate("[location.hash, document.documentElement.dataset.view, +getComputedStyle(document.querySelector('#software .plan')).opacity]") == ['#software', 'software', 1],
       'Word: All courses comes back to Word / Excel on the hub')
    await p.keyboard.press('Escape'); await p.wait_for_timeout(1600)
    ok(await p.evaluate("[document.documentElement.dataset.view, document.getElementById('enterBtn').getAttribute('aria-label')]") == ['hub', 'Enter Business Software'], 'the hub is back on Business Software')
    await p.context.close()
    for w in (390, 360):
        p = await page(b, w, 800); await p.goto(BASE + '#software'); await p.wait_for_timeout(1500)
        r = await p.evaluate("(c => [c[1].top >= c[0].bottom - 1, c.every(x => x.left >= 0 && x.right <= innerWidth), document.documentElement.scrollWidth - innerWidth])([...document.querySelectorAll('#software .plan')].map(e => e.getBoundingClientRect()))")
        ok(r[0] and r[1] and r[2] <= 0, f'Word / Excel {w} px: the cards stack and fit the screen {r}')
        for site in ('word.html', 'excel.html'):
            await p.goto(BASE + site); await p.wait_for_timeout(700)
            r = await p.evaluate("[document.documentElement.scrollWidth - innerWidth, (e => e.scrollWidth - e.clientWidth)(document.querySelector('.rh-brand b'))]")
            ok(r[0] <= 0 and r[1] <= 1, f'{site} {w} px: no sideways scroll, the name fits {r}')
        await p.context.close()

async def courses_without_footer(b, errs):
    for site in ('accounting.html', 'ccs.html', 'sgc.html'):
        p = await page(b, 1280); await p.goto(BASE + site); await p.wait_for_timeout(500)
        r = await p.evaluate("[document.querySelectorAll('.site-foot, .fb-strip, .foot-who').length, document.querySelectorAll('#hero .label').length, /EDHEC BBA1/.test(document.getElementById('hero').textContent)]")
        ok(r == [0, 0, False], f'{site}: no footer block (creator, reviews, links) and no "EDHEC BBA1" line on the hero {r}')
        ok(await p.locator('[data-share-open], .share-ov').count() == 0, f'{site}: no Share button or dialog')
        await p.context.close()

async def course_legal_foot(b, errs):
    # every course page ends like Review & Contact: the disclaimer, the copyright and Legal information (the hub's #legal view)
    for w in (1280, 390, 360):
        p = await page(b, w, 800)
        for site in ('accounting.html', 'word.html', 'excel.html', 'macro.html', 'polsci.html'):
            await p.goto(BASE + site); await p.wait_for_timeout(600)
            await p.evaluate("scrollTo(0, document.documentElement.scrollHeight)"); await p.wait_for_timeout(150)
            r = await p.evaluate("""(f => { if (!f) return null; const a = f.querySelector('a'), ar = a.getBoundingClientRect(), fab = document.querySelector('.ask-fab'), br = fab && !fab.hidden ? fab.getBoundingClientRect() : null;
                return [f.previousElementSibling && f.previousElementSibling.id, [...f.querySelectorAll('p')].map(x => x.textContent), a.getAttribute('href'), a.textContent.trim(),
                        !br || ar.bottom <= br.top - 8 || ar.left >= br.right + 8, ar.bottom <= innerHeight, document.documentElement.scrollWidth - innerWidth]; })(document.querySelector('.rh-foot'))""")
            ok(r and r[0] == 'app' and 'Not an official EDHEC website' in r[1][0] and re.fullmatch(r'© 20\d\d Zadig Colin\. All rights reserved\.', r[1][1]) and r[2:4] == ['./#legal', 'Legal information']
               and r[4] and r[5] and r[6] <= 0, f'{site} {w} px: the foot of the page under the content, Legal information clear of Ask AI, no sideways scroll {r}')
        await p.context.close()
    for site, last in (('accounting.html', 'fa'), ('word.html', 'bs')):
        p = await page(b, 1280); await p.goto(BASE + site); await p.wait_for_timeout(600)
        async with p.expect_navigation(): await p.click('.rh-foot a')
        await p.wait_for_timeout(1500); await settle(p)
        r = await p.evaluate("[location.hash, document.documentElement.dataset.view, +getComputedStyle(document.querySelector('#lgAbout')).opacity, JSON.parse(localStorage.getItem('rh-hub-v1')).last]")
        ok(r[:2] == ['#legal', 'legal'] and r[2] > 0.99 and r[3] == last, f'{site}: Legal information goes back to the hub and opens its legal view {r}')
        await p.context.close()

async def ask_icon_centred(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    r = await p.evaluate("""(() => { const [bub, q] = [...document.querySelectorAll('.ask-fab svg path')].map(x => x.getBBox());
        return [bub.x, bub.y, bub.x + bub.width, bub.y + bub.height, q.x, q.y, q.x + q.width, q.y + q.height].map(v => Math.round(v * 10) / 10); })()""")
    bx0, by0, bx1, by1, qx0, qy0, qx1, qy1 = r
    ok(qx0 - bx0 >= 3 and bx1 - qx1 >= 3 and qy0 - by0 >= 2.5 and by1 - qy1 >= 2.5 and abs((qx0 + qx1) / 2 - (bx0 + bx1) / 2) <= 1.2,
       f'Ask AI icon: the question mark sits inside the bubble with room around it {r}')
    await p.context.close()

async def ask_close_smooth(b, errs):
    p = await page(b, 1280); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    await p.click('.ask-fab'); await p.wait_for_timeout(700)
    await p.click('.ask-x')
    r = await p.evaluate("""(() => { const a = document.querySelector('.ask-panel').getAnimations().find(x => x.animationName === 'ask-shrink');
        return a ? [a.effect.getTiming().duration, a.effect.getComputedTiming().easing || getComputedStyle(document.querySelector('.ask-panel')).animationTimingFunction] : null; })()""")
    dur = (r or [0])[0]
    ok(r and dur >= 300, f'Ask AI: the panel takes its time to shrink back ({r})')
    await p.wait_for_timeout(int(dur * 0.8))
    mid = await p.evaluate("[document.querySelector('.ask-fab').hidden, document.querySelector('.ask-panel').hidden]")
    ok(mid == [False, False], f'Ask AI: the button comes back while the panel is still shrinking into it {mid}')
    names = await p.evaluate("document.querySelector('.ask-fab').getAnimations().map(a => a.animationName)")
    ok('ask-fab-in' in names, f'Ask AI: the button eases back in instead of popping ({names})')
    await p.wait_for_timeout(600)
    ok(await p.evaluate("[document.querySelector('.ask-panel').hidden, document.activeElement === document.querySelector('.ask-fab')]") == [True, True], 'Ask AI: closed, focus back on the button')
    await p.context.close()

async def theme_switch_feel(b, errs):
    # Night / Day: a press squeezes the thumb, a drag resists (a rubber band, not 1:1) and the mood follows the thumb across the middle,
    # the release springs; the click and the arrow keys still work; reduced motion has no squeeze and a 1:1 slide
    TX = "new DOMMatrix(getComputedStyle(document.querySelector('.seg.mode .thumb')).transform).m41"
    p = await page(b, 1280); await p.goto(BASE); await p.wait_for_timeout(900)
    await p.evaluate("localStorage.setItem('rh-theme-v1', 'night'); RH.theme.set('night')")
    box = await p.locator('.seg.mode').bounding_box(); x0, y0 = box['x'] + box['width'] * 0.25, box['y'] + box['height'] / 2
    await p.mouse.move(x0, y0); await p.mouse.down(); await p.wait_for_timeout(300)
    sq = await p.evaluate("[document.querySelector('.seg.mode').classList.contains('press'), getComputedStyle(document.querySelector('.seg.mode .thumb')).scale]")
    ok(sq[0] and sq[1] != 'none', f'switch: a press squeezes the thumb {sq}')
    dx = box['width'] * 0.35
    await p.mouse.move(x0 + dx / 2, y0, steps=4); await p.mouse.move(x0 + dx, y0, steps=4); await p.wait_for_timeout(100)
    r = await p.evaluate(f"[{TX}, RH.theme.mood(), document.querySelector('.seg.mode').classList.contains('sliding'), document.querySelector('.seg.mode').classList.contains('press')]")
    ok(0 < r[0] < dx * 0.7 and r[1] == 'night' and r[2] and not r[3], f'switch: the drag resists (thumb {r[0]:.0f} px for {dx:.0f} px of pointer), the mood waits for the middle {r}')
    await p.mouse.move(x0 + box['width'] * 1.2, y0, steps=6); await p.wait_for_timeout(100)
    ok(await p.evaluate("RH.theme.mood()") == 'day', 'switch: the mood follows the thumb across the middle')
    await p.mouse.up(); await p.wait_for_timeout(700)
    r = await p.evaluate("[RH.theme.mood(), document.querySelector('.seg.mode').className, document.querySelector('.seg.mode .thumb').style.transform]")
    ok(r[0] == 'day' and 'sliding' not in r[1] and 'press' not in r[1] and r[2] == '', f'switch: released, it springs to Day {r}')
    await p.click('.seg.mode [data-mood=night]'); await p.wait_for_timeout(500)
    ok(await p.evaluate("RH.theme.mood()") == 'night', 'switch: a click still chooses')
    await p.focus('.seg.mode [data-mood=night]'); await p.keyboard.press('ArrowRight'); await p.wait_for_timeout(100)
    ok(await p.evaluate("RH.theme.mood()") == 'day', 'switch: the arrow keys still choose')
    await p.context.close()
    ctx = await b.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce'); p = await ctx.new_page(); await p.goto(BASE); await p.wait_for_timeout(700)
    box = await p.locator('.seg.mode').bounding_box(); await p.mouse.move(box['x'] + box['width'] * 0.25, box['y'] + box['height'] / 2); await p.mouse.down(); await p.wait_for_timeout(150)
    ok(not await p.evaluate("document.querySelector('.seg.mode').classList.contains('press')"), 'switch: reduced motion, no squeeze')
    await p.mouse.up(); await ctx.close()

CHECKS = [shell_api, no_view_motion_inside_a_quiz, active_tab_fully_visible, scrolled_dock_rim, short_screen_header,
          fa_views_on_base, fa_calc_docks_opaque, fa_state_survives, full_case_sheet_jump,
          ccs_shell, ccs_seed_from_legacy, ccs_state_survives, ccs_hero_clear_of_ask, fa_enter_morph,
          sgc_shell, sgc_seed_from_legacy, sgc_state_survives, sgc_diagram_legible, sgc_hero_clear_of_ask, sgc_enter_morph,
          picked_answer_stays_marked_on_hover, right_wrong_pills_readable, theme_control_same_everywhere,
          generic_names, fa_tabs, fa_mcq_exam, fa_mcq_survives_reload, fa_mcq_phone,
          ccs_tabs, ccs_learn_chapters, ccs_original_questions_only,
          overview_hero_and_progress,
          fa_mcq_phone_context, fa_mcq_foot_clear_of_ask, fa_mcq_focus_and_labels, fa_mcq_generator_version, fa_mcq_cards_no_stripe,
          fa_spot_result_links, no_removed_features_in_copy, ccs_headline_one_line, ccs_deck_picker,
          hub_wip_courses, hub_pricing_view, hub_about_view, hub_back_to_main, theme_switch_feel, hub_phone_layout, hub_top_one_line, hub_legal_view, lang_switch_everywhere, courses_without_footer, course_legal_foot, ask_icon_centred, ask_close_smooth,
          hub_account_view, hub_account_holds_still, lang_switch_blur, lang_switch_morph, bs_training]

if os.environ.get('ONLY'): CHECKS = [c for c in CHECKS if c.__name__ in os.environ['ONLY'].split(',')]   # ONLY=name,name runs just those checks
if os.environ.get('SHARD'):   # SHARD=i/n runs every n-th check from the i-th: tests/run_all.py runs the halves side by side
    _i, _n = map(int, os.environ['SHARD'].split('/')); CHECKS = CHECKS[_i - 1::_n]

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for check in CHECKS:
            await check(b, ERRS)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3] or ""}')

asyncio.run(main())
