"""Build the hostable website folder: index.html (hub) + accounting.html + word.html + excel.html + macro.html + polsci.html

Usage: python build_site.py   (needs Python 3.10+, Node.js on PATH and `npm install` done once: the build bundles Univer)
Output, laid out for DEPLOY_HOST:
  Cloudflare Pages: website/revision-hub/ = public/ (the pages), functions/ (the Pages Functions), wrangler.toml.
                    It is committed in this repo: Cloudflare Pages deploys it (its Root directory) on a push to main.
  Netlify:          website/revision-hub-netlify/ = public/, netlify/ (the Netlify Functions), netlify.toml, package.json,
                    for the old build-only repo ODYXS/revision-hub. Not committed (.gitignore), so a Netlify build can never
                    take the place of the Cloudflare one.
  Each with a zip of the same folder beside it (website/<folder>.zip, not committed).
"""
import datetime, hashlib, html, json, pathlib, re, shutil, subprocess, urllib.parse, zipfile
ROOT = pathlib.Path(__file__).parent
# ---- settings: fill these in, then rebuild ----
GOATCOUNTER = ''   # your GoatCounter code, e.g. 'zadig-revision'  (turns on the private visitor dashboard)
# the host named in the hub's Legal information (#legal): moving the site to another host is this one word.
# Each host: its name and postal address, its phone ('' when it publishes none) and its website, from its own privacy page.
LEGAL_HOST = 'cloudflare'   # the move from Netlify is under way (31 October 2026): publish this with it
HOSTS = {
    'netlify': ('Netlify, Inc., 101 2nd Street, San Francisco, CA 94105, United States', '', 'www.netlify.com'),
    'cloudflare': ('Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, United States', '+1 650 319 8930', 'www.cloudflare.com'),
}
# the host the build is laid out for (its functions, storage and settings file). It follows the legal notice, so one word
# moves both; the Netlify layout stays until the move to Cloudflare is done.
DEPLOY_HOST = LEGAL_HOST   # 'cloudflare' or 'netlify'
CF_PROJECT = 'revision-hub-source'   # the Cloudflare Pages project's name (wrangler.toml), as created on 1 November
# the D1 database (reviews, account progress, request counts): Cloudflare → Storage & databases → D1 → create
# "revision-hub", then copy its Database ID here. Empty: the build has no D1 binding, and reviews answer 500 on Cloudflare.
CF_D1_ID = 'a85cb3f3-0e10-4ee6-8bec-7f0583432058'   # created 1 November 2026
# the accounts: Supabase Auth (organisation "EDHEC Revision Website", Free plan, Stockholm), created 2 November 2026.
# The build bakes these into the page (base/progress.js) and the progress function's user check (acct/auth.mjs): no
# Cloudflare variable to keep in step. The key is the publishable one, public by design; the secret key never goes here.
# Empty SUPABASE_URL: the site still works, and every account action says accounts are not available.
SUPABASE_URL = 'https://dpmnavzzpdkyjstwenib.supabase.co'
SUPABASE_KEY = 'sb_publishable_e1Jn1HhB2Kbntyzp4UwJbg_4rHqlZt1'
SHARED_LOGIN = True   # the partner site below uses the same accounts (the user's yes, 2 November 2026): Register says so
def legal_host():
    name, phone, site = HOSTS[LEGAL_HOST]
    return (f'<dt>Host</dt><dd>{name}</dd>' + (f'<dt>Host\'s phone</dt><dd>{phone}</dd>' if phone else '') +
            f'<dt>Host\'s website</dt><dd><a href="https://{site}" target="_blank" rel="noopener noreferrer">{site}</a></dd>')
# the joint project: Revision Hub and a partner's site, gathered on one main page (About the project, in #legal).
# Fill each in when it is known; while one is empty, the page says "To come" in its place.
MAIN_PAGE_URL = 'https://nexusandhub.com/'   # the main page's address (the user's choice, 2 November 2026): Back to Main
                                             # opens it; empty, Back to Main reads "Coming soon" and the page says "To come"
