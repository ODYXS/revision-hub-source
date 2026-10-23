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
        await p.click('.dbtn:has-text("Exam mode")'); await p.wait_for_timeout(500)
        await p.evaluate("window.__v = document.querySelector('#app > .view')")
        await p.click('.opt >> nth=0'); await p.wait_for_timeout(60)
        ok('2 / 30' in await p.inner_text('.label.grow'), f'{mood}: exam mode moves to the next question')
        ok(await p.evaluate("document.querySelector('#app > .view') === window.__v && window.__v.getAnimations().length === 0"),
           f'{mood}: answering in a timed test keeps the view still')
        t = await p.evaluate("getComputedStyle(document.querySelector('.timer')).color"); sh = await p.evaluate(TOKEN + "('--sheet')")
        ok(contrast(t, sh) >= 4.5, f'{mood}: the timer stays legible ({contrast(t, sh):.2f})')
        await p.context.close()

async def active_tab_fully_visible(b, errs):
    for v in ('trainer', 'flash', 'drills'):
        p = await page(b, 360, 740); await p.goto(BASE + 'accounting.html#' + v); await p.wait_for_timeout(500)
        r = await p.evaluate("""() => { const d = document.getElementById('tabs'), t = d.querySelector('[aria-selected=true]'), a = d.getBoundingClientRect(), b = t.getBoundingClientRect(),
            f = d.dataset.fade || ''; return [b.left - (a.left + (f.includes('l') ? 36 : 0)), (a.right - (f.includes('r') ? 36 : 0)) - b.right]; }""")
        ok(min(r) >= 0, f'360 px #{v}: the active tab is clear of the edge fades {r}')
        await p.context.close()

async def short_screen_header(b, errs):
    for w, h in ((740, 360), (915, 412)):
        p = await page(b, w, h, is_mobile=True, has_touch=True); await p.goto(BASE + 'accounting.html#learn'); await p.wait_for_timeout(500)
        hh = await p.evaluate("document.querySelector('.top').offsetHeight")
        ok(hh <= 100, f'{w}×{h}: the sticky header stays low ({hh} px)')
        ok(await p.evaluate("document.documentElement.scrollWidth <= innerWidth"), f'{w}×{h}: no horizontal scroll')
        await p.context.close()

CHECKS = [shell_api, no_view_motion_inside_a_quiz, active_tab_fully_visible, short_screen_header]

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for check in CHECKS:
            await check(b, ERRS)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3] or ""}')

asyncio.run(main())
