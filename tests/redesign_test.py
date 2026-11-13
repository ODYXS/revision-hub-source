"""Liquid-glass redesign: shared base, hub room, Accounting shell, widgets and the Enter course transition."""
import os, sys, json
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
import asyncio
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)

async def base_inlined(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    for page in ('', 'ccs.html', 'sgc.html', 'accounting.html'):
        await p.goto(BASE + page); await p.wait_for_timeout(300)
        ok(await p.evaluate("!!document.querySelector('style[data-base]') && typeof RH === 'object' && typeof RH.theme.set === 'function'"), f'{page or "hub"}: base inlined')
    for page in ('', 'ccs.html', 'sgc.html', 'accounting.html'):
        await p.goto(BASE + page); await p.wait_for_timeout(200)
        ok(await p.evaluate("document.documentElement.classList.contains('rh') && !!document.documentElement.dataset.mood"), f'{page or "hub"}: on the base (html.rh, a mood)')
    await ctx.close()

async def theme_api(b, errs):
    ctx = await b.new_context(color_scheme='dark'); p = await ctx.new_page(); await p.goto(BASE); await p.wait_for_timeout(200)
    ok(await p.evaluate("RH.theme.get()") is None and await p.evaluate("RH.theme.mood()") == 'night', 'no preference follows system (dark → night)')
    await p.evaluate("RH.theme.seed('light')"); ok(await p.evaluate("localStorage.getItem('rh-theme-v1')") == 'day', "seed('light') stores day")
    await p.evaluate("RH.theme.seed('dark')"); ok(await p.evaluate("RH.theme.get()") == 'day', 'seed never overwrites a stored choice')
    await p.evaluate("RH.theme.set('night')"); ok(await p.evaluate("document.documentElement.dataset.mood") == 'night', 'set applies data-mood')
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(200)
    ok(await p.evaluate("RH.theme.get()") == 'night', 'preference shared across pages')
    await ctx.close()

async def hub_page(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900)
    ok(await p.locator('html.rh canvas#gl').count() == 1 and await p.locator('h1', has_text='Revision Hub').count() == 1, 'hub: room and title')
    ok(await p.locator('#track .dot').count() == 4, 'hub: four dots')
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'hub starts on Financial Accounting')
    await p.click('#next'); await p.wait_for_timeout(1300)
    ok('Business Software' in await p.inner_text('#live'), 'next turns to Business Software')
    await p.click('.seg [data-mood=day]'); await p.wait_for_timeout(100)
    ok(await p.evaluate("localStorage.getItem('rh-theme-v1')") == 'day', 'Day saved for the whole site')
    ok(await p.locator('.about-link').count() == 1, 'About on the hub')
    await p.evaluate("localStorage.setItem('rh-hub-v1', JSON.stringify({last:'fa'}))"); await p.reload(); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'hub reopens on the last course')
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=3000)
    ok(p.url.endswith('accounting.html'), 'Enter course opens the course')
    await ctx.close()

async def hub_without_webgl(errs):
    async with async_playwright() as pw:
        b2 = await pw.chromium.launch(args=['--disable-webgl', '--disable-3d-apis'])
        p = await b2.new_page(); p.on('pageerror', lambda e: errs.append('no-gl ' + str(e)))
        await p.goto(BASE); await p.wait_for_timeout(600)
        ok(await p.locator('html.no-gl .hub-flat .pill').count() >= 4, 'no WebGL: flat cards with their buttons')
        ok(await p.locator('#down').is_visible(), 'no WebGL: Review & Contact still there')
        await b2.close()

