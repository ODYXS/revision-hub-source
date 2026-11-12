"""Political Science (polsci.html): the hub card opens it; Overview, Learn (two sessions, quotes, tables), Explain (a 5-question run graded by the dev
server's fake, results, weak filter, self-grading fallback, daily cap), MCQ (a full run of 30, the score, the mistakes filter); results reach the dashboard's history; Night and Day; no tab scrolls sideways at
1280, 390 and 360 px."""
import os, sys, asyncio
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
ERRS = []
async def page(b, w=1280, h=900):
    c = await b.new_context(viewport={'width': w, 'height': h})
    p = await c.new_page(); p.on('pageerror', lambda e: ERRS.append(str(e)))
    return p
HIST = "JSON.parse(localStorage.getItem('rh-history-v1') || '{\"att\":[]}').att.filter(a => a.c === 'pol')"
MIDT = "document.querySelector('.chapbtn[aria-pressed=true]').textContent"   # Learn: the title on the middle card
OVER = 'document.documentElement.scrollWidth - innerWidth'

async def views(b):
    p = await page(b)
    await p.goto(BASE + 'polsci.html'); await p.wait_for_timeout(800)
    tabs = await p.evaluate("[...document.querySelectorAll('.tab')].map(t => t.textContent)")
    ok(tabs == ['Overview', 'Learn', 'Explain', 'MCQ'], f'four tabs, no Cases {tabs}')
    ok('Political Science' in await p.inner_text('#hero') and '— best MCQ' in await p.inner_text('.progress') and '— best Explain' in await p.inner_text('.progress'), 'Overview: the hero, best MCQ and best Explain')
    # Learn: session 1, then 2, then back
    await p.click('#hero .btn.primary'); await p.wait_for_timeout(300)
    h1 = await p.inner_text('#app h2'); t1 = await p.evaluate(MIDT)
    ok(await p.evaluate('location.hash') == '#learn' and h1 == t1 and await p.locator('.chapbtn').count() == 7, f'Learn: Start learning opens session 1, in the middle {h1}')
    ok(await p.locator('blockquote.lquote').count() > 0 and all([len(x) > 20 for x in await p.locator('blockquote.lquote p').all_inner_texts()]) and all([len(x) > 3 for x in await p.locator('blockquote.lquote cite').all_inner_texts()]), 'Learn: the quotes show their text and author')
    ok(await p.locator('.ltable').count() > 0 and await p.locator('.ltable td').count() > 0, 'Learn: the tables render')
    await p.click('.chapnext'); await p.wait_for_timeout(650)
    h2 = await p.inner_text('#app h2')
    ok(h2 != h1 and h2 == await p.evaluate(MIDT) and await p.locator('.lsec').count() > 0, f'Learn: the next arrow opens session 2 {h2}')
    await p.click('.chapprev'); await p.wait_for_timeout(650)
    ok(await p.inner_text('#app h2') == h1 and await p.evaluate(MIDT) == h1, 'Learn: the previous arrow goes back to session 1')
    # the MCQ: a run of 30, every answer right but one
    await p.click('.tab[data-view=mcq]'); await p.wait_for_timeout(200)
    small = await p.locator('.mcq-ch small').all_inner_texts()
    lens = await p.locator('.mcq-len button b').all_inner_texts()
    ok(small == ['30 questions', '30 questions'] and lens == ['10', '20', '30'], f'MCQ start: two sessions with 30 questions each, lengths {lens}')
    await p.click('.mcq-len button >> nth=2'); await p.wait_for_timeout(80)
    ok('Start: 30 questions' in await p.inner_text('.mcq-go'), 'MCQ start: the length 30')
    await p.click('.mcq-go'); await p.wait_for_timeout(200)
    ok(await p.locator('.mq').count() == 30, 'MCQ: thirty questions on one page')
    for k in range(30): await p.click(f'.mq >> nth={k} >> .opt[data-o="{0 if k else 1}"]')
    ok('30 / 30 answered' in await p.inner_text('.mq-foot'), 'MCQ: the counter follows the answers')
    await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(300)
    ok('29 / 30' in await p.inner_text('#hero') and '97%' in await p.inner_text('.ring') and await p.locator('.dom').count() == 2 and await p.locator('.why').count() == 30, 'MCQ: the score ring and a bar per session')
    await p.click('text=Show only my mistakes'); await p.wait_for_timeout(150)
    ok(await p.locator('.mq').count() == 1 and await p.locator('.mq.no').count() == 1, 'MCQ: Show only my mistakes keeps the wrong one')
    h = await p.evaluate(HIST)
    ok(len(h) == 1 and h[0]['m'] == 'mcq' and h[0]['s'] == 29 and h[0]['x'] == 30, f'MCQ: the result is in the dashboard history {h}')
    await p.click('text=New MCQ >> nth=0'); await p.wait_for_timeout(200)
    ok(await p.locator('.mcq-go').count() == 1 and '97%' in await p.inner_text('.facts'), 'MCQ: New MCQ returns to the start page')
    await p.context.close()

