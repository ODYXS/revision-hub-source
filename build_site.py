"""Build the hostable website folder: index.html (hub) + ccs.html + sgc.html + accounting.html + word.html + excel.html + macro.html

Usage: python build_site.py   (needs Python 3.10+, Node.js on PATH and `npm install` done once: the build bundles Univer)
Output: website/revision-hub/  = exactly what goes to the GitHub repo that Netlify deploys.
        website/revision-hub.zip = the same folder zipped (for drag-and-drop uploads).
A .git folder inside website/revision-hub/ is kept, so that folder can be a clone of the GitHub repo.
"""
import datetime, html, json, pathlib, shutil, subprocess, zipfile
ROOT = pathlib.Path(__file__).parent
# ---- settings: fill these in, then rebuild ----
WEBSITE_URL = 'https://midterms-revison.netlify.app/'   # e.g. 'https://zadig-revision.netlify.app/'  (used by copies opened outside the website)
GOATCOUNTER = ''   # your GoatCounter code, e.g. 'zadig-revision'  (turns on the private visitor dashboard)
# the host named in the hub's Legal information (#legal): moving the site to another host is this one word.
# Each host: its name and postal address, its phone ('' when it publishes none) and its website, from its own privacy page.
LEGAL_HOST = 'cloudflare'   # the move from Netlify is under way (31 October 2026): publish this with it
HOSTS = {
    'netlify': ('Netlify, Inc., 101 2nd Street, San Francisco, CA 94105, United States', '', 'www.netlify.com'),
    'cloudflare': ('Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, United States', '+1 650 319 8930', 'www.cloudflare.com'),
}
def legal_host():
    name, phone, site = HOSTS[LEGAL_HOST]
    return (f'<dt>Host</dt><dd>{name}</dd>' + (f'<dt>Host\'s phone</dt><dd>{phone}</dd>' if phone else '') +
            f'<dt>Host\'s website</dt><dd><a href="https://{site}" target="_blank" rel="noopener noreferrer">{site}</a></dd>')
# the joint project: Revision Hub and a partner's site, gathered on one main page (About the project, in #legal).
# Fill each in when it is known; while one is empty, the page says "To come" in its place.
MAIN_PAGE_URL = ''   # the main page's address, e.g. 'https://…' (Nexus Hub: nexus-revision.com/hub/ was planned, but on
                     # 31 October 2026 it still led to Nexus's home page)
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
def analytics():
    if not GOATCOUNTER: return ''
    return ('<script>window.trackEvent=function(p,t){var n=0,i=setInterval(function(){if(window.goatcounter&&window.goatcounter.count){clearInterval(i);'
            'window.goatcounter.count({path:p,title:t||p,event:true})}else if(++n>50)clearInterval(i)},100)};</script>'
            f'<script data-goatcounter="https://{GOATCOUNTER}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>')
