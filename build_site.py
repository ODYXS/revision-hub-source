"""Build the hostable website folder: index.html (hub) + accounting.html + word.html + excel.html + macro.html + polsci.html

Usage: python build_site.py   (needs Python 3.10+, Node.js on PATH and `npm install` done once: the build bundles Univer)
Output: website/revision-hub/ = public/ (the pages), functions/ (the Pages Functions), wrangler.toml.
  It is committed in this repo: Cloudflare Pages deploys it (its Root directory) on a push to main.
  A zip of the same folder is written beside it (website/revision-hub.zip, not committed).
"""
import datetime, hashlib, html, importlib.util, json, pathlib, re, shutil, subprocess, urllib.parse, zipfile
ROOT = pathlib.Path(__file__).parent
# ---- settings: fill these in, then rebuild ----
GOATCOUNTER = ''   # your GoatCounter code, e.g. 'zadig-revision'  (turns on the private visitor dashboard)
# the host named in the hub's Legal information (#legal): moving the site to another host is this one word.
# Each host: its name and postal address, its phone ('' when it publishes none) and its website, from its own privacy page.
LEGAL_HOST = 'cloudflare'   # named in the hub's Legal information
HOSTS = {
    'cloudflare': ('Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, United States', '+1 650 319 8930', 'www.cloudflare.com'),
}
CF_PROJECT = 'revision-hub-source'   # the Cloudflare Pages project's name (wrangler.toml), as created on 1 November
# the D1 database (reviews, account progress, request counts): Cloudflare → Storage & databases → D1 → create
# "revision-hub", then copy its Database ID here. Empty: the build has no D1 binding, and reviews answer 500 on Cloudflare.
CF_D1_ID = 'a85cb3f3-0e10-4ee6-8bec-7f0583432058'   # created 1 November 2026
# the accounts: Supabase Auth (organisation "EDHEC Revision Website", Free plan, Stockholm), created 2 November 2026.
# The build bakes these into the page (base/progress.js) and the progress function's user check (acct/auth.mjs): no
# Cloudflare variable to keep in step. The key is the publishable one, public by design; the secret key never goes here.
# Empty SUPABASE_URL: the site still works, and every account action says accounts are not available.
SUPABASE_URL = 'https://dpmnavzzpdkyjstwenib.supabase.co'
# Web push for new big updates (acct/push.mjs): the PUBLIC half of the VAPID key pair, safe to publish. The private half is the
# Cloudflare secret VAPID_PRIVATE (a JWK) and never goes in a file. Empty: the Notify button stays hidden.
VAPID_PUBLIC = 'BMaSnd3l76YXHOmgbVZ8oAUajYNQ1HlsG2CHgwZH64Maclbdrva0fRd_UFdgpTpT7Ispobn943jzWosHC_VT45Q'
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
    icon = ('<i class="bm-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 21V13C15 12.7348 14.8946 12.4804 14.7071 12.2929C14.5196 12.1054 14.2652 12 14 12H10C9.73478 12 9.48043 12.1054 9.29289 12.2929C9.10536 12.4804 9 12.7348 9 13V21M3 9.99999C2.99993 9.70906 3.06333 9.42161 3.18579 9.15771C3.30824 8.8938 3.4868 8.65979 3.709 8.47199L10.709 2.47199C11.07 2.1669 11.5274 1.99951 12 1.99951C12.4726 1.99951 12.93 2.1669 13.291 2.47199L20.291 8.47199C20.5132 8.65979 20.6918 8.8938 20.8142 9.15771C20.9367 9.42161 21.0001 9.70906 21 9.99999V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V9.99999Z"/></svg>'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18L9 12L15 6"/></svg></i>'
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
OUT = ROOT / 'website' / 'revision-hub'
HUB_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>'
SITES = [
  ('accounting.html', 'fa/site/h_head.html', ['fa/site/' + x for x in ['f1_data.js','f1b_sheet.js','f2_engine.js','f3_views.js','f4_cases.js','f5_casedata.js','f6a_finals.js','f6_full.js','f7_bg.js']],
   'Financial Accounting: the rules chapter by chapter, thirteen full exam-style cases scored out of 100%, spot the error and an exam-format MCQ.', '%231f6b45', 'A'),
  # Business Software: Word and Excel are one page built twice; {{APP}} {{NAME}} {{COLOR}} {{EMU_CSS}} are filled in for
  # each, and each page carries only its own software (the test engine, then its emulator and its question bank)
  ('word.html', 'bs/site/b_head.html', ['bs/site/' + x for x in ['b1_data.js', 'b3_adapt.js', 'w1_model.js', 'w0_icons.js', 'w2_ui.js', 'w3_bank.js', 'b4_test.js', 'b6_learn.js', 'b7_sheet.js', 'b2_app.js', 'b0_word_img.js', 'b0_bg.js']],
   'Word for the TOSA: questions and tasks in a Word that runs in the browser, in the format of the exam (35 questions, 1 hour).', '%232b5fc4', 'W',
   {'APP': 'word', 'NAME': 'Word', 'COLOR': '#2b5fc4', 'EMU_CSS': (ROOT / 'bs' / 'site' / 'wd.css').read_text(encoding='utf-8')}),
  ('excel.html', 'bs/site/b_head.html', ['bs/site/' + x for x in ['b1_data.js', 'b3_adapt.js', 'x1_engine.js', 'x2_ui.js', 'x3_bank.js', 'x4_univer.js', 'b4_test.js', 'b6_learn.js', 'b7_sheet.js', 'b2_app.js', 'b0_excel_img.js', 'b0_bg.js']],
   'Excel for the TOSA: questions and tasks in an Excel that runs in the browser, in the format of the exam (35 questions, 1 hour).', '%23107c41', 'X',
   {'APP': 'excel', 'NAME': 'Excel', 'COLOR': '#107c41', 'EMU_CSS': (ROOT / 'bs' / 'site' / 'xl.css').read_text(encoding='utf-8')}),
  ('macro.html', 'macro/site/m_head.html', ['macro/site/' + x for x in ['m1_data.js', 'm1_sheet.js', 'm2_hints.js', 'm2_exam.js', 'm4_bg.js', 'm3_app.js']],
   'Macroeconomics: chapters 2 to 8 of Business Economics in Learn, an MCQ and the final exam, in its format, with new numbers every time.', '%23b07a10', 'M'),
  ('polsci.html', 'pol/site/p_head.html', ['pol/site/' + x for x in ['p1_data.js', 'p1b_sheet.js', 'p2_exam.js', 'p2b_exam_more.js', 'p4_hemicycle.js', 'p5_bg.js', 'p3_app.js']],
   'Political Science I: sessions 1 to 5 and 7 to 9 of the course in Learn (ideology, liberalism, conservatism included), an MCQ, Explain and the final exam, in the format of the mock exam.', '%233d5cff', 'P'),
  ('spanish.html', 'esp/site/e_head.html', ['esp/site/' + x for x in ['e1a_texts.js', 'e1b_vocab.js', 'e1c_units.js', 'e1f_sheet.js', 'e1d_quiz.js', 'e2_numbers.js', 'e4_photo.js', 'e5_bg.js', 'e3_app.js']],
   'Spanish for business, BBA 1, Intermediate: the course texts, vocabulary and numbers in Learn, MCQ, language and reading exercises, a short essay and a timed exam.', '%23e0552b', 'S'),
]
ASK = {  # course id, display name, two example questions for the Ask AI panel in English and in French
  'accounting.html': ('fa', 'Financial Accounting', {'en': ['How do I record a credit sale with VAT?', 'How do Input VAT and Output VAT differ?'], 'fr': ['Comment noter une vente à crédit avec TVA ?', 'Input VAT, Output VAT : quelle différence ?']}),
  'macro.html': ('macro', 'Macroeconomics', {'en': ['How does the Keynesian multiplier work?', 'How do nominal and real GDP differ?'], 'fr': ['Comment marche le multiplicateur keynésien ?', 'PIB nominal, PIB réel : quelle différence ?']}),
  'word.html': ('word', 'Word', {'en': ['How do I build a table of contents?', 'How do page and section breaks differ?'], 'fr': ['Comment créer une table des matières ?', 'Saut de page, de section : quelle différence ?']}),
  'excel.html': ('excel', 'Excel', {'en': ['How do I build a PivotTable?', 'How do I lock a cell with the dollar sign?'], 'fr': ['Comment créer un tableau croisé dynamique ?', 'Comment fixer une cellule avec le dollar ?']}),
  'spanish.html': ('spa', 'Spanish', {'en': ['How do negocio and empresa differ?', 'How do I write 2,001 euros in Spanish?'], 'fr': ['Negocio, empresa : quelle différence ?', 'Comment écrire 2 001 euros en espagnol ?']}),
  'polsci.html': ('pol', 'Political Science', {'en': ['What is the substitution thesis?', 'How do a state and a nation differ?'], 'fr': ["Qu'est-ce que la thèse de la substitution ?", 'État, nation : quelle différence ?']}),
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
def dock_block(out):   # the study dock (dock/), on every course page, after Ask AI: the search bar (find.js) first; it moves Ask AI's button into its row
    css = (ROOT / 'dock' / 'dock.css').read_text(encoding='utf-8'); find, js = ((ROOT / 'dock' / f).read_text(encoding='utf-8') for f in ('find.js', 'dock.js'))
    return f'<style data-dock>\n{css}</style>\n<script data-dock data-page="{out[:-5]}">\n{find}</script>\n<script data-dock data-page="{out[:-5]}">\n{js}</script>\n'
RH_PAGES = {'index.html', 'accounting.html', 'word.html', 'excel.html', 'macro.html', 'polsci.html', 'spanish.html'}   # pages already on the liquid-glass base (<html class="rh">); the others keep their old look until migrated
RH_FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
            '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&display=swap">\n')
SKIN_PAGES = ('accounting.html', 'word.html', 'excel.html', 'macro.html')   # take base/skin.css (the Political Science look, shared); polsci.html carries its own copy in p_head.html
MACRO_FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,900'
               '&family=Familjen+Grotesk:wght@400..700&family=JetBrains+Mono:wght@400..600&display=swap">\n')   # the Macroeconomics page only: headings, text, small labels