PARTNER_SITE = 'Nexus'                         # the partner site's name
PARTNER_URL = 'https://nexus-revision.com/'    # its address
PARTNER_NAME = 'Christo Czysz'                 # its publisher, as its own legal notice names him
PARTNER_EMAIL = 'christo.czysz@edhec.com'      # the contact its own legal notice gives
def joint():
    esc = lambda s: html.escape(s, quote=True)
    link = lambda url, text: f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(text)}</a>'
    bare = lambda url: url.split('://', 1)[-1].rstrip('/')
    site = (link(PARTNER_URL, f'{PARTNER_SITE} ({bare(PARTNER_URL)})' if PARTNER_SITE else bare(PARTNER_URL)) if PARTNER_URL
            else esc(PARTNER_SITE) or 'To come')
    mail = f'<dt>Its contact</dt><dd>{link("mailto:" + PARTNER_EMAIL, PARTNER_EMAIL)}</dd>' if PARTNER_EMAIL else ''
    return (f'<dt>Main page</dt><dd>{link(MAIN_PAGE_URL, bare(MAIN_PAGE_URL)) if MAIN_PAGE_URL else "To come"}</dd>'
            f'<dt>Partner site</dt><dd>{site}</dd><dt>Its publisher</dt><dd>{esc(PARTNER_NAME) or "To come"}</dd>' + mail)
# Back to Main, in the hub's top-left corner ({{BACK_MAIN}}): a link to the main page, in the same tab; without one, a
# button that reads "Coming soon" and opens nothing
def back_main():
    # inside a hub view the same pill reads Back (hub.js): its home and arrow icons and its words sit one over the other
    icon = ('<i class="bm-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/></svg>'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></i>'
            '<span class="bm-w"><span class="bm-l">Back to Main</span><span class="bm-s" aria-hidden="true">Main</span><span class="bm-b" aria-hidden="true">Back</span></span>')   # the short name where room is short (hub.css)
    return (f'<a class="back-main" id="backMain" href="{html.escape(MAIN_PAGE_URL, quote=True)}">{icon}</a>' if MAIN_PAGE_URL
            else f'<button class="back-main" id="backMain" type="button" aria-disabled="true" title="Coming soon">{icon}</button>')
# the shared login: the notice under Register ({{ACCT_SHARED}}), its line in Your data ({{DATA_SHARED}}), the partner
# that Delete my account names ({{PARTNER_ATTR}}) and its line in the terms of use ({{TERMS_SHARED}}), only while
# SHARED_LOGIN is on. The partner's name is a link of its own, so each text piece around it has its own French line.
def shared_login():
    if not (SHARED_LOGIN and PARTNER_SITE and PARTNER_URL): return '', '', '', ''
    a = f'<a href="{html.escape(PARTNER_URL, quote=True)}" target="_blank" rel="noopener noreferrer">{html.escape(PARTNER_SITE)}</a>'
    return (f'<div class="acct-grow" id="acctShareRow" inert><p class="acct-note"><span>Your account also works on {a}.</span> '
            '<span>It is kept by Zadig Colin with Supabase, in the EU. Each site keeps its own progress.</span></p></div>',
            f' The same account also works on {html.escape(PARTNER_SITE)}, the partner site, which keeps its own results.',
            f' data-partner="{html.escape(PARTNER_SITE, quote=True)}"',
            f'\n          <li>The same account works on {html.escape(PARTNER_SITE)}, the partner site, which has its own terms.</li>')
# the page script and the user check get the project's address and key where their placeholder stands
SUPABASE_SLOT = "{ url: '', key: '' }"
def supabase_slot(code, name):
    assert code.count(SUPABASE_SLOT) == 1, f'{name}: the Supabase placeholder must appear once'
    return code.replace(SUPABASE_SLOT, '{ url: ' + json.dumps(SUPABASE_URL.rstrip('/')) + ', key: ' + json.dumps(SUPABASE_KEY) + ' }')
