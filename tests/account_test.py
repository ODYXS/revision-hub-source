"""Accounts and the dashboard, on the dev server's stand-in for Supabase Auth (/auth/v1): register (a confirmation e-mail),
log in only once confirmed, the e-mailed link opens Confirm my account (nothing is used on load), results recorded on a course
page reach the account and come back on another device, log out (this session only), a forgotten password (the link is
checked only on submit), Continue with Google (PKCE: the code in the address, the verifier, Cancel), the errors, the
partner notice, /api/progress refuses without a login, phones, French."""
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

async def submit(p, mode, terms=True, **f):   # registering ticks the terms box, unless terms=False
    await p.click(f'#acctMode [data-mode={mode}]') if mode in ('login', 'register') else None
    for k, v in f.items(): await p.fill(f'#acctForm [name={k}]', v)
    if mode == 'register': await p.set_checked('#acctForm [name=terms]', terms)
    await p.click('#acctForm .acct-go'); await p.wait_for_timeout(500)
    return await p.inner_text('#acctMsg')

async def mail(p, email): return await p.evaluate(f"fetch('/auth/v1/__mail?email={email}').then(r => r.json())")
async def log(p): return await p.evaluate("fetch('/auth/v1/__log').then(r => r.json())")
# an e-mailed link, opened as a new page (a query before the # makes the browser load it, not just scroll)
async def open_link(p, link, n, wait=1500): await p.goto(link.replace('/#', f'/?x={n}#')); await p.wait_for_timeout(wait)
VIS = "[...document.querySelectorAll('#acctCard .swap > *')].filter(e => getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > 0.5).map(e => e.textContent)"
STATE = "[location.search, location.hash, document.getElementById('account').dataset.auth, document.getElementById('acctCard').dataset.mode, document.getElementById('acctMsg').textContent, localStorage.getItem('rh-pkce-v1')]"
# the card inside the screen; the Google button (when its row is open) inside the card, on one line
FIT = """(() => { const c = document.getElementById('acctCard').getBoundingClientRect(), g = document.getElementById('acctGoogle').getBoundingClientRect();
  return [document.documentElement.scrollWidth - innerWidth, c.left >= 0 && c.right <= innerWidth,
    !document.getElementById('acctGoogleRow').classList.contains('open') || (g.left >= c.left && g.right <= c.right && Math.round(g.height) === 48)]; })()"""
# the logged-in account's metadata, as Supabase keeps it (rh_terms: the date of the terms of use accepted)
META = "fetch('/auth/v1/user', { headers: { apikey: 'sb_publishable_dev', authorization: 'Bearer ' + JSON.parse(localStorage.getItem('rh-auth-v1')).at } }).then(r => r.json()).then(u => u.user_metadata)"
TERMS = '2026-11-03'   # TERMS in hub/hub.js, the "Last updated" date of Legal information
CONFIRMED = "(e => fetch('/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: 'sb_publishable_dev', 'content-type': 'application/json' }, body: JSON.stringify({ email: e, password: 'a-good-password' }) }).then(r => r.json()).then(b => b.error_code || 'ok'))"

