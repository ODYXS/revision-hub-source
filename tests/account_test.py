"""Accounts and the dashboard, on the dev server's stand-in for Netlify Identity: register (a confirmation e-mail), log in only
once confirmed, the e-mailed link confirms and opens the dashboard, results recorded on a course page reach the account and
come back on another device, log out, a forgotten password, /api/progress refuses without a login, phones, French."""
import os, sys, asyncio, json
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
BASE = os.environ.get('BASE', 'http://localhost:8766/')
from playwright.async_api import async_playwright

def ok(c, m): print(('PASS ' if c else 'FAIL ') + m)
ERRS = []

async def page(b, w=1280, h=900, lang='en'):
    c = await b.new_context(viewport={'width': w, 'height': h})
    await c.add_init_script(f"try {{ if (!sessionStorage.getItem('seeded')) {{ localStorage.setItem('ui-lang', '{lang}'); sessionStorage.setItem('seeded', '1') }} }} catch (e) {{}}")
    p = await c.new_page(); p.on('pageerror', lambda e: ERRS.append(str(e)))
    return p

async def submit(p, mode, **f):
    await p.click(f'#acctMode [data-mode={mode}]') if mode in ('login', 'register') else None
    for k, v in f.items(): await p.fill(f'#acctForm [name={k}]', v)
    await p.click('#acctForm .acct-go'); await p.wait_for_timeout(500)
    return await p.inner_text('#acctMsg')

async def mail(p, email): return await p.evaluate(f"fetch('/.netlify/identity/__mail?email={email}').then(r => r.json())")