def analytics():   # counts only after "Accept all" in the cookie pill (RH.cookies, base/cookies.js); the script is not even loaded before
    if not GOATCOUNTER: return ''
    return ('<script>(function(){var on=function(){return window.RH&&RH.cookies&&RH.cookies.analytics()},load=function(){if(!on()||document.querySelector("script[data-goatcounter]"))return;'
            f'var s=document.createElement("script");s.async=true;s.setAttribute("data-goatcounter","https://{GOATCOUNTER}.goatcounter.com/count");s.src="https://gc.zgo.at/count.js";document.head.appendChild(s)}};'
            'load();window.addEventListener("rh:cookies",load);'
            'window.trackEvent=function(p,t){if(!on())return;var n=0,i=setInterval(function(){if(window.goatcounter&&window.goatcounter.count){clearInterval(i);'
            'window.goatcounter.count({path:p,title:t||p,event:true})}else if(++n>50)clearInterval(i)},100)}})();</script>')
OUT = ROOT / 'website' / ('revision-hub' if DEPLOY_HOST == 'cloudflare' else 'revision-hub-netlify')
HUB_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>'
SITES = [
  ('accounting.html', 'fa/site/h_head.html', ['fa/site/' + x for x in ['f1_data.js','f2_engine.js','f3_views.js','f4_cases.js','f5_casedata.js','f6_full.js']],
   'Financial Accounting: the rules chapter by chapter, thirteen full exam-style cases scored out of 100%, spot the error and an exam-format MCQ.', '%231f6b45', 'A'),
  # Business Software: Word and Excel are one page built twice; {{APP}} {{NAME}} {{COLOR}} {{EMU_CSS}} are filled in for
  # each, and each page carries only its own software (the test engine, then its emulator and its question bank)
  ('word.html', 'bs/site/b_head.html', ['bs/site/' + x for x in ['b1_data.js', 'b3_adapt.js', 'w1_model.js', 'w0_icons.js', 'w2_ui.js', 'w3_bank.js', 'b4_test.js', 'b2_app.js']],
   'Word for the TOSA: questions and tasks in a Word that runs in the browser, in the format of the exam (35 questions, 1 hour).', '%232b5fc4', 'W',
   {'APP': 'word', 'NAME': 'Word', 'COLOR': '#2b5fc4', 'EMU_CSS': (ROOT / 'bs' / 'site' / 'wd.css').read_text(encoding='utf-8')}),
  ('excel.html', 'bs/site/b_head.html', ['bs/site/' + x for x in ['b1_data.js', 'b3_adapt.js', 'x1_engine.js', 'x2_ui.js', 'x3_bank.js', 'x4_univer.js', 'b4_test.js', 'b2_app.js']],
   'Excel for the TOSA: questions and tasks in an Excel that runs in the browser, in the format of the exam (35 questions, 1 hour).', '%23107c41', 'X',
   {'APP': 'excel', 'NAME': 'Excel', 'COLOR': '#107c41', 'EMU_CSS': (ROOT / 'bs' / 'site' / 'xl.css').read_text(encoding='utf-8')}),
  ('macro.html', 'macro/site/m_head.html', ['macro/site/' + x for x in ['m1_data.js', 'm2_hints.js', 'm2_exam.js', 'm3_app.js']],
   'Macroeconomics: chapters 2 to 8 of Business Economics in Learn, an MCQ and the final exam, in its format, with new numbers every time.', '%23b07a10', 'M'),
  ('polsci.html', 'pol/site/p_head.html', ['pol/site/' + x for x in ['p1_data.js', 'p3_app.js']],
   'Political Science: young people\'s relationship with politics, what "politics" and "political science" are, and the concepts of state, government, nation, power, authority and legitimacy, in Learn, Explain and an MCQ.', '%233d5cff', 'P'),
]
ASK = {  # course id, display name, example questions for the Ask AI panel
  'accounting.html': ('fa', 'Financial Accounting', ['How do I record a sale on credit with VAT?', 'Quelle est la différence entre Input VAT et Output VAT ?', 'How do I calculate monthly depreciation?']),
  'macro.html': ('macro', 'Macroeconomics', ['How does the Keynesian multiplier work?', 'Quelle est la différence entre PIB nominal et PIB réel ?', 'Why is the APC falling when income rises?']),
  'polsci.html': ('pol', 'Political Science', ['What is the substitution thesis?', 'Quelle est la différence entre un État et une nation ?', 'What is the difference between power and authority?']),
}
def wrangler_toml():
    d1 = (f'[[d1_databases]]\nbinding = "DB"\ndatabase_name = "revision-hub"\ndatabase_id = "{CF_D1_ID}"\n' if CF_D1_ID else
          '# no [[d1_databases]] yet: set CF_D1_ID in build_site.py (until then reviews and progress cannot be stored)\n')
    return f'''# Cloudflare Pages settings for the revision sites, written by build_site.py: change them there, then rebuild.
# With this file, the project's settings and bindings come from here, not from the dashboard.
name = "{CF_PROJECT}"
pages_build_output_dir = "public"
compatibility_date = "2025-09-01"

# D1, bound as DB: the reviews, the account progress and the per-IP request counts (the functions make the tables)
{d1}
# Secrets go in the dashboard (Settings > Variables and Secrets, type Secret), never here: GEMINI_API_KEY and GROQ_API_KEY
# (Ask AI, Explain: Gemini first, Groq when it fails) and REVIEWS_ADMIN_KEY (deleting reviews, 12+ characters). The
# accounts' Supabase address and publishable key need no variable: the build writes them into the functions (SUPABASE_URL, SUPABASE_KEY in build_site.py).
'''
NETLIFY_TOML = '''# Netlify settings for the revision sites
[build]
  publish = "public"
  functions = "netlify/functions"

[build.environment]
  NODE_VERSION = "22"
'''
PACKAGE_JSON = '''{
  "name": "revision-hub",
  "private": true,
  "description": "Revision sites: Netlify Functions for Ask AI, reviews and account progress",
  "dependencies": {
    "@netlify/blobs": "11.1.2"
  }
}
'''
I18N_LANGS = ['fr']   # dictionaries in i18n/out/ (also ready: es it ko zh nl tr ar)
I18N_VER = '1'   # the dictionaries' version (the pages fetch and keep them under it): build() sets it from their content
I18N_ON = True   # English / French switch on every page (French dictionary in i18n/out/fr.json)
# a page loads the core dictionary plus its course's (i18n/fr-<part>.json): the files of i18n/fr/ by number, 10 core, 20-60 fa, 70-73 bs, 80 macro, 85 pol
I18N_PAGE_PART = {'accounting.html': 'fa', 'word.html': 'bs', 'excel.html': 'bs', 'macro.html': 'macro', 'polsci.html': 'pol'}
def i18n_part(name): return 'core' if name < '20' else 'fa' if name < '70' else 'bs' if name < '80' else 'macro' if name < '85' else 'pol'
def i18n_block(page=''):
    if not I18N_ON: return ''
    css = (ROOT / 'i18n' / 'i18n.css').read_text(encoding='utf-8'); js = (ROOT / 'i18n' / 'i18n.js').read_text(encoding='utf-8')
    parts = 'core,' + I18N_PAGE_PART[page] if page in I18N_PAGE_PART else 'core'
    return f'<style data-i18n>\n{css}</style>\n<script data-i18n data-ver="{I18N_VER}" data-parts="{parts}">\n{js}</script>\n'
