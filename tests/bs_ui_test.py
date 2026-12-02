"""Business Software in the browser.
Excel tasks open in Univer, a real spreadsheet: a formula typed in C8 is read back through Univer's API when the student
validates (English and French), its ribbon applies formats, and every task is unsolved at the start and solved by its
reference solution done through Univer. "Find the command" questions use the emulated Excel ribbon. The MCQ and the Exam:
a full run answered right reaches Expert, a skipped run stays Beginner, a reload in the middle of the Exam resumes with its
clock. Phones: nothing scrolls sideways."""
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
    await p.goto(BASE + 'excel.html#' + view); await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(200)
    if await p.evaluate("BANK.find(q => q.id === document.querySelector('.tq').dataset.q).type === 'task'"):
        await p.wait_for_selector('.xlu-app [data-u-command]', timeout=30000); await p.wait_for_timeout(500)

async def last_right(p): return await p.evaluate("(r => r.ans[r.ans.length - 1])(JSON.parse(localStorage.getItem('bs-excel-v1')).runs.mcq)")
CELL = "ref => document.querySelector('.emu-host').emu.cell(ref)"
ACT = "ref => document.querySelector('.emu-host').emu.api().getActiveWorkbook().getActiveSheet().getRange(ref).activate()"
# where a cell is on screen: Univer gives its rectangle inside the grid canvas (the largest canvas of the window)
SPOT = """ref => { const ws = document.querySelector('.emu-host').emu.api().getActiveWorkbook().getActiveSheet(), r = ws.getRange(ref).getCellRect();
  const cv = [...document.querySelectorAll('.xlu-app canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0].getBoundingClientRect();
  return [cv.left + r.x + r.width / 2, cv.top + r.y + r.height / 2]; }"""
async def type_in(p, ref, text):
    """Click the cell, then type as a student would, and press Enter."""
    await p.evaluate("ref => document.querySelector('.emu-host').emu.api().getActiveWorkbook().getActiveSheet().getRange(ref).getCellRect() && document.querySelector('.xlu').scrollIntoView({ block: 'center' })", ref)
    x, y = await p.evaluate(SPOT, ref)
    await p.mouse.click(x, y); await p.wait_for_timeout(150)
    await p.keyboard.type(text); await p.keyboard.press('Enter'); await p.wait_for_timeout(500)
    # on a busy computer Univer takes longer to take the entry in: wait until the cell holds it (the checks then read it)
    try: await p.wait_for_function("ref => (c => !!c && (!!c.formula || (c.value != null && c.value !== '')))(document.querySelector('.emu-host').emu.cell(ref))", arg=ref, timeout=5000)
    except Exception: pass

