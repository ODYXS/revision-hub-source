"""Run every check against the built site in website/revision-hub/ (RH_SITE=<folder> tests another build, such as
website/revision-hub-netlify).

    python build_site.py        # build first
    python tests/run_all.py     # all suites
    python tests/run_all.py full_cases reviews   # only suites whose name contains one of these words
    python tests/run_all.py -j1                  # one suite at a time (default: 4 side by side, RH_JOBS overrides)

Each browser suite gets a freshly started dev server (empty review store), because the suites
leave state behind. Suites run side by side, each with its own server on its own port (and its own
store); the longest one, course_shell, runs as two halves. The checks are the same as one at a time:
only the waiting overlaps. Results print in the usual order, with each suite's time. Screenshots land in tests/shots/.
Needs: Node.js, `npm install` at the project root, `pip install playwright`, `python -m playwright install chromium`.
"""
import concurrent.futures as cf, os, pathlib, queue, re, socket, subprocess, sys, time
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = int(os.environ.get('RH_PORT') or 8766)   # the first server's port; the others take the next ones (RH_PORT: two runs at once)
SITE = pathlib.Path(os.environ.get('RH_SITE') or ROOT / 'website' / 'revision-hub').resolve()   # the build under test
NODE_SUITES = ['bs_adapt_test.js', 'bs_excel_test.js', 'bs_xbank_test.js', 'bs_word_test.js', 'bs_wbank_test.js']
SUITES = ['full_cases_test.py', 'reviews_survey_test.py', 'ask_ai_test.py', 'tabs_smoke_test.py', 'redesign_test.py', 'course_shell_test.py', 'bs_ui_test.py', 'bs_word_ui_test.py', 'account_test.py', 'macro_test.py', 'pol_test.py', 'french_ui_test.py']
SHARDS = {'course_shell_test.py': 2}   # run as halves side by side (the suite splits its checks by SHARD=i/n)
LONGEST = ['french_ui_test.py', 'course_shell_test.py', 'redesign_test.py', 'bs_ui_test.py', 'account_test.py']   # started first (longest first), so nothing long starts last
ENV = dict(os.environ, PYTHONUTF8='1')

def i18n_on():
    return re.search(r'^I18N_ON\s*=\s*True', (ROOT / 'build_site.py').read_text(encoding='utf-8'), re.M) is not None

def wait_port(port, timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        try:
            with socket.create_connection(('127.0.0.1', port), timeout=0.5): return True
        except OSError: time.sleep(0.2)
    return False

ports = queue.Queue()

def run_suite(name, shard=None):
    """A browser suite against its own dev server: (passed, failed, output)."""
    port = ports.get()
    try:
        server = subprocess.Popen(['node', str(ROOT / 'dev' / 'devserver.mjs'), str(SITE), str(port)],
                                  cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
        try:
            if not wait_port(port):
                out = server.stdout.read() if server.poll() is not None else ''
                return 0, 1, 'dev server did not start\n' + out
            env = dict(ENV, BASE=f'http://localhost:{port}/', **({'SHARD': shard} if shard else {}))
            try:
                r = subprocess.run([sys.executable, str(ROOT / 'tests' / name)], cwd=ROOT, env=env, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=600)
            except subprocess.TimeoutExpired as e:   # a suite that hangs fails on its own: the others still report
                out = ((e.stdout or b'') + (e.stderr or b'')).decode('utf-8', 'replace') if isinstance(e.stdout or b'', bytes) else (e.stdout or '') + (e.stderr or '')
                return len(re.findall(r'^PASS', out, re.M)), len(re.findall(r'^FAIL', out, re.M)) + 1, out + '\nFAIL timed out after 600 s'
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
    finally:
        ports.put(port)

# each task gives (ok, line, details to show when it fails)
def task_fullcase_data():
    r = subprocess.run(['node', 'tests/fullcase_data_test.js'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    ok = 'ALL OK' in r.stdout
    return ok, 'fullcase_data_test.js  (10 case keys balance, accounts allowed)', r.stdout[-2000:] + r.stderr[-1000:]

def task_node(name):
    # Business Software: the Excel and Word engines, the adaptive score and the question banks (Node, no browser)
    r = subprocess.run(['node', 'tests/' + name], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    last = (r.stdout.strip().splitlines() or [''])[-1]
    return r.returncode == 0, f'{name}  {last}', '\n'.join(l for l in r.stdout.splitlines() if l.startswith('FAIL'))[-3000:] + r.stderr[-1000:]

def task_browser(name, shard=None):
    passed, failed, out = run_suite(name, shard)
    label = name + (f' ({shard})' if shard else '')
    return not failed, f'{label}  {passed} passed, {failed} failed', '\n'.join(l for l in out.splitlines() if l.startswith('FAIL') or 'Error' in l or 'rror:' in l)[-3000:] or out[-3000:]

def timed(fn, *a):
    t = time.time(); r = fn(*a); return r + (time.time() - t,)

def main():
    args = sys.argv[1:]
    jobs = int(os.environ.get('RH_JOBS') or 4)
    for a in list(args):
        if re.fullmatch(r'-j\d+', a): jobs = int(a[2:]); args.remove(a)
    only = [a.lower() for a in args]
    pick = lambda n: not only or any(w in n.lower() for w in only)
    for i in range(max(1, jobs)): ports.put(PORT + i)
    t0 = time.time()
    plan, skipped = [], []   # (label, function, args), in the usual print order
    if pick('fullcase_data'): plan.append(('fullcase_data', task_fullcase_data, ()))
    plan += [(n, task_node, (n,)) for n in NODE_SUITES if pick(n)]
    for n in SUITES:
        if not pick(n): continue
        if n == 'french_ui_test.py' and not i18n_on():
            skipped.append(n); continue
        k = SHARDS.get(n, 1) if jobs > 1 else 1
        plan += [(n, task_browser, (n, f'{i}/{k}') if k > 1 else (n,)) for i in range(1, k + 1)]
    with cf.ThreadPoolExecutor(max_workers=max(1, jobs)) as pool:
        # the longest browser suites go in first; Node suites need no server and slip in between
        order = sorted(range(len(plan)), key=lambda i: (plan[i][0] not in LONGEST, LONGEST.index(plan[i][0]) if plan[i][0] in LONGEST else 0))
        futs = {i: pool.submit(timed, plan[i][1], *plan[i][2]) for i in order}
        total_fail = 0
        for i in range(len(plan)):   # print in the usual order, as each result comes
            ok, line, details, secs = futs[i].result()
            print(f"{'OK  ' if ok else 'FAIL'} {line}  [{secs:.0f} s]", flush=True)
            if not ok: total_fail += 1; print(details, flush=True)
    for n in skipped: print(f'skip {n}  (interface translation is switched off: I18N_ON = False)')
    print(('ALL GREEN' if not total_fail else f'{total_fail} suite(s) failing') + f'  ({time.time() - t0:.0f} s, {jobs} at a time)')
    sys.exit(1 if total_fail else 0)

if __name__ == '__main__':
    main()
