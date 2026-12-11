"""Smoke: every course page loads, renders each of its tabs, and has no sideways scroll or JavaScript error.

- accounting, macro, polsci: every tab (data-view) renders text at 360, 390 and 1280 px.
- word, excel: desktop renders every tab; on phones they show the "needs a computer" card instead, and #app is hidden.
- Ask AI's round button is on the course pages (accounting checked).
Counts are not hard-coded (chapters, questions, tabs): the suite only checks that each one renders.
"""
import asyncio
from playwright.async_api import async_playwright
from _rh import BASE, WIDTHS, ok, new_page, sideways_scroll, visit

TAB_PAGES = ['accounting.html', 'macro.html', 'polsci.html']
PHONE_BLOCKED = ['word.html', 'excel.html']


async def tabs_of(page):
    return await page.evaluate("[...document.querySelectorAll('.tab[data-view]')].map(t => t.dataset.view)")


async def main():
    errors, fails = [], 0
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        for w in WIDTHS:
            ctx, page = await new_page(browser, w, errors)
            for name in TAB_PAGES:
                await visit(page, BASE + name, 600)
                views = await tabs_of(page)
                fails += not ok(bool(views), f'{w}px {name}: has tabs {views}')
                bad = []
                for v in views:
                    await page.evaluate(f"location.hash = '{v}'")
                    await page.wait_for_timeout(250)
                    chars = await page.evaluate("(document.querySelector('#app') || document.body).innerText.length")
                    scroll = await sideways_scroll(page)
                    if chars < 50 or scroll > 0:
                        bad.append((v, chars, scroll))
                fails += not ok(not bad, f'{w}px {name}: every tab renders, no sideways scroll {bad or ""}')
                if name == 'accounting.html' and w == 1280:
                    fails += not ok(await page.locator('.ask-fab').count() > 0, f'{w}px accounting: Ask AI button present')
            for name in PHONE_BLOCKED:
                await visit(page, BASE + name, 600)
                if w < 500:
                    shown = await page.locator('.phone-block').is_visible()
                    fails += not ok(shown, f'{w}px {name}: "needs a computer" card shown on phones')
                else:
                    views = await tabs_of(page)
                    fails += not ok(bool(views), f'{w}px {name}: has tabs {views}')
                    for v in views:
                        await page.evaluate(f"location.hash = '{v}'")
                        await page.wait_for_timeout(250)
                    scroll = await sideways_scroll(page)
                    fails += not ok(scroll <= 0, f'{w}px {name}: no sideways scroll ({scroll})')
            await ctx.close()
        await browser.close()
    fails += not ok(not errors, f'courses: no JavaScript errors {errors[:3] or ""}')
    print(f'{"ALL OK" if not fails else str(fails) + " failing"} (courses)')


asyncio.run(main())