# a task's reference solution, done through Univer's API (the moves a student makes with the ribbon and the keyboard)
SOLVE = """async () => {
  const q = BANK.find(x => x.id === document.querySelector('.tq').dataset.q), h = document.querySelector('.emu-host').emu; await h.ready;
  const wb = h.api().getActiveWorkbook(), ws = () => wb.getActiveSheet(), xl = XLM.book(q.start || {});
  const nf = p => p.nf === 'Currency' ? '"$"#,##0.00_);[Red]("$"#,##0.00)' : p.nf === 'Percentage' ? (p.dec ? '0.' + '0'.repeat(p.dec) : '0') + '%' : (p.dec != null ? '0' + (p.dec ? '.' + '0'.repeat(p.dec) : '') : '#,##0.00');
  const copyFrom = g => XLM.eachCell(g, (r, c, ref) => { const cell = XLM.cur(xl).cells[ref]; if (cell) ws().getRange(ref).setValue(cell.f != null ? '=' + cell.f : cell.v); });
  for (const [op, ...a] of q.do) {
    if (op !== 'fill' && op !== 'paste') try { XLM.op(xl, op, ...a); } catch (e) {}   // the same steps in XLM, to know what a fill or a paste writes
    if (op === 'set') ws().getRange(a[0]).setValue(a[1]);
    else if (op === 'clear') ws().getRange(a[0]).clearContent();
    else if (op === 'fill') { XLM.op(xl, 'fill', ...a); copyFrom(XLM.parseRange(a[1])); }
    else if (op === 'paste') { XLM.op(xl, 'paste', ...a); const s = XLM.parseRange(a[0]), t = XLM.parseRef(a[1]); copyFrom({ r1: t.r, c1: t.c, r2: t.r + s.r2 - s.r1, c2: t.c + s.c2 - s.c1 }); }
    else if (op === 'rename') wb.getSheets()[a[0]].setName(a[1]);
    else if (op === 'grid') ws().setHiddenGridlines(!a[0]);
    else if (op === 'addSheet') wb.insertSheet();
    else if (op === 'freeze') { ws().setFrozenRows(a[0]); ws().setFrozenColumns(a[1]); }
    else if (op === 'fmt') { const r = ws().getRange(a[0]), p = a[1]; if (p.b) r.setFontWeight('bold'); if (p.fill) r.setBackgroundColor(p.fill); if (p.align) r.setHorizontalAlignment(p.align); if (p.nf) r.setNumberFormat(nf(p)); }
    else if (op === 'merge') ws().getRange(a[0]).merge();
    else if (op === 'cf') { const R = a[1], b = ws().newConditionalFormattingRule();
      const rule = R.kind === 'gt' ? b.whenNumberGreaterThan(R.v).setBackground('#FFC7CE') : R.kind === 'between' ? b.whenNumberBetween(R.v, R.v2).setBackground('#FFC7CE')
        : R.kind === 'bars' ? b.setDataBar({ min: { type: 'min' }, max: { type: 'max' }, positiveColor: '#638EC6', nativeColor: '#FF0000' })
        : R.kind === 'dup' ? b.setDuplicateValues().setBackground('#FFC7CE') : b.setRank({ isBottom: false, isPercent: false, value: R.v }).setBackground('#FFC7CE');
      ws().addConditionalFormattingRule(rule.setRanges([ws().getRange(a[0]).getRange()]).build()); }
    else if (op === 'table') { const g = XLM.parseRange(a[0]); await ws().addTable('Table1', { startRow: g.r1, startColumn: g.c1, endRow: g.r2, endColumn: g.c2 }); }
    else if (op === 'sort') { const g = XLM.parseRange(a[0]), body = Object.assign({}, g, { r1: g.r1 + (a[3] ? 1 : 0) }), col = typeof a[1] === 'number' ? a[1] : XLM.colIndex(a[1]); ws().getRange(XLM.rangeName(body)).sort({ column: col - g.c1, ascending: a[2] !== 'desc' }); }
    else if (op === 'filter') ws().getRange(a[0]).createFilter();
    else if (op === 'filterSet') { const f = ws().getFilter(), c = XLM.colIndex(a[0]), c0 = f.getRange().getColumn(); f.setColumnFilterCriteria(c, { colId: c - c0, filters: { filters: a[1] } }); }
    else throw new Error('no Univer move for ' + op);
  }
  await new Promise(r => setTimeout(r, 300));
  return q.id;
}"""
CHECK = "() => { const q = BANK.find(x => x.id === document.querySelector('.tq').dataset.q); return EMU.check(document.querySelector('.emu-host').emu.model(), q.checks); }"

