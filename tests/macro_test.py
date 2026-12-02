"""Macroeconomics (macro.html): the hub card opens it; Overview, Learn (six chapters), Flashcards, MCQ (a full run, the
score, the reasons), Cases (each of the fifteen answered right, then wrong, with the working shown); results reach the dashboard's
history; phones at 390 and 360 px never scroll sideways."""
import os, sys, asyncio, json
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
ERRS = []
async def page(b, w=1280, h=900):
    c = await b.new_context(viewport={'width': w, 'height': h})
    p = await c.new_page(); p.on('pageerror', lambda e: ERRS.append(str(e)))
    return p
HIST = "JSON.parse(localStorage.getItem('rh-history-v1') || '{\"att\":[]}').att.filter(a => a.c === 'macro')"
VIS = "[...document.querySelectorAll('.chapbtn:not([inert])')].map(b => b.dataset.ch).join(' ')"   # Learn: the chapters in view
# how far the open chapter's card stands from the middle of the strip, in pixels
MID = "(() => { const v = document.querySelector('.chapview').getBoundingClientRect(), m = document.querySelector('.chapbtn[aria-pressed=true]').getBoundingClientRect(); return Math.round(m.left + m.width / 2 - v.left - v.width / 2) })()"
async def drag(p, dx):   # a drag on the strip by dx pixels, held still before letting go
    box = await p.locator('.chapbtn[aria-pressed=true]').bounding_box(); x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + 4, steps=12); await p.wait_for_timeout(150)
    await p.mouse.up(); await p.wait_for_timeout(700)
    return box['width'] + 10   # a card and the gap