def fb_block(mode, course):
    css = (ROOT / 'fb' / 'feedback.css').read_text(encoding='utf-8'); js = (ROOT / 'fb' / 'feedback.js').read_text(encoding='utf-8')
    return f'<style data-fb>\n{css}</style>\n<script data-fb data-mode="{mode}" data-course="{course}">\n{js}</script>\n'
def ask_block(out):
    cid, name, ex = ASK[out]
    css = (ROOT / 'ask' / 'ask.css').read_text(encoding='utf-8'); js = (ROOT / 'ask' / 'ask_client.js').read_text(encoding='utf-8')
    return (f'<style data-ask>\n{css}</style>\n<script data-ask data-course="{cid}" data-name="{html.escape(name)}" data-examples="{html.escape(json.dumps(ex, ensure_ascii=False))}">\n{js}</script>\n')
RH_PAGES = {'index.html', 'accounting.html', 'word.html', 'excel.html', 'macro.html', 'polsci.html'}   # pages already on the liquid-glass base (<html class="rh">); the others keep their old look until migrated
RH_FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
            '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&display=swap">\n')
def base_block(out):
    css = (ROOT / 'base' / 'base.css').read_text(encoding='utf-8')
    js = (ROOT / 'base' / 'base.js').read_text(encoding='utf-8') + supabase_slot((ROOT / 'base' / 'progress.js').read_text(encoding='utf-8'), 'base/progress.js')
    ck_css = (ROOT / 'base' / 'cookies.css').read_text(encoding='utf-8'); ck_js = (ROOT / 'base' / 'cookies.js').read_text(encoding='utf-8')   # the cookie pill, on every page
    vo = ''   # the Listen bar (base/voice.js), on the Learn views of Macroeconomics and Political Science only
    if out in ('macro.html', 'polsci.html'): vo = '<style data-voice>\n' + (ROOT / 'base' / 'voice.css').read_text(encoding='utf-8') + '</style>\n<script data-voice>\n' + (ROOT / 'base' / 'voice.js').read_text(encoding='utf-8') + '</script>\n'
    return f'<style data-base>\n{css}{ck_css}</style>\n<script data-base>\n{js}</script>\n<script data-cookies>\n{ck_js}</script>\n' + vo + (RH_FONTS if out in RH_PAGES else '')