# the dev server's fake grade, as the contract says: an idea scores 1 when the answer has a word of 6+ letters from it
SIM = r"""([id, a]) => { const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), A = plain(a);
  return EXPLAIN.find(q => q.id === id).ideas.map(x => plain(x).split(/[^a-z]+/).filter(w => w.length >= 6).some(w => A.includes(w)) ? 1 : 0); }"""
IDEAS = "([id, n]) => EXPLAIN.find(q => q.id === id).ideas.slice(0, n).join(' ')"   # an answer that copies the first n ideas
QIDS = "[...document.querySelectorAll('.mq')].map(a => a.dataset.q)"

async def start(p, n=5):
    await p.goto(BASE + 'polsci.html#explain'); await p.wait_for_timeout(400)
    await p.click(f'.mcq-len button >> nth={[3, 5, 10].index(n)}'); await p.click('.mcq-go'); await p.wait_for_timeout(200)
    return await p.evaluate(QIDS)

async def write(p, ids, ns):   # ns: how many ideas to copy per question (0: leave empty); returns the answers
    out = []
    for id, n in zip(ids, ns):
        a = 'Not sure about this one.' if n < 0 else await p.evaluate(IDEAS, [id, n]) if n else ''   # -1: an answer with no key idea
        if a: await p.fill(f'.mq[data-q="{id}"] textarea', a)
        out.append(a)
    return out

