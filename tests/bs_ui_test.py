"""Business Software in the browser: the emulated Excel (typing formulas in English and French, the fill handle, ribbon
commands, find the command), the MCQ and the Exam (a full run answered right reaches Expert, a skipped run stays
Beginner, a reload in the middle of the Exam resumes with its clock), the corrections, and phones."""
import os, sys, asyncio, json
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
ERRS = []

async def page(b, w=1280, h=900, lang='en', mood=None):
    c = await b.new_context(viewport={'width': w, 'height': h})
    init = f"try {{ if (!sessionStorage.getItem('seeded')) {{ localStorage.setItem('ui-lang', '{lang}'); sessionStorage.setItem('seeded', '1') }} }} catch (e) {{}}"
    if mood: init += f"try {{ localStorage.setItem('rh-theme-v1', '{mood}') }} catch (e) {{}}"
    await c.add_init_script(init)
    p = await c.new_page(); p.on('pageerror', lambda e: ERRS.append(str(e))); p.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    return p

# put a chosen question on screen: start a run, then make it the current question
PICK = """id => { const k = 'bs-excel-v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.runs = { mcq: { mode: 'mcq', seed: 1, ids: [], ans: [], est: 450, t0: Date.now(), done: false, picks: [], cur: id } }; localStorage.setItem(k, JSON.stringify(s)); }"""
async def show(p, qid, view='mcq'):
    await p.goto(BASE + 'excel.html#overview'); await p.evaluate(PICK, qid)
    await p.goto(BASE + 'excel.html#' + view); await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(300)

async def cell(p, ref):
    r, c = await p.evaluate("ref => { const x = XLM.parseRef(ref); return [x.r, x.c]; }", ref)
    return p.locator(f'.xl-gridwrap td[data-r="{r}"][data-c="{c}"]')
async def value(p, ref): return await p.evaluate("ref => XLM.value(document.querySelector('.emu-host').emu.model(), ref)", ref)
async def last_right(p): return await p.evaluate("(r => r.ans[r.ans.length - 1])(JSON.parse(localStorage.getItem('bs-excel-v1')).runs.mcq)")