async def views(b):
    p = await page(b)
    await p.goto(BASE + 'macro.html'); await p.wait_for_timeout(800)
    tabs = await p.evaluate("[...document.querySelectorAll('.tab')].map(t => t.textContent)")
    ok(tabs == ['Overview', 'Learn', 'Formulas', 'Flashcards', 'MCQ', 'Cases'], f'six tabs {tabs}')
    ok('Macroeconomics' in await p.inner_text('#hero') and await p.locator('.progress').count() == 1 and await p.locator('.kcard').count() == 0, 'Overview: the hero and the progress line, as on the other courses')
    await p.click('#hero .btn.primary'); await p.wait_for_timeout(300)
    ok(await p.evaluate('location.hash') == '#learn' and await p.inner_text('#app h2') == 'Representing economic activity', 'Start learning opens Learn; chapters are named by their title')
    ok('Chapter' not in await p.inner_text('.chapnav'), 'Learn: no chapter numbers')
    ok(await p.evaluate(VIS) == 'c8 c2 c3' and abs(await p.evaluate(MID)) <= 1, f'Learn: the open chapter in the middle of three, the last one before it {await p.evaluate(VIS)}')
    counts = [await p.locator('.lsec').count()]
    for k in range(6):
        await p.click('.chapnext'); await p.wait_for_timeout(650); counts.append(await p.locator('.lsec').count())
    ok(counts == [11, 14, 12, 18, 22, 28, 42] and await p.locator('.formula').count() > 0, f'Learn: the sections of each chapter, with formulas {counts}')
    ok(await p.locator('.formula .frac').count() > 3 and await p.evaluate("[...document.querySelectorAll('.formula b')].every(b => !/ [\/÷] /.test(b.textContent))"), 'Learn: the formula sheets show their divisions as stacked fractions')
    ok(await p.inner_text('#app h2') == 'Climate change, biodiversity and sustainability' and await p.evaluate(VIS) == 'c7 c8 c2' and abs(await p.evaluate(MID)) <= 1, f'Learn: the next arrow opens the next chapter, in the middle {await p.evaluate(MID)}')
    await p.click('.chapnext'); await p.wait_for_timeout(650); a = await p.inner_text('#app h2')
    await p.click('.chapprev'); await p.wait_for_timeout(650); z = await p.inner_text('#app h2')
    ok(a == 'Representing economic activity' and z == 'Climate change, biodiversity and sustainability', f'Learn: round without end, after the last chapter the first, and back {a}, {z}')
    await p.click('.chapbtn:not([inert]) >> nth=0'); await p.wait_for_timeout(650)
    ok(await p.inner_text('#app h2') == 'Economic policies' and abs(await p.evaluate(MID)) <= 1, 'Learn: a tap on a side card opens it, in the middle')
    w = await drag(p, -260)
    w = await drag(p, -w)
    ok(await p.inner_text('#app h2') == 'Representing economic activity' and abs(await p.evaluate(MID)) <= 1, f'Learn: a drag of one card opens the next chapter, in the middle {await p.inner_text("#app h2")}')
    await drag(p, 40)
    ok(await p.inner_text('#app h2') == 'Representing economic activity' and abs(await p.evaluate(MID)) <= 1, 'Learn: a short drag goes back and opens nothing')
    # formulas: a card per equation, grouped by chapter, one chapter at a time
    await p.click('.tab[data-view=formulas]'); await p.wait_for_timeout(300)
    per = await p.evaluate("[...document.querySelectorAll('.fgroup')].map(g => [g.dataset.ch, g.querySelectorAll('.fcell').length])")
    ok([c for c, _ in per] == ['c2', 'c3', 'c4', 'c5', 'c6', 'c7'] and all(n > 0 for _, n in per), f'Formulas: every chapter has its cards {per}')
    ok(await p.evaluate("[...document.querySelectorAll('.fcell')].every(c => c.querySelector('.feq').textContent.trim() && c.querySelector('.why').textContent.trim())"), 'Formulas: every card has an equation and its explanation')
    ok(await p.locator('.feq .frac').count() > 10 and await p.evaluate("[...document.querySelectorAll('.feq')].every(e => !/ [\/÷] /.test(e.textContent))"), 'Formulas: every division is a stacked fraction')
    ok(await p.evaluate("(() => { const f = [...document.querySelectorAll('.fcell')].find(c => c.querySelector('h4').textContent === 'The multiplier').querySelector('.frac'); return f.querySelector('.num').textContent + '|' + f.querySelector('.den').textContent; })()") == '1|1 − c', 'Formulas: k = 1 / (1 − c) has 1 above 1 − c')
    await p.click('.chip >> nth=5'); await p.wait_for_timeout(200)
    ok(await p.evaluate("[...document.querySelectorAll('.fgroup')].map(g => g.dataset.ch).join()") == 'c6' and await p.locator('.fcell').count() == dict(per)['c6'], 'Formulas: a chapter pill shows only that chapter')
    await p.reload(); await p.wait_for_timeout(400)
    ok(await p.locator('.fgroup').count() == 1, 'Formulas: the chapter chosen is remembered')
    await p.click('.chip >> nth=0'); await p.wait_for_timeout(200)
    ok(await p.locator('.fgroup').count() == 6, 'Formulas: All chapters shows them all again')
    # flashcards
    await p.click('.tab[data-view=flash]'); await p.wait_for_timeout(200)
    front = await p.inner_text('.fcard .front'); await p.click('.fcard'); await p.wait_for_timeout(80)
    ok(await p.locator('.fcard .back').count() == 1, 'Flashcards: a tap turns the card')
    await p.click('.row .btn.primary'); await p.wait_for_timeout(80)
    ok('Known: 1 / 215' in await p.inner_text('#app'), 'Flashcards: Got it counts the card as known')
    await p.click('.chip >> nth=3'); await p.wait_for_timeout(100)
    ok('/ 16' in await p.inner_text('#app'), 'Flashcards: the chapter 4 deck')
    await p.click('.chip >> nth=4'); await p.wait_for_timeout(100)
    ok('/ 31' in await p.inner_text('#app') and 'Inflation and money' in await p.inner_text('.fcard'), 'Flashcards: the chapter 5 deck, Inflation and money')
    await p.click('.chip >> nth=5'); await p.wait_for_timeout(100)
    ok('/ 35' in await p.inner_text('#app') and 'Labor market' in await p.inner_text('.fcard'), 'Flashcards: the chapter 6 deck, Labor market')
    await p.click('.chip >> nth=6'); await p.wait_for_timeout(100)
    ok('/ 47' in await p.inner_text('#app') and 'Economic policies' in await p.inner_text('.fcard'), 'Flashcards: the chapter 7 deck, Economic policies')
    await p.click('.chip >> nth=7'); await p.wait_for_timeout(100)
    ok('/ 47' in await p.inner_text('#app') and 'Climate change' in await p.inner_text('.fcard'), 'Flashcards: the chapter 8 deck, Climate change, biodiversity and sustainability')
    # the MCQ: a run of 20, every answer right
    await p.click('.tab[data-view=mcq]'); await p.wait_for_timeout(200)
    ok(await p.locator('.mcq-ch').count() == 7 and await p.locator('.mcq-len [aria-checked="true"]').inner_text() != '' and 'Start: 20 questions' in await p.inner_text('.mcq-go'), 'MCQ start: the chapters to tick, the length, the start button')
    await p.click('.mcq-ch >> nth=0'); await p.wait_for_timeout(80)
    ok(await p.get_attribute('.mcq-ch >> nth=0', 'aria-pressed') == 'false', 'MCQ start: a chapter can be left out')
    await p.click('.mcq-ch >> nth=0'); await p.click('.mcq-go'); await p.wait_for_timeout(200)
    ok(await p.locator('.mq').count() == 20 and await p.locator('.mq-n').count() == 20, 'MCQ: twenty numbered questions on one page')
    await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(100)
    ok(await p.locator('.confirm').count() == 1, 'MCQ: submitting with no answers asks first')
    await p.evaluate("document.querySelector('.confirm .ghost').click()")
    for k in range(20): await p.click(f'.mq >> nth={k} >> .opt[data-o="0"]')
    ok('20 / 20 answered' in await p.inner_text('.mq-foot'), 'MCQ: the counter follows the answers')
    chs = len(set(await p.locator('.mq-ch').all_inner_texts()))   # the chapters these 20 questions come from
    await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(300)
    ok('20 / 20' in await p.inner_text('#hero') and '100%' in await p.inner_text('.ring') and await p.locator('.dom').count() == chs and await p.locator('.why').count() == 20, 'MCQ: the score ring, a bar per chapter, the reason for each answer')
    h = await p.evaluate(HIST)
    ok(len(h) == 1 and h[0]['m'] == 'mcq' and h[0]['s'] == 20 and h[0]['x'] == 20, f'MCQ: the result is in the dashboard history {h}')
    await p.click('text=New MCQ >> nth=0'); await p.wait_for_timeout(200)
    f = await p.evaluate("[...document.querySelectorAll('.fact b')].map(b => b.textContent)")
    ok(f == ['100%', '100%', '1'], f'MCQ start: best score, last score, MCQs finished {f}')
    await p.context.close()

