import os, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
SHOTS = str(pathlib.Path(__file__).parent / 'shots') + os.sep; os.makedirs(SHOTS, exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
B=BASE; SH=SHOTS
errs=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: errs.append(m)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        for page_, course in [('accounting.html','fa'),('ccs.html','ccs'),('sgc.html','sgc')]:
            ctx=await b.new_context(viewport={'width':1280,'height':860}); p=await ctx.new_page()
            p.on('pageerror',lambda e: errs.append('pageerror '+str(e)))
            await p.goto(B+page_); await p.wait_for_timeout(400)
            fab=p.locator('.ask-fab'); ok(await fab.is_visible(), f'{course}: Ask AI button visible')
            await fab.click(); await p.wait_for_timeout(200)
            ok(await p.locator('.ask-panel').is_visible() and not await fab.is_visible(), f'{course}: panel opens, button hides')
            ok(await p.evaluate("document.activeElement.tagName")=='TEXTAREA', f'{course}: focus in textarea')
            chips=p.locator('.ask-chips button'); ok(await chips.count()==3, f'{course}: 3 example questions')
            await chips.nth(0).click(); await p.wait_for_selector('.ask-msg.bot strong', timeout=8000)
            last=p.locator('.ask-msg.bot').last
            html=await last.inner_html()
            ok('<strong>Answer</strong>' in html and '<li>' in html, f'{course}: markdown rendered')
            ok('&lt;b&gt;mistakes&lt;/b&gt;' in html, f'{course}: raw HTML escaped')
            if course=='fa': ok('<table>' in html and 'class="num"' in html, 'fa: journal table rendered with number column')
            ok('29 questions left' in await p.locator('.ask-foot').inner_text(), f'{course}: daily counter')
            # follow-up sends history
            await p.fill('.ask-form textarea','and FALLBACK?'); await p.keyboard.press('Enter'); await p.wait_for_timeout(600)
            ok('qwen' in (await p.locator('.ask-msg.bot').last.inner_text()), f'{course}: fallback model answer shown')
            await p.fill('.ask-form textarea','BUSY test'); await p.click('.ask-send'); await p.wait_for_timeout(600)
            errtxt=await p.locator('.ask-msg.err').last.inner_text()
            ok('free limit' in errtxt and 'Try again' in errtxt, f'{course}: busy error with retry')
            await p.screenshot(path=SH+f'ask_{course}_1280.png')
            await p.keyboard.press('Escape'); await p.wait_for_timeout(450)   # the panel shrinks back into the button first
            ok(not await p.locator('.ask-panel').is_visible() and await fab.is_visible(), f'{course}: Escape closes')
            await ctx.close()
        # phone
        for w in (390,360):
            ctx=await b.new_context(viewport={'width':w,'height':780},is_mobile=True,has_touch=True); p=await ctx.new_page()
            p.on('pageerror',lambda e: errs.append('pageerror '+str(e)))
            await p.goto(B+'accounting.html#full'); await p.wait_for_timeout(400)
            bb=await p.locator('.ask-fab').bounding_box(); ok(bb['width']<60, f'phone {w}: compact round button')
            await p.screenshot(path=SH+f'ask_fab_{w}.png')
            await p.locator('.ask-fab').click(); await p.wait_for_timeout(700)   # once the panel has grown open
            pb=await p.locator('.ask-panel').bounding_box(); ok(pb['width']>=w-1 and pb['height']>=770, f'phone {w}: full-screen panel')
            await p.locator('.ask-chips button').nth(2).click(); await p.wait_for_selector('.ask-msg.bot strong', timeout=8000)
            ov=await p.evaluate("document.querySelector('.ask-log').scrollWidth - document.querySelector('.ask-log').clientWidth")
            ok(ov<=0, f'phone {w}: no horizontal overflow in chat ({ov})')
            await p.screenshot(path=SH+f'ask_phone_{w}.png')
            await p.locator('.ask-x').click()
            # calculator hides fab
            await p.goto(B+'accounting.html#spot'); await p.wait_for_timeout(400)
            btn=p.locator('button', has_text='Calculator')
            if await btn.count():
                await btn.first.click(); await p.wait_for_timeout(200)
                ok(not await p.locator('.ask-fab').is_visible(), f'phone {w}: button hidden while calculator open')
            await ctx.close()
        # dark mode
        ctx=await b.new_context(viewport={'width':1280,'height':860},color_scheme='dark'); p=await ctx.new_page()
        await p.goto(B+'sgc.html'); await p.wait_for_timeout(300); await p.locator('.ask-fab').click()
        await p.locator('.ask-chips button').nth(0).click(); await p.wait_for_selector('.ask-msg.bot strong', timeout=8000)
        await p.screenshot(path=SH+'ask_sgc_dark.png'); await ctx.close()
        # hub page has no button (its cards show the course name only)
        ctx=await b.new_context(); p=await ctx.new_page(); await p.goto(B); await p.wait_for_timeout(200)
        ok(await p.locator('.ask-fab').count()==0, 'hub: no Ask AI panel')
        await b.close()
    print('ERRORS', errs or 'none')
asyncio.run(main())