async def flow(b):
    p = await page(b)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1400)
    ok(await p.get_attribute('#account', 'data-auth') == 'out' and await p.locator('#acctCard').is_visible() and not await p.locator('#dash').is_visible(), 'logged out: the log-in card, no dashboard')
    ok(await p.evaluate(VIS) == ['Welcome back', 'Log in to see your progress on every course.', 'Password', 'Log in'], f'log in: its title, line, password label and button show {await p.evaluate(VIS)}')
    ok(await p.evaluate(FIT) == [0, True, True], f'1280 px: the card and Continue with Google fit {await p.evaluate(FIT)}')
    await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(700)
    ok(await p.evaluate(VIS) == ['Create your account', 'Your results and your time on the site, in one place.', 'Password', 'Create account'], f'register: its title, line, password label and button show {await p.evaluate(VIS)}')
    await p.click('#acctMode [data-mode=login]'); await p.wait_for_timeout(300)
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='short')
    ok('at least 8 characters' in m, f'register: a short password is refused before anything is sent ({m!r})')
    m = await submit(p, 'register', terms=False, name='Ana Test', email='ana@example.test', password='a-good-password')
    ok('Tick the box to accept the terms of use' in m and not [e for e in await log(p) if e['op'] == 'signup'] and await p.evaluate("document.activeElement.name") == 'terms',
       f'register: without the terms ticked, nothing is sent and the box has the focus ({m!r})')
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='a-good-password')
    ok('ana@example.test' in m and await p.get_attribute('#acctCard', 'data-mode') == 'login', f'register: "open the link we sent" ({m!r})')
    m = await submit(p, 'login', email='ana@example.test', password='a-good-password')
    ok('Confirm your e-mail first' in m, f'log in before confirming: told to confirm ({m!r})')
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='a-good-password')
    ok('Almost there' in m, f'register again before confirming: the e-mail is sent again ({m!r})')
    signups = [e for e in await log(p) if e['op'] == 'signup']
    ok(signups and all(e['redirect_to'] == BASE for e in signups), f'register asks Supabase to link back to the hub {signups[-1:]}')
    # the e-mailed link: Confirm my account, nothing used on load
    link = await mail(p, 'ana@example.test')
    ok(link.startswith(BASE + '#token_hash=') and link.endswith('&type=email'), f'the e-mail links to the hub with a token hash ({link[:60]}…)')
    await open_link(p, link, 1)
    r = await p.evaluate(STATE)
    ok(r[1] == '#account' and r[2] == 'out' and r[3] == 'confirm' and await p.evaluate(VIS) == ['Confirm your account', 'One click and your account is ready.', 'Confirm my account'],
       f'the link opens Account on Confirm your account, taken out of the address {r[:4]} {await p.evaluate(VIS)}')
    ok(await p.evaluate(CONFIRMED + "('ana@example.test')") == 'email_not_confirmed', 'opening the link does not confirm the account (a mail scanner cannot use it up)')
    await p.click('#acctForm .acct-go'); await p.wait_for_timeout(1500)
    ok(await p.get_attribute('#account', 'data-auth') == 'in' and 'confirmed' in await p.inner_text('#dashSync'), 'Confirm my account: confirmed, and the dashboard opens with the welcome')
    ok('Ana Test' in await p.inner_text('#dashWho') and 'No results yet' in await p.inner_text('#dashRes'), 'dashboard: the name, and no results yet')
    meta = await p.evaluate(META)
    ok(meta.get('rh_terms') == TERMS and meta.get('full_name') == 'Ana Test', f'the account keeps the date of the terms it accepted {meta}')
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
    ok((await p.inner_text('.dash-course >> nth=0 >> .dash-delta')).replace('−', '-') == '+15 pts' and 'Latest: MCQ' in await p.inner_text('.dash-course >> nth=0 >> .dash-when'), 'dashboard: a second MCQ shows how the score moved (+15 pts)')
    # another device: the account brings the results back
    await p.evaluate("localStorage.removeItem('rh-history-v1')"); await p.reload(); await p.wait_for_timeout(1500)
    ok(await p.locator('.dash-course').count() == 2 and 'Saved to your account' in await p.inner_text('#dashSync'), 'a device with nothing saved gets the results from the account')
    # an expired access token is refreshed (Supabase's refresh tokens: JSON, ?grant_type=refresh_token)
    await p.evaluate("(s => { s.exp = Date.now() - 1000; localStorage.setItem('rh-auth-v1', JSON.stringify(s)); })(JSON.parse(localStorage.getItem('rh-auth-v1')))")
    t = await p.evaluate("RH.auth.token().then(t => [t, JSON.parse(localStorage.getItem('rh-auth-v1')).exp > Date.now()])")
    ok(t[0] and t[1], f'an expired access token is refreshed {t}')
    # log out (this session only), then registering again, a wrong password, the right one
    await p.click('#dashOut'); await p.wait_for_timeout(400)
    ok(await p.get_attribute('#account', 'data-auth') == 'out' and await p.evaluate("localStorage.getItem('rh-auth-v1')") is None, 'log out: the card again, the session gone')
    outs = [e['scope'] for e in await log(p) if e['op'] == 'logout']
    ok(outs and all(s == 'local' for s in outs), f'log out ends this session only (scope=local), so the partner site\'s stays {outs}')
    m = await submit(p, 'register', name='Ana Test', email='ana@example.test', password='a-good-password')
    ok('already has an account' in m and 'Continue with Google' in m, f'register again after confirming: told to log in, or to use Google ({m!r})')
    m = await submit(p, 'login', email='ana@example.test', password='wrong-password')
    ok('Wrong e-mail or password' in m and 'Continue with Google' in m, f'a wrong password, and the hint for Google accounts ({m!r})')
    await submit(p, 'login', email='ana@example.test', password='a-good-password'); await p.wait_for_timeout(800)
    ok(await p.get_attribute('#account', 'data-auth') == 'in', 'log in: the dashboard')
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    # a forgotten password: the link, checked only when the new password is saved
    await p.click('#acctForgot'); await p.wait_for_timeout(200)
    ok(await p.get_attribute('#acctCard', 'data-mode') == 'forgot', 'Forgot your password? opens its form')
    m = await submit(p, 'forgot', email='ana@example.test')
    ok('on its way' in m, f'forgot: the link is on its way ({m!r})')
    recs = [e for e in await log(p) if e['op'] == 'recover']
    ok(recs and recs[-1]['redirect_to'] == BASE, f'forgot asks Supabase to link back to the hub {recs[-1:]}')
    link = await mail(p, 'ana@example.test')
    await open_link(p, link, 2); await open_link(p, link, 3)
    r = await p.evaluate(STATE)
    ok(r[1] == '#account' and r[2] == 'out' and r[3] == 'reset', f'the recovery link asks for a new password, and opening it twice still works {r[:4]}')
    m = await submit(p, 'reset', password='another-password-2', password2='not-the-same')
    ok('not the same' in m, f'reset: the two passwords must match ({m!r})')
    m = await submit(p, 'reset', password='a-good-password', password2='a-good-password'); await p.wait_for_timeout(300)
    ok('different from your old one' in await p.inner_text('#acctMsg') and await p.get_attribute('#acctCard', 'data-mode') == 'reset', f'reset: the old password is refused ({await p.inner_text("#acctMsg")!r})')
    await submit(p, 'reset', password='another-password-2', password2='another-password-2'); await p.wait_for_timeout(800)
    ok(await p.get_attribute('#account', 'data-auth') == 'in' and 'new password is saved' in await p.inner_text('#dashSync'), 'reset: saved, and the dashboard opens')
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    await open_link(p, link, 4)
    m = await submit(p, 'reset', password='third-password-3', password2='third-password-3')
    ok('expired or was already used' in m and await p.get_attribute('#acctCard', 'data-mode') == 'forgot', f'a used reset link: expired, and the forgotten-password form ({m!r})')
    await submit(p, 'login', email='ana@example.test', password='another-password-2'); await p.wait_for_timeout(800)
    ok(await p.get_attribute('#account', 'data-auth') == 'in', 'log in with the new password')
    # delete the saved progress (asked in the page first)
    await p.click('#dashForget'); await p.wait_for_timeout(100)
    await p.click('.dash-ask .pill >> nth=0'); await p.wait_for_timeout(900)
    ok('No results yet' in await p.inner_text('#dashRes') and 'deleted' in await p.inner_text('#dashSync'), 'Delete my saved progress empties the dashboard')
    # the function refuses without a valid login; the stand-in refuses calls without the apikey header
    r = await p.evaluate("Promise.all([fetch('/api/progress').then(r => r.status), fetch('/api/progress', { headers: { authorization: 'Bearer dev.not-a-token' } }).then(r => r.status), fetch('/auth/v1/user').then(r => r.status)])")
    ok(r == [401, 401, 401], f'/api/progress refuses without a login, and the login service without the apikey {r}')
    await p.context.close()