def base_block(out):
    css = (ROOT / 'base' / 'base.css').read_text(encoding='utf-8')
    js = (ROOT / 'base' / 'base.js').read_text(encoding='utf-8') + supabase_slot((ROOT / 'base' / 'progress.js').read_text(encoding='utf-8'), 'base/progress.js')
    if out in SKIN_PAGES: css += (ROOT / 'base' / 'skin.css').read_text(encoding='utf-8')
    ck_css = (ROOT / 'base' / 'cookies.css').read_text(encoding='utf-8'); ck_js = (ROOT / 'base' / 'cookies.js').read_text(encoding='utf-8')   # the cookie pill, on every page
    vo = ''   # the Listen bar (base/voice.js), on the Learn views of Macroeconomics, Political Science and Financial Accounting only
    if out in ('macro.html', 'polsci.html', 'accounting.html'): vo = '<style data-voice>\n' + (ROOT / 'base' / 'voice.css').read_text(encoding='utf-8') + '</style>\n<script data-voice>\n' + (ROOT / 'base' / 'voice.js').read_text(encoding='utf-8') + '</script>\n'
    lk = ''   # the Learn kit (base/learnkit.js): a tick and an Ask AI strip on each Learn section, progress from the ticks (every course)
    if out in ('macro.html', 'polsci.html', 'accounting.html', 'word.html', 'excel.html', 'spanish.html'): lk = '<style data-learnkit>\n' + (ROOT / 'base' / 'learnkit.css').read_text(encoding='utf-8') + '</style>\n<script data-learnkit>\n' + (ROOT / 'base' / 'learnkit.js').read_text(encoding='utf-8') + '</script>\n'
    return f'<style data-base>\n{css}{ck_css}</style>\n<script data-base>\n{js}</script>\n<script data-cookies>\n{ck_js}</script>\n' + vo + lk + (RH_FONTS if out in RH_PAGES else '') + (MACRO_FONTS if out in SKIN_PAGES + ('polsci.html', 'spanish.html', 'index.html') else '')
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
OWNED = ('public', 'functions', 'wrangler.toml')   # what the build writes into website/revision-hub
def BUILT(f):  # files produced by this build (skips .git, node_modules and .wrangler)
    return f.relative_to(OUT).parts[0] in OWNED
