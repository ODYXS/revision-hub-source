import os, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
SHOTS = str(pathlib.Path(__file__).parent / 'shots') + os.sep; os.makedirs(SHOTS, exist_ok=True)
import asyncio, json, sys
from playwright.async_api import async_playwright
U = BASE + 'accounting.html'
SH = SHOTS
errs = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: errs.append(m)
async def overflow(p):
    return await p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
async def fill_entry(p, n, lines):
    card = p.locator(f'#fxc-{n}')
    rows = card.locator('.fx-row:not(.hdr)')
    while await rows.count() < len(lines):
        await card.locator('.fx-add').click()
    for k, (a, d, c) in enumerate(lines):
        r = rows.nth(k)
        await r.locator('select').select_option(a)
        if d: await r.locator('input').nth(0).fill(f'{d:.2f}')
        if c: await r.locator('input').nth(1).fill(f'{c:.2f}')
    await card.locator('button.btn.primary', has_text='Submit').click()
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        p = await ctx.new_page()
        p.on('pageerror', lambda e: errs.append('pageerror ' + str(e)))
        p.on('console', lambda m: m.type == 'error' and errs.append('console ' + m.text))
        await p.goto(U + '#case'); await p.wait_for_timeout(400)
        ok(await p.evaluate("location.hash") in ('#case',) and await p.locator('.fx-tile').count() == 13, '#case redirects to the 13 full cases')
        ok(await p.locator('.tab[data-view="full"]').get_attribute('aria-selected') == 'true', 'Full cases tab selected')
        ok(await p.locator('.tab', has_text='Case Co solved').count() == 0, 'Case Co solved tab removed')
        ok(await overflow(p) <= 0, 'list no overflow 1280')
        await p.screenshot(path=SH + 'list_1280.png', full_page=True)
        await p.locator('.fx-tile').nth(0).locator('button').click(); await p.wait_for_timeout(200)
        ok(await p.locator('.fx-cover').count() == 1, 'cover opens')
        await p.screenshot(path=SH + 'cover_1280.png')
        await p.locator('button', has_text='Start').click(); await p.wait_for_timeout(500)
        ok(await p.locator('.fx-sheet').is_visible() and await p.locator('.fx-ans').is_visible(), 'split: both panes visible on desktop')
        bs = await p.locator('.fx-sheet').bounding_box(); ba = await p.locator('.fx-ans').bounding_box()
        ok(bs['x'] < ba['x'] and abs(bs['y'] - ba['y']) < 40, f'side by side {bs["x"]:.0f},{ba["x"]:.0f}')
        ok(await overflow(p) <= 0, 'run no overflow 1280')
        await p.screenshot(path=SH + 'run_start_1280.png')
        C = await p.evaluate("JSON.parse(JSON.stringify(FCASES[0]))")
        # T1 correct
        await fill_entry(p, 1, C['T'][0]['lines'])
        ok('2/2' in await p.locator('#fxc-1 .pill').inner_text(), 'T1 correct 2/2')
        # T2 wrong: Cash D 30000, Revenue C 30000 -> 1 ok - 1 extra = 0
        await fill_entry(p, 2, [['Cash', 30000, 0], ['Revenue', 0, 30000]])
        ok('0/2' in await p.locator('#fxc-2 .pill').inner_text(), 'T2 wrong side scored 0/2')
        # T3 partially: right PPE and Cash, wrong VAT amount
        await fill_entry(p, 3, [['Property, Plant and Equipment', 9000, 0], ['Input VAT', 1800, 0], ['Accounts Payable', 0, 10800]])
        t3 = await p.locator('#fxc-3 .pill').inner_text(); ok('1/3' in t3, 'T3 partial ' + t3)
        # unbalanced warning on T4
        card4 = p.locator('#fxc-4')
        await card4.locator('.fx-row:not(.hdr)').nth(0).locator('select').select_option('Cash')
        await card4.locator('.fx-row:not(.hdr)').nth(0).locator('input').nth(0).fill('5400')
        await card4.locator('.fx-row:not(.hdr)').nth(1).locator('select').select_option('Revenue')
        await card4.locator('.fx-row:not(.hdr)').nth(1).locator('input').nth(1).fill('4500')
        await card4.locator('button.btn.primary', has_text='Submit').click()
        ok("don't balance" in await card4.inner_text(), 'unbalanced warning shown')
        await p.screenshot(path=SH + 'run_mid_1280.png')
        await card4.locator('.fx-row:not(.hdr)').nth(2).locator('select').select_option('Output VAT')
        await card4.locator('.fx-row:not(.hdr)').nth(2).locator('input').nth(1).fill('900')
        await card4.locator('button.btn.primary', has_text='Submit').click()
        ok('3/3' in await p.locator('#fxc-4 .pill').inner_text(), 'T4 correct after fixing (1,600 style input)')
        # skip T5
        await p.locator('#fxc-5 button', has_text='Skip').click()
        ok('0/3' in await p.locator('#fxc-5 .pill').inner_text(), 'skip gives 0')
        # reload persistence
        await p.reload(); await p.wait_for_timeout(500)
        ok(await p.locator('#fxc-1.done').count() == 1 and await p.locator('#fxc-5.done').count() == 1, 'answers kept after reload')
        # rest correct
        for t in C['T'][5:]:
            if not t['lines']:
                await p.locator(f"#fxc-{t['n']} .chip", has_text='No entry').click()
                await p.locator(f"#fxc-{t['n']} button.btn.primary", has_text='Submit').click()
            else:
                await fill_entry(p, t['n'], t['lines'])
        # statements: IS all correct, BS with one wrong and acc dep negative
        items = C['st']['items']
        for it in items:
            if it['grp'] != 'is': continue
            await p.locator(f'#fxc-is input[aria-label="{it["label"]}"]').fill(f"{it['v']:.2f}")
        await p.locator('#fxc-is button.btn.primary').click()
        ok('5/5' in await p.locator('#fxc-is .pill').inner_text(), 'income statement 5/5')
        bsi = [it for it in items if it['grp'] == 'bs']
        for k, it in enumerate(bsi):
            v = it['v']
            if it['k'] == 'bs:Accumulated Depreciation': v = -v
            if it['k'] == 'bs:Cash': v = v + 100
            if k == 1: continue  # leave one empty -> confirm needed
            await p.locator(f'#fxc-bs input[aria-label="{it["label"]}"]').fill(f"{v:.2f}")
        await p.locator('#fxc-bs button.btn.primary').click()
        ok('empty' in await p.locator('#fxc-bs').inner_text(), 'empty-box warning')
        await p.locator('#fxc-bs button.btn.primary').click()
        pill = await p.locator('#fxc-bs .pill').inner_text(); ok(f'{len(bsi)-2}/{len(bsi)}' in pill, 'balance sheet scored ' + pill)
        await p.wait_for_timeout(300)
        ok(await p.locator('.fx-final').count() == 1, 'final card shown')
        exp = round(100 * (C['points'] - 2 - 2 - 3 - 2) / C['points'])
        big = await p.locator('.fx-score .fx-sbig b').inner_text()
        ok(big == f'{exp}%', f'final score {big} expected {exp}%')
        await p.locator('.fx-final').scroll_into_view_if_needed(); await p.screenshot(path=SH + 'run_final_1280.png')
        st = await p.evaluate("JSON.parse(localStorage.getItem('it4u-ledger-lab-v1')).fx.brightpixel")
        ok(st.get('best') == exp and st.get('finished'), 'best score saved')
        # sheet click scrolls to card
        await p.locator('.fx-tx[aria-label*="transaction 10"]').click(); await p.wait_for_timeout(700)
        top = await p.evaluate("document.getElementById('fxc-10').getBoundingClientRect().top")
        ok(0 < top < 400, f'clicking sheet item scrolls to card (top {top:.0f})')
        # dark mode
        await p.emulate_media(color_scheme='dark'); await p.wait_for_timeout(200)
        await p.locator('#fxc-3').scroll_into_view_if_needed(); await p.screenshot(path=SH + 'run_dark_1280.png')
        await p.emulate_media(color_scheme='light')
        # home
        await p.goto(U + '#home'); await p.wait_for_timeout(300)
        ok('1 / 10' in await p.inner_text('#app .progress'), 'overview counts the completed case')   # the Overview is the hero + one progress line
        await p.screenshot(path=SH + 'home_1280.png')
        # phone
        for w in (390, 360):
            pc = await b.new_context(viewport={'width': w, 'height': 800}, is_mobile=True, has_touch=True)
            q = await pc.new_page(); q.on('pageerror', lambda e: errs.append('pageerror ' + str(e)))
            await q.goto(U + '#full'); await q.wait_for_timeout(300)
            ok(await overflow(q) <= 0, f'list no overflow {w}')
            await q.screenshot(path=SH + f'list_{w}.png')
            CC = await q.evaluate("FCASES.findIndex(c => c.id === 'codecamp')")   # the case with a four-line third entry
            await q.locator('.fx-tile').nth(CC).locator('button').click(); await q.locator('button', has_text='Start').click(); await q.wait_for_timeout(400)
            ok(await q.locator('.fx-sheet').is_visible() and not await q.locator('.fx-ans').is_visible(), f'phone {w}: sheet first')
            ok(await overflow(q) <= 0, f'run sheet no overflow {w}')
            await q.screenshot(path=SH + f'run_sheet_{w}.png')
            await q.locator('.fx-tx[aria-label*="transaction 3"]').click(); await q.wait_for_timeout(400)
            ok(await q.locator('.fx-ans').is_visible() and await q.locator('#fxc-3 .fx-ctext').is_visible(), f'phone {w}: tap goes to answer card with text')
            ok(await overflow(q) <= 0, f'run answers no overflow {w}')
            await q.screenshot(path=SH + f'run_ans_{w}.png')
            C9 = await q.evaluate("JSON.parse(JSON.stringify(FCASES[%d]))" % CC + "")
            await fill_entry(q, 3, C9['T'][2]['lines'])
            ok('4/4' in await q.locator('#fxc-3 .pill').inner_text(), f'phone {w}: 4-line entry correct')
            await q.locator('#fxc-3').scroll_into_view_if_needed(); await q.screenshot(path=SH + f'run_done_{w}.png')
            ok(await overflow(q) <= 0, f'after submit no overflow {w}')
            await pc.close()
        await b.close()
    print('ERRORS:', errs if errs else 'none')
asyncio.run(main())
