"""Shared helpers for the browser smoke suites: result lines, viewports, page errors, sideways scroll.

Imported by the suites (run_all.py runs each one with tests/ on the path). Nothing here runs a check by itself.
"""
import os, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (run_all.py starts one per suite)
WIDTHS = (360, 390, 1280)                                   # phone, phone, desktop
OVERFLOW_JS = 'document.documentElement.scrollWidth - document.documentElement.clientWidth'
# console errors from things the sandbox cannot reach (fonts, offline CDN-free pages) are not failures
IGNORED = ('fonts.g', 'ERR_NAME_NOT_RESOLVED', 'ERR_TUNNEL', 'ERR_INTERNET_DISCONNECTED')


def ok(cond, msg):
    """Print one PASS or FAIL line (run_all.py counts them); return the condition."""
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    return bool(cond)


async def new_page(browser, width, errors):
    """A page at this width. Uncaught errors and console errors are appended to `errors`."""
    ctx = await browser.new_context(viewport={'width': width, 'height': 800}, is_mobile=width < 500, has_touch=width < 500)
    page = await ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'{width}px: {e}'))
    page.on('console', lambda m: errors.append(f'{width}px: {m.text}')
            if m.type == 'error' and not any(s in m.text for s in IGNORED) else None)
    return ctx, page


async def sideways_scroll(page):
    """How many pixels the page can scroll sideways (0 is right)."""
    return await page.evaluate(OVERFLOW_JS)


async def visit(page, url, wait_ms=500):
    await page.goto(url)
    await page.wait_for_timeout(wait_ms)