async def google(b):
    p = await page(b)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1400)
    ROW = "(id => (r => r ? [r.classList.contains('open'), r.inert] : null)(document.getElementById(id)))"
    seen = {}
    for m in ('login', 'register', 'forgot'):
        if m == 'forgot': await p.click('#acctMode [data-mode=login]'); await p.click('#acctForgot')
        else: await p.click(f'#acctMode [data-mode={m}]')
        await p.wait_for_timeout(700); seen[m] = [await p.evaluate(ROW + "('acctGoogleRow')"), await p.evaluate(ROW + "('acctShareRow')")]
    ok(seen['login'][0] == [True, False] and seen['register'][0] == [True, False] and seen['forgot'][0] == [False, True], f'Continue with Google on the log-in and register cards only {seen}')
    ok(seen['register'][1] == [True, False] and seen['login'][1] == [False, True] and seen['forgot'][1] == [False, True], f'the partner notice shows under Register only {seen}')
    await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(700)
    n = await p.evaluate("(e => [e.innerText, e.querySelector('a').href])(document.querySelector('#acctShareRow .acct-note'))")
    ok('also works on Nexus' in n[0] and 'Supabase, in the EU' in n[0] and n[1] == 'https://nexus-revision.com/', f'the notice names Nexus, linked, and who keeps the account {n}')
    # Register: the terms tick box; Continue with Google waits for it too, and the note under Google is for Log in only
    g = await p.evaluate("[getComputedStyle(document.querySelector('.acct-gnote')).display, document.getElementById('acctTermsRow').classList.contains('open'), document.querySelector('#acctForm [name=terms]').checked]")
    await p.click('#acctGoogle'); await p.wait_for_timeout(300)
    ok(g == ['none', True, False] and 'Tick the box' in await p.inner_text('#acctMsg') and '/authorize' not in p.url, f'Register: the tick box, unticked, no note under Google, and Google waits for the box {g}')
    # the tick box's link opens Legal information at the terms; its Back comes back to the card as it was
    await p.fill('#acctForm [name=name]', 'Kept Name'); await p.click('#acctTermsLink'); await p.wait_for_timeout(1600)
    r = await p.evaluate("[document.documentElement.dataset.view, location.hash, Math.round(document.getElementById('lgTerms').getBoundingClientRect().top)]")
    await p.click('#legalBack'); await p.wait_for_timeout(1700)
    r2 = await p.evaluate("[document.documentElement.dataset.view, document.getElementById('acctCard').dataset.mode, document.querySelector('#acctForm [name=name]').value, document.activeElement.id]")
    ok(r[:2] == ['legal', '#legal'] and 0 <= r[2] < 300 and r2 == ['account', 'register', 'Kept Name', 'acctTermsLink'],
       f'the terms link opens Legal information at the terms, and Back returns to the card, typed name and focus kept {r} {r2}')
    await p.click('#acctMode [data-mode=login]'); await p.wait_for_timeout(300)
    gn = await p.evaluate("(e => [getComputedStyle(e).display, e.innerText])(document.querySelector('.acct-gnote'))")
    ok(gn[0] != 'none' and 'creates one' in gn[1] and 'terms of use' in gn[1], f'Log in: the note under Continue with Google says a new account accepts the terms {gn}')
    st = await p.evaluate("(s => [s.backgroundColor, s.borderTopColor, s.borderTopWidth, s.color, s.fontWeight])(getComputedStyle(document.getElementById('acctGoogle')))")
    ok(st == ['rgb(255, 255, 255)', 'rgb(116, 119, 117)', '1px', 'rgb(31, 31, 31)', '500'] and await p.locator('#acctGoogle svg path').count() == 4, f"the button follows Google's rules: white, #747775 rim, #1F1F1F medium text, the four-colour G {st}")
    # Continue with Google: Supabase's /authorize with an S256 challenge, the verifier kept for the way back
    await p.click('#acctGoogle'); await p.wait_for_url('**/auth/v1/authorize?**')
    a = (await log(p))[-1]; v = await p.evaluate("JSON.parse(localStorage.getItem('rh-pkce-v1'))")
    ok(a['op'] == 'authorize' and a['provider'] == 'google' and a['redirect_to'] == BASE and a['method'] == 's256' and len(a['challenge']) == 43 and v and len(v['v']) == 43,
       f'Continue with Google: /authorize?provider=google, back to the hub, an S256 challenge, the verifier kept {a} {v}')
    await p.fill('[name=email]', 'gaby@gmail.test'); await p.fill('[name=name]', 'Gaby Google')
    await p.click('#gContinue'); await p.wait_for_timeout(1800)
    r = await p.evaluate(STATE)
    ok(r[0] == '' and r[1] == '#account' and r[2] == 'in' and r[5] is None and await p.evaluate("document.documentElement.dataset.view") == 'account',
       f'back from Google: no code left in the address, Account open, logged in, the verifier gone {r}')
    ok('Gaby Google' in await p.inner_text('#dashWho') and json.loads(await p.evaluate("localStorage.getItem('rh-auth-v1')")).keys() >= {'at', 'rt', 'exp', 'id', 'email', 'name'}, 'the dashboard greets the Google name; the session has the usual shape')
    await p.wait_for_timeout(300); meta = await p.evaluate(META)
    ok(meta.get('rh_terms') == TERMS and meta.get('full_name') == 'Gaby Google', f'a new Google account keeps the date of the terms (the note under the button) {meta}')
    await p.evaluate("RH.progress.record({ course: 'macro', mode: 'mcq', score: 8, max: 10 })"); await p.wait_for_timeout(600)
    # again, on a device with nothing saved: the same account, its results
    await p.click('#dashOut'); await p.wait_for_timeout(300); await p.evaluate("localStorage.removeItem('rh-history-v1')")
    await p.click('#acctGoogle'); await p.wait_for_url('**/auth/v1/authorize?**'); await p.click('#gContinue'); await p.wait_for_timeout(1800)
    ok(await p.locator('.dash-course').count() == 1 and 'Saved to your account' in await p.inner_text('#dashSync'), 'a second Google sign-in finds the same account, with its results')
    # a Google account has no password: logging in with one points to the Google button (found in the live check)
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    m = await submit(p, 'login', email='gaby@gmail.test', password='a-good-password')
    ok('Continue with Google' in m, f'a password on a Google account: told to use Continue with Google ({m!r})')
    # Cancel at Google: back with ?error=…#error=…
    await p.click('#acctGoogle'); await p.wait_for_url('**/auth/v1/authorize?**'); await p.click('#gCancel'); await p.wait_for_timeout(1500)
    r = await p.evaluate(STATE)
    ok(r[0] == '' and r[1] == '#account' and r[2] == 'out' and 'Google sign-in did not finish' in r[4] and r[5] is None, f'Cancel at Google: the address cleaned, Account says so {r}')
    # a code with no verifier on this device (another browser), and a code Supabase does not know: other parameters stay
    await p.goto(BASE + '?code=abc'); await p.wait_for_timeout(1500)
    r = await p.evaluate(STATE)
    ok(r[0] == '' and r[1] == '#account' and 'Google sign-in did not finish' in r[4], f'a code without its verifier: the Google message {r}')
    await p.evaluate("localStorage.setItem('rh-pkce-v1', JSON.stringify({ v: 'x'.repeat(43), t: Date.now() }))")
    await p.goto(BASE + '?pricing&code=not-a-code'); await p.wait_for_timeout(1500)
    r = await p.evaluate(STATE)
    ok(r[0] == '?pricing' and r[1] == '#account' and 'Google sign-in did not finish' in r[4] and r[5] is None, f'an unknown code: the Google message, ?pricing kept, the verifier used once {r}')
    # an e-mailed link that Supabase itself refused comes back as #error=…&error_code=otp_expired: the expired message
    await p.goto(BASE + '?x=7#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'); await p.wait_for_timeout(1500)
    r = await p.evaluate(STATE)
    ok(r[0] == '?x=7' and r[1] == '#account' and 'expired or was already used' in r[4], f'a link Supabase refused: the expired message, the address cleaned {r}')
    await p.context.close()