async def explain(b):
    p = await page(b)
    await p.goto(BASE + 'polsci.html#explain'); await p.wait_for_timeout(500)
    small = await p.locator('.mcq-ch small').all_inner_texts()
    ok(small == ['12 questions', '12 questions'] and await p.locator('.mcq-len button b').all_inner_texts() == ['3', '5', '10'], f'Explain start: two sessions with 12 questions, lengths 3 / 5 / 10 {small}')
    ids = await start(p, 5)
    ok(len(ids) == 5 and await p.locator('textarea.ex-ans').count() == 5 and '0 / 5 answered' in await p.inner_text('.mq-foot'), f'Explain: five questions, five answer boxes {ids}')
    # two answers copy every idea (10 / 10), one copies the first idea only, two have no key idea (0)
    answers = await write(p, ids, [99, 99, 1, -1, -1])
    ok('5 / 5 answered' in await p.inner_text('.mq-foot'), 'Explain: the counter follows the answers')
    want = [await p.evaluate(SIM, [i, a]) for i, a in zip(ids, answers)]
    scores = [int(10 * sum(w) / len(w) + 0.5) for w in want]   # Math.round, not Python's banker's rounding
    weak = [i for i, s in zip(ids, scores) if s < 7]
    ok(scores[:2] == [10, 10] and weak, f'Explain: expected scores {scores}, weak {weak}')
    await p.click('.mq-foot .btn.primary'); await p.wait_for_selector('#hero .ring', timeout=10000)
    total = sum(scores); pct = int(total / 50 * 100 + 0.5)
    ok(await p.inner_text('.ring') == f'{pct}%' and f'{total} / 50' in await p.inner_text('#hero'), f'Explain results: the ring shows {pct}% ({total} / 50)')
    ok(await p.evaluate(QIDS) == ids, 'Explain results: the questions keep their order')
    pills = await p.locator('.mq .pill').all_inner_texts()
    ok(pills == [f'{s} / 10' for s in scores], f'Explain results: each score is round(10 x covered / ideas) {pills}')
    marks = await p.evaluate("[...document.querySelectorAll('.mq')].map(a => [...a.querySelectorAll('.ex-ideas li')].map(l => l.className === 'y' ? 1 : l.className === 'h' ? 0.5 : 0))")
    ok(marks == want, f'Explain results: the idea marks follow the answers {marks}')
    ok(await p.locator('.mq .why[data-noi18n]').count() == 5 and all(len(t) > 10 for t in await p.locator('.mq .why').all_inner_texts()), 'Explain results: a comment on every answer, kept out of the translator')
    models = await p.evaluate("[...document.querySelectorAll('.mq')].map(a => [a.querySelector('.ex-model p').textContent === EXPLAIN.find(q => q.id === a.dataset.q).model, a.querySelector('.ex-model summary').textContent])")
    ok(all(m[0] and m[1] == 'Model answer' for m in models), 'Explain results: the model answer of every question')
    ok(await p.locator('text=Self-graded').count() == 0, 'Explain results: AI-graded, not marked Self-graded')
    await p.click('text=Show only my weak answers'); await p.wait_for_timeout(150)
    left = await p.evaluate(QIDS)
    ok(left == weak and await p.locator('text=Show every question').count() == 1, f'Explain results: Show only my weak answers keeps the weak ones {left}')
    st = await p.evaluate("JSON.parse(localStorage.getItem('pol-lab-v1'))")
    ok(st['exBest'] == pct and st['exLast'] == pct and st['exDone'] == 1 and st['exDay']['n'] == 1, f'Explain: best, last, done and the daily count are saved {pct} {st["exBest"]} {st["exDone"]} {st["exDay"]}')
    await p.reload(); await p.wait_for_timeout(500)
    st = await p.evaluate("JSON.parse(localStorage.getItem('pol-lab-v1'))")
    ok(st['exBest'] == pct and st['exDone'] == 1 and await p.inner_text('.ring') == f'{pct}%', 'Explain: the result is kept after a reload')
    h = await p.evaluate(HIST)
    ok(len(h) == 1 and h[0]['m'] == 'explain' and h[0]['s'] == total and h[0]['x'] == 50, f'Explain: the result is in the dashboard history {h}')
    await p.click('.tab[data-view=home]'); await p.wait_for_timeout(200)
    ok(f'{pct}% best Explain' in await p.inner_text('.progress'), 'Overview: best Explain follows')
    await p.context.close()

    # the AI is away: self-grading
    p = await page(b)
    ids = await start(p, 3)
    await p.fill(f'.mq[data-q="{ids[0]}"] textarea', 'GRADEBUSY please')
    await p.click('.mq-foot .btn.primary'); await p.click('.confirm .btn.small >> nth=0')
    await p.wait_for_selector('input[type=checkbox]', timeout=20000)
    ok('not available' in await p.inner_text('.ex-note >> nth=0'), 'Explain: a busy grader leads to self-grading')
    n0 = await p.evaluate("EXPLAIN.find(q => q.id === '%s').ideas.length" % ids[0])
    every = await p.evaluate("[%s].reduce((s, id) => s + EXPLAIN.find(q => q.id === id).ideas.length, 0)" % ','.join(f"'{i}'" for i in ids))
    ok(await p.locator('input[type=checkbox]').count() == every, 'Explain self-grading: a tick box per key idea')
    for j in (0, 1): await p.check(f'.mq[data-q="{ids[0]}"] input >> nth={j}')
    await p.click('text=See my grade'); await p.wait_for_selector('#hero .ring', timeout=5000)
    sc = int(10 * 2 / n0 + 0.5)
    ok(await p.locator('.mq .pill').first.inner_text() == f'{sc} / 10' and await p.inner_text('.ring') == f'{int(sc / 30 * 100 + 0.5)}%' and await p.locator('text=Self-graded').count() == 1, f'Explain self-grading: two ideas ticked of {n0} gives {sc} / 10, marked Self-graded')
    ok(await p.evaluate("JSON.parse(localStorage.getItem('pol-lab-v1')).exDay.n") == 0, 'Explain self-grading: a failed AI call does not use the daily count')
    await p.context.close()

    # the daily cap: 15 AI-graded tests, then straight to self-grading with no request
    p = await page(b); calls = []
    p.on('request', lambda r: calls.append(r.url) if '/api/grade' in r.url else None)
    await p.goto(BASE + 'polsci.html'); await p.wait_for_timeout(300)
    await p.evaluate("(() => { const s = JSON.parse(localStorage.getItem('pol-lab-v1') || '{}'); s.exDay = { d: new Date().toLocaleDateString('en-CA'), n: 15 }; localStorage.setItem('pol-lab-v1', JSON.stringify(s)); })()")
    await p.reload(); await p.wait_for_timeout(300)
    ids = await start(p, 3); await write(p, ids, [1, 1, 1])
    await p.click('.mq-foot .btn.primary'); await p.wait_for_selector('input[type=checkbox]', timeout=5000)
    ok('daily AI limit' in await p.inner_text('.ex-note >> nth=0') and not calls, f'Explain: at 15 tests a day it goes straight to self-grading, no request {calls}')
    await p.context.close()

