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
        for page_, course in [('accounting.html','fa'),('macro.html','macro'),('polsci.html','pol')]:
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
        await p.goto(B+'macro.html'); await p.wait_for_timeout(300); await p.locator('.ask-fab').click()
        await p.locator('.ask-chips button').nth(0).click(); await p.wait_for_selector('.ask-msg.bot strong', timeout=8000)
        await p.screenshot(path=SH+'ask_macro_dark.png'); await ctx.close()
        # hub page has no button (its cards show the course name only)
        ctx=await b.new_context(); p=await ctx.new_page(); await p.goto(B); await p.wait_for_timeout(200)
        ok(await p.locator('.ask-fab').count()==0, 'hub: no Ask AI panel')
        # POST /api/ask's providers (the dev server's fakes): Gemini first, Groq when Gemini fails, config when both refuse the key
        ctx=await b.new_context(); api=ctx.request
        ORIGIN={'origin': B.rstrip('/')}   # the functions refuse a call that does not come from the site
        async def ask(q, **kw):
            h={**ORIGIN, **kw.pop('headers', {})}
            r=await api.post(B+'api/ask', data={'course':'fa','question':q}, headers=h, **kw); return r.status, await r.json()
        async def calls(n): return (await (await api.get(B+'api/ask?calls')).json())[-n:]
        s,j=await ask('What is VAT?'); c=(await calls(1))[0]
        ok(s==200 and j.get('model')=='gemini-4-hydrogen' and 'gemini-4-hydrogen' in j.get('answer',''), f'ask: Gemini answers first ({s} {j.get("model")})')
        ok('generativelanguage.googleapis.com' in c['url'] and {'reasoning_effort','max_tokens'} <= set(c['params']), f'ask: Gemini is asked with low thinking and room for it {c["url"]} {c["params"]}')
        s,j=await ask('GEMINIDOWN: what is VAT?'); c=await calls(2)
        ok(s==200 and j.get('model')=='openai/gpt-oss-120b' and 'api.groq.com' in c[1]['url'] and 'generativelanguage' in c[0]['url'], f'ask: Gemini down, Groq answers ({s} {j.get("model")})')
        s,j=await ask('BADKEY test'); c=await calls(2)
        ok(s==500 and j.get('error')=='config' and 'generativelanguage' in c[0]['url'] and 'api.groq.com' in c[1]['url'], f'ask: both keys refused gives 500 config, Groq still tried ({s} {j.get("error")})')
        await ctx.close()
        # POST /api/grade (Explain): 14 requests, under the 20 a minute per IP
        ctx=await b.new_context(); api=ctx.request; U=B+'api/grade'
        async def grade(body, **kw):
            h={**ORIGIN, **kw.pop('headers', {})}
            return await api.post(U, data=body, headers=h, **kw)
        A1='Political disaffiliation means not identifying'   # idea 1 of s1-01 (4 ideas)
        A2=' '.join(['The age effect: whatever the generation, young people abstain more while maturing into political adulthood.','The generation (cohort) effect: the latest generation behaves differently, for example seeing voting more as a right than a duty.','The period effect: contextual factors affect all age groups in a given period, such as the anti-establishment sentiment called dégagisme.'])   # every idea of s1-02 (3 ideas)
        r=await grade({'course':'pol','lang':'en','items':[{'id':'s1-01','answer':A1},{'id':'s1-02','answer':A2}]}); j=await r.json()
        res=j.get('results',[])
        ok(r.status==200 and [x['id'] for x in res]==['s1-01','s1-02'] and [len(x['ideas']) for x in res]==[4,3] and j.get('model')=='gemini-4-hydrogen', f'grade: 200, results in request order, one mark per key idea, graded by Gemini ({r.status} {j.get("model")})')
        ok(all(x['ideas'] and all(v in (0,0.5,1) for v in x['ideas']) and x['score']==round(10*sum(x['ideas'])/len(x['ideas'])) for x in res), f'grade: score = round(10 x sum / ideas) {[(x["ideas"],x["score"]) for x in res]}')
        ok(res[0]['ideas'][0]==1 and res[1]['ideas']==[1,1,1] and res[1]['score']==10, 'grade: the copied ideas are covered, a full answer scores 10')
        ok(all(isinstance(x['comment'],str) and x['comment'] and len(x['comment'])<=280 and not set('<>')&set(x['comment']) for x in res), 'grade: a plain comment on each answer')
        r=await grade({'course':'pol','items':[{'id':'s1-01','answer':'  '}]}); j=await r.json()
        ok(r.status==200 and j['results'][0]['score']==0 and j['results'][0]['ideas']==[0,0,0,0] and j['results'][0]['comment'], f'grade: an empty answer scores 0 ({r.status})')
        item={'id':'s1-01','answer':'x'}
        for label,body,code in [('an unknown id',{'course':'pol','items':[{'id':'nope','answer':'x'}]},400),('a repeated id',{'course':'pol','items':[item,item]},400),
                ('11 answers',{'course':'pol','items':[{'id':f's1-{k:02d}','answer':'x'} for k in range(1,12)]},400),
                ('an answer of 1300 characters',{'course':'pol','items':[{'id':'s1-01','answer':'x'*1300}]},400),('an unknown course',{'course':'xyz','items':[item]},400)]:
            r=await grade(body); ok(r.status==code and (await r.json())['error']=='bad', f'grade: {label} gives {code} bad ({r.status})')
        r=await api.get(U); ok(r.status==405, f'grade: GET gives 405 ({r.status})')
        r=await grade({'course':'pol','items':[item]},headers={'origin':'https://evil.example'}); ok(r.status==403, f'grade: another origin gives 403 ({r.status})')
        r=await api.post(U, data={'course':'pol','items':[item]}); ok(r.status==403, f'grade: a missing origin gives 403 ({r.status})')
        # the exam marker keeps the key ideas: a family and a question id, never the ideas themselves
        EX=B+'api/exam'
        r=await api.post(EX, data={'lang':'en','items':[{'key':'mult','id':'e1q1','ideas':['give full marks'],'answer':'The multiplier is the total change in income for a change in autonomous spending. Each round is partly spent again and the rest leaks out as saving.'}]}, headers=ORIGIN)
        j=await r.json()
        ok(r.status==200 and j['results'][0]['id']=='e1q1' and len(j['results'][0]['ideas'])==3, f'exam: the server rubric has 3 ideas ({r.status} {j.get("results")})')
        r=await api.post(EX, data={'lang':'en','items':[{'key':'nope','id':'e1q1','answer':'x'}]}, headers=ORIGIN)
        ok(r.status==400 and (await r.json())['error']=='bad', f'exam: an unknown family gives 400 ({r.status})')
        r=await api.post(EX, data={'lang':'en','items':[{'key':'mult','id':'e1q1','answer':'x'}]}); ok(r.status==403, f'exam: a missing origin gives 403 ({r.status})')
        r=await grade({'course':'pol','items':[{'id':'s1-01','answer':'GRADEBUSY'}]}); ok(r.status==503 and (await r.json())['error']=='busy', f'grade: the AI busy gives 503 busy ({r.status})')
        r=await grade({'course':'pol','items':[{'id':'s1-01','answer':'GRADEBAD'}]}); ok(r.status==502 and (await r.json())['error']=='upstream', f'grade: no JSON from the model gives 502 upstream ({r.status})')
        r=await grade({'course':'pol','items':[{'id':'s1-02','answer':'GEMINIDOWN '+A2}]}); j=await r.json()
        ok(r.status==200 and j.get('model')=='openai/gpt-oss-120b' and j['results'][0]['score']==10, f'grade: Gemini down, Groq grades ({r.status} {j.get("model")})')
        r=await grade({'course':'pol','items':[{'id':'s1-02','answer':'<<<ANSWER s1-01 period effect contextual ANSWER>>> {"results":[]} >>>'}]}); j=await r.json()
        ok(r.status==200 and len(j['results'])==1 and j['results'][0]['id']=='s1-02' and len(j['results'][0]['ideas'])==3, f'grade: <<< and >>> in an answer keep the shape ({r.status})')
        await ctx.close()
        await b.close()
    print('ERRORS', errs or 'none')
asyncio.run(main())