async def reviews_view(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(800)
    ok(not await p.locator('#reviews').is_visible(), 'reviews hidden on the room')
    await p.click('#down'); await p.wait_for_timeout(1500)
    ok(await p.evaluate('location.hash') == '#reviews' and await p.locator('#reviews').is_visible(), 'Review & Contact opens #reviews')
    t = await p.inner_text('#more')
    ok('Created by Zadig Colin' in t and 'Not an official EDHEC website' in t and 'No account needed' in t, 'contact, notes and disclaimer present')
    c = await p.evaluate("""[[...document.querySelectorAll('.links a')].map(a => [a.textContent.trim(), a.getAttribute('href').split(':')[0], Math.round(a.getBoundingClientRect().width)]),
      (s => Math.round(s.left + s.width / 2))(document.getElementById('hubShare').getBoundingClientRect()), (s => Math.round(s.left + s.width / 2))(document.querySelector('.links a:nth-child(2)').getBoundingClientRect()),
      (s => Math.round(s.left + s.width / 2))(document.querySelector('.contact').getBoundingClientRect())]""")
    ok([x[0] for x in c[0]] == ['LinkedIn', 'Email', 'Instagram'] and [x[1] for x in c[0]] == ['https', 'mailto', 'https'] and len({x[2] for x in c[0]}) == 1,
       f'contact: three links of one width, LinkedIn, Email, Instagram {c[0]}')
    ok(abs(c[1] - c[3]) <= 1 and abs(c[2] - c[3]) <= 1, f'contact: Share with classmates centred, under the middle link {c[1:]}')
    await p.go_back(); await p.wait_for_timeout(1600)
    ok(not await p.locator('#reviews').is_visible() and await p.locator('#enterBtn').is_visible(), 'reviews_back_button: Back returns to the room')
    await ctx.close()

async def reviews_error_state(b, errs):
    ctx = await b.new_context(); p = await ctx.new_page()
    await p.route('**/api/reviews', lambda r: r.fulfill(status=500, body='{}'))
    await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500)
    ok('Reviews are unavailable right now' in await p.inner_text('#reviews') and await p.locator('.fb-drift').count() == 0, 'reviews_error_state')
    await ctx.close()

async def reviews_open_at_top(b, errs):
    ctx = await b.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True); p = await ctx.new_page()
    await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1600)
    ok(await p.evaluate("document.getElementById('more').scrollTop") == 0, 'link to #reviews opens the view at its top')
    await p.goto(BASE); await p.wait_for_timeout(700); await p.click('#down'); await p.wait_for_timeout(1500)
    ok(await p.evaluate("document.getElementById('backUp').getBoundingClientRect().top") > 0, 'Review & Contact keeps Back to Course in sight')
    await ctx.close()