async def moods(b):
    p = await page(b)
    await p.goto(BASE + 'polsci.html'); await p.wait_for_timeout(600)
    seen = []
    for m in ('night', 'day'):
        await p.evaluate(f"localStorage.setItem('rh-theme-v1', '{m}')"); await p.reload(); await p.wait_for_timeout(500)
        seen.append(await p.evaluate("document.documentElement.dataset.mood"))
        ok(await p.evaluate("getComputedStyle(document.body).backgroundColor") != 'rgba(0, 0, 0, 0)' and await p.locator('#hero').count() == 1, f'{m}: the page renders')
    ok(seen == ['night', 'day'], f'Night and Day set data-mood {seen}')
    await p.context.close()

async def hub_card(b):
    p = await page(b)
    await p.goto(BASE + 'polsci.html'); await p.wait_for_timeout(500)
    ok(await p.get_attribute('.rh-back', 'href') == './', 'polsci: All courses goes back to the hub')
    await p.goto(BASE); await p.wait_for_timeout(1200)
    r = await p.evaluate("[document.getElementById('enterBtn').getAttribute('href'), document.getElementById('enterBtn').hidden]")
    ok(r == ['polsci.html', False], f'hub: back from Political Science, its card is open and Enter course leads to polsci.html {r}')
    await p.context.close()

async def widths(b):
    for w in (1280, 390, 360):
        p = await page(b, w, 800)
        bad = []
        for v in ('home', 'learn', 'explain', 'mcq'):
            await p.goto(BASE + 'polsci.html#' + v); await p.wait_for_timeout(300)
            o = await p.evaluate(OVER)
            if o > 0: bad.append((v, o))
            if v == 'explain':
                ids = await start(p, 3)
                o = await p.evaluate(OVER)
                if o > 0: bad.append(('explain run', o))
                await write(p, ids, [99, 99, 99]); await p.click('.mq-foot .btn.primary'); await p.wait_for_selector('#hero .ring', timeout=10000)
                o = await p.evaluate(OVER)
                if o > 0: bad.append(('explain results', o))
            if v == 'mcq':
                await p.click('.mcq-go'); await p.wait_for_timeout(200)
                o = await p.evaluate(OVER)
                if o > 0: bad.append(('mcq run', o))
        ok(not bad, f'polsci {w} px: no tab scrolls sideways {bad}')
        await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (views, explain, moods, hub_card, widths):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
