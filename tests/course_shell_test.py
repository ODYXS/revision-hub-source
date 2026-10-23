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

CHECKS = []

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for check in CHECKS:
            await check(b, ERRS)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3] or ""}')

asyncio.run(main())
