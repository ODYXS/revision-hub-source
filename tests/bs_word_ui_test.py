"""Word in the browser: the emulated Word (typing, the ribbon on a selection, Ctrl+Enter, Find and Replace, header and footer,
the table grid, text wrapping, find the command), a full Word MCQ answered right reaches Expert, French Word, and phones."""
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

PICK = """id => { const k = 'bs-word-v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.runs = { mcq: { mode: 'mcq', seed: 1, ids: [], ans: [], est: 450, t0: Date.now(), done: false, picks: [], cur: id } }; localStorage.setItem(k, JSON.stringify(s)); }"""
async def show(p, qid):
    await p.goto(BASE + 'word.html#overview'); await p.evaluate(PICK, qid)
    await p.goto(BASE + 'word.html#mcq'); await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(400)
async def last_right(p): return await p.evaluate("(r => r.ans[r.ans.length - 1])(JSON.parse(localStorage.getItem('bs-word-v1')).runs.mcq)")
CHECK = "() => { const q = BANK.find(x => x.id === document.querySelector('.tq').dataset.q); return EMU.check(document.querySelector('.emu-host').emu.model(), q.checks); }"
SELECT = "phrase => { const h = document.querySelector('.emu-host').emu; h.select(WDM.find(h.model(), phrase)); }"
async def validate(p): await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(400); return await last_right(p)

