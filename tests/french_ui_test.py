"""French test: with French chosen, the hub and Financial Accounting show no English left (interface and course content),
the exercises still work (answers are graded on their values, French amounts are accepted), and nothing overflows on a phone."""
import os, pathlib, sys, re, json, asyncio
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')   # the dev server (python tests/run_all.py starts it)
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
ERRS = []
FR = "try { localStorage.setItem('ui-lang', 'fr') } catch (e) {}"

# Every text the page shows (or holds for later: closed chapters, hidden panels), outside the visitors' own text.
# A text is "left in English" when it is a key of the dictionary shown as it is, or when it still has English words.
LEFT = """async () => {
  const dict = await (await fetch('i18n/fr.json')).json();
  const exact = new Map(Object.entries(dict).filter(([k]) => !/\\{\\d\\}/.test(k)).map(([k, v]) => [k.replace(/\\s+/g, ' ').trim(), v]));
  const EN = /(^|[^A-Za-zÀ-ÿ'])(the|and|of|is|are|for|with|from|this|that|will|be|paid|(?<!(?:\\b(?:[Ll]es?|[Uu]n|[Dd]es|[Dd]u|[Cc]es?|[Cc]haque|[Qq]uelques|[Cc]ertains|[Aa]utres|[Ee]ntre|[Pp]lusieurs|[Nn]os|[Vv]os|[Ll]eurs|[Dd]eux|[Tt]rois|[Qq]uels?)|,) )pays|owes|owed|to|at|its|not|now|yet|per|month|months|year|years|invoice|customer|supplier|entry|Submit|Start|Next|Back|Show|Open|Close|Cancel|Score|Learn|Flashcards|Overview)(?=$|[^A-Za-zÀ-ÿ'])/;
  const KEEP = /^(IT-4U|EDHEC|LinkedIn|WhatsApp|Instagram|Revision Hub|CCS|SGC|EN|FR|T\\d+|IS|BS|Score( \\d+ \\/ \\d+)?)$/;
  const SKIP = 'script,style,textarea,code,pre,[data-noi18n],.fb-rev p,.fb-rev-top b,.ask-msg:not(.err),.kc-hist';
  const out = new Set(), norm = s => s.replace(/\\s+/g, ' ').trim();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const t = norm(n.nodeValue); if (!/[A-Za-z]/.test(t) || KEEP.test(t)) continue;
    if (n.parentElement.closest(SKIP)) continue;
    if ((exact.has(t) && exact.get(t) !== t) || EN.test(t.replace(/«[^»]*»/g, ''))) out.add(t);   // « … »: words quoted from a document
  }
  for (const el of document.querySelectorAll('[aria-label],[placeholder],[title]')) {
    if (el.closest('script,style,[data-noi18n],.fb-rev,.ask-msg')) continue;
    for (const a of ['aria-label', 'placeholder', 'title']) { const v = el.getAttribute(a); if (v && exact.has(norm(v)) && exact.get(norm(v)) !== norm(v)) out.add(a + ': ' + v); }
  }
  return [...out];
}"""

async def page(b, w=1280, h=900):
    # Pricing is closed to visitors for now: open it as the preview does (?pricing), so its French is checked too
    c = await b.new_context(viewport={'width': w, 'height': h}); await c.add_init_script(FR)
    await c.add_init_script("try { sessionStorage.setItem('rh-preview-v1', 'pricing') } catch (e) {}")
    p = await c.new_page(); p.on('pageerror', lambda e: ERRS.append(str(e))); return p

