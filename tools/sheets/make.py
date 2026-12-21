"""The cheat sheets' PDFs, a whole course each: course-sheets/<course>-<en or fr>.pdf, which the build copies to /sheets/.
Run it after changing a key point, a formula, a chapter's title or their French lines:
    py build_site.py ; py -X utf8 tools/sheets/make.py ; py build_site.py
It opens the built course page in Chromium (Playwright), so the words, the formulas and the French are the site's own, and prints each sheet
in A4: sheet.js lays a chapter out, sheet.css is its look (the model: the user's own course summary). The build warns when the sources have changed since (tools/sheets/made.txt)."""
import base64, functools, hashlib, html, http.server, pathlib, re, sys, threading, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'course-sheets'
# a course: its id (SHEET_OF.id on its page) and its page
COURSES = [('macro', 'macro.html'), ('fa', 'accounting.html'), ('pol', 'polsci.html'), ('word', 'word.html'), ('excel', 'excel.html'), ('spa', 'spanish.html')]
# what the sheets are made of: the build compares its own hash of these with made.txt
SOURCES = ['macro/site/m1_sheet.js', 'fa/site/f1b_sheet.js', 'pol/site/p1b_sheet.js', 'bs/site/b7_sheet.js', 'esp/site/e1f_sheet.js', 'tools/sheets/sheet.js', 'tools/sheets/sheet.css']

def stamp():
    """What the sheets are made of, as one hash; Macroeconomics' formulas and the shortcuts of Word and Excel are in the lessons' own files."""
    read = lambda f: (ROOT / f).read_text(encoding='utf-8')
    data, keys = read('macro/site/m1_data.js'), read('bs/site/b6_learn.js')
    parts = [read(f) for f in SOURCES] + [data[data.index('const FORMULAS'):], *re.findall(r'LK\(.*', keys)]
    return hashlib.sha256('\n'.join(parts).replace('\r\n', '\n').encode()).hexdigest()[:16]

def fonts():
    """Inter and Lora as plain font files, one a weight (what Google Fonts gives a client it does not know): a variable font would make each PDF four times heavier."""
    get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'python'}), timeout=30).read()
    css = get('https://fonts.googleapis.com/css?family=Inter:400,600,700|Lora:700').decode()
    return re.sub(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', lambda m: 'url(data:font/ttf;base64,' + base64.b64encode(get(m[1])).decode() + ')', css)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main(only):
    from playwright.sync_api import sync_playwright
    OUT.mkdir(exist_ok=True)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'website/revision-hub/public')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    css = fonts() + (HERE / 'sheet.css').read_text(encoding='utf-8')
    with sync_playwright() as p:
        b = p.chromium.launch()
        for cid, page in COURSES:
            if only and cid not in only: continue
            for old in OUT.glob(cid + '-*.pdf'): old.unlink()
            for lang in ('en', 'fr'):
                pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page()
                pg.add_init_script("try { localStorage.setItem('ui-lang', '%s'); localStorage.setItem('rh-theme-v1', 'day'); } catch (e) {}" % lang)
                pg.goto(f'http://127.0.0.1:{srv.server_port}/{page}#learn'); pg.wait_for_selector('.cs'); pg.wait_for_timeout(1200)
                pg.add_script_tag(content=(HERE / 'sheet.js').read_text(encoding='utf-8'))
                if pg.evaluate('SHEET_OF.published === false'): print(cid, lang, 'not published: no file'); continue
                paper = b.new_page()   # the sheet alone, away from the site's own styles
                d = pg.evaluate('SHEETS.draw()'); pg.wait_for_timeout(400)   # the translator goes over the equations
                body = pg.evaluate('SHEETS.html()')
                paper.set_content(f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><title>{html.escape(d["title"])}</title><style>'
                                  + css.replace('{{FOOT}}', d['foot']) + f'</style></head><body>{body}</body></html>', wait_until='load')
                if not paper.evaluate("document.fonts.ready.then(() => [...document.fonts].some(f => f.status === 'loaded'))"): raise SystemExit('The fonts did not load: is there a connection?')
                f = OUT / f'{cid}-{lang}.pdf'
                paper.pdf(path=str(f), format='A4', prefer_css_page_size=True)
                print(f.name, len(re.findall(rb'/Type\s*/Page\b', f.read_bytes())), 'page(s)', f.stat().st_size // 1024, 'KB')
        b.close()
    srv.shutdown()
    if not only: (HERE / 'made.txt').write_text(stamp() + '\n', encoding='utf-8')

if __name__ == '__main__': main(sys.argv[1:])   # the ids of some courses only, while working on them; without any, all (needed before a release)