async def univer_tasks(b):
    p = await page(b)
    # the request: type =MAX(C2:C7) in C8, then Validate reads C8 (row 7, column 2) through Univer's API
    await show(p, 'xf06')
    ok(await p.locator('.xlu-app [data-u-command="sheet.command.set-range-bold"]').count() > 0 and await p.evaluate("!!document.querySelector('.xlu-app canvas')"), 'Excel task: Univer opens with its ribbon and grid')
    ok(await p.evaluate("(h => { const w = h.api().getActiveWorkbook().getActiveSheet(); return [w.getRange(0, 0).getValue(), w.getRange(1, 2).getValue(), w.getRange(7, 0).getValue()]; })(document.querySelector('.emu-host').emu)") == ['Rep', 120, 'Highest'],
       'Excel task: the exercise\'s table is loaded (Rep, Units 120…, Highest)')
    ok((await p.evaluate(CHECK))['ok'] is False, 'C8 empty: the task is not done')
    await type_in(p, 'C8', '=MAX(C2:C7)')
    c8 = await p.evaluate(CELL, 'C8')
    ok(c8 == {'formula': '=MAX(C2:C7)', 'value': 140}, f'Univer API, C8 (row 7, column 2): the formula and its value {c8}')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(1200)
    ok(await last_right(p) is True, 'Validate reads C8 through Univer and counts =MAX(C2:C7) as right')
    await show(p, 'xf06')
    await type_in(p, 'C8', '140')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(1200)
    ok(await last_right(p) is False, 'typing 140 by hand in C8 is not a formula: counted wrong')
    # Univer's own ribbon: Bold on A1:D1
    await show(p, 'xm01')
    await p.evaluate(ACT, 'A1:D1'); await p.locator('.xlu-app [data-u-command="sheet.command.set-range-bold"] >> visible=true').first.click(); await p.wait_for_timeout(300)
    ok((await p.evaluate(CHECK))['ok'], 'Univer\'s ribbon: Bold on A1:D1 is read as bold')
    # every task: unsolved at the start, solved by its reference solution done in Univer
    ids = await p.evaluate("BANK.filter(q => q.type === 'task').map(q => q.id)")
    bad = []
    for qid in ids:
        await show(p, qid)
        if (await p.evaluate(CHECK))['ok']: bad.append(qid + ' (solved at the start)'); continue
        await p.evaluate(SOLVE)
        res = await p.evaluate(CHECK)
        if not res['ok']: bad.append(f"{qid} {json.dumps(res['fails'])[:160]}")
    ok(not bad, f'all {len(ids)} Excel tasks: unsolved at the start, solved in Univer by their reference solution ({len(bad)} not): ' + ' | '.join(bad[:6]))
    await p.context.close()
    # French: French Univer, a formula typed in French is rewritten for Univer and counted right
    p = await page(b, lang='fr')
    await show(p, 'xf01')
    await type_in(p, 'C8', '=SOMME(C2:C7)')
    c8 = await p.evaluate(CELL, 'C8')
    ok(c8 == {'formula': '=SUM(C2:C7)', 'value': 610}, f'French: =SOMME(C2:C7) becomes =SUM(C2:C7) in Univer {c8}')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(1200); ok(await last_right(p) is True, 'French task validated as right')
    await show(p, 'xf09')
    await type_in(p, 'F2', '=SI(C2>=100;"Oui";"Non")')
    ok(await p.evaluate(CELL, 'F2') == {'formula': '=IF(C2>=100,"Oui","Non")', 'value': 'Oui'}, 'French: ; between arguments and SI are understood')
    ok(await p.locator('.xlu-app button', has_text='Données').count() > 0, 'French: Univer\'s menus are in French')
    await p.context.close()

async def zones(b):
    p = await page(b)
    await show(p, 'xe07')
    ok(await p.locator('.xl').count() == 1 and await p.locator('.xlu').count() == 0, 'find the command: the emulated Excel ribbon, not Univer')
    await p.click('.xl-tab[data-tab="view"]'); await p.click('.xl-cmd[data-cmd="freeze"]'); await p.click('.xl-mi[data-cmd="freeze:freezeTop"]')
    ok('Freeze Top Row' in await p.inner_text('.zone-pick'), 'find the command: the choice is shown')
    await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is True, 'zone validated as right')
    await show(p, 'xe10')
    ok(await p.is_disabled('.tq-foot .btn.primary'), 'MCQ: Validate waits for an answer')
    await p.click('.opt[data-o="1"]'); await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300); ok(await last_right(p) is False, 'MCQ: a wrong option counts as wrong')
    await p.context.close()

# answer the question on screen right: an option, a command of the emulated ribbon, or the task's solution in Univer
RIGHT = """async () => {
  const tq = document.querySelector('.tq'), q = BANK.find(x => x.id === tq.dataset.q);
  if (q.type === 'mcq') { document.querySelector(`.opt[data-o="${q.ok}"]`).click(); return 'mcq'; }
  if (q.type === 'zone') {
    for (let k = 0; k < 50 && !document.querySelector('.xl-tab'); k++) await new Promise(r => setTimeout(r, 30));
    const id = [].concat(q.cmd)[0], [base] = id.split(':');
    for (const t of document.querySelectorAll('.xl-tab')) { t.click(); await new Promise(r => setTimeout(r, 20)); const b = document.querySelector(`.xl-cmd[data-cmd="${base}"],.xl-check[data-cmd="${base}"]`); if (b) { if (id.includes(':')) { b.click(); await new Promise(r => setTimeout(r, 20)); document.querySelector(`.xl-mi[data-cmd="${id}"]`).click(); } else b.click(); break; } }
    return 'zone';
  }
  return 'task';
}"""

