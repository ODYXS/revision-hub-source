"""Run every check against the built site in website/revision-hub/.

    python build_site.py        # build first
    python tests/run_all.py     # all suites
    python tests/run_all.py full_cases reviews   # only suites whose name contains one of these words

Each browser suite gets a freshly started dev server (empty review store), because the suites
leave state behind. Screenshots land in tests/shots/.
Needs: Node.js, `npm install` at the project root, `pip install playwright`, `python -m playwright install chromium`.
"""
import os, pathlib, re, socket, subprocess, sys, time
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8766
NODE_SUITES = ['bs_adapt_test.js', 'bs_excel_test.js', 'bs_xbank_test.js', 'bs_word_test.js', 'bs_wbank_test.js']
SUITES = ['full_cases_test.py', 'reviews_survey_test.py', 'ask_ai_test.py', 'tabs_smoke_test.py', 'redesign_test.py', 'course_shell_test.py', 'bs_ui_test.py', 'bs_word_ui_test.py', 'account_test.py', 'macro_test.py', 'french_ui_test.py']
ENV = dict(os.environ, PYTHONUTF8='1', BASE=f'http://localhost:{PORT}/')

def i18n_on():
    return re.search(r'^I18N_ON\s*=\s*True', (ROOT / 'build_site.py').read_text(encoding='utf-8'), re.M) is not None

def wait_port(timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        try:
            with socket.create_connection(('127.0.0.1', PORT), timeout=0.5): return True
        except OSError: time.sleep(0.2)
    return False

def run_suite(name):
    server = subprocess.Popen(['node', str(ROOT / 'dev' / 'devserver.mjs'), str(ROOT / 'website' / 'revision-hub'), str(PORT)],
                              cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    try:
        if not wait_port():
            out = server.stdout.read() if server.poll() is not None else ''
            return 0, 1, 'dev server did not start\n' + out
        r = subprocess.run([sys.executable, str(ROOT / 'tests' / name)], cwd=ROOT, env=ENV, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=600)
        out = r.stdout + r.stderr
        passed = len(re.findall(r'^PASS', out, re.M)); failed = len(re.findall(r'^FAIL', out, re.M))
        if r.returncode != 0 or re.search(r'^Traceback', out, re.M): failed += 1
        m = re.search(r'^(ERRORS|errors)[: ]+(.*)$', out, re.M)
        if m and m.group(2).strip() not in ('none', '[]', 'none.'):
            # page errors from external fonts being blocked offline are not failures
            real = [e for e in re.findall(r"'([^']*)'", m.group(2)) if 'ERR_TUNNEL' not in e and 'fonts.g' not in e and 'ERR_NAME_NOT_RESOLVED' not in e]
            if real: failed += 1
        return passed, failed, out
    finally:
        server.terminate()
        try: server.wait(5)
        except subprocess.TimeoutExpired: server.kill()

def main():
    only = [a.lower() for a in sys.argv[1:]]
    pick = lambda n: not only or any(w in n.lower() for w in only)
    total_fail = 0
    if pick('fullcase_data'):
        r = subprocess.run(['node', 'tests/fullcase_data_test.js'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
        ok = 'ALL OK' in r.stdout
        print(f"{'OK  ' if ok else 'FAIL'} fullcase_data_test.js  (10 case keys balance, accounts allowed)")
        if not ok: print(r.stdout[-2000:], r.stderr[-1000:]); total_fail += 1
    # Business Software: the Excel and Word engines, the adaptive score and the question banks (Node, no browser)
    for name in NODE_SUITES:
        if not pick(name): continue
        r = subprocess.run(['node', 'tests/' + name], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
        last = (r.stdout.strip().splitlines() or [''])[-1]
        print(f"{'OK  ' if r.returncode == 0 else 'FAIL'} {name}  {last}")
        if r.returncode: print('\n'.join(l for l in r.stdout.splitlines() if l.startswith('FAIL'))[-3000:], r.stderr[-1000:]); total_fail += 1
    for name in SUITES:
        if not pick(name): continue
        if name == 'french_ui_test.py' and not i18n_on():
            print('skip french_ui_test.py  (interface translation is switched off: I18N_ON = False)'); continue
        passed, failed, out = run_suite(name)
        print(f"{'OK  ' if not failed else 'FAIL'} {name}  {passed} passed, {failed} failed")
        if failed:
            total_fail += 1
            print('\n'.join(l for l in out.splitlines() if l.startswith('FAIL') or 'Error' in l or 'rror:' in l)[-3000:] or out[-3000:])
    print('ALL GREEN' if not total_fail else f'{total_fail} suite(s) failing')
    sys.exit(1 if total_fail else 0)

if __name__ == '__main__':
    main()