OUT = ROOT / 'website' / 'revision-hub'
HUB_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>'
SITES = [
  ('ccs.html', 'ccs/site/p1_head.html', ['ccs/site/p2_data1.js','ccs/site/p2_data2.js','ccs/site/p2_data3.js','ccs/site/p2_data4.js','ccs/site/p2_data5.js','ccs/site/p3_app.js'],
   'Composition & Communication Skills: the course in chapters, flashcards, a 50-question mock MCQ and the essay trainer.', '%232453d4', 'C'),
  ('sgc.html', 'sgc/site/h_head.html', ['sgc/site/' + x for x in ['d1_diagrams.js','d2_content.js','d3_practice.js','d4_more.js','e1_engine.js','e2_causal.js','e3_views.js']],
   'Societal and Global Challenges: causal diagrams with guided tours, key cards, flashcards, drills, quiz, timeline and poverty lab.', '%237a1f48', 'S'),
  ('accounting.html', 'fa/site/h_head.html', ['fa/site/' + x for x in ['f1_data.js','f2_engine.js','f3_views.js','f4_cases.js','f5_casedata.js','f6_full.js']],
   'Financial Accounting: the rules chapter by chapter, ten full exam-style cases scored out of 100%, spot the error, an exam-format MCQ and flashcards.', '%231f6b45', 'A'),
  # Business Software: Word and Excel are one page built twice; {{APP}} {{NAME}} {{COLOR}} {{EMU_CSS}} are filled in for
  # each, and each page carries only its own software (the test engine, then its emulator and its question bank)
  ('word.html', 'bs/site/b_head.html', ['bs/site/' + x for x in ['b1_data.js', 'b3_adapt.js', 'w1_model.js', 'w0_icons.js', 'w2_ui.js', 'w3_bank.js', 'b4_test.js', 'b2_app.js']],
   'Word for the TOSA: questions and tasks in a Word that runs in the browser, in the format of the exam (35 questions, 1 hour).', '%232b5fc4', 'W',
   {'APP': 'word', 'NAME': 'Word', 'COLOR': '#2b5fc4', 'EMU_CSS': (ROOT / 'bs' / 'site' / 'wd.css').read_text(encoding='utf-8')}),
  ('excel.html', 'bs/site/b_head.html', ['bs/site/' + x for x in ['b1_data.js', 'b3_adapt.js', 'x1_engine.js', 'x2_ui.js', 'x3_bank.js', 'x4_univer.js', 'b4_test.js', 'b2_app.js']],
   'Excel for the TOSA: questions and tasks in an Excel that runs in the browser, in the format of the exam (35 questions, 1 hour).', '%23107c41', 'X',
   {'APP': 'excel', 'NAME': 'Excel', 'COLOR': '#107c41', 'EMU_CSS': (ROOT / 'bs' / 'site' / 'xl.css').read_text(encoding='utf-8')}),
  ('macro.html', 'macro/site/m_head.html', ['macro/site/' + x for x in ['m1_data.js', 'm2_cases.js', 'm3_app.js']],
   'Macroeconomics: chapters 2 to 4 of Business Economics in Learn, flashcards, an MCQ and cases with new numbers every time.', '%23b07a10', 'M'),
]
ASK = {  # course id, display name, example questions for the Ask AI panel
  'ccs.html': ('ccs', 'Composition & Communication Skills', ['What makes a strong thesis statement?', 'When do I use "which" or "that"?', 'Comment structurer un bon paragraphe ?']),
  'sgc.html': ('sgc', 'Societal and Global Challenges', ['What is the difference between a reinforcing and a balancing loop?', 'Explain the Doughnut model simply.', "C'est quoi les limites planétaires ?"]),
  'accounting.html': ('fa', 'Financial Accounting', ['How do I record a sale on credit with VAT?', 'Quelle est la différence entre Input VAT et Output VAT ?', 'How do I calculate monthly depreciation?']),
  'macro.html': ('macro', 'Macroeconomics', ['How does the Keynesian multiplier work?', 'Quelle est la différence entre PIB nominal et PIB réel ?', 'Why is the APC falling when income rises?']),
}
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
I18N_VER = datetime.datetime.now().strftime('%Y%m%d%H%M')
I18N_ON = True   # English / French switch on every page (French dictionary in i18n/out/fr.json)
def i18n_block():
    if not I18N_ON: return ''
    css = (ROOT / 'i18n' / 'i18n.css').read_text(encoding='utf-8'); js = (ROOT / 'i18n' / 'i18n.js').read_text(encoding='utf-8')
    return f'<style data-i18n>\n{css}</style>\n<script data-i18n data-ver="{I18N_VER}">\n{js}</script>\n'
def fb_block(mode, course):
    css = (ROOT / 'fb' / 'feedback.css').read_text(encoding='utf-8'); js = (ROOT / 'fb' / 'feedback.js').read_text(encoding='utf-8')
    return f'<style data-fb>\n{css}</style>\n<script data-fb data-mode="{mode}" data-course="{course}">\n{js}</script>\n'
def ask_block(out):
    cid, name, ex = ASK[out]
    css = (ROOT / 'ask' / 'ask.css').read_text(encoding='utf-8'); js = (ROOT / 'ask' / 'ask_client.js').read_text(encoding='utf-8')
    return (f'<style data-ask>\n{css}</style>\n<script data-ask data-course="{cid}" data-name="{html.escape(name)}" data-examples="{html.escape(json.dumps(ex, ensure_ascii=False))}">\n{js}</script>\n')
RH_PAGES = {'index.html', 'accounting.html', 'ccs.html', 'sgc.html', 'word.html', 'excel.html', 'macro.html'}   # pages already on the liquid-glass base (<html class="rh">); the others keep their old look until migrated
RH_FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
            '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400..800&family=Geist+Mono:wght@400..600'
            '&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,700;1,400;1,700&display=swap">\n')
def base_block(out):
    css = (ROOT / 'base' / 'base.css').read_text(encoding='utf-8'); js = (ROOT / 'base' / 'base.js').read_text(encoding='utf-8') + (ROOT / 'base' / 'progress.js').read_text(encoding='utf-8')
    return f'<style data-base>\n{css}</style>\n<script data-base>\n{js}</script>\n' + (RH_FONTS if out in RH_PAGES else '')
def html_tag(out):
    return '<html lang="en" class="rh">' if out in RH_PAGES else '<html lang="en">'
def icon(color, letter):
    return ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='" + color +
            "'/%3E%3Ctext x='32' y='44' font-family='Arial,sans-serif' font-size='34' font-weight='700' text-anchor='middle' fill='%23fff'%3E" + letter + "%3C/text%3E%3C/svg%3E")
def BUILT(f):  # files produced by this build (skips .git, node_modules, .netlify)
    top = f.relative_to(OUT).parts[0]
    return top in ('public', 'netlify', 'netlify.toml', 'package.json')