async def delete_account(b):
    p = await page(b)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1200)
    await submit(p, 'register', name='Del Test', email='del@example.test', password='a-good-password')
    await open_link(p, await mail(p, 'del@example.test'), 8); await p.click('#acctForm .acct-go'); await p.wait_for_timeout(1500)
    await p.evaluate("RH.progress.record({ course: 'fa', mode: 'mcq', score: 10, max: 20 })"); await p.wait_for_timeout(600)
    sent = []
    p.on('request', lambda r: sent.append((r.method, r.url.replace(BASE, '/'))) if (r.method == 'DELETE' and '/api/progress' in r.url) or '/rest/v1/' in r.url else None)
    await p.click('#dashDelete'); await p.wait_for_timeout(200)
    q = await p.inner_text('.dash-ask')
    ok('also closed on Nexus' in q and 'cannot undo' in q and 'Delete my account' in q, f'Delete my account asks first, and says it closes on Nexus too ({q!r})')
    await p.click('.dash-ask .pill >> nth=1'); await p.wait_for_timeout(200)
    ok(await p.locator('.dash-ask').count() == 0 and await p.get_attribute('#account', 'data-auth') == 'in' and await p.evaluate("document.activeElement.id") == 'dashDelete' and not sent,
       'Cancel: nothing is deleted, focus back on the link')
    await p.click('#dashDelete'); await p.wait_for_timeout(200)
    await p.click('.dash-ask .pill >> nth=0'); await p.wait_for_timeout(1200)
    r = await p.evaluate(STATE)
    ok(r[2] == 'out' and r[3] == 'login' and 'Your account is deleted' in r[4] and await p.evaluate("localStorage.getItem('rh-auth-v1')") is None, f'deleted: logged out, the card says so {r}')
    ok([m for m, u in sent] == ['DELETE', 'POST'] and sent[0][1].startswith('/api/progress') and sent[1][1] == '/rest/v1/rpc/delete_my_account',
       f'the saved progress first (it needs the account), then the account through delete_my_account {sent}')
    m = await submit(p, 'login', email='del@example.test', password='a-good-password')
    ok('Wrong e-mail or password' in m, f'the account is gone: its password no longer logs in ({m!r})')
    # the SQL function was never created in Supabase: the account stays, and the page says so
    await submit(p, 'register', name='No Del', email='nodelete@example.test', password='a-good-password')
    await open_link(p, await mail(p, 'nodelete@example.test'), 9); await p.click('#acctForm .acct-go'); await p.wait_for_timeout(1500)
    await p.click('#dashDelete'); await p.wait_for_timeout(200); await p.click('.dash-ask .pill >> nth=0'); await p.wait_for_timeout(1200)
    ok(await p.get_attribute('#account', 'data-auth') == 'in' and 'Could not delete your account' in await p.inner_text('#dashSync'), f"no delete function in Supabase: still logged in, told so ({await p.inner_text('#dashSync')!r})")
    await p.context.close()