async def emulator(b):
    p = await page(b)
    # typing a formula in a cell, Enter, then the value and the formula bar
    await show(p, 'xf06')
    await (await cell(p, 'C8')).click(); await p.keyboard.type('=MAX(C2:C7)'); await p.keyboard.press('Enter')
    ok(await value(p, 'C8') == 140, 'Excel: a formula typed in a cell is computed (=MAX → 140)')
    await (await cell(p, 'C8')).click()
    ok(await p.input_value('.xl-fx') == '=MAX(C2:C7)' and await p.input_value('.xl-name') == 'C8', 'Excel: the name box and the formula bar show the cell')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300)
    ok(await last_right(p) is True, 'Excel task validated as right')
    # a click while writing a formula adds the reference; the fill handle copies it down
    await show(p, 'xf10')
    await (await cell(p, 'E2')).click(); await p.keyboard.type('=')
    await (await cell(p, 'C2')).click(); await p.keyboard.type('*'); await (await cell(p, 'D2')).click(); await p.keyboard.press('Enter')
    ok(await p.evaluate("XLM.formulaText(document.querySelector('.emu-host').emu.model(), 'E2', 'en')") == '=C2*D2', 'Excel: clicking cells while writing a formula adds their references')
    await (await cell(p, 'E2')).click()
    hb = await p.locator('.xl-handle').bounding_box(); tb = await (await cell(p, 'E7')).bounding_box()
    await p.mouse.move(hb['x'] + 3, hb['y'] + 3); await p.mouse.down(); await p.mouse.move(tb['x'] + 10, tb['y'] + 10, steps=8); await p.mouse.up(); await p.wait_for_timeout(200)
    ok([await value(p, r) for r in ('E3', 'E7')] == [1870, 1980], 'Excel: the fill handle copies the formula down, references moving')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is True, 'fill task validated as right')
    # ribbon: select A1:D1 by dragging, then Bold
    await show(p, 'xm01')
    a, d = await (await cell(p, 'A1')).bounding_box(), await (await cell(p, 'D1')).bounding_box()
    await p.mouse.move(a['x'] + 5, a['y'] + 5); await p.mouse.down(); await p.mouse.move(d['x'] + 5, d['y'] + 5, steps=5); await p.mouse.up()
    await p.click('.xl-cmd[data-cmd="bold"]'); await p.wait_for_timeout(100)
    ok(await p.evaluate("['A1','B1','C1','D1'].every(r => (document.querySelector('.emu-host').emu.model().sheets[0].fmt[r] || {}).b)"), 'Excel: drag to select, then Bold on the ribbon')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is True, 'format task validated as right')
    # a menu and a dialog: conditional formatting greater than 100
    await show(p, 'xm10')
    c2, c7 = await (await cell(p, 'C2')).bounding_box(), await (await cell(p, 'C7')).bounding_box()
    await p.mouse.move(c2['x'] + 5, c2['y'] + 5); await p.mouse.down(); await p.mouse.move(c7['x'] + 5, c7['y'] + 5, steps=5); await p.mouse.up()
    await p.click('.xl-cmd[data-cmd="cf"]'); await p.click('.xl-mi[data-cmd="cf:gt"]'); await p.fill('.xl-pop .xl-in', '100'); await p.click('.xl-pop .xl-btn.main'); await p.wait_for_timeout(100)
    hl = await p.evaluate("[...document.querySelectorAll('.xl-gridwrap td[data-c=\"2\"]')].filter(td => /background/.test(td.getAttribute('style') || '')).map(td => td.dataset.r)")
    ok(sorted(hl) == ['1', '3', '6'], f'Excel: conditional formatting colours the units over 100 {hl}')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is True, 'conditional format task validated as right')
    # find the command: a menu item on another tab
    await show(p, 'xe07')
    await p.click('.xl-tab[data-tab="view"]'); await p.click('.xl-cmd[data-cmd="freeze"]'); await p.click('.xl-mi[data-cmd="freeze:freezeTop"]')
    ok('Freeze Top Row' in await p.inner_text('.zone-pick') and not await p.evaluate("!!document.querySelector('.emu-host').emu.model().sheets[0].freeze"), 'find the command: the choice is shown, nothing changes in the sheet')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is True, 'zone validated as right')
    # MCQ: Validate waits for a choice
    await show(p, 'xe10')
    ok(await p.is_disabled('.tq-foot .btn.primary'), 'MCQ: Validate waits for an answer')
    await p.click('.opt[data-o="1"]'); await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is False, 'MCQ: a wrong option counts as wrong')
    await p.context.close()
    # French: French Excel, a formula typed with SOMME and ;
    p = await page(b, lang='fr')
    await show(p, 'xf01')
    ok(await p.inner_text('.xl-tab[data-tab="home"]') == 'Accueil' and await p.inner_text('.xl-cmd[data-cmd="bold"]') == 'G', 'French Excel: Accueil, G for bold')
    await (await cell(p, 'C8')).click(); await p.keyboard.type('=SOMME(C2:C7)'); await p.keyboard.press('Enter')
    ok(await value(p, 'C8') == 610, 'French Excel: =SOMME(C2:C7) works')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is True, 'French task validated as right')
    await p.context.close()

# answer a question right through the page: options, ribbon commands (switching tabs, opening menus), workbook operations
RIGHT = """async () => {
  const tq = document.querySelector('.tq'), q = BANK.find(x => x.id === tq.dataset.q);
  if (q.type === 'mcq') { document.querySelector(`.opt[data-o="${q.ok}"]`).click(); }
  else if (q.type === 'zone') {
    const id = [].concat(q.cmd)[0], [base] = id.split(':');
    for (const t of document.querySelectorAll('.xl-tab')) { t.click(); await new Promise(r => setTimeout(r, 20)); const b = document.querySelector(`.xl-cmd[data-cmd="${base}"],.xl-check[data-cmd="${base}"]`); if (b) { if (id.includes(':')) { b.click(); await new Promise(r => setTimeout(r, 20)); document.querySelector(`.xl-mi[data-cmd="${id}"]`).click(); } else b.click(); break; } }
  } else { const wb = document.querySelector('.emu-host').emu.model(); for (const [op, ...a] of q.do) XLM.op(wb, op, ...a); }
  return q.id;
}"""

