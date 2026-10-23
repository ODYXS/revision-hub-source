"""Liquid-glass redesign, phase 2: the shared course shell (RH.shell), the Accounting views, CCS and SGC on the base."""
import os, sys, re, json
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
import asyncio
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)

ERRS = []

async def page(b, w, h=860, mood=None, **ctx):
    """A fresh page at w×h (phone-like under 500 px), the site theme preset to mood when given."""
    if w < 500: ctx.setdefault('is_mobile', True); ctx.setdefault('has_touch', True)
    c = await b.new_context(viewport={'width': w, 'height': h}, **ctx)
    if mood: await c.add_init_script(f"try {{ localStorage.setItem('rh-theme-v1', '{mood}') }} catch (e) {{}}")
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
                ok('Geist Mono' in f[0] and 'tabular-nums' in f[1] and f[2] == 'right', f'{mood} #{v}: amounts in Geist Mono, tabular, right-aligned {f}')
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
    ok(await p.locator('#themeBtn').count() == 0 and await p.locator('#themeHost .seg[role=radiogroup]').count() == 1, f'{name}: Night/Day control replaces the old theme button')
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

async def ccs_enter_morph(b, errs):
    await enter_morph(b, 'ccs', 'ccs.html', 'CCS')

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

async def sgc_enter_morph(b, errs):   # SGC is hidden for now: the hub cannot enter it, even when it was the last course
    p = await page(b, 1280); await p.goto(BASE)
    await p.evaluate("localStorage.setItem('rh-hub-v1', JSON.stringify({last:'sgc'}))"); await p.reload(); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting' and await p.locator('#enterBtn').is_visible(),
       'SGC last entered: the hub reopens on a course that can be entered (Financial Accounting)')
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
        r = await p.evaluate("[document.title, document.querySelector('.rh-brand b').textContent, document.querySelectorAll('.rh-brand span').length, document.querySelector('.site-foot').dataset.shareTitle]")
        ok(r == [name, name, 0, name], f'{site}: named "{name}" everywhere a student sees the site name {r}')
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
    ok(tabs == [['today', 'Today'], ['learn', 'Learn'], ['flash', 'Flashcards'], ['quiz', 'Quiz & mock MCQ'], ['essay', 'Essay trainer']], f'CCS tabs {tabs}')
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

CHECKS = [shell_api, no_view_motion_inside_a_quiz, active_tab_fully_visible, scrolled_dock_rim, short_screen_header,
          fa_views_on_base, fa_calc_docks_opaque, fa_state_survives, full_case_sheet_jump,
          ccs_shell, ccs_seed_from_legacy, ccs_state_survives, ccs_hero_clear_of_ask, ccs_enter_morph,
          sgc_shell, sgc_seed_from_legacy, sgc_state_survives, sgc_diagram_legible, sgc_hero_clear_of_ask, sgc_enter_morph,
          picked_answer_stays_marked_on_hover, right_wrong_pills_readable, theme_control_same_everywhere,
          generic_names, fa_tabs, fa_mcq_exam, fa_mcq_survives_reload, fa_mcq_phone,
          ccs_tabs, ccs_learn_chapters, ccs_original_questions_only,
          overview_hero_and_progress,
          fa_mcq_phone_context, fa_mcq_foot_clear_of_ask, fa_mcq_focus_and_labels, fa_mcq_generator_version, fa_mcq_cards_no_stripe,
          fa_spot_result_links, no_removed_features_in_copy, ccs_headline_one_line, ccs_deck_picker]

if os.environ.get('ONLY'): CHECKS = [c for c in CHECKS if c.__name__ in os.environ['ONLY'].split(',')]   # ONLY=name,name runs just those checks

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for check in CHECKS:
            await check(b, ERRS)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3] or ""}')

asyncio.run(main())