async def word(b):
    p = await page(b)
    # typing at the end of the last paragraph
    await show(p, 'wm03')
    last = p.locator('.wd-body p').last; box = await last.bounding_box()
    await p.mouse.click(box['x'] + box['width'] - 2, box['y'] + box['height'] / 2); await p.keyboard.press('End'); await p.keyboard.type(' Draft')
    ok('March. Draft' in await p.evaluate("WDM.allText(document.querySelector('.emu-host').emu.model())"), 'Word: typing goes into the document')
    ok(await validate(p) is True, 'typing task validated as right')
    # the ribbon on a selection; the word count follows
    await show(p, 'wf01')
    await p.evaluate(SELECT, 'Annual Sales Report'); await p.click('.wd-cmd[data-cmd="bold"]'); await p.wait_for_timeout(100)
    ok(await p.locator('.wd-body p').first.locator('span.b').count() == 1 and (await p.evaluate(CHECK))['ok'], 'Word: Bold on the selected title')
    await p.evaluate(SELECT, 'grew'); await p.keyboard.press('Control+i'); await p.wait_for_timeout(100)
    ok(await p.evaluate("WDM.check(document.querySelector('.emu-host').emu.model(), [{ k: 'run', find: 'grew', prop: 'i', eq: true }]).ok"), 'Word: Ctrl+I on a selection')
    ok(await validate(p) is True, 'formatting task validated as right')
    # Ctrl+Enter just before a heading
    await show(p, 'wf14')
    await p.evaluate("(() => { const h = document.querySelector('.emu-host').emu, r = WDM.find(h.model(), 'Next steps'); h.select({ a: r.a, b: r.a }); })()")
    await p.keyboard.press('Control+Enter'); await p.wait_for_timeout(150)
    ok(await p.locator('.wd-break').count() == 1 and await validate(p) is True, 'Word: Ctrl+Enter inserts a page break before the heading')
    # Find and Replace
    await show(p, 'we10')
    await p.click('.wd-cmd[data-cmd="replace"]'); await p.fill('.wd-pop .wd-in >> nth=0', 'region'); await p.fill('.wd-pop .wd-in >> nth=1', 'area'); await p.click('.wd-pop .wd-btn.main'); await p.wait_for_timeout(200)
    ok('3' in await p.inner_text('.wd-toast') and await validate(p) is True, 'Word: Replace All, with the count of replacements')
    # header (Insert tab, a dialog)
    await show(p, 'we12')
    await p.click('.wd-tab[data-tab="insert"]'); await p.click('.wd-cmd[data-cmd="header"]'); await p.fill('.wd-pop .wd-in', 'Annual Report 2026'); await p.keyboard.press('Enter'); await p.wait_for_timeout(150)
    ok('Annual Report 2026' in await p.inner_text('.wd-hf.head') and await validate(p) is True, 'Word: a header typed in its dialog shows on the page')
    # the table grid picker
    await show(p, 'wg01')
    await p.evaluate("(() => { const h = document.querySelector('.emu-host').emu, r = WDM.find(h.model(), 'plans for next year.'); h.select({ a: r.b, b: r.b }); })()")
    await p.click('.wd-tab[data-tab="insert"]'); await p.click('.wd-cmd[data-cmd="table"]'); await p.hover('.wd-tcell[data-rc="2x3"]'); await p.click('.wd-tcell[data-rc="2x3"]'); await p.wait_for_timeout(150)
    ok(await p.locator('.wd-body table tr').count() == 2 and await p.locator('.wd-body table tr >> nth=0 >> td').count() == 3, 'Word: the grid picker inserts a 3 × 2 table')
    ok(await p.locator('.wd-tab[data-tab="tdesign"]').count() == 1 and await validate(p) is True, 'Word: the table tabs appear, the task is right')
    # text wrapping on a picture
    await show(p, 'wg13')
    await p.click('.wd-obj.pic'); await p.click('.wd-tab[data-tab="layout"]'); await p.click('.wd-cmd[data-cmd="wrapText"]'); await p.click('.wd-mi[data-cmd="wrapText:square"]'); await p.wait_for_timeout(150)
    ok(await validate(p) is True, 'Word: click the picture, then Wrap Text › Square')
    # find the command: nothing changes, the choice shows
    await show(p, 'wm09')
    await p.click('.wd-tab[data-tab="view"]'); await p.click('.wd-check[data-cmd="navPane"] input'); await p.wait_for_timeout(100)
    ok('Navigation Pane' in await p.inner_text('.zone-pick') and await p.locator('.emu-note').count() == 1, 'Word, find the command: the choice and the note on emulated software')
    ok(await validate(p) is True, 'zone validated as right')
    # Word's window: Fluent icons on the ribbon, every tab fits at 1280 px, a closed menu leaves nothing behind
    await show(p, 'wf01')
    r = await p.evaluate("""(() => { const out = {}; for (const t of document.querySelectorAll('.wd-tab')) { if (t.dataset.tab === 'file') continue; t.click(); const rb = document.querySelector('.wd-ribbon'); out[t.dataset.tab] = rb.scrollWidth - rb.clientWidth; }
      document.querySelector('.wd-tab[data-tab="home"]').click(); return [document.querySelectorAll('.wd-ribbon svg.wd-i').length, out]; })()""")
    ok(r[0] >= 30 and all(v <= 0 for v in r[1].values()), f'Word: the ribbon has its icons, and every tab fits the window at 1280 px {r}')
    await p.click('.wd-cmd.arrow[data-cmd="fontColor"]'); await p.wait_for_timeout(80); await p.keyboard.press('Escape'); await p.wait_for_timeout(50)
    ok(await p.evaluate("getComputedStyle(document.querySelector('.wd-pop')).display") == 'none', 'Word: Escape closes a menu, and the closed menu leaves no outline')
    # the Font dialog (the Font group's launcher): bold and red on the title
    await p.evaluate(SELECT, 'Annual Sales Report'); await p.click('.wd-launch[data-cmd="fontDlg"]'); await p.wait_for_timeout(100)
    await p.select_option('.wd-pop.dlg label:nth-child(2) select', 'b'); await p.select_option('.wd-pop.dlg label:nth-child(4) select', 'red'); await p.click('.wd-pop .wd-btn.main'); await p.wait_for_timeout(100)
    ok(await p.evaluate("WDM.check(document.querySelector('.emu-host').emu.model(), [{ k: 'run', find: 'Annual Sales Report', prop: 'b', eq: true }, { k: 'run', find: 'Annual Sales Report', prop: 'color', eq: '#c00000' }]).ok"), 'Word: the Font dialog sets bold and red')
    # the Paragraph dialog: centred
    await p.evaluate(SELECT, 'Results'); await p.click('.wd-launch[data-cmd="paraDlg"]'); await p.wait_for_timeout(100)
    await p.select_option('.wd-pop.dlg select >> nth=0', 'center'); await p.click('.wd-pop .wd-btn.main'); await p.wait_for_timeout(100)
    ok(await p.evaluate("WDM.check(document.querySelector('.emu-host').emu.model(), [{ k: 'para', find: 'Results', prop: 'align', eq: 'center' }]).ok"), 'Word: the Paragraph dialog centres the line')
    # File opens the backstage view; Back closes it
    await p.click('.wd-tab[data-tab="file"]'); await p.wait_for_timeout(80)
    ok(await p.locator('.wd-back').is_visible() and 'Info' in await p.inner_text('.wd-bspane h2'), 'Word: File opens the backstage view on Info')
    await p.click('.wd-bsi[data-cmd="print"]'); await p.wait_for_timeout(60)
    ok(await p.locator('.wd-bsprev').count() == 1, 'Word: File › Print shows the page preview')
    await p.click('.wd-bsback'); await p.wait_for_timeout(60)
    ok(not await p.locator('.wd-back').is_visible(), 'Word: Back leaves the backstage view')
    # the right-click menu, and the zoom slider in the status bar
    await p.click('.wd-body p >> nth=1', button='right'); await p.wait_for_timeout(80)
    ok(await p.locator('.wd-pop.ctx .wd-mi[data-cmd="fontDlg"]').count() == 1, 'Word: a right-click opens the menu with Font…')
    await p.keyboard.press('Escape')
    await p.click('.wd-sb[data-cmd="zoomIn"]'); await p.wait_for_timeout(60)
    ok('110 %' in await p.inner_text('.wd-sb.z') and await p.evaluate("document.querySelector('.emu-host').emu.model().zoom") == 110, 'Word: the status bar zooms in to 110 %')
    await p.context.close()
    # French Word
    p = await page(b, lang='fr')
    await show(p, 'wf09')
    ok(await p.inner_text('.wd-tab[data-tab="home"]') == 'Accueil' and await p.inner_text('.wd-cmd[data-cmd="bold"]') == 'G' and 'Titre 1' in await p.inner_text('.wd-gallery'), 'French Word: Accueil, G for bold, Titre 1')
    for ph in ('Results', 'Next steps'):
        await p.evaluate("phrase => { const h = document.querySelector('.emu-host').emu, r = WDM.find(h.model(), phrase); h.select({ a: r.a, b: r.a }); }", ph)
        await p.click('.wd-style[data-cmd="style:Heading 1"]'); await p.wait_for_timeout(80)
    ok(await validate(p) is True, 'French Word: the style Titre 1 on two lines')
    await p.context.close()

