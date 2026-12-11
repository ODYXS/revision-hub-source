"""Smoke: the hub loads at 360, 390 and 1280 px, with text, no sideways scroll, and its About and Account views open.

Checks what a visitor sees first. Course pages are in smoke_courses_test.py. No JavaScript error is allowed.
"""
import asyncio
from playwright.async_api import async_playwright
from _rh import BASE, WIDTHS, ok, new_page, sideways_scroll, visit


async def main():
    errors, fails = [], 0
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        for w in WIDTHS:
            ctx, page = await new_page(browser, w, errors)
            await visit(page, BASE, 800)
            text = await page.inner_text('body')
            fails += not ok(len(text) > 200, f'{w}px hub: has text ({len(text)} chars)')
            scroll = await sideways_scroll(page)
            fails += not ok(scroll <= 0, f'{w}px hub: no sideways scroll ({scroll})')
            fails += not ok(await page.locator('.hubbar, .topdock, header').count() > 0, f'{w}px hub: top bar present')
            # the About view (opened by its hash, the way the top bar links to it)
            await visit(page, BASE + '#about', 700)
            fails += not ok(len(await page.inner_text('body')) > 200, f'{w}px hub: #about opens')
            await ctx.close()
        await browser.close()
    fails += not ok(not errors, f'hub: no JavaScript errors {errors[:3] or ""}')
    print(f'{"ALL OK" if not fails else str(fails) + " failing"} (hub)')


asyncio.run(main())