SOLVE = """() => {   // the right answers of the open case, typed the way a student would
  const run = JSON.parse(localStorage.getItem('macro-lab-v1')).open;
  return run.inst.qs.map(q => q.kind === 'num' ? String(Math.round(q.ans * 10 ** q.dp) / 10 ** q.dp) : null);
}"""
async def cases(b):
    p = await page(b)
    await p.goto(BASE + 'macro.html#cases'); await p.wait_for_timeout(600)
    ids = await p.evaluate("[...document.querySelectorAll('.ccard')].map(c => c.dataset.case)")
    ok('Chapter' not in await p.inner_text('.cgrid'), 'Cases: chapters named by their title, no numbers')
    ok(ids == ['gdp3', 'flow', 'keynes', 'mult', 'growth', 'gnp', 'cpi', 'qtm', 'causes', 'lfs', 'unemp', 'budget', 'fiscal', 'wedge', 'money'], f'Cases: fifteen cases {ids}')
    for cid in ids:
        await p.goto(BASE + 'macro.html#cases'); await p.wait_for_timeout(200)
        if await p.locator('text=All cases').count(): await p.click('text=All cases >> nth=0'); await p.wait_for_timeout(150)   # an open case is kept until you leave it
        await p.click(f'.ccard[data-case={cid}]'); await p.wait_for_timeout(200)
        ans = await p.evaluate(SOLVE); n = len(ans)
        for k, a in enumerate(ans):
            if a is None: await p.click(f'.cq[data-k="{k}"] .opt >> text="{await p.evaluate(f"JSON.parse(localStorage.getItem(\'macro-lab-v1\')).open.inst.qs[{k}].opts[0]")}"')
            else: await p.fill(f'.cq[data-k="{k}"] input', a.replace('.', ',') if k % 2 else a)   # French decimals half of the time
        await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(250)
        right = await p.locator('.cq.ok').count()
        ok(right == n and f'{n} / {n}' in await p.inner_text('#app'), f'Case {cid}: every answer right ({right} / {n})')
        await p.click('button:text-is("New version")'); await p.wait_for_timeout(200)
        await p.fill('.cq input >> nth=0', '123456789'); await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(250)
        ok(await p.locator('.cq.no').count() >= 1 and 'Answer:' in await p.inner_text('.cq >> nth=0'), f'Case {cid}: a wrong answer shows the right one and the working')
    h = await p.evaluate(HIST)
    ok(len([a for a in h if a['m'] == 'case']) == 30, f'Cases: each check is in the dashboard history ({len(h)})')
    # the same case opened again tells a different story or asks other questions
    seen = set()
    for k in range(8):
        await p.click('button:text-is("New version")'); await p.wait_for_timeout(120)
        seen.add(await p.evaluate("(r => r.inst.story.join(' ') + '|' + r.inst.qs.map(q => q.q).join('|'))(JSON.parse(localStorage.getItem('macro-lab-v1')).open)"))
        await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(120)
    ok(len(seen) >= 3, f'Cases: a new version changes the story or the questions ({len(seen)} different in 8)')
    await p.goto(BASE + 'macro.html#home'); await p.wait_for_timeout(300)
    ok('15 / 15 cases done' in await p.inner_text('.progress'), 'Overview: the cases done')
    await p.context.close()