async def left(p, where, seen):
    for t in await p.evaluate(LEFT): seen.setdefault(t, where)

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        seen = {}
        # ---------- hub ----------
        p = await page(b)
        await p.goto(BASE); await p.wait_for_timeout(1500)
        ok(await p.evaluate("document.documentElement.lang") == 'fr', 'French chosen: the page says lang="fr"')
        ok(await p.evaluate("[uiT('Financial Accounting'), uiT('Enter course'), uiT('Work in progress for now')]") == ['Comptabilité financière', 'Entrer dans le cours', "En préparation pour l'instant"],
           'the hub\'s painted cards get the French names and labels')
        for _ in range(4): await p.click('#next'); await p.wait_for_timeout(700); await left(p, 'hub', seen)
        await p.goto(BASE + '#reviews'); await p.wait_for_timeout(1500); await left(p, 'hub reviews', seen)
        await p.locator('#reviews .fb-btn').first.click(); await p.wait_for_timeout(300); await left(p, 'review dialog', seen)
        await p.keyboard.press('Escape'); await p.goto(BASE + '#pricing'); await p.wait_for_timeout(1500); await left(p, 'pricing', seen)
        await p.goto(BASE + '#about'); await p.wait_for_timeout(1500); await left(p, 'about', seen)
        await p.goto(BASE + '#software'); await p.wait_for_timeout(1500); await left(p, 'word / excel', seen)
        await p.goto(BASE + '#legal'); await p.wait_for_timeout(1500); await left(p, 'legal information', seen)
        await p.goto(BASE + '#account'); await p.wait_for_timeout(1500); await left(p, 'account', seen)
        await p.click('#acctMode [data-mode=register]'); await p.click('#acctForm .acct-go'); await p.wait_for_timeout(300); await left(p, 'account register', seen)
        await p.context.close()
        # ---------- Word and Excel ----------
        p = await page(b)
        for site in ('word.html', 'excel.html'):
            for v in ('', '#cases', '#mcq', '#exam'):
                await p.goto(BASE + site + v); await p.wait_for_timeout(700); await left(p, site + v, seen)
        # the Excel MCQ: a task, a "find the command", a multiple choice, then the result and all the corrections
        p.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        for qid in ('xf10', 'xm09', 'xe07'):
            await p.evaluate("""id => { const s = JSON.parse(localStorage.getItem('bs-excel-v1') || '{}'); s.runs = { mcq: { mode: 'mcq', seed: 1, ids: [], ans: [], est: 450, t0: Date.now(), done: false, picks: [], cur: id } }; localStorage.setItem('bs-excel-v1', JSON.stringify(s)); }""", qid)
            await p.goto(BASE + 'excel.html#mcq'); await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(500); await left(p, 'excel question ' + qid, seen)
        await p.click('.xl-tab[data-tab="view"]'); await p.click('.xl-cmd[data-cmd="freeze"]'); await p.click('.xl-mi[data-cmd="freeze:freezeTop"]')
        await p.wait_for_timeout(100); await left(p, 'excel zone picked', seen)
        for i in range(35):
            if await p.locator('.result').count(): break
            await p.wait_for_selector('.tq'); await p.click('.tq-foot .btn:not(.primary)')
        await p.wait_for_selector('.result'); await p.click('.result ~ .row .btn:not(.primary)'); await p.wait_for_timeout(300); await left(p, 'excel result and corrections', seen)
        # the Word MCQ: a task, a "find the command", a multiple choice, then the result and all the corrections
        for qid in ('wf01', 'wm02', 'wm09'):
            await p.evaluate("""id => { const s = JSON.parse(localStorage.getItem('bs-word-v1') || '{}'); s.runs = { mcq: { mode: 'mcq', seed: 1, ids: [], ans: [], est: 450, t0: Date.now(), done: false, picks: [], cur: id } }; localStorage.setItem('bs-word-v1', JSON.stringify(s)); }""", qid)
            await p.goto(BASE + 'word.html#mcq'); await p.reload(); await p.wait_for_selector('.tq'); await p.wait_for_timeout(500); await left(p, 'word question ' + qid, seen)
        await p.click('.wd-tab[data-tab="view"]'); await p.click('.wd-check[data-cmd="navPane"] input'); await p.wait_for_timeout(100); await left(p, 'word zone picked', seen)
        for i in range(35):
            if await p.locator('.result').count(): break
            await p.wait_for_selector('.tq'); await p.click('.tq-foot .btn:not(.primary)')
        await p.wait_for_selector('.result'); await p.click('.result ~ .row .btn:not(.primary)'); await p.wait_for_timeout(300); await left(p, 'word result and corrections', seen)
        await p.context.close()
        # ---------- Macroeconomics: every tab, the six chapters, every card, an MCQ answered and corrected, each case checked ----------
        p = await page(b)
        M = BASE + 'macro.html'
        await p.goto(M); await p.wait_for_timeout(1200); await left(p, 'macro overview', seen)
        await p.click('.ask-fab'); await p.wait_for_timeout(600); await left(p, 'macro ask', seen); await p.click('.ask-x'); await p.wait_for_timeout(600)
        await p.goto(M + '#learn'); await p.wait_for_timeout(500)
        for k in range(6):   # the next arrow opens each chapter in turn
            if k: await p.click('.chapnext'); await p.wait_for_timeout(650)
            await left(p, f'macro learn chapter {k + 2}', seen)
        await p.goto(M + '#formulas'); await p.wait_for_timeout(500); await left(p, 'macro formulas', seen)
        await p.goto(M + '#flash'); await p.wait_for_timeout(500)
        for k in range(168):   # every card, front and back
            await p.click('.fcard'); await p.wait_for_timeout(15); await left(p, 'macro flashcards', seen); await p.click('.row.center .btn.primary'); await p.wait_for_timeout(15)
        await p.goto(M + '#mcq'); await p.wait_for_timeout(400); await left(p, 'macro mcq start', seen)
        for ch in ('c2', 'c3', 'c4', 'c5', 'c6', 'c7'):   # one chapter at a time: a run of 30 shows its whole bank (30 at most), with the reasons
            await p.evaluate("id => { const s = JSON.parse(localStorage.getItem('macro-lab-v1') || '{}'); s.pick = [id]; s.mcq = null; localStorage.setItem('macro-lab-v1', JSON.stringify(s)); }", ch)
            await p.goto(M + '#mcq'); await p.reload(); await p.wait_for_timeout(400)   # a reload, so the page reads the chapter chosen
            await p.click('.mcq-len button >> nth=2'); await p.click('.mcq-go'); await p.wait_for_timeout(300); await left(p, 'macro mcq', seen)
            await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(150); await left(p, 'macro mcq confirm', seen)
            await p.click('.confirm .btn:not(.ghost)'); await p.wait_for_timeout(300); await left(p, 'macro mcq corrected', seen)
            if await p.locator('text=Voir seulement mes erreurs').count(): await p.click('text=Voir seulement mes erreurs'); await p.wait_for_timeout(100); await left(p, 'macro mcq mistakes', seen)
            await p.click('#hero .btn.primary'); await p.wait_for_timeout(300)
        await p.goto(M + '#cases'); await p.wait_for_timeout(400); await left(p, 'macro cases', seen)
        for cid in ('gdp3', 'flow', 'keynes', 'mult', 'growth', 'gnp', 'cpi', 'qtm', 'causes', 'lfs', 'unemp', 'budget', 'fiscal', 'wedge', 'money'):
            for rep in range(8):   # new versions: other stories, other questions
                await p.goto(M + '#cases'); await p.wait_for_timeout(150)
                if await p.locator('text=Tous les cas').count(): await p.click('text=Tous les cas >> nth=0'); await p.wait_for_timeout(150)
                await p.click(f'.ccard[data-case={cid}]'); await p.wait_for_timeout(250); await left(p, f'macro case {cid}', seen)
                await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(250); await left(p, f'macro case {cid} checked', seen)
        await p.context.close()
        # ---------- Political Science: every tab, both sessions, Explain runs (AI graded and self-graded), an MCQ per session answered and corrected ----------
        p = await page(b)
        P = BASE + 'polsci.html'
        await p.goto(P); await p.wait_for_timeout(1200); await left(p, 'pol overview', seen)
        await p.click('.ask-fab'); await p.wait_for_timeout(600); await left(p, 'pol ask', seen); await p.click('.ask-x'); await p.wait_for_timeout(600)
        await p.click('.rh-acts [data-share-open]'); await p.wait_for_timeout(200); await left(p, 'pol share', seen); await p.keyboard.press('Escape')
        await p.goto(P + '#learn'); await p.wait_for_timeout(500)
        for k in range(2):   # the next arrow opens the second session
            if k: await p.click('.chapnext'); await p.wait_for_timeout(650)
            await left(p, f'pol learn session {k + 1}', seen)
        # Explain: the start page, a 10-question run per session graded by the dev server's fake (RH-GRADE v1), its results with the
        # ideas and model answers, then the self-grading path (GRADEBUSY in an answer: the grader answers 429, the page falls back)
        await p.goto(P + '#explain'); await p.wait_for_timeout(500); await left(p, 'pol explain start', seen)
        async def explain_run(ch, n, first=''):   # a run of n questions of session ch, every answer typed in French
            await p.evaluate("([id, n]) => { const s = JSON.parse(localStorage.getItem('pol-lab-v1') || '{}'); s.exPick = [id]; s.exLen = n; s.ex = null; localStorage.setItem('pol-lab-v1', JSON.stringify(s)); }", [ch, n])
            await p.goto(P + '#explain'); await p.reload(); await p.wait_for_selector('.mcq-go'); await left(p, f'pol explain start {ch}', seen)
            await p.click('.mcq-go'); await p.wait_for_selector('.ex-ans')
            for k in range(n): await p.locator('.ex-ans').nth(k).fill((first if k == 0 else '') + 'Réponse courte : politics, désaffiliation, abstention, génération.')
            await left(p, f'pol explain {ch} answers', seen)
            await p.click('.mq-foot .btn.primary')
        for ch in ('s1', 's2'):
            await explain_run(ch, 10)
            await p.wait_for_selector('.ex-ideas'); await p.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
            ok(await p.locator('.mq .pill').count() == 10 and await p.locator('.ex-ideas li').count() > 10, f'French Explain {ch}: ten graded answers with their ideas')
            ok(not await p.evaluate("[...document.querySelectorAll('.vh')].some(e => /^(Covered|Partly|Missing)/.test(e.textContent))"), f'French Explain {ch}: the idea marks are in French')
            await left(p, f'pol explain {ch} results', seen)
            await p.click('#hero .row .btn:not(.primary)'); await p.wait_for_timeout(100); await left(p, f'pol explain {ch} weak answers', seen)
            await p.click('.row.center .btn.primary'); await p.wait_for_timeout(200)
        await explain_run('s1', 3, 'GRADEBUSY ')   # the fake grader is busy: self-grading, in French
        await p.wait_for_selector('.ex-ideas input'); await p.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
        await left(p, 'pol explain self-grading', seen)
        await p.locator('.ex-ideas input').first.check(); await p.click('.row.center .btn.primary'); await p.wait_for_selector('.pill')
        ok(await p.locator('#hero .ex-note').count() == 1, 'French Explain: self-graded results')
        await left(p, 'pol explain self-graded results', seen)
        await p.click('.row.center .btn.primary'); await p.wait_for_timeout(200)
        await p.goto(P + '#mcq'); await p.wait_for_timeout(400); await left(p, 'pol mcq start', seen)
        for ch in ('s1', 's2'):   # one session at a time: a run of 30 shows its whole bank (30 questions), with the reasons
            await p.evaluate("id => { const s = JSON.parse(localStorage.getItem('pol-lab-v1') || '{}'); s.pick = [id]; s.mcq = null; localStorage.setItem('pol-lab-v1', JSON.stringify(s)); }", ch)
            await p.goto(P + '#mcq'); await p.reload(); await p.wait_for_timeout(400)   # a reload, so the page reads the session chosen
            await p.click('.mcq-len button >> nth=2'); await p.click('.mcq-go'); await p.wait_for_timeout(300); await left(p, 'pol mcq', seen)
            await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(150); await left(p, 'pol mcq confirm', seen)
            await p.click('.confirm .btn:not(.ghost)'); await p.wait_for_timeout(300); await left(p, 'pol mcq corrected', seen)
            if await p.locator('text=Voir seulement mes erreurs').count(): await p.click('text=Voir seulement mes erreurs'); await p.wait_for_timeout(100); await left(p, 'pol mcq mistakes', seen)
            await p.click('#hero .btn.primary'); await p.wait_for_timeout(300)
        await p.context.close()
        # ---------- Financial Accounting ----------
        p = await page(b)
        F = BASE + 'accounting.html'
        await p.goto(F); await p.wait_for_timeout(1200); await left(p, 'overview', seen)
        await p.click('.ask-fab'); await p.wait_for_timeout(600); await left(p, 'ask', seen); await p.click('.ask-x'); await p.wait_for_timeout(600)
        await p.click('.rh-acts [data-share-open]'); await p.wait_for_timeout(200); await left(p, 'share', seen); await p.keyboard.press('Escape')
        await p.goto(F + '#learn'); await p.wait_for_timeout(800); await left(p, 'learn', seen)
        await p.goto(F + '#flash'); await p.wait_for_timeout(600)
        for _ in range(8): await p.keyboard.press('Space'); await p.wait_for_timeout(60); await left(p, 'flashcards', seen); await p.keyboard.press('3'); await p.wait_for_timeout(60)
        await p.goto(F + '#spot'); await p.wait_for_timeout(600)
        await p.click('.calcbtn'); await p.wait_for_timeout(200); await left(p, 'calculator', seen)
        for r in range(3):
            for k in range(10):
                await p.keyboard.press('1' if (r + k) % 2 else '2'); await p.wait_for_timeout(50); await left(p, 'spot the error', seen); await p.keyboard.press('Enter'); await p.wait_for_timeout(50)
            await left(p, 'spot the error result', seen); await p.locator('#app .runner .btn.primary').click(); await p.wait_for_timeout(100)
        # MCQ: picking an answer still works in French (matched on its value, not its shown text)
        await p.goto(F + '#mcq'); await p.wait_for_timeout(800)
        await p.click('.mq >> nth=0 >> .opt >> nth=1'); await p.wait_for_timeout(100)
        ok(await p.locator('.mq >> nth=0 >> .opt.picked').count() == 1, 'French MCQ: the answer clicked is marked as picked')
        for r in range(3):
            await left(p, 'mcq', seen)
            await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(100); await left(p, 'mcq confirm', seen)
            await p.click('.mq-foot .btn.primary'); await p.wait_for_timeout(300)
            await p.click('.mq-result .row .btn:not(.primary)'); await p.wait_for_timeout(300); await left(p, 'mcq corrections', seen)
            await p.click('.mq-result .btn.primary'); await p.wait_for_timeout(300)
        # full cases: a right entry typed with French amounts scores in full; then every case to its corrections
        await p.goto(F + '#full'); await p.wait_for_timeout(600); await left(p, 'full cases', seen)
        n = await p.locator('.fx-tile').count()
        for i in range(n):
            await p.goto(F + '#full'); await p.wait_for_timeout(300)
            if await p.locator('.fx-bar .btn.ghost >> nth=0').count(): await p.click('.fx-bar .btn.ghost >> nth=0'); await p.wait_for_timeout(200)
            await p.click(f'.fx-tile >> nth={i} >> .btn'); await p.wait_for_timeout(200); await left(p, f'case {i + 1} cover', seen)
            await p.click('.fx-cover .btn.primary'); await p.wait_for_timeout(400); await left(p, f'case {i + 1}', seen)
            if i == 0:
                lines = await p.evaluate("FCASES[0].T[0].lines")
                card = p.locator('.fx-card >> nth=0')
                while await card.locator('.fx-row:not(.hdr)').count() < len(lines): await card.locator('.fx-add').click()
                for k, (a, d, c) in enumerate(lines):
                    row = card.locator('.fx-row:not(.hdr)').nth(k)
                    await row.locator('select').select_option(a)
                    fr = lambda v: f'{v:,.2f}'.replace(',', ' ').replace('.', ',')   # 1 600,50
                    if d: await row.locator('input').nth(0).fill(fr(d))
                    if c: await row.locator('input').nth(1).fill(fr(c))
                await card.locator('.btn.primary').click(); await p.wait_for_timeout(300)
                pill = await p.inner_text('.fx-card >> nth=0 >> .fx-chead .pill')
                ok(pill.startswith('✓'), f'French full case: a right entry with French amounts (1 600,50) scores in full ({pill})')
            while await p.locator('.fx-card:not(.done):not(.fx-stmt) .fx-acts .btn.ghost').count():
                await p.locator('.fx-card:not(.done):not(.fx-stmt) .fx-acts .btn.ghost >> nth=0').click(); await p.wait_for_timeout(30)
            for g in ('is', 'bs'):
                btn = p.locator(f'#fxc-{g} .btn.primary')
                if await btn.count(): await btn.click(); await p.wait_for_timeout(60); await left(p, f'case {i + 1} statements', seen); await btn.click(); await p.wait_for_timeout(120)
            await p.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
            await left(p, f'case {i + 1} corrections', seen)
        rest = sorted(seen.items(), key=lambda x: x[1])
        ok(not rest, f'no English left on the hub, Word, Excel, Macroeconomics, Political Science and Financial Accounting ({len(rest)} texts)')
        for t, where in rest[:40]: print(f'   [{where}] {t[:160]}')
        await p.context.close()
        # ---------- phones: the French texts are longer ----------
        for w in (390, 360):
            for url in (BASE, BASE + '#pricing', BASE + '#about', BASE + '#account', BASE + '#software', BASE + '#legal', BASE + 'word.html', BASE + 'excel.html', BASE + 'macro.html', BASE + 'macro.html#learn', BASE + 'macro.html#formulas', BASE + 'macro.html#cases', BASE + 'polsci.html', BASE + 'polsci.html#learn', BASE + 'polsci.html#explain', BASE + 'polsci.html#mcq', F, F + '#learn', F + '#full', F + '#mcq', F + '#spot', F + '#flash'):
                p = await page(b, w, 800); await p.goto(url); await p.wait_for_timeout(900)
                over = await p.evaluate("document.documentElement.scrollWidth - innerWidth")
                brand = await p.evaluate("(e => e ? e.scrollWidth - e.clientWidth : 0)(document.querySelector('.rh-brand b'))")
                ok(over <= 0 and brand <= 1, f'French {w} px {url.replace(BASE, "/")}: no sideways scroll, the course name fits ({over}, {brand})')
                await p.context.close()
        await b.close()
    print('ERRORS', ERRS or 'none')

asyncio.run(main())