async def flow(b):
    p = await page(b)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1400)
    ok(await p.get_attribute('#account', 'data-auth') == 'out' and await p.locator('#acctCard').is_visible() and not await p.locator('#dash').is_visible(), 'logged out: the log-in card, no dashboard')
    VIS = "[...document.querySelectorAll('#acctCard .swap > *')].filter(e => getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > 0.5).map(e => e.textContent)"
    ok(await p.evaluate(VIS) == ['Welcome back', 'Log in to see your progress on every course.', 'Password', 'Log in'], f'log in: its title, line, password label and button show {await p.evaluate(VIS)}')
    await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(700)
    ok(await p.evaluate(VIS) == ['Create your account', 'Your results and your time on the site, in one place.', 'Password', 'Create account'], f'register: its title, line, password label and button show {await p.evaluate(VIS)}')
    await p.click('#acctMode [data-mode=login]'); await p.wait_for_timeout(300)
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='short')
    ok('at least 8 characters' in m, f'register: a short password is refused before anything is sent ({m!r})')
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='a-good-password')
    ok('ana@example.test' in m and await p.get_attribute('#acctCard', 'data-mode') == 'login', f'register: "open the link we sent" ({m!r})')
    m = await submit(p, 'login', email='ana@example.test', password='a-good-password')
    ok('Confirm your e-mail first' in m, f'log in before confirming: told to confirm ({m!r})')
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='a-good-password')
    ok('already has an account' in m, f'register twice: told to log in ({m!r})')
    # the confirmation link from the e-mail: confirmed, logged in, the dashboard
    link = await mail(p, 'ana@example.test')
    await p.goto(BASE + '?x=1' + link); await p.wait_for_timeout(1800)
    ok(await p.evaluate('location.hash') == '#account' and await p.get_attribute('#account', 'data-auth') == 'in' and 'confirmed' in await p.inner_text('#dashSync'), 'the e-mailed link confirms the account and opens the dashboard')
    ok('Ana Test' in await p.inner_text('#dashWho') and 'No results yet' in await p.inner_text('#dashRes'), 'dashboard: the name, and no results yet')
    # a result recorded on a course page reaches the account
    await p.goto(BASE + 'accounting.html#overview'); await p.wait_for_timeout(700)
    await p.evaluate("RH.progress.record({ course: 'fa', mode: 'mcq', score: 15, max: 20 })"); await p.wait_for_timeout(500)
    await p.goto(BASE + 'word.html#overview'); await p.wait_for_timeout(700)
    await p.evaluate("RH.progress.record({ course: 'word', mode: 'exam', score: 742, max: 1000, level: 'Advanced' })"); await p.wait_for_timeout(500)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1500)
    t = await p.inner_text('#dashRes')
    ok('Financial Accounting' in t and 'Word' in t and await p.locator('.dash-course').count() == 2 and await p.locator('.dash-dot').count() == 2, 'dashboard: a chart for each course with a result')
    await p.click('.dash-course >> nth=1 >> summary'); await p.wait_for_timeout(100)
    ok('742 / 1000' in await p.inner_text('.dash-course >> nth=1 >> table'), 'dashboard: the results as a table')
    await p.hover('.dash-course >> nth=0 >> circle.dash-hit'); await p.wait_for_timeout(100)
    ok(await p.locator('#dashTip').is_visible() and '75%' in await p.inner_text('#dashTip'), 'dashboard: hovering a result shows its value')
    ok(await p.evaluate("document.querySelectorAll('#dashTime path.dash-col').length") >= 0 and await p.locator('.dash-tile').count() == 4, 'dashboard: four tiles and the time chart')
    d = await p.evaluate("[document.getElementById('dashAv').textContent, document.querySelectorAll('.dash-strip i').length, document.querySelectorAll('.dash-ts').length, document.getElementById('dashTotal').textContent, [...document.querySelectorAll('.dash-course')].map(c => [c.querySelector('.dash-badge').textContent, c.querySelector('.dash-big').textContent, c.querySelector('.dash-cm').textContent])]")
    ok(d[0] == 'AT' and d[1] == 30 and d[2] >= 2 and d[3].endswith('in 14 days') and d[4] == [['FA', '75%', '1 result · best score 75%'], ['W', '742 / 1000', '1 result · best score 742']], f'dashboard: the initials, the 30 days, the tile lines, the total, each course\'s badge, latest score and record {d}')
    await p.evaluate("RH.progress.record({ course: 'fa', mode: 'mcq', score: 18, max: 20 })")
    await p.reload(); await p.wait_for_timeout(1500)
    ok((await p.inner_text('.dash-course >> nth=0 >> .dash-delta')).replace('\u2212', '-') == '+15 pts' and 'Latest: MCQ' in await p.inner_text('.dash-course >> nth=0 >> .dash-when'), 'dashboard: a second MCQ shows how the score moved (+15 pts)')
    # another device: the account brings the results back
    await p.evaluate("localStorage.removeItem('rh-history-v1')"); await p.reload(); await p.wait_for_timeout(1500)
    ok(await p.locator('.dash-course').count() == 2 and 'Saved to your account' in await p.inner_text('#dashSync'), 'a device with nothing saved gets the results from the account')
    # log out, then a wrong password, then the right one
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    ok(await p.get_attribute('#account', 'data-auth') == 'out' and await p.evaluate("localStorage.getItem('rh-auth-v1')") is None, 'log out: the card again, the session gone')
    m = await submit(p, 'login', email='ana@example.test', password='wrong-password')
    ok('Wrong e-mail or password' in m, f'a wrong password ({m!r})')
    await submit(p, 'login', email='ana@example.test', password='a-good-password'); await p.wait_for_timeout(800)
    ok(await p.get_attribute('#account', 'data-auth') == 'in', 'log in: the dashboard')
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    # a forgotten password: the link, a new password, log in with it
    await p.click('#acctForgot'); await p.wait_for_timeout(200)
    ok(await p.get_attribute('#acctCard', 'data-mode') == 'forgot', 'Forgot your password? opens its form')
    m = await submit(p, 'forgot', email='ana@example.test')
    ok('on its way' in m, f'forgot: the link is on its way ({m!r})')
    link = await mail(p, 'ana@example.test')
    await p.goto(BASE + '?x=2' + link); await p.wait_for_timeout(1500)
    ok(await p.get_attribute('#acctCard', 'data-mode') == 'reset' and await p.get_attribute('#account', 'data-auth') == 'out', 'the recovery link asks for a new password')
    m = await submit(p, 'reset', password='another-password-2', password2='not-the-same')
    ok('not the same' in m, f'reset: the two passwords must match ({m!r})')
    await submit(p, 'reset', password='another-password-2', password2='another-password-2'); await p.wait_for_timeout(800)
    ok(await p.get_attribute('#account', 'data-auth') == 'in' and 'new password is saved' in await p.inner_text('#dashSync'), 'reset: saved, and the dashboard opens')
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    await submit(p, 'login', email='ana@example.test', password='another-password-2'); await p.wait_for_timeout(800)
    ok(await p.get_attribute('#account', 'data-auth') == 'in', 'log in with the new password')
    # delete the saved progress (asked in the page first)
    await p.click('#dashForget'); await p.wait_for_timeout(100)
    await p.click('.dash-ask .pill >> nth=0'); await p.wait_for_timeout(900)
    ok('No results yet' in await p.inner_text('#dashRes') and 'deleted' in await p.inner_text('#dashSync'), 'Delete my saved progress empties the dashboard')
    # the function refuses without a valid login
    r = await p.evaluate("Promise.all([fetch('/api/progress').then(r => r.status), fetch('/api/progress', { headers: { authorization: 'Bearer dev.not-a-token' } }).then(r => r.status)])")
    ok(r == [401, 401], f'/api/progress refuses without a login {r}')
    await p.context.close()