async def runs(b):
    p = await page(b)
    await p.goto(BASE + 'excel.html#mcq'); await p.wait_for_timeout(500)
    await p.click('.tosa .btn.primary')
    seen = []
    for i in range(35):
        await p.wait_for_selector('.tq'); await p.wait_for_timeout(120)
        seen.append(await p.evaluate(RIGHT)); await p.wait_for_timeout(60)
        await p.click('.tq-foot .btn.primary')
    await p.wait_for_selector('.result'); txt = await p.inner_text('.result')
    score = int(await p.inner_text('.result h1 .num'))
    ok(len(set(seen)) == 35 and score >= 876 and 'Expert' in txt, f'a full MCQ answered right reaches Expert ({score})')
    rec = await p.evaluate("JSON.parse(localStorage.getItem('bs-excel-v1'))")
    ok(rec['mcqBest'] == score and rec['last']['mcq']['right'] == 35 and not rec['runs']['mcq'], 'the score is saved as the best MCQ, and the run is closed')
    await p.click('.result ~ .row .btn:not(.primary)'); await p.wait_for_timeout(200)
    ok(await p.locator('.review > li').count() == 35 and await p.locator('.review .pill.ok').count() == 35, 'the corrections list the 35 questions, all right')
    await p.goto(BASE + 'excel.html#home'); await p.wait_for_timeout(400)
    ok(f'{score} / 1000' in await p.inner_text('.progress'), 'the Overview shows the best MCQ')
    # skipping everything
    await p.goto(BASE + 'excel.html#exam'); await p.wait_for_timeout(400); await p.click('.tosa .btn.primary')
    for i in range(35):
        await p.wait_for_selector('.tq'); await p.click('.tq-foot .btn:not(.primary)')
    await p.wait_for_selector('.result'); s2 = int(await p.inner_text('.result h1 .num'))
    ok(s2 <= 350 and 'Beginner' in await p.inner_text('.result'), f'skipping everything stays Beginner ({s2})')
    await p.context.close()
    # the Exam: a reload in the middle resumes the question and the clock; no going back
    p = await page(b)
    await p.goto(BASE + 'excel.html#exam'); await p.wait_for_timeout(400); await p.click('.tosa .btn.primary')
    for i in range(2):
        await p.wait_for_selector('.tq'); await p.evaluate(RIGHT); await p.click('.tq-foot .btn.primary')
    await p.wait_for_selector('.tq'); q3 = await p.get_attribute('.tq', 'data-q')
    await p.evaluate("(() => { const s = JSON.parse(localStorage.getItem('bs-excel-v1')); s.runs.exam.t0 -= 600000; localStorage.setItem('bs-excel-v1', JSON.stringify(s)); })()")
    await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(1200)
    clock = await p.inner_text('.qclock')
    ok(await p.get_attribute('.tq', 'data-q') == q3 and (await p.inner_text('.qn')).startswith('Question 3') and clock.startswith('49:'), f'Exam: a reload resumes question 3 and the clock ({clock})')
    await p.go_back(); await p.wait_for_timeout(300); await p.go_forward(); await p.wait_for_timeout(500)
    ok((await p.inner_text('.qn')).startswith('Question 3'), 'no going back to question 2')
    # time out: the result shows by itself
    await p.evaluate("(() => { const s = JSON.parse(localStorage.getItem('bs-excel-v1')); s.runs.exam.t0 -= 3600000; localStorage.setItem('bs-excel-v1', JSON.stringify(s)); })()")
    await p.reload(); await p.wait_for_selector('.result', timeout=5000)
    ok('Exam finished' in await p.inner_text('.result'), 'Exam: at the end of the hour the result shows')
    await p.context.close()

async def phones(b):
    for w in (390, 360):
        for mood in ('day', 'night'):
            p = await page(b, w, 800, mood=mood)
            await show(p, 'xf10'); await p.wait_for_timeout(300)
            r = await p.evaluate("""[document.documentElement.scrollWidth - innerWidth, (g => g.scrollWidth > g.clientWidth)(document.querySelector('.xl-gridwrap')),
                (e => e.getBoundingClientRect().right <= innerWidth + 1)(document.querySelector('.xl')), !!document.querySelector('.tq-foot .btn.primary').offsetParent]""")
            ok(r[0] <= 0 and r[1] and r[2] and r[3], f'{w} px {mood}: the sheet scrolls inside the window, the page never sideways {r}')
            await (await cell(p, 'E2')).tap() if False else await (await cell(p, 'E2')).click()
            await p.keyboard.type('=C2*D2'); await p.keyboard.press('Enter')
            ok(await value(p, 'E2') == 1800, f'{w} px: a formula can be typed')
            await p.context.close()
    p = await page(b, 1280); await p.goto(BASE + 'excel.html#exam'); await p.wait_for_timeout(500)
    ok(await p.evaluate("document.documentElement.scrollWidth - innerWidth") <= 0, '1280 px: the start page fits')
    await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (emulator, runs, phones):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
