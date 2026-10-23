"""Liquid-glass redesign: shared base, hub room, Accounting shell, widgets and the Enter course transition."""
import os, sys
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
    await p.goto(BASE + 'ccs.html'); await p.wait_for_timeout(200)
    ok(await p.evaluate("!document.documentElement.classList.contains('rh') && !document.documentElement.dataset.mood"), 'ccs not migrated: no rh class, no data-mood')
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
    ok('Societal and Global Challenges' in await p.inner_text('#live'), 'next turns to SGC')
    await p.click('.seg [data-mood=day]'); await p.wait_for_timeout(100)
    ok(await p.evaluate("localStorage.getItem('rh-theme-v1')") == 'day', 'Day saved for the whole site')
    ok(await p.locator('.pricing').count() == 1, 'Pricing on the hub')
    await p.evaluate("localStorage.setItem('rh-hub-v1', JSON.stringify({last:'ccs'}))"); await p.reload(); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Composition & Communication Skills', 'hub reopens on the last course')
    await p.click('#enterBtn'); await p.wait_for_url('**/ccs.html', timeout=3000)
    ok(p.url.endswith('ccs.html'), 'Enter course opens the course')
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
    ok(await p.locator('.rh-top .rh-back[href="./"]').count() == 1 and await p.locator('#tabs.dock .tab[data-view]').count() == 9, 'FA: top bar and tabs dock')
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
    ok(await p.evaluate("!!document.querySelector('link[rel=expect][href=\"#rh-end\"]') && !!document.getElementById('rh-end')"), 'render waits for the hero')
    ok(await p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0, '390px Overview: no horizontal scroll')
    await ctx.close()

async def enter_transition(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=3000)
    ok(await p.locator('#hero').count() == 1, 'Enter course lands on the Accounting Overview')
    ok(await p.evaluate("[...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.cssText.startsWith('@view-transition')); } catch (e) { return false; } })"), 'course page opts into view transitions')
    await p.go_back(); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting' and await p.locator('#enterBtn').is_visible(), 'back_to_hub_via_history: hub drawn again on FA')
    await ctx.close()

async def enter_fallback(b, errs):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 860}); await ctx.add_init_script('window.RH_FORCE_FALLBACK = true')
    p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(BASE); await p.wait_for_timeout(900)
    # time from the click itself to leaving the page (Playwright's own wait before clicking is slow with software WebGL)
    await p.evaluate("""(() => { let t = 0; document.getElementById('enterBtn').addEventListener('click', () => t = Date.now(), true);
      addEventListener('pagehide', () => { sessionStorage.setItem('t-leave', String(Date.now() - t)); sessionStorage.setItem('had-cover', String(!!document.querySelector('.rh-cover'))); }); })()""")
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=4000)
    ms = int(await p.evaluate("sessionStorage.getItem('t-leave')") or 99999)
    ok(ms < 1000, f'fallback navigates promptly ({ms} ms from the click)')
    ok(await p.evaluate("sessionStorage.getItem('had-cover')") == 'true', 'fallback: the course colour covers the hub before leaving')
    await p.wait_for_timeout(1200)
    ok(await p.locator('.rh-cover').count() == 0 and not await p.evaluate("document.documentElement.classList.contains('rh-covering')"), 'cover dissolves on arrival')
    ok(await p.evaluate("sessionStorage.getItem('rh-enter-v1')") is None, 'handoff flag cleared')
    await p.click('.rh-back'); await p.wait_for_url(BASE, timeout=3000); await p.wait_for_timeout(900)
    ok(await p.get_attribute('#enterBtn', 'aria-label') == 'Enter Financial Accounting', 'All courses returns with Accounting in the middle')
    await ctx.close()

async def enter_reduced_motion(b, errs):
    ctx = await b.new_context(reduced_motion='reduce'); p = await ctx.new_page(); await p.goto(BASE); await p.wait_for_timeout(900)
    await p.click('#enterBtn'); await p.wait_for_url('**/accounting.html', timeout=2000)
    ok(await p.locator('.rh-cover').count() == 0, 'reduced motion: plain navigation')
    await ctx.close()

CHECKS = [base_inlined, theme_api, hub_page, reviews_view, reviews_error_state, reviews_open_at_top, fa_shell, seed_from_legacy, widgets_on_base, ask_fab_clear_of_controls, fa_overview,
          enter_transition, enter_fallback, enter_reduced_motion]

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); errs = []
        for check in CHECKS:
            await check(b, errs)
        await b.close()
    await hub_without_webgl(errs)
    ok(not errs, f'no JavaScript errors {errs[:3] or ""}')

asyncio.run(main())