# the last element of every page's body, after all its scripts: after a change of language the browser holds the first
# paint until it is read (base.js), so the English / French morph starts from the whole page, translated
END = '<i id="rh-end" hidden></i>\n'
def html_tag(out):
    return '<html lang="en" class="rh">' if out in RH_PAGES else '<html lang="en">'
def icon(color, letter):
    return ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='" + color +
            "'/%3E%3Ctext x='32' y='44' font-family='Arial,sans-serif' font-size='34' font-weight='700' text-anchor='middle' fill='%23fff'%3E" + letter + "%3C/text%3E%3C/svg%3E")
def hub_icon():   # hub/icon.svg as a data: URL, single quotes so it sits in href="…" (# stays encoded: it would end the URL)
    svg = re.sub(r'<!--.*?-->|\n\s*', '', (ROOT / 'hub' / 'icon.svg').read_text(encoding='utf-8'), flags=re.S).replace('"', "'")
    return 'data:image/svg+xml,' + urllib.parse.quote(svg, safe=" '=:/.,-()")
OWNED = ('public', 'functions', 'wrangler.toml', 'netlify', 'netlify.toml', 'package.json')   # what the build writes, for either host
def BUILT(f):  # files produced by this build (skips .git, node_modules, .netlify, .wrangler)
    return f.relative_to(OUT).parts[0] in OWNED
# The server side: one host-neutral module per function (ask/ask.mjs, ask/grade.mjs with their AI call ask/groq.mjs,
# fb/reviews.mjs, acct/progress.mjs with its user check acct/auth.mjs), wrapped by the host's own functions and storage (host/cloudflare/, host/netlify/).
SHARED = ['ask/groq.mjs', 'ask/ask.mjs', 'ask/grade.mjs', 'ask/exam.mjs', 'ask/exam_rubric.mjs', 'fb/reviews.mjs', 'acct/progress.mjs', 'acct/auth.mjs', 'acct/stats.mjs']
def copy_shared(f, lib):   # the user check gets the Supabase project baked in; the others are copied as they are
    if f == 'acct/auth.mjs': (lib / 'auth.mjs').write_text(supabase_slot((ROOT / f).read_text(encoding='utf-8'), f), encoding='utf-8', newline='\n')
    else: shutil.copy(ROOT / f, lib)