async def errors(b):
    p = await page(b)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1200)
    m = await submit(p, 'register', name='Rae', email='x-ratelimit@example.test', password='a-good-password')
    ok('Too many tries' in m, f'Supabase refuses to send more e-mails: too many tries ({m!r})')
    m = await submit(p, 'register', name='Rae', email='outage@example.test', password='a-good-password')
    ok('not available right now' in m, f'the login service is down (a paused project): not available ({m!r})')
    m = await submit(p, 'login', email='outage@example.test', password='a-good-password')
    ok('not available right now' in m, f'log in while it is down: not available ({m!r})')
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
        f = await p.evaluate(FIT); await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(700); f2 = await p.evaluate(FIT)
        ok(f == [0, True, True] and f2 == [0, True, True], f'{w} px: the log-in and register cards and Continue with Google fit {f} {f2}')
        await submit(p, 'register', name='Phone', email=f'p{w}@example.test', password='a-good-password')
        await open_link(p, await mail(p, f'p{w}@example.test'), 5)
        f = await p.evaluate(FIT)
        ok(await p.get_attribute('#acctCard', 'data-mode') == 'confirm' and f == [0, True, True], f'{w} px: the confirm card fits {f}')
        await p.click('#acctForm .acct-go'); await p.wait_for_timeout(1500)
        await p.evaluate("RH.progress.record({ course: 'excel', mode: 'mcq', score: 600, max: 1000 })"); await p.reload(); await p.wait_for_timeout(1500)
        r = await p.evaluate("[document.documentElement.scrollWidth - innerWidth, (a => a.scrollWidth - a.clientWidth)(document.getElementById('account')), [...document.querySelectorAll('.dash svg')].every(s => s.getBoundingClientRect().right <= innerWidth + 1)]")
        ok(r[0] <= 0 and r[1] <= 0 and r[2], f'dashboard {w} px: nothing runs off the screen {r}')
        await p.context.close()
    p = await page(b, lang='fr')
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1400)
    t = await p.inner_text('#acctCard')
    ok('Mot de passe oublié' in t and 'Continuer avec Google' in t and (await p.inner_text('.acct-or')).strip() == 'ou', 'French: the card, Continue with Google and its "or"')
    await p.click('#acctMode [data-mode=register]'); await p.wait_for_timeout(700)
    ok('Ton compte marche aussi sur Nexus' in await p.inner_text('#acctShareRow'), f"French: the partner notice ({await p.inner_text('#acctShareRow')!r})")
    await submit(p, 'register', name='Lea', email='lea@example.test', password='a-good-password'); await p.wait_for_timeout(300)
    ok('Presque fini' in await p.inner_text('#acctMsg'), 'French: the confirmation message')
    await open_link(p, await mail(p, 'lea@example.test'), 6, 1700)
    ok(await p.evaluate(VIS) == ['Confirme ton compte', 'Un clic et ton compte est prêt.', 'Confirmer mon compte'], f'French: the confirm card {await p.evaluate(VIS)}')
    await p.click('#acctForm .acct-go'); await p.wait_for_timeout(1500)
    t = await p.inner_text('#dash')
    ok('Ta progression' in t and 'Temps sur le site' in t and 'Bienvenue' in t and 'Supprimer mon compte' in t, 'French: the dashboard, Delete my account included')
    await p.click('#dashDelete'); await p.wait_for_timeout(300)
    q = await p.inner_text('.dash-ask')
    ok('Il est aussi fermé sur Nexus' in q and 'Annuler' in q, f'French: the question before deleting the account ({q!r})')
    await p.click('.dash-ask .pill >> nth=1'); await p.wait_for_timeout(200)
    await p.click('#dashOut'); await p.wait_for_timeout(300)
    await p.goto(BASE + '?code=zzz'); await p.wait_for_timeout(1700)
    ok('La connexion avec Google' in await p.inner_text('#acctMsg'), f"French: the Google message ({await p.inner_text('#acctMsg')!r})")
    await p.context.close()