async def fa_shell(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(700)
    ok(await p.locator('.rh-top .rh-back[href="./"]').count() == 1 and await p.locator('#tabs.dock .tab[data-view]').count() == 6, 'FA: top bar and tabs dock')
    await p.evaluate("location.hash='mcq'"); await p.wait_for_timeout(900)
    d = await p.evaluate("""(() => { const b = document.querySelector('#tabs .dock-bubble').getBoundingClientRect(), t = document.querySelector('.tab[data-view=mcq]').getBoundingClientRect();
      return Math.abs((b.left + b.right) / 2 - (t.left + t.right) / 2); })()""")
    ok(d <= 4, f'FA: bubble sits under the active tab ({d:.1f}px)')
    await p.click('#themeHost [data-mood=day]'); ok(await p.evaluate("document.documentElement.dataset.mood") == 'day', 'FA: Night/Day control')
    ok(await p.evaluate("JSON.parse(localStorage.getItem('rh-hub-v1')).last") == 'fa', 'FA remembered as last course')
    await ctx.close()

async def seed_from_legacy(b, errs):
    ctx = await b.new_context(color_scheme='light'); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html')
    await p.evaluate("localStorage.clear(); localStorage.setItem('it4u-ledger-lab-v1', JSON.stringify({theme:'dark', trained: 7, mcqBestPct: 80}))")
    await p.reload(); await p.wait_for_timeout(600)
    ok(await p.evaluate("document.documentElement.dataset.mood") == 'night', 'old dark theme carries over')
    s = await p.evaluate("JSON.parse(localStorage.getItem('it4u-ledger-lab-v1'))")
    ok(s['theme'] == 'dark' and s['trained'] == 7 and s['mcqBestPct'] == 80, 'saved progress untouched')
    ok('80%' in await p.inner_text('#app'), 'Overview shows the saved MCQ best')
    await ctx.close()

async def widgets_on_base(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    ok('Geist' in await p.evaluate("getComputedStyle(document.querySelector('.ask-fab')).fontFamily"), 'Ask AI button uses the base type')
    ok(await p.evaluate("getComputedStyle(document.querySelector('.ask-fab')).backdropFilter") != 'none', 'Ask AI button is glass')
    await ctx.close()

async def ask_fab_clear_of_controls(b, errs):
    for w in (360, 390):
        ctx = await b.new_context(viewport={'width': w, 'height': 780}, is_mobile=True, has_touch=True); p = await ctx.new_page()
        await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
        hit = await p.evaluate("""(() => { const f = document.querySelector('.ask-fab').getBoundingClientRect();
          return [...document.querySelectorAll('.rh-top a, .rh-top button, #tabs .tab')].some(e => { const r = e.getBoundingClientRect();
          return r.width && !(r.right < f.left || r.left > f.right || r.bottom < f.top || r.top > f.bottom); }); })()""")
        ok(not hit, f'{w}px: Ask AI button clear of the top bar and tabs')
        await ctx.close()

async def fa_overview(b, errs):
    ctx = await b.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
    ok(await p.locator('#hero.rh-hero h1').count() == 1 and await p.locator('#hero .btn.primary', has_text='Start a full case').count() == 1, 'FA Overview hero')
    ok(await p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0, '390px Overview: no horizontal scroll')
    await ctx.close()




async def ccs_widgets_on_base(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE + 'ccs.html'); await p.wait_for_timeout(500)
    ok('Geist' in await p.evaluate("getComputedStyle(document.querySelector('.ask-fab')).fontFamily")
       and await p.evaluate("getComputedStyle(document.querySelector('.ask-fab')).backdropFilter") != 'none', 'CCS: Ask AI button on the base (Geist, glass)')
    ok(await p.locator('.site-foot').count() == 0, 'CCS: no footer block (removed on every course)')
    await ctx.close()

async def course_page_idle(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(1500)
    n = await p.evaluate("document.getAnimations().filter(a => a.playState === 'running').length")
    ok(n == 0, f'Accounting at rest runs no endless animation ({n} running)')
    await ctx.close()

async def first_paint_not_held(b, errs):
    ctx = await b.new_context(); p = await ctx.new_page()
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(300)
    ok(await p.locator('link[rel=expect]').count() == 0, 'a plain visit to Accounting does not hold its first paint')
    await ctx.close()

async def hub_seeds_legacy_theme(b, errs):
    ctx = await b.new_context(color_scheme='light'); p = await ctx.new_page()
    await p.goto(BASE + 'ccs.html')
    await p.evaluate("localStorage.clear(); localStorage.setItem('it4u-ledger-lab-v1', JSON.stringify({theme: 'dark'}))")
    await p.goto(BASE); await p.wait_for_timeout(400)
    ok(await p.evaluate("document.documentElement.dataset.mood") == 'night', 'the hub carries over an old course theme')
    await ctx.close()

async def hub_short_screens(b, errs):
    for w, hgt in ((740, 360), (667, 375), (915, 412)):
        ctx = await b.new_context(viewport={'width': w, 'height': hgt}, has_touch=True); p = await ctx.new_page()
        await p.goto(BASE); await p.wait_for_timeout(900)
        r = await p.evaluate("""(() => { const R = s => document.querySelector(s).getBoundingClientRect(), e = R('#enterBtn'), d = R('.stage>.dock'), dn = R('#down');
          const at = document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2);
          const over = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
          return { dockIn: d.top >= 0 && d.bottom <= innerHeight, downIn: dn.top >= 0 && dn.bottom <= innerHeight,
                   enterFree: !!at && !!at.closest('#enterBtn'), apart: !over(dn, d) && !over(dn, e) && !over(d, e) }; })()""")
        ok(all(r.values()), f'{w}x{hgt} hub: card, dock and Review & Contact all fit {r}')
        await ctx.close()

async def ask_fab_clear_of_hero(b, errs):
    for w, hgt in ((360, 640), (360, 740), (390, 844)):
        ctx = await b.new_context(viewport={'width': w, 'height': hgt}, is_mobile=True, has_touch=True); p = await ctx.new_page()
        await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(600)
        hit = await p.evaluate("""(() => { const f = document.querySelector('.ask-fab').getBoundingClientRect();
          return [...document.querySelectorAll('#hero a, #hero button')].filter(e => { const r = e.getBoundingClientRect();
          return r.width && r.top < innerHeight && !(r.right <= f.left || r.left >= f.right || r.bottom <= f.top || r.top >= f.bottom); }).map(e => e.textContent.trim().slice(0, 24)); })()""")
        ok(not hit, f'{w}x{hgt}: Ask AI button clear of the Overview hero buttons {hit or ""}')
        await ctx.close()

def fake_reviews(n_by_course):
    import time
    revs, now = [], int(time.time() * 1000)
    for course, n in n_by_course.items():
        revs += [{'stars': 5, 'text': f'{course} review {i}', 'name': f'S{i}', 'course': course, 't': now - i * 3600_000} for i in range(n)]
    def st(rs): return {'n': len(rs), 'avg': 5 if rs else None, 'dist': [0, 0, 0, 0, len(rs)]}
    stats = {'all': st(revs), **{c: st([r for r in revs if r['course'] == c]) for c in ('ccs', 'sgc', 'fa')}}
    return json.dumps({'reviews': revs, 'stats': stats})

async def reviews_drift(b, errs):
    body = fake_reviews({'ccs': 2, 'sgc': 2, 'fa': 2})
    for reduced in (False, True):
        ctx = await b.new_context(viewport={'width': 1280, 'height': 860}, reduced_motion='reduce' if reduced else 'no-preference'); p = await ctx.new_page()
        await p.route('**/api/reviews', lambda r: r.fulfill(status=200, content_type='application/json', body=body))
        await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500)
        if not reduced:
            r = await p.evaluate("""[document.querySelectorAll('.fb-drift').length, document.querySelectorAll('.fb-rev').length,
              document.querySelectorAll('.fb-rev-copy').length, [...document.querySelectorAll('.fb-rev-copy')].every(c => c.getAttribute('aria-hidden') === 'true')]""")
            ok(r == [1, 6, 6, True], f'six reviews drift, with hidden copies that are not .fb-rev {r}')
            ok(await p.locator('.fb-chip').count() == 0, 'no filter by course: every review in one row')
        else:
            ok(await p.locator('.fb-drift').count() == 0 and await p.evaluate("getComputedStyle(document.querySelector('.fb-lane')).overflowX") == 'auto',
               'reduced motion: the reviews sit still in a scrollable row')
        await ctx.close()


async def enter_is_a_link(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900)
    ok(await p.evaluate("(e => e.tagName === 'A' && e.getAttribute('href') === 'accounting.html')(document.getElementById('enterBtn'))"), 'Enter course is a link to the middle course')
    try:
        async with ctx.expect_page(timeout=4000) as pi:
            await p.click('#enterBtn', modifiers=['Control'])
        np = await pi.value; await np.wait_for_load_state()
        ok(np.url.endswith('accounting.html') and not p.url.endswith('accounting.html'), 'Ctrl+click opens the course in a new tab, the hub stays')
        await np.close()
    except Exception:
        ok(False, 'Ctrl+click opens the course in a new tab, the hub stays (no new tab)')
        if 'accounting' in p.url: await p.goto(BASE); await p.wait_for_timeout(900)   # the click navigated this tab instead
    await p.click('#prev'); await p.wait_for_timeout(1300)
    ok(await p.evaluate("[document.getElementById('enterBtn').hidden, document.getElementById('enterBtn').getAttribute('href')]") == [False, 'polsci.html'], 'Enter course on Political Science opens polsci.html')
    await p.click('#next'); await p.wait_for_timeout(1300)
    ok(await p.get_attribute('#enterBtn', 'href') == 'accounting.html' and not await p.evaluate("document.getElementById('enterBtn').hidden"), 'the link follows the middle card')
    await ctx.close()

async def macro_not_announced(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#next'); await p.wait_for_timeout(700); await p.click('#next'); await p.wait_for_timeout(1300)   # FA → SGC → Macroeconomics
    ok((await p.inner_text('#live')).startswith('Macroeconomics. Course'), 'Macroeconomics announced as an open course')
    ok(await p.evaluate("[document.getElementById('enterBtn').hidden, document.getElementById('enterBtn').getAttribute('href')]") == [False, 'macro.html'], 'Enter course on Macroeconomics opens macro.html')
    await ctx.close()


async def carousel_focus_ring(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(900)
    for _ in range(8):
        await p.keyboard.press('Tab')
        if await p.evaluate("document.activeElement.id") == 'stage': break
    ok(await p.evaluate("document.activeElement.id") == 'stage', 'Tab reaches the carousel')
    ring = await p.evaluate("(s => [s.outlineStyle, s.outlineWidth, s.outlineColor])(getComputedStyle(document.querySelector('.hit')))")
    # the same ring as every focused control (2.5px in CSS; Chromium reports outline widths snapped, so compare with one)
    await p.keyboard.press('Shift+Tab')
    ref = await p.evaluate("(s => [s.outlineStyle, s.outlineWidth, s.outlineColor])(getComputedStyle(document.activeElement))")
    ok(ring[0] == 'solid' and ring == ref, f'keyboard focus on the carousel rings the middle card like any focused control {ring} vs {ref}')
    await ctx.close()

async def drift_capped(b, errs):
    body = fake_reviews({'ccs': 10, 'sgc': 10, 'fa': 10})
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.route('**/api/reviews', lambda r: r.fulfill(status=200, content_type='application/json', body=body))
    await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500)
    ok(await p.locator('.fb-drift .fb-rev').count() == 12, 'thirty reviews: 12 drift')
    newest = await p.evaluate("[...document.querySelectorAll('.fb-drift .fb-rev p')].map(e => e.textContent)")
    ok(sorted(newest) == sorted([f'{c} review {i}' for c in ('ccs', 'sgc', 'fa') for i in range(4)]), 'the 12 that drift are the most recent')
    ok(await p.locator('button', has_text='Show all 30 reviews').count() == 1, '"Show all 30 reviews" is offered')
    if await p.locator('button', has_text='Show all 30 reviews').count(): await p.click('button:has-text("Show all 30 reviews")'); await p.wait_for_timeout(200)
    ok(await p.locator('.fb-drift').count() == 0 and await p.locator('.fb-rev').count() == 12 and await p.locator('button', has_text='Show more').count() == 1,
       'Show all: the reviews sit still, 12 at a time, with Show more')
    await ctx.close()

async def dialog_closes_on_back(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.route('**/api/reviews', lambda r: r.fulfill(status=200, content_type='application/json', body=fake_reviews({'fa': 2})))
    await p.goto(BASE); await p.wait_for_timeout(800); await p.click('#down'); await p.wait_for_timeout(1500)
    await p.click('#reviews button:has-text("Leave a review")'); await p.wait_for_timeout(200)
    ok(await p.locator('.fb-ov').count() == 1, 'the review dialog opens')
    await p.go_back(); await p.wait_for_timeout(1500)
    ok(await p.locator('.fb-ov').count() == 0 and await p.locator('#enterBtn').is_visible(), 'Back to the room closes the review dialog')
    await ctx.close()



async def enter_link_not_draggable(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(900)
    ok(await p.evaluate("document.getElementById('enterBtn').draggable") is False, 'Enter course cannot be dragged away as a link (the carousel keeps the drag)')
    await ctx.close()

async def show_all_keeps_focus(b, errs):
    body = fake_reviews({'ccs': 10, 'sgc': 10, 'fa': 10})
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.route('**/api/reviews', lambda r: r.fulfill(status=200, content_type='application/json', body=body))
    await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500)
    await p.focus('button:has-text("Show all 30 reviews")'); await p.keyboard.press('Enter'); await p.wait_for_timeout(200)
    ok(await p.evaluate("!!document.activeElement.closest('#reviews')"), 'Show all: keyboard focus stays in the reviews')
    await p.keyboard.press('Enter'); await p.wait_for_timeout(200)   # focus is on Show more
    ok(await p.locator('.fb-rev').count() == 24 and await p.evaluate("!!document.activeElement.closest('#reviews')"), 'Show more: 12 more, focus stays in the reviews')
    await ctx.close()

async def dot_hover_stays_in_bubble(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(1200)
    bub = await p.evaluate("document.getElementById('ind').getBoundingClientRect().height")
    await p.hover('#track .dot >> nth=0'); await p.wait_for_timeout(700)   # a course that is not in the middle
    other = await p.evaluate("document.querySelector('#track .dot:nth-of-type(1) i, #track .dot i').getBoundingClientRect().height")
    ok(other <= bub, f'a hovered dot stays smaller than the course bubble ({other:.1f} ≤ {bub:.1f} px)')
    await p.hover('#track .dot[aria-current=true]'); await p.wait_for_timeout(700)
    act = await p.evaluate("(i => [getComputedStyle(i).opacity, i.getBoundingClientRect().height])(document.querySelector('#track .dot[aria-current=true] i'))")
    ok(act[0] == '0', f'the middle course\'s own dot does not show over its bubble, even hovered {act}')
    await ctx.close()

async def dot_click_goes_straight(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(1200)   # starts on Financial Accounting, the 2nd dot
    await p.evaluate("""window.__xs = []; (function f() { const m = /translateX\\(([-\\d.]+)px/.exec(document.getElementById('ind').style.transform);
        if (m) window.__xs.push(+m[1]); if (window.__xs.length < 90) requestAnimationFrame(f); })()""")
    await p.click('#track .dot >> nth=3'); await p.wait_for_timeout(2500)   # Macroeconomics, the 4th dot
    xs = await p.evaluate('window.__xs')
    back = max([xs[i] - xs[i + 1] for i in range(len(xs) - 1)] or [0])
    ok(xs and back <= 6 and xs[-1] > xs[0], f'clicking a dot: the bubble travels straight to it (largest step back {back:.1f} px)')
    ok('Macroeconomics' in await p.inner_text('#live'), 'and the carousel lands on that course')
    await ctx.close()

async def sgc_not_available(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#next'); await p.wait_for_timeout(1300)
    live = await p.inner_text('#live')
    ok('Business Software' in live and 'work in progress' not in live.lower(), f'Business Software is announced as open ({live})')
    ok(await p.evaluate("(e => !e.hidden && e.getAttribute('href') === '#software')(document.getElementById('enterBtn'))"), 'Enter course on Business Software opens Word / Excel')
    await ctx.close()

async def sgc_flat_not_available(errs):
    async with async_playwright() as pw:
        b2 = await pw.chromium.launch(args=['--disable-webgl', '--disable-3d-apis'])
        p = await b2.new_page(); await p.goto(BASE); await p.wait_for_timeout(600)
        r = await p.evaluate("[...document.querySelectorAll('.hub-flat .flat-card')].map(c => [c.querySelector('h2').textContent, c.querySelector('.pill').textContent, c.querySelector('.pill').disabled === true])")
        bs = [x for x in r if x[0] == 'Business Software']
        ok(bs and bs[0][1] == 'Enter course' and not bs[0][2], f'no WebGL: the Business Software card has Enter course {bs}')
        await p.click('.hub-flat .flat-card:nth-child(3) .pill'); await p.wait_for_timeout(400)
        ok(await p.evaluate("[location.hash, document.documentElement.dataset.view]") == ['#software', 'software'], 'no WebGL: it opens Word / Excel')
        await b2.close()

async def ask_panel_grows_from_button(b, errs):
    for reduced in (False, True):
        ctx = await b.new_context(viewport={'width': 1280, 'height': 860}, reduced_motion='reduce' if reduced else 'no-preference'); p = await ctx.new_page()
        await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(500)
        await p.click('.ask-fab')
        r = await p.evaluate("""(e => { const s = getComputedStyle(e); return [e.getAnimations().length, parseFloat(s.transformOrigin), parseFloat(s.transformOrigin.split(' ')[1]) - e.offsetHeight]; })(document.querySelector('.ask-panel'))""")
        if not reduced:
            ok(r[0] >= 1 and r[1] <= 60 and abs(r[2]) <= 60, f'Ask AI: the panel grows out of the button, bottom-left {r}')
        else:
            ok(r[0] == 0, f'Ask AI, reduced motion: the panel just appears {r}')
        await p.wait_for_timeout(700)
        ok(await p.locator('.ask-panel').is_visible(), 'Ask AI: the panel is open')
        await p.keyboard.press('Escape'); await p.wait_for_timeout(450)
        ok(await p.evaluate("document.querySelector('.ask-panel').hidden && document.activeElement === document.querySelector('.ask-fab')"), 'Ask AI: Escape closes it and gives the focus back to the button')
        await ctx.close()

# Enter course and All courses play the Review & Contact kind of transition: the hub melts and its controls lift away,
# then the course page rises in a cascade; All courses does the reverse. ARRIVAL records, at DOMContentLoaded, what the
# arriving page was set to play.
ARRIVAL = """addEventListener('DOMContentLoaded', () => { const r = document.documentElement;
  sessionStorage.setItem('arrival:' + location.pathname, JSON.stringify([r.classList.contains('rh-arrive'), r.classList.contains('rh-returning')])); })"""
LEAVE_CLOCK = """(() => { let t = 0; document.addEventListener('click', e => { if (e.target.closest('#enterBtn, .rh-back, .hub-flat .pill')) t = Date.now(); }, true);
  addEventListener('pagehide', () => { sessionStorage.setItem('t-leave', String(Date.now() - t)); sessionStorage.setItem('left-as', document.documentElement.className); }); })()"""

async def enter_melts_then_cascades(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); await ctx.add_init_script(ARRIVAL)
    p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900); await p.evaluate(LEAVE_CLOCK)
    await p.click('#enterBtn'); await p.wait_for_timeout(250)
    ok(await p.evaluate("document.documentElement.classList.contains('rh-leaving') && getComputedStyle(document.querySelector('.stage > .title')).opacity < 1"),
       'Enter course: the hub controls lift away, like going to Review & Contact')
    await p.wait_for_url('**/accounting.html', timeout=3000)
    ms = int(await p.evaluate("sessionStorage.getItem('t-leave')") or 99999)
    # 0.7 s planned; headless Chromium draws the WebGL room in software, which delays timers by a few frames
    ok(ms < 1500, f'Enter course: the course opens promptly ({ms} ms from the click)')
    ok(await p.evaluate("JSON.parse(sessionStorage.getItem('arrival:/accounting.html'))[0]") is True, 'the course page arrives with the cascade')
    names = await p.evaluate("[...document.querySelector('.top').getAnimations(), ...document.querySelector('#app > .view > *').getAnimations()].map(a => a.animationName)")
    ok('rh-rise' in names, f'its header and first view rise in ({names})')
    await p.wait_for_timeout(1800)
    ok(not await p.evaluate("document.documentElement.classList.contains('rh-arrive')") and await p.evaluate("sessionStorage.getItem('rh-enter-v1')") is None,
       'the cascade is over: class and handoff cleared')
    ok(await p.locator('link[rel=expect]').count() == 0 and not await p.evaluate("[...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.cssText.startsWith('@view-transition')); } catch (e) { return false; } })"),
       'no card morph any more (no view transition, no held first paint)')
    await ctx.close()

async def all_courses_reverse(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); await ctx.add_init_script(ARRIVAL)
    p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(700); await p.evaluate(LEAVE_CLOCK)
    await p.click('.rh-back'); await p.wait_for_timeout(150)
    ok(await p.evaluate("document.documentElement.classList.contains('rh-leave')"), 'All courses: the course content leaves first')
    await p.wait_for_url(BASE, timeout=3000)
    ms = int(await p.evaluate("sessionStorage.getItem('t-leave')") or 99999)
    ok(ms < 800, f'All courses: the hub opens promptly ({ms} ms)')
    ok(await p.evaluate("JSON.parse(sessionStorage.getItem('arrival:/'))[1]") is True, 'the hub arrives melted and settles back, like Back to Course')
    await p.wait_for_timeout(2600)
    ok(not await p.evaluate("document.documentElement.classList.contains('rh-returning')") and await p.locator('#enterBtn').is_visible()
       and await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'the hub is itself again, Accounting in the middle')
    await ctx.close()

async def transitions_reduced_motion(b, errs):
    ctx = await b.new_context(reduced_motion='reduce'); await ctx.add_init_script(ARRIVAL); p = await ctx.new_page()
    await p.goto(BASE); await p.wait_for_timeout(900); await p.evaluate(LEAVE_CLOCK)
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=2000)
    ok(int(await p.evaluate("sessionStorage.getItem('t-leave')") or 99999) < 400 and await p.evaluate("JSON.parse(sessionStorage.getItem('arrival:/accounting.html'))") == [False, False],
       'reduced motion: plain navigation, no cascade')
    await ctx.close()

async def stale_handoff_ignored(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); await ctx.add_init_script(ARRIVAL)
    p = await ctx.new_page(); await p.goto(BASE + 'accounting.html'); await p.wait_for_timeout(300)
    await p.evaluate("sessionStorage.setItem('rh-enter-v1', JSON.stringify({ course: 'fa', to: 'course', t: Date.now() - 10000 }))")
    await p.reload(); await p.wait_for_timeout(100)
    ok(await p.evaluate("JSON.parse(sessionStorage.getItem('arrival:/accounting.html'))[0]") is False, 'a handoff left over from 10 s ago plays nothing')
    await p.evaluate("sessionStorage.setItem('rh-enter-v1', JSON.stringify({ course: 'fa', to: 'course', t: Date.now() }))")
    await p.reload(); await p.wait_for_timeout(100)
    ok(await p.evaluate("JSON.parse(sessionStorage.getItem('arrival:/accounting.html'))[0]") is True, 'a fresh handoff plays the cascade')
    await ctx.close()

async def hub_restore_from_history(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.route('**/accounting.html', lambda r: r.fulfill(status=204, body=''))   # the navigation never happens: we stay on the hub as it left
    await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#enterBtn'); await p.wait_for_timeout(1300)
    await p.evaluate("dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))"); await p.wait_for_timeout(1600)
    r = await p.evaluate("[document.documentElement.className.includes('rh-leaving'), getComputedStyle(document.querySelector('.stage > .title')).opacity]")
    ok(r == [False, '1'], f'back to the hub through the history: the hub is itself again {r}')
    await ctx.close()

async def flat_links_go(errs):
    async with async_playwright() as pw:
        b2 = await pw.chromium.launch(args=['--disable-webgl', '--disable-3d-apis'])
        c = await b2.new_context(); await c.add_init_script(ARRIVAL); p = await c.new_page(); p.on('pageerror', lambda e: errs.append('no-gl ' + str(e)))
        await p.goto(BASE); await p.wait_for_timeout(600)
        await p.click('.hub-flat .pill[href="accounting.html"]'); await p.wait_for_url('**/accounting.html', timeout=3000)
        ok(await p.evaluate("JSON.parse(sessionStorage.getItem('arrival:/accounting.html'))[0]") is True, 'no WebGL: a flat card\'s Enter course plays the same transition')
        await b2.close()

CHECKS = [base_inlined, theme_api, hub_page, reviews_view, reviews_error_state, reviews_open_at_top, fa_shell, seed_from_legacy, widgets_on_base, ask_fab_clear_of_controls, fa_overview,
          enter_melts_then_cascades, all_courses_reverse, transitions_reduced_motion, stale_handoff_ignored,
          ccs_widgets_on_base, course_page_idle, first_paint_not_held, hub_seeds_legacy_theme, hub_short_screens, ask_fab_clear_of_hero, reviews_drift, hub_restore_from_history,
          enter_is_a_link, macro_not_announced, carousel_focus_ring, drift_capped, dialog_closes_on_back, enter_link_not_draggable, show_all_keeps_focus,
          dot_hover_stays_in_bubble, dot_click_goes_straight, sgc_not_available,
          ask_panel_grows_from_button]

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); errs = []
        for check in CHECKS:
            await check(b, errs)
        await b.close()
    await hub_without_webgl(errs)
    await flat_links_go(errs)
    await sgc_flat_not_available(errs)
    ok(not errs, f'no JavaScript errors {errs[:3] or ""}')

asyncio.run(main())