RIGHT = """async () => {
  const q = BANK.find(x => x.id === document.querySelector('.tq').dataset.q);
  if (q.type === 'mcq') { document.querySelector(`.opt[data-o="${q.ok}"]`).click(); return; }
  for (let k = 0; k < 50 && !document.querySelector('.wd-tab'); k++) await new Promise(r => setTimeout(r, 30));
  if (q.type === 'zone') {
    const id = [].concat(q.cmd)[0], [base] = id.split(/:(.*)/s);
    for (const t of document.querySelectorAll('.wd-tab')) { t.click(); await new Promise(r => setTimeout(r, 20));
      if (id.startsWith('style:')) { const s = document.querySelector(`.wd-style[data-cmd="${id}"]`); if (s) { s.click(); break; } continue; }
      const b = document.querySelector(`.wd-cmd[data-cmd="${base}"] , .wd-check[data-cmd="${base}"] input`);
      if (b) { b.click(); if (id.includes(':')) { await new Promise(r => setTimeout(r, 20)); document.querySelector(`.wd-mi[data-cmd="${CSS.escape(id)}"]`).click(); } break; } }
    return;
  }
  const d = document.querySelector('.emu-host').emu.model(); for (const [op, ...a] of q.do) WDM.op(d, op, ...JSON.parse(JSON.stringify(a)));
}"""

async def run_all(b):
    p = await page(b)
    await p.goto(BASE + 'word.html#mcq'); await p.wait_for_timeout(500); await p.click('.tosa .btn.primary')
    for i in range(35):
        await p.wait_for_selector('.tq'); await p.wait_for_timeout(80)
        await p.evaluate(RIGHT); await p.wait_for_timeout(40)
        await p.click('.tq-foot .btn.primary'); await p.wait_for_selector('.tq-fb', timeout=10000)   # Validate: the feedback shows
        if i < 34: await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(100)   # Next question
    await p.click('.tq-head .quit'); await p.wait_for_selector('.result'); score = int(await p.inner_text('.result h1 .num'))
    ok(score >= 876 and 'Expert' in await p.inner_text('.result'), f'a full Word MCQ answered right reaches Expert ({score})')
    await p.context.close()

async def phones(b):
    for w in (390, 360):
        p = await page(b, w, 800)
        await show(p, 'wf06')
        r = await p.evaluate("[document.documentElement.scrollWidth - innerWidth, (e => e.getBoundingClientRect().right <= innerWidth + 1)(document.querySelector('.wd')), !!document.querySelector('.tq-foot .btn.primary').offsetParent]")
        ok(r[0] <= 0 and r[1] and r[2], f'Word {w} px: the window fits, the page never scrolls sideways {r}')
        await p.evaluate("(() => { const h = document.querySelector('.emu-host').emu, r = WDM.find(h.model(), 'Annual'); h.select({ a: r.a, b: r.a }); })()")
        await p.locator('.wd-cmd[data-cmd="center"]').click()
        ok(await validate(p) is True, f'Word {w} px: Center works on a phone')
        await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (word, run_all, phones):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