# The server side: one host-neutral module per function (ask/ask.mjs, ask/grade.mjs with their AI call ask/groq.mjs,
# fb/reviews.mjs, acct/progress.mjs with its user check acct/auth.mjs), wrapped by the Cloudflare functions and D1 (host/cloudflare/).
SHARED = ['ask/groq.mjs', 'ask/ask.mjs', 'ask/say.mjs', 'ask/grade.mjs', 'ask/exam.mjs', 'ask/exam_rubric.mjs', 'ask/exam_pol_rubric.mjs', 'ask/exam_pol_rubric_more.mjs', 'fb/reviews.mjs', 'acct/progress.mjs', 'acct/auth.mjs', 'acct/stats.mjs', 'acct/push.mjs']
def copy_shared(f, lib):   # the user check gets the Supabase project baked in; the others are copied as they are
    if f == 'acct/push.mjs': (lib / 'push.mjs').write_text((ROOT / f).read_text(encoding='utf-8').replace("const VAPID_PUBLIC = '';", "const VAPID_PUBLIC = " + json.dumps(VAPID_PUBLIC) + ";", 1), encoding='utf-8', newline='\n')
    elif f == 'acct/auth.mjs': (lib / 'auth.mjs').write_text(supabase_slot((ROOT / f).read_text(encoding='utf-8'), f), encoding='utf-8', newline='\n')
    else: shutil.copy(ROOT / f, lib)