async def runs(b):
    p = await page(b)
    await p.goto(BASE + 'excel.html#mcq'); await p.wait_for_timeout(500)
    await p.click('.tosa .btn.primary')
    seen = []
    for i in range(35):
        await p.wait_for_selector('.tq'); await p.wait_for_timeout(100)
        kind = await p.evaluate(RIGHT)
        if kind == 'task': await p.wait_for_selector('.xlu-app [data-u-command]', timeout=30000); await p.evaluate(SOLVE)
        seen.append(await p.get_attribute('.tq', 'data-q')); await p.wait_for_timeout(60)
        await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(200)   # Validate: the MCQ shows its feedback
        await p.wait_for_selector('.tq-fb', timeout=10000)
        if i < 2: ok(await p.locator('.tq-foot .btn.primary').count() == 1, f'MCQ: the answer shows after question {i + 1}')
        if i < 34: await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(100)   # Next question
    await p.click('.tq-head .quit'); await p.wait_for_selector('.result', timeout=20000); txt = await p.inner_text('.result')
    score = int(await p.inner_text('.result h1 .num'))
    ok(len(set(seen)) == 35 and score >= 876 and 'Expert' in txt, f'a full MCQ answered right reaches Expert ({score})')
    rec = await p.evaluate("JSON.parse(localStorage.getItem('bs-excel-v1'))")
    ok(rec['mcqBest'] == score and rec['last']['mcq']['right'] == 35 and rec['last']['mcq']['asked'] == 35 and not rec['runs']['mcq'], 'Finish: the score is saved as the best MCQ, and the run is closed')
    await p.click('.result ~ .row .btn:not(.primary)'); await p.wait_for_timeout(200)
    ok(await p.locator('.review > li').count() == 35 and await p.locator('.review .pill.ok').count() == 35, 'the corrections list the 35 questions, all right')
    await p.goto(BASE + 'excel.html#home'); await p.wait_for_timeout(400)
    ok(f'{score} / 1000' in await p.inner_text('.progress'), 'the Overview shows the best MCQ')
    await p.goto(BASE + 'excel.html#exam'); await p.wait_for_timeout(400); await p.click('.tosa .btn.primary')
    for i in range(35):
        await p.wait_for_selector('.tq'); await p.click('.tq-foot .btn:not(.primary)')
    await p.wait_for_selector('.result'); s2 = int(await p.inner_text('.result h1 .num'))
    ok(s2 <= 350 and 'Beginner' in await p.inner_text('.result'), f'skipping everything stays Beginner ({s2})')
    await p.context.close()
    p = await page(b)
    await p.goto(BASE + 'excel.html#exam'); await p.wait_for_timeout(400); await p.click('.tosa .btn.primary')
    for i in range(2):
        await p.wait_for_selector('.tq'); await p.click('.tq-foot .btn:not(.primary)')
    await p.wait_for_selector('.tq'); q3 = await p.get_attribute('.tq', 'data-q')
    await p.evaluate("(() => { const s = JSON.parse(localStorage.getItem('bs-excel-v1')); s.runs.exam.t0 -= 600000; localStorage.setItem('bs-excel-v1', JSON.stringify(s)); })()")
    await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(1200)
    clock = await p.inner_text('.qclock')
    ok(await p.get_attribute('.tq', 'data-q') == q3 and (await p.inner_text('.qn')).startswith('Question 3') and clock.startswith('49:'), f'Exam: a reload resumes question 3 and the clock ({clock})')
    await p.evaluate("(() => { const s = JSON.parse(localStorage.getItem('bs-excel-v1')); s.runs.exam.t0 -= 3600000; localStorage.setItem('bs-excel-v1', JSON.stringify(s)); })()")
    await p.reload(); await p.wait_for_selector('.result', timeout=5000)
    ok('Exam finished' in await p.inner_text('.result'), 'Exam: at the end of the hour the result shows')
    await p.context.close()
    # Exam: End the test is asked in the page (a browser can block confirm()); Cancel keeps the question
    p = await page(b); dialogs = []; p.on('dialog', lambda d: dialogs.append(d.message))
    await p.goto(BASE + 'excel.html#exam'); await p.wait_for_timeout(400); await p.click('.tosa .btn.primary')
    await p.wait_for_selector('.tq'); q1 = await p.get_attribute('.tq', 'data-q')
    ok((await p.inner_text('.qn')).startswith('Question 1 / 35'), 'Exam: still counts "Question 1 / 35"')
    await p.click('.tq-head .quit'); await p.wait_for_timeout(100)
    ok('End the exam now?' in await p.inner_text('.tq-head .confirm') and not dialogs, 'End the test: asked in the page, no browser dialog')
    await p.click('.tq-head .confirm .btn.ghost'); await p.wait_for_timeout(100)
    ok(await p.locator('.tq-head .confirm').count() == 0 and await p.get_attribute('.tq', 'data-q') == q1, 'End the test, Cancel: the question stays')
    await p.click('.tq-head .quit'); await p.click('.tq-head .confirm .btn:not(.ghost)')
    await p.wait_for_selector('.result', timeout=5000)
    ok(await p.locator('.result').count() == 1 and not dialogs, 'End the test, then End the test: the result shows')
    await p.context.close()
    # MCQ: open practice. Finish is always there, with nothing answered it goes back to the start page; a wrong answer shows the
    # right option and why; the header counts answered and right; Finish then shows the score so far, over the answered questions only
    p = await page(b)
    await p.goto(BASE + 'excel.html#mcq'); await p.wait_for_timeout(400); await p.click('.tosa .btn.primary')
    await p.wait_for_selector('.tq')
    ok('Question' not in await p.inner_text('.qn') and 'Answered: 0' in await p.inner_text('.qn'), 'MCQ: no "question n / 35", it counts the answered')
    await p.click('.tq-head .quit'); await p.wait_for_selector('.tosa .rh-hero')
    ok(await p.locator('.tq').count() == 0 and await p.evaluate("!JSON.parse(localStorage.getItem('bs-excel-v1')).runs.mcq"), 'MCQ: Finish with nothing answered goes back to the start page')
    await show(p, 'xe10')
    await p.click('.opt[data-o="1"]'); await p.click('.tq-foot .btn.primary'); await p.wait_for_timeout(300)
    ok(await p.locator('.opt.good').count() == 1 and await p.locator('.opt.bad').count() == 1 and await p.locator('.tq-fb .rv-why').count() == 1, 'MCQ: a wrong answer shows the right option, the wrong pick and why')
    ok('Answered: 1' in await p.inner_text('.qn') and 'Right: 0' in await p.inner_text('.qn') and await p.locator('.tq-head .quit').count() == 1, 'MCQ: the header counts 1 answered, 0 right; Finish stays')
    await p.goto(BASE + 'excel.html#home'); await p.goto(BASE + 'excel.html#mcq'); await p.wait_for_selector('.tq')
    ok('Answered: 1' in await p.inner_text('.qn'), 'MCQ: leaving through a tab keeps the run, the next question comes')
    await p.click('.tq-head .quit'); await p.wait_for_selector('.result', timeout=5000)
    ok('0 right answers out of 1' in await p.inner_text('.result ~ .sheet'), 'MCQ: Finish shows the score so far, out of the answered questions')
    await p.context.close()

async def phones(b):
    for w in (390, 360):
        for mood in ('day', 'night'):
            p = await page(b, w, 800, mood=mood)
            await show(p, 'xf06')
            r = await p.evaluate("""[document.documentElement.scrollWidth - innerWidth, (e => e.getBoundingClientRect().right <= innerWidth + 1)(document.querySelector('.xlu')), !!document.querySelector('.tq-foot .btn.primary').offsetParent]""")
            ok(r[0] <= 0 and r[1] and r[2], f'{w} px {mood}: Univer fits the screen, the page never scrolls sideways {r}')
            await type_in(p, 'C8', '=MAX(C2:C7)')
            ok((await p.evaluate(CELL, 'C8'))['value'] == 140, f'{w} px: a formula can be typed in Univer')
            await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (univer_tasks, zones, runs, phones):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not [e for e in ERRS if 'ResizeObserver' not in e], f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