def functions():
    if DEPLOY_HOST == 'cloudflare':   # Pages Functions: functions/api/<name>.mjs answers /api/<name>; _lib/ holds no routes
        LIB = OUT / 'functions' / '_lib'; API = OUT / 'functions' / 'api'
        LIB.mkdir(parents=True); API.mkdir()
        for f in SHARED + ['host/cloudflare/d1.mjs']: copy_shared(f, LIB)
        for f in sorted((ROOT / 'host' / 'cloudflare' / 'api').glob('*.mjs')): shutil.copy(f, API)
        (OUT / 'wrangler.toml').write_text(wrangler_toml(), encoding='utf-8', newline='\n')
        if not CF_D1_ID: print('note: CF_D1_ID is empty, so wrangler.toml has no D1 binding: reviews and progress will not work on Cloudflare yet')
    else:   # Netlify Functions: netlify/functions/<name>/<name>.mjs, their shared modules in netlify/lib/
        LIB = OUT / 'netlify' / 'lib'; LIB.mkdir(parents=True)
        for f in SHARED + ['host/netlify/blobs.mjs']: copy_shared(f, LIB)
        for name in ['ask', 'grade', 'reviews', 'progress']:
            fn = OUT / 'netlify' / 'functions' / name; fn.mkdir(parents=True); shutil.copy(ROOT / 'host' / 'netlify' / f'{name}.mjs', fn)
        (OUT / 'netlify.toml').write_text(NETLIFY_TOML, encoding='utf-8', newline='\n')
        (OUT / 'package.json').write_text(PACKAGE_JSON, encoding='utf-8', newline='\n')
    subprocess.run(['node', str(ROOT / 'ask' / 'kb_build.js'), str(LIB / 'kb.mjs')], check=True)   # Ask AI's course notes, Explain's rubric
