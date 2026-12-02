"""Smoke test: every tab of every site renders, no horizontal scroll on desktop and phones, no JS errors."""
import os, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
SHOTS = str(pathlib.Path(__file__).parent / 'shots') + os.sep; os.makedirs(SHOTS, exist_ok=True)
import asyncio
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); errs = []
        for w in (1280, 390, 360):
            ctx = await b.new_context(viewport={'width': w, 'height': 800}, is_mobile=w < 500, has_touch=w < 500)
            p = await ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
            await p.goto(BASE); await p.wait_for_timeout(300)
            ov = await p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            ok(ov <= 0, f'{w}px hub: no horizontal scroll ({ov})')
            for page in ('ccs.html', 'sgc.html', 'accounting.html', 'polsci.html'):
                await p.goto(BASE + page); await p.wait_for_timeout(400)
                views = await p.evaluate("[...document.querySelectorAll('.tab[data-view]')].map(t => t.dataset.view)")
                bad = []
                for v in views:
                    await p.evaluate(f"location.hash = '{v}'"); await p.wait_for_timeout(200)
                    ov = await p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                    n = await p.evaluate("document.querySelector('#app').innerText.length")
                    if ov > 0 or n < 50: bad.append((v, 'overflow', ov, 'chars', n))
                ok(views and not bad, f'{w}px {page}: {len(views)} tabs render, no horizontal scroll {bad or ""}')
                if page == 'accounting.html':
                    await p.evaluate("location.hash='learn'"); await p.wait_for_timeout(200)
                    ok(await p.locator('details.chap').count() == 16, f'{w}px accounting Learn has 16 chapters')
                await p.evaluate("location.hash='home'"); await p.wait_for_timeout(150)
                await p.screenshot(path=SHOTS + f"home_{page.split('.')[0]}_{w}.png")
            await ctx.close()
        ok(not errs, f'no JavaScript errors {errs[:3] or ""}')
        await b.close()

asyncio.run(main())
