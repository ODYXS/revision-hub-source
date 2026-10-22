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

CHECKS = [base_inlined, theme_api]

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); errs = []
        for check in CHECKS:
            await check(b, errs)
        ok(not errs, f'no JavaScript errors {errs[:3] or ""}')
        await b.close()

asyncio.run(main())