def functions():
    # Pages Functions: functions/api/<name>.mjs answers /api/<name>; _lib/ holds no routes
    LIB = OUT / 'functions' / '_lib'; API = OUT / 'functions' / 'api'
    LIB.mkdir(parents=True); API.mkdir()
    for f in SHARED + ['host/cloudflare/d1.mjs']: copy_shared(f, LIB)
    for f in sorted((ROOT / 'host' / 'cloudflare' / 'api').glob('*.mjs')): shutil.copy(f, API)
    (OUT / 'wrangler.toml').write_text(wrangler_toml(), encoding='utf-8', newline='\n')
    if not CF_D1_ID: print('note: CF_D1_ID is empty, so wrangler.toml has no D1 binding: reviews and progress will not work on Cloudflare yet')
    subprocess.run(['node', str(ROOT / 'ask' / 'kb_build.js'), str(LIB / 'kb.mjs')], check=True)   # Ask AI's course notes, Explain's rubric
# the patch notes as a page of their own (13 December 2026): a course page opens it in a dialog (base.js, the Updates button), so
# a visitor reads them without leaving the course. The same card as the hub's, from the same template and the same CSS.
def doc_embed(PUB, kind):   # kind: 'pn' (patch notes -> patches.html) or 'lg' (Legal information -> legal-embed.html)
    tpl = (ROOT / 'hub_template.html').read_text(encoding='utf-8')
    css = (ROOT / 'hub' / 'hub.css').read_text(encoding='utf-8').replace('\r\n', '\n')
    if kind == 'pn':
        card = tpl[tpl.index('<!--PN-START-->') + len('<!--PN-START-->'):tpl.index('<!--PN-END-->')].replace(' data-anim', '')
        card = re.sub(r'<div class="pn-notify".*?</div>\s*</div>', '', card, count=1, flags=re.S)   # the notification switch lives on the hub
        a = css.index('.pn-card{'); b = css.index('\n', css.index('.pn-toggle[aria-expanded="true"]'))
        h0 = css.index('.about-head{'); h1 = css.index('\n', css.index('.eyebrow i{'))
        pn_css = css[h0:h1] + '\n' + css[a:b]   # the card's heading block, then the notes
        title, fname, xcss = 'Patch notes', 'patches.html', ''
        xjs = ("{ const f = new Intl.DateTimeFormat(document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); document.querySelectorAll('.pn time[datetime]').forEach(t => { t.textContent = f.format(new Date(t.dateTime + 'T12:00:00Z')); }); }\n"
               "{ const b = document.getElementById('pnToggle'), f = document.getElementById('pnOlder'); if (b && f) b.addEventListener('click', () => { const on = !f.classList.contains('open'); f.classList.toggle('open', on); f.inert = !on; b.setAttribute('aria-expanded', String(on)); if (on) setTimeout(() => scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 60); }); }\n")
    else:
        card = tpl[tpl.index('<!--LG-START-->') + len('<!--LG-START-->'):tpl.index('<!--LG-END-->')].replace(' data-anim', '')
        card = re.sub(r'<div class="ai-note".*?</div>\s*', '', card, count=1, flags=re.S)   # the notice for automated agents stays on the hub
        for k, v in list(zip(('{{ACCT_SHARED}}', '{{DATA_SHARED}}', '{{PARTNER_ATTR}}', '{{TERMS_SHARED}}'), shared_login())) + [('{{JOINT}}', joint()), ('{{HOST}}', legal_host()), ('{{YEAR}}', str(datetime.date.today().year))]: card = card.replace(k, v)
        assert '{{' not in card and 'ai-note' not in card
        card = '<main class="doc">' + card + '</main>'
        l0 = css.index('.legal-toc{'); l1 = css.index('/* About:')
        p0 = css.index('.price-head{'); p1 = css.index('\n', css.index('.price-head p{'))
        o0 = css.index('.updated,.official{'); o1 = css.index('\n', o0)
        pn_css = css[p0:p1] + '\n' + css[o0:o1] + '\n' + css[l0:l1]
        title, fname = 'Legal information', 'legal-embed.html'
        xcss = '.doc{box-sizing:border-box;width:100%;padding:22px 24px 30px;display:flex;flex-direction:column;align-items:center;gap:var(--sp-5)}.legal-toc{display:flex}.legal-toc .pill{flex:1 1 auto}.legal-card{scroll-margin-top:12px}.price-head h2{font-size:clamp(2rem,6vw,2.8rem)}\n'
        xjs = ("{ const nav = document.querySelector('.legal-toc'); if (nav) nav.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (!b) return; const sec = document.getElementById(b.dataset.to); sec.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); sec.setAttribute('tabindex', '-1'); sec.focus({ preventScroll: true }); }); "
               "const to = new URLSearchParams(location.search).get('to'); if (to && document.getElementById(to)) setTimeout(() => document.getElementById(to).scrollIntoView({ block: 'start' }), 80); }\n")
    page = ('<!doctype html>\n<html lang="en" class="rh">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'
            '<meta name="robots" content="noindex"><title>' + title + '</title>\n'
            '<style data-base>\n' + (ROOT / 'base' / 'base.css').read_text(encoding='utf-8') + '</style>\n' + RH_FONTS + MACRO_FONTS +
            '<style>\nhtml.rh{--f-head:\'Archivo\',system-ui,sans-serif;--f-display:\'Familjen Grotesk\',system-ui,sans-serif;--f-body:var(--f-display)}\n'
            'html.rh,html.rh body{background:transparent;margin:0}body{padding:0;font-family:var(--f-body)}\n' + pn_css + '\n'
            'html{scrollbar-width:none}::-webkit-scrollbar{display:none;width:0;height:0}\n'
            '.sb{position:fixed;right:5px;top:46px;bottom:18px;width:6px;z-index:5;opacity:0;transition:opacity .2s}.sb.on{opacity:1}.sb i{position:absolute;left:0;right:0;top:0;height:40px;border-radius:999px;background:color-mix(in oklab, var(--ink) 26%, transparent);cursor:grab;transition:background-color .2s}.sb:hover i,.sb.drag i{background:color-mix(in oklab, var(--ink) 42%, transparent)}.sb.drag i{cursor:grabbing}\n'
            '.pn-card{width:100%;margin:0;box-shadow:none;background:none;-webkit-backdrop-filter:none;backdrop-filter:none}.pn-card::before{display:none}.pn-card{padding-top:16px}\n' + xcss + '</style>\n'
            + i18n_block() +
            '<script>(function(){var m;try{m=localStorage.getItem("rh-theme-v1")}catch(e){}if(m!=="night"&&m!=="day")m=matchMedia("(prefers-color-scheme:dark)").matches?"night":"day";document.documentElement.dataset.mood=m})()</script>\n'
            # inside a course page's dialog the notes wear that course's colours: every custom property its stylesheets define is copied from the page that holds the frame
            "<script>try{var P=parent.document.documentElement,D=document.documentElement;if(parent!==window){var N={},S=parent.document.styleSheets,i,j,k,R,c;for(i=0;i<S.length;i++){try{R=S[i].cssRules}catch(e){continue}for(j=0;j<R.length;j++){if(R[j].style)for(k=0;k<R[j].style.length;k++){c=R[j].style[k];if(c.indexOf('--')===0)N[c]=1}}}var CS=parent.getComputedStyle(P);for(c in N)D.style.setProperty(c,CS.getPropertyValue(c));if(P.dataset.mood)D.dataset.mood=P.dataset.mood}}catch(e){}</script>\n"
            '</head>\n<body>\n' + card + '\n<script>\n'
            + xjs +
            "{ const de = document.documentElement, sb = document.createElement('div'), th = document.createElement('i'); sb.className = 'sb'; sb.append(th); document.body.append(sb);\n"
            "const upd = () => { const H = innerHeight, T = de.scrollHeight, tr = sb.clientHeight; sb.classList.toggle('on', T > H + 1); if (T <= H + 1) return; const h = Math.max(36, tr * H / T); th.style.height = h + 'px'; th.style.transform = 'translateY(' + (scrollY / (T - H)) * (tr - h) + 'px)'; };\n"
            "addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); new ResizeObserver(upd).observe(document.body); upd();\n"
            "th.addEventListener('pointerdown', e => { e.preventDefault(); th.setPointerCapture(e.pointerId); sb.classList.add('drag'); const y0 = e.clientY, s0 = scrollY; const mv = m => { const T = de.scrollHeight, H = innerHeight, tr = sb.clientHeight, h = th.offsetHeight; scrollTo(0, s0 + (m.clientY - y0) * (T - H) / (tr - h)); }; const up = () => { sb.classList.remove('drag'); th.removeEventListener('pointermove', mv); th.removeEventListener('pointerup', up); }; th.addEventListener('pointermove', mv); th.addEventListener('pointerup', up); }); }\n"
            '</script>\n' + END + '</body>\n</html>\n')
    (PUB / fname).write_text(page, encoding='utf-8', newline='\n')