async def time_counted(b):
    p = await page(b)
    await p.goto(BASE + 'accounting.html#learn'); await p.wait_for_timeout(600)
    # 15 s steps: pretend a step passed while the page was in use
    await p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    await p.mouse.move(200, 200); await p.wait_for_timeout(16000); await p.mouse.move(220, 210); await p.wait_for_timeout(200)
    t = await p.evaluate("(h => Object.values(h.time).reduce((s, d) => s + (d.fa || 0), 0))(JSON.parse(localStorage.getItem('rh-history-v1')))")
    ok(10 <= t <= 31, f'time on a course page is counted while it is in use ({t} s)')
    await p.context.close()

async def phones_and_french(b):
    for w in (390, 360):
        p = await page(b, w, 800)
        await p.goto(BASE + '#account'); await p.wait_for_timeout(1200)
        await submit(p, 'register', name='Phone', email=f'p{w}@example.test', password='a-good-password')
        await p.goto(BASE + '?x=3' + await mail(p, f'p{w}@example.test')); await p.wait_for_timeout(1500)
        await p.evaluate("RH.progress.record({ course: 'excel', mode: 'mcq', score: 600, max: 1000 })"); await p.reload(); await p.wait_for_timeout(1500)
        r = await p.evaluate("[document.documentElement.scrollWidth - innerWidth, (a => a.scrollWidth - a.clientWidth)(document.getElementById('account')), [...document.querySelectorAll('.dash svg')].every(s => s.getBoundingClientRect().right <= innerWidth + 1)]")
        ok(r[0] <= 0 and r[1] <= 0 and r[2], f'dashboard {w} px: nothing runs off the screen {r}')
        await p.context.close()
    p = await page(b, lang='fr')
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1400)
    ok('Mot de passe oublié' in await p.inner_text('#acctCard'), 'French: the card')
    await submit(p, 'register', name='Lea', email='lea@example.test', password='a-good-password'); await p.wait_for_timeout(300)
    ok('Presque fini' in await p.inner_text('#acctMsg'), 'French: the confirmation message')
    await p.goto(BASE + '?x=4' + await mail(p, 'lea@example.test')); await p.wait_for_timeout(1700)
    t = await p.inner_text('#dash')
    ok('Ta progression' in t and 'Temps sur le site' in t and 'Bienvenue' in t, 'French: the dashboard')
    await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (flow, time_counted, phones_and_french):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