# the dashboard's secret: ↑ ↑ ↓ ↓ ← → ← → ↓ ↑ opens a glass dialog asking, in nine languages, how you got there
EGG = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp']
EGG_STATE = """(() => { const o = document.querySelector('.egg'); return o ? [o.querySelector('h2').textContent, o.querySelector('h2').lang,
    [...o.querySelectorAll('.egg-list li')].map(li => li.lang + (li.dir === 'rtl' ? ':rtl' : '')), document.activeElement.className, o.getAttribute('role')] : null; })()"""
async def easter_egg(b):
    p = await page(b)
    await p.goto(BASE + '#account'); await p.wait_for_timeout(1400)
    await p.locator('#acctBack').focus()
    for k in EGG: await p.keyboard.press(k)
    ok(await p.locator('.egg').count() == 0, 'the secret: nothing while logged out')
    await p.click('#acctGoogle'); await p.wait_for_url('**/auth/v1/authorize?**')
    await p.fill('[name=email]', 'egg@gmail.test'); await p.fill('[name=name]', 'Egg Hunter'); await p.click('#gContinue'); await p.wait_for_timeout(1800)
    await p.locator('#dashOut').focus()
    for k in EGG[:-1] + ['ArrowLeft']: await p.keyboard.press(k)
    ok(await p.get_attribute('#account', 'data-auth') == 'in' and await p.locator('.egg').count() == 0, 'the secret: a wrong last arrow opens nothing')
    for k in ['ArrowUp'] + EGG: await p.keyboard.press(k)   # extra presses before the sequence do not matter
    await p.wait_for_timeout(900); r = await p.evaluate(EGG_STATE)
    ok(r and r[0] == 'How did you even get there?' and r[1] == 'en' and r[2] == ['fr', 'es', 'it', 'ru', 'ar:rtl', 'hi', 'zh', 'ko'] and r[3] == 'fb-x' and r[4] == 'dialog',
       f'the secret: the dialog, English first, then eight languages (Arabic right to left), focus on Close {r}')
    ok((await p.evaluate("getComputedStyle(document.querySelector('.egg .fb-dlg')).backdropFilter")).startswith('blur'), 'the secret: the review dialog\'s glass')
    await p.keyboard.press('Escape'); await p.wait_for_timeout(300)
    ok(await p.locator('.egg').count() == 0 and await p.evaluate("[document.documentElement.dataset.view, document.activeElement.id]") == ['account', 'dashOut'],
       'the secret: Escape closes it, the dashboard stays, focus comes back')
    await p.goto(BASE + '?lang=fr#account'); await p.wait_for_timeout(1800); await p.locator('#dashOut').focus()
    for k in EGG: await p.keyboard.press(k)
    await p.wait_for_timeout(900); r = await p.evaluate(EGG_STATE)
    ok(r and r[0] == 'Mais comment tu as fait pour arriver ici ?' and r[2][0] == 'en' and len(r[2]) == 8, f'the secret in French: French first, English among the others {r}')
    await p.click('.egg', position={'x': 5, 'y': 5}); await p.wait_for_timeout(300)
    ok(await p.locator('.egg').count() == 0, 'the secret: a click beside the dialog closes it')
    await p.context.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for t in (flow, google, delete_account, errors, time_counted, phones_and_french, easter_egg):
            if os.environ.get('ONLY') and t.__name__ not in os.environ['ONLY']: continue
            await t(b)
        await b.close()
    ok(not ERRS, f'no JavaScript errors {ERRS[:3]}')

asyncio.run(main())