def build():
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
        '  X-Frame-Options: SAMEORIGIN',   # the course pages frame patches.html and legal-embed.html (the Updates and Legal dialogs); no other site may frame these pages
        '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
        '  X-Content-Type-Options: nosniff',
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  Permissions-Policy: camera=(), microphone=(self), geolocation=()',   # the microphone, for Say it All in the dock (the browser still asks)
        "  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' 'unsafe-inline'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; "
        "img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://" + supa + "; "
        "worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
        '',
    ]), encoding='utf-8', newline='\n')
    # robots.txt, sitemap.xml and a real not-found page (21 December 2026): without a top-level 404.html, Cloudflare Pages treats the
    # site as a single-page app and answers every unknown address with the home page and a 200
    site_url = 'https://revision-hub.fr/'
    (PUB / 'robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: ' + site_url + 'sitemap.xml\n', encoding='utf-8', newline='\n')
    day = datetime.date.today().isoformat()
    (PUB / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'  <url><loc>{site_url}{u}</loc><lastmod>{day}</lastmod></url>\n' for u in ('', 'accounting', 'macro', 'polsci', 'spanish', 'word', 'excel'))
        + '</urlset>\n', encoding='utf-8', newline='\n')
    (PUB / '404.html').write_text('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
        '<meta name="robots" content="noindex"><title>Page not found - Revision Hub</title>\n'
        '<style>:root{color-scheme:light dark;--room:#e6e9f1;--ink:#10152a;--muted:#4f5873}@media (prefers-color-scheme:dark){:root{--room:#0a0d1a;--ink:#f1f3fb;--muted:#a3abc6}}'
        'html,body{margin:0;min-height:100%;background:var(--room);color:var(--ink);font-family:system-ui,sans-serif}'
        'main{min-height:100vh;display:grid;place-content:center;justify-items:center;gap:16px;padding:32px;text-align:center}'
        'h1{margin:0;font-size:clamp(1.6rem,6vw,2.4rem);letter-spacing:-.02em}p{margin:0;color:var(--muted)}'
        'a{display:inline-flex;align-items:center;min-height:44px;padding:0 24px;border-radius:999px;background:var(--ink);color:var(--room);text-decoration:none;font-weight:600}'
        'a:focus-visible{outline:2.5px solid var(--ink);outline-offset:3px}</style>\n</head>\n<body>\n'
        '<main><h1>Page not found</h1><p>This address does not exist on Revision Hub.</p><a href="/">Back to Revision Hub</a></main>\n</body>\n</html>\n',
        encoding='utf-8', newline='\n')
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
    shutil.copy(ROOT / 'hub' / 'manifest.webmanifest', PUB / 'manifest.webmanifest')   # the web app manifest: Chrome offers Install app
    shutil.copytree(ROOT / 'hub' / 'icons', PUB / 'icons')
    shutil.copy(ROOT / 'hub' / 'sw.js', PUB / 'sw.js')   # the service worker that shows a push notification (hub/hub.js registers it on opt-in)
    (PUB / 'intro').mkdir(); shutil.copy(ROOT / 'hub' / 'intro' / 'revision-hub-intro.mp4', PUB / 'intro' / 'revision-hub-intro.mp4')   # the hub's opening video (hub/intro.js)
    if (ROOT / 'course-sheets').is_dir(): shutil.copytree(ROOT / 'course-sheets', PUB / 'sheets')   # the cheat sheets' PDFs (made with tools/sheets/make.py)
    spec = importlib.util.spec_from_file_location('make_sheets', ROOT / 'tools' / 'sheets' / 'make.py'); mk = importlib.util.module_from_spec(spec); spec.loader.exec_module(mk)
    made = ROOT / 'tools' / 'sheets' / 'made.txt'
    if not made.exists() or made.read_text(encoding='utf-8').strip() != mk.stamp(): print('WARNING: the cheat sheets changed: run  py -X utf8 tools/sheets/make.py  then build again')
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
                '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">'
                '<style>@media (max-width:400px){#themeBtn{font-size:0!important;padding:5px 9px!important;line-height:1}#themeBtn::before{content:"\\25D0";font-size:.95rem}}</style>')
        page = '<!doctype html>\n' + html_tag(out) + '\n<head>\n' + meta + base_block(out) + analytics() + '\n' + headpart + i18n_block(out) + '</head>\n<body>\n' + body + '<script data-site>\n' + code + '</script>\n' + (ask_block(out) + fb_block('site', ASK[out][0]) + dock_block(out) if out in ASK else '') + END + '</body>\n</html>\n'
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
    assert hub.count('{{NEXUS_URL}}') == 1; hub = hub.replace('{{NEXUS_URL}}', html.escape(PARTNER_URL, quote=True))   # Nexus's six subjects, in the carousel
    assert hub.count('{{VAPID_PUBLIC}}') == 1; hub = hub.replace('{{VAPID_PUBLIC}}', VAPID_PUBLIC)
    assert hub.count('{{MAIN_URL}}') == 1; hub = hub.replace('{{MAIN_URL}}', html.escape(MAIN_PAGE_URL, quote=True))   # About's Visit Nexus Hub pill
    hub = hub.replace('{{UPDATED}}', f'{today.day} {today.strftime("%B %Y")}').replace('{{ICON}}', hub_icon()).replace('{{YEAR}}', str(today.year)).replace('{{HOST}}', legal_host()).replace('{{JOINT}}', joint()).replace('</head>', analytics() + i18n_block() + '</head>').replace('</body>', fb_block('hub', 'all') + END + '</body>')
    (PUB / 'index.html').write_text(hub, encoding='utf-8', newline='\n')
    doc_embed(PUB, 'pn'); doc_embed(PUB, 'lg')
    z = OUT.with_name(OUT.name + '.zip')
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(OUT.rglob('*')):
            if f.is_file() and not BUILT(f): continue
            if f.is_file(): zf.write(f, 'revision-hub/' + f.relative_to(OUT).as_posix())
    print('built', sorted(f.relative_to(OUT).as_posix() for f in OUT.rglob('*') if f.is_file() and BUILT(f)), z.stat().st_size, 'bytes zip')
build()