def build():
    assert DEPLOY_HOST in ('cloudflare', 'netlify'), DEPLOY_HOST
    # clear only what the build owns (both hosts' layouts), so a git clone in OUT (its .git folder) survives
    OUT.mkdir(parents=True, exist_ok=True)
    for name in OWNED:
        if (OUT / name).is_dir(): shutil.rmtree(OUT / name)
        elif (OUT / name).exists(): (OUT / name).unlink()
    PUB = OUT / 'public'; PUB.mkdir(parents=True)
    supa = SUPABASE_URL.split('://', 1)[-1].strip('/')
    # report-only for the script policy: the pages are one inline script, and Excel's spreadsheet is checked before this is enforced
    (PUB / '_headers').write_text('\n'.join([
        '/*',
        '  X-Frame-Options: DENY',
        '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
        '  X-Content-Type-Options: nosniff',
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
        "  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' 'unsafe-inline'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; "
        "img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://" + supa + "; "
        "worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
        '',
    ]), encoding='utf-8', newline='\n')
    functions()
    if I18N_ON:
        (PUB / 'i18n').mkdir(); dicts = []
        for lg in I18N_LANGS:
            # the dictionary, split by area in i18n/<lang>/*.txt (merged in name order): one "english||translation" pair
            # per line; {0} {1}… stand for numbers and names; a line starting with '# ' (with a space) is a comment.
            # (i18n/out/ holds the 2025 interface-only dictionaries; they are no longer used.)
            d = {}; groups = {}   # groups: the areas each key is written in
            for part in sorted((ROOT / 'i18n' / lg).glob('*.txt')) if (ROOT / 'i18n' / lg).is_dir() else []:
                for k, line in enumerate(part.read_text(encoding='utf-8').splitlines(), 1):
                    if not line.strip() or line.startswith('# ') or line.strip() == '#': continue   # '# ' starts a comment; #N/A… is text
                    en, _, tr = line.partition('||')
                    if not tr.strip(): raise SystemExit(f'{part.name}:{k}: no || between the English and the translation')
                    d[en.strip()] = tr.strip(); groups.setdefault(en.strip(), set()).add(i18n_part(part.name))
            dicts.append(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
            (PUB / 'i18n' / f'{lg}.json').write_text(dicts[-1], encoding='utf-8')   # the whole dictionary (tests/french_ui_test.py reads it)
            # one file per area, each key with its final value in the whole dictionary's order; a key written in several areas, and every pattern ({0} {1}…, which can match any page's text), goes to core
            for g in ('core', 'fa', 'bs', 'macro', 'pol'):
                dicts.append(json.dumps({k: v for k, v in d.items() if (next(iter(groups[k])) if len(groups[k]) == 1 and not re.search(r'\{\d\}', k) else 'core') == g}, ensure_ascii=False, separators=(',', ':')))
                (PUB / 'i18n' / f'{lg}-{g}.json').write_text(dicts[-1], encoding='utf-8')
        # a version from the content, not the time: a rebuild with the same dictionaries writes the same pages, so committing
        # it starts no Cloudflare deploy; a changed dictionary gets a new version, which browsers fetch again
        global I18N_VER; I18N_VER = hashlib.sha1(''.join(dicts).encode('utf-8')).hexdigest()[:12]
    shutil.copy(ROOT / 'fb' / 'reviews-admin.html', PUB / 'reviews-admin.html')
    (PUB / 'intro').mkdir(); shutil.copy(ROOT / 'hub' / 'intro' / 'revision-hub-intro.mp4', PUB / 'intro' / 'revision-hub-intro.mp4')   # the hub's opening video (hub/intro.js)
    if (ROOT / 'course-audio').is_dir(): shutil.copytree(ROOT / 'course-audio', PUB / 'audio')   # the spoken Learn chapters (Listen bar; made with tools/voice/)
    # Univer (Apache-2.0), the spreadsheet of the Excel tasks: bundled from node_modules (npm install), served from the site
    # itself (no CDN), loaded by excel.html only when a task needs it
    VEND = PUB / 'vendor'; VEND.mkdir()
    subprocess.run(['node', str(ROOT / 'node_modules' / 'esbuild' / 'bin' / 'esbuild'), str(ROOT / 'bs' / 'univer' / 'entry.js'), '--bundle', '--minify', '--format=iife', '--target=es2020',
                    '--define:process.env.NODE_ENV="production"', '--log-level=warning', '--legal-comments=none', f'--outfile={VEND / "univer.js"}'], check=True, cwd=ROOT)
    (VEND / 'univer-LICENSE.txt').write_text('Univer (https://github.com/dream-num/univer), bundled in univer.js and univer.css.\n\n'
        + (ROOT / 'node_modules' / '@univerjs' / 'core' / 'LICENSE').read_text(encoding='utf-8'), encoding='utf-8', newline='\n')
    for out, head, js, desc, color, letter, *fill in SITES:
        h = (ROOT / head).read_text(encoding='utf-8'); code = ''.join((ROOT / f).read_text(encoding='utf-8') for f in js)
        for k, v in (fill[0] if fill else {}).items(): h = h.replace('{{' + k + '}}', v); code = code.replace('{{' + k + '}}', v)
        cut = h.index('<header class="top')
        headpart, body = h[:cut], h[cut:]
        title = headpart.split('<title>')[1].split('</title>')[0]
        if out not in RH_PAGES:   # pages on the base have their own "All courses" pill in the top bar
            o = '<span class="topbtns">'; assert body.count(o) == 1
            body = body.replace(o, o + f'<a class="themebtn hubbtn" href="./" data-hub aria-label="All courses">{HUB_ICON}<span class="sb-t">All courses</span></a>')
        meta = ('<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
                f'<meta name="description" content="{desc}"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">'
                f'<link rel="icon" href="{icon(color, letter)}">'
                '<style>@media (max-width:400px){#themeBtn{font-size:0!important;padding:5px 9px!important;line-height:1}#themeBtn::before{content:"\\25D0";font-size:.95rem}}</style>')
        page = '<!doctype html>\n' + html_tag(out) + '\n<head>\n' + meta + base_block(out) + analytics() + '\n' + headpart + i18n_block(out) + '</head>\n<body>\n' + body + '<script data-site>\n' + code + '</script>\n' + (ask_block(out) + fb_block('site', ASK[out][0]) if out in ASK else '') + END + '</body>\n</html>\n'
        (PUB / out).write_text(page, encoding='utf-8', newline='\n')
    today = datetime.date.today()
    hub = (ROOT / 'hub_template.html').read_text(encoding='utf-8')
    assert hub.count('<html lang="en">') == 1 and hub.count('<meta charset="utf-8">') == 1
    hub = hub.replace('<html lang="en">', html_tag('index.html')).replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + base_block('index.html'))
    for part in ('css', 'js'):   # the room's own styles and script (hub/hub.css, hub/hub.js)
        key = '{{HUB_' + part.upper() + '}}'; assert hub.count(key) == 1
        hub = hub.replace(key, (ROOT / 'hub' / f'hub.{part}').read_text(encoding='utf-8'))
    intro = ''   # the opening video: its style and its script, in the head so it covers the page from the first paint (hub/intro.js)
    for tag, ext in (('style', 'css'), ('script', 'js')): intro += '<' + tag + '>\n' + (ROOT / 'hub' / ('intro.' + ext)).read_text(encoding='utf-8') + '</' + tag + '>\n'
    # the video's address carries its own hash, so a new video is fetched at once (browsers keep the old one for 4 hours)
    vid = 'intro/revision-hub-intro.mp4'; ver = hashlib.md5((ROOT / 'hub' / vid).read_bytes()).hexdigest()[:8]
    assert intro.count("'" + vid + "'") == 1; intro = intro.replace("'" + vid + "'", f"'{vid}?v={ver}'")
    assert hub.count('{{INTRO}}') == 1; hub = hub.replace('{{INTRO}}', intro)
    for key, v in zip(('{{ACCT_SHARED}}', '{{DATA_SHARED}}', '{{PARTNER_ATTR}}', '{{TERMS_SHARED}}', '{{BACK_MAIN}}'), shared_login() + (back_main(),)):
        assert hub.count(key) == 1, key; hub = hub.replace(key, v)
    assert hub.count('{{MAIN_URL}}') == 1; hub = hub.replace('{{MAIN_URL}}', html.escape(MAIN_PAGE_URL, quote=True))   # About's Visit Nexus Hub pill
    hub = hub.replace('{{UPDATED}}', f'{today.day} {today.strftime("%B %Y")}').replace('{{ICON}}', hub_icon()).replace('{{YEAR}}', str(today.year)).replace('{{HOST}}', legal_host()).replace('{{JOINT}}', joint()).replace('</head>', analytics() + i18n_block() + '</head>').replace('</body>', fb_block('hub', 'all') + END + '</body>')
    (PUB / 'index.html').write_text(hub, encoding='utf-8', newline='\n')
    z = OUT.with_name(OUT.name + '.zip')
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(OUT.rglob('*')):
            if f.is_file() and not BUILT(f): continue
            if f.is_file(): zf.write(f, 'revision-hub/' + f.relative_to(OUT).as_posix())
    print('built', sorted(f.relative_to(OUT).as_posix() for f in OUT.rglob('*') if f.is_file() and BUILT(f)), z.stat().st_size, 'bytes zip')
build()