async def hub_card(b):
    p = await page(b)
    await p.goto(BASE + 'macro.html'); await p.wait_for_timeout(500)   # a course page tells the hub which card to open on
    ok(await p.get_attribute('.rh-back', 'href') == './', 'macro: All courses goes back to the hub')
    await p.goto(BASE); await p.wait_for_timeout(1200)
    r = await p.evaluate("[document.getElementById('enterBtn').getAttribute('href'), document.getElementById('enterBtn').hidden]")
    ok(r == ['macro.html', False], f'hub: back from Macroeconomics, its card is open and Enter course leads to macro.html {r}')
    await p.context.close()

async def phones(b):
    for w in (390, 360):
        p = await page(b, w, 800)
        bad = []
        for v in ('home', 'learn', 'formulas', 'flash', 'mcq', 'cases'):
            await p.goto(BASE + 'macro.html#' + v); await p.wait_for_timeout(300)
            if v == 'mcq':
                o = await p.evaluate('document.documentElement.scrollWidth - innerWidth')
                if o > 0: bad.append(('mcq start', o))
                await p.click('.mcq-go'); await p.wait_for_timeout(200)
            if v == 'cases': await p.click('.ccard >> nth=1'); await p.wait_for_timeout(200)
            if v == 'learn': mid, box = await p.evaluate(MID), await p.locator('.chapbtn[aria-pressed=true]').bounding_box()
            o = await p.evaluate('document.documentElement.scrollWidth - innerWidth')
            if o > 0: bad.append((v, o))
        ok(not bad, f'macro {w} px: no tab scrolls sideways {bad}')
        ok(abs(mid) <= 1 and box['x'] >= 16 and box['x'] + box['width'] <= w - 16, f'macro {w} px: Learn shows the open chapter whole, in the middle {mid} {box}')
        await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (views, cases, hub_card, phones):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