def build():
    # clear only what the build owns, so a git clone in OUT (its .git folder) survives
    OUT.mkdir(parents=True, exist_ok=True)
    for name in ['public', 'netlify']:
        if (OUT / name).exists(): shutil.rmtree(OUT / name)
    for name in ['netlify.toml', 'package.json']:
        if (OUT / name).exists(): (OUT / name).unlink()
    PUB = OUT / 'public'; FN = OUT / 'netlify' / 'functions' / 'ask'
    PUB.mkdir(parents=True); FN.mkdir(parents=True)
    (OUT / 'netlify.toml').write_text(NETLIFY_TOML, encoding='utf-8', newline='\n')
    if I18N_ON:
        (PUB / 'i18n').mkdir()
        for lg in I18N_LANGS:
            # the dictionary, split by area in i18n/<lang>/*.txt (merged in name order): one "english||translation" pair
            # per line; {0} {1}… stand for numbers and names; a line starting with '# ' (with a space) is a comment.
            # (i18n/out/ holds the 2025 interface-only dictionaries; they are no longer used.)
            d = {}
            for part in sorted((ROOT / 'i18n' / lg).glob('*.txt')) if (ROOT / 'i18n' / lg).is_dir() else []:
                for k, line in enumerate(part.read_text(encoding='utf-8').splitlines(), 1):
                    if not line.strip() or line.startswith('# ') or line.strip() == '#': continue   # '# ' starts a comment; #N/A… is text
                    en, _, tr = line.partition('||')
                    if not tr.strip(): raise SystemExit(f'{part.name}:{k}: no || between the English and the translation')
                    d[en.strip()] = tr.strip()
            (PUB / 'i18n' / f'{lg}.json').write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    shutil.copy(ROOT / 'ask' / 'ask.mjs', FN / 'ask.mjs')
    RV = OUT / 'netlify' / 'functions' / 'reviews'; RV.mkdir(parents=True)
    shutil.copy(ROOT / 'fb' / 'reviews.mjs', RV / 'reviews.mjs')
    PG = OUT / 'netlify' / 'functions' / 'progress'; PG.mkdir(parents=True)
    shutil.copy(ROOT / 'acct' / 'progress.mjs', PG / 'progress.mjs')   # the account dashboard's data (Netlify Identity + Blobs)
    (OUT / 'package.json').write_text(PACKAGE_JSON, encoding='utf-8', newline='\n')
    shutil.copy(ROOT / 'fb' / 'reviews-admin.html', PUB / 'reviews-admin.html')
    subprocess.run(['node', str(ROOT / 'ask' / 'kb_build.js'), str(FN / 'kb.mjs')], check=True)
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
        if WEBSITE_URL: body = body.replace('<footer class="site-foot"', f'<footer class="site-foot" data-site-url="{WEBSITE_URL}"', 1)
        page = '<!doctype html>\n' + html_tag(out) + '\n<head>\n' + meta + base_block(out) + analytics() + '\n' + headpart + i18n_block() + '</head>\n<body>\n' + body + '<script data-site>\n' + code + '</script>\n' + (ask_block(out) + fb_block('site', ASK[out][0]) if out in ASK else '') + '</body>\n</html>\n'
        (PUB / out).write_text(page, encoding='utf-8', newline='\n')
    today = datetime.date.today()
    hub = (ROOT / 'hub_template.html').read_text(encoding='utf-8')
    assert hub.count('<html lang="en">') == 1 and hub.count('<meta charset="utf-8">') == 1
    hub = hub.replace('<html lang="en">', html_tag('index.html')).replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + base_block('index.html'))
    for part in ('css', 'js'):   # the room's own styles and script (hub/hub.css, hub/hub.js)
        key = '{{HUB_' + part.upper() + '}}'; assert hub.count(key) == 1
        hub = hub.replace(key, (ROOT / 'hub' / f'hub.{part}').read_text(encoding='utf-8'))
    (PUB / 'index.html').write_text(hub.replace('{{UPDATED}}', f'{today.day} {today.strftime("%B %Y")}').replace('{{YEAR}}', str(today.year)).replace('{{HOST}}', legal_host()).replace('{{JOINT}}', joint()).replace('</head>', analytics() + i18n_block() + '</head>').replace('</body>', fb_block('hub', 'all') + '</body>'), encoding='utf-8', newline='\n')
    z = ROOT / 'website' / 'revision-hub.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(OUT.rglob('*')):
            if f.is_file() and not BUILT(f): continue
            if f.is_file(): zf.write(f, 'revision-hub/' + f.relative_to(OUT).as_posix())
    print('built', sorted(f.relative_to(OUT).as_posix() for f in OUT.rglob('*') if f.is_file() and BUILT(f)), z.stat().st_size, 'bytes zip')
build()
