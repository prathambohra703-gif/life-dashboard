"""CFA notes daily sync: the Mac script against a fake endpoint, and the edge function's validator.
Run: python3 tools/tests/test_cfa_sync.py"""
import contextlib, io, json, os, shutil, subprocess, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'mac'))
sys.dont_write_bytecode = True
import cfa_sync

TOKEN = 'test-token'


class Fake(BaseHTTPRequestHandler):
    calls = []
    fail_at = 0  # fail the Nth request (1-based) with a 500

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['content-length'])))
        Fake.calls.append({'body': body, 'token': self.headers['x-sync-token'], 'type': self.headers['content-type']})
        code = 500 if len(Fake.calls) == Fake.fail_at else 200
        out = json.dumps({'ok': True} if code == 200 else {'error': 'write failed'}).encode()
        self.send_response(code)
        self.send_header('content-length', str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def log_message(self, *a):
        pass


class SyncTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = HTTPServer(('127.0.0.1', 0), Fake)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def setUp(self):
        Fake.calls, Fake.fail_at = [], 0
        self.tmp = tempfile.mkdtemp()
        self.vault = os.path.join(self.tmp, 'CFA')
        os.makedirs(self.vault)
        self.old = (os.environ.get('HOME'), cfa_sync.get_token)
        os.environ['HOME'] = os.path.join(self.tmp, 'home')
        cfa_sync.get_token = lambda: TOKEN
        os.makedirs(cfa_sync.support_dir())
        self.config([])

    def tearDown(self):
        os.environ['HOME'], cfa_sync.get_token = self.old
        shutil.rmtree(self.tmp)

    def config(self, include):
        with open(os.path.join(cfa_sync.support_dir(), 'cfa_sync.json'), 'w') as f:
            json.dump({'vault': self.vault, 'url': 'http://127.0.0.1:%d/' % self.srv.server_port, 'include': include}, f)

    def note(self, path, text, mtime_ns=None):
        full = os.path.join(self.vault, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, 'w', encoding='utf-8') as f:
            f.write(text)
        if mtime_ns:
            os.utime(full, ns=(mtime_ns, mtime_ns))

    def run_sync(self, *args):
        with contextlib.redirect_stdout(io.StringIO()) as out, contextlib.redirect_stderr(out):
            code = cfa_sync.main(list(args))
        self.out = out.getvalue()
        return code

    def puts(self):
        return {n['id']: n for c in Fake.calls for n in c['body'].get('put', [])}

    def dels(self):
        return [i for c in Fake.calls for i in c['body'].get('del', [])]

    def state(self):
        return cfa_sync.load_json(os.path.join(cfa_sync.support_dir(), 'cfa_state.json'), {})

    def test_first_run_fields(self):
        p = 'NOTES/BOOK 1/BOOK 1 - Reading 1.md'
        md = '---\ntitle: "From frontmatter"\n---\n# Heading\n\n$x$ é\n'
        self.note(p, md, 1700000000123000000)
        self.note('NOTES/heading.md', 'intro\n\n```\n# not this\n```\n# The heading\n')
        self.note('NOTES/plain name.md', 'no heading here\n')
        for hidden in ('.obsidian/x.md', '.trash/y.md', 'NOTES/.hidden.md', 'templates/t.md', 'NOTES/Templates/u.md', 'NOTES/_backups/BOOK 1/a.md', 'NOTES/_old.md', 'NOTES/a.txt'):
            self.note(hidden, 'skip me')
        self.assertEqual(self.run_sync(), 0, self.out)
        got = self.puts()
        self.assertEqual(sorted(got), sorted(['CFA|' + p, 'CFA|NOTES/heading.md', 'CFA|NOTES/plain name.md']))
        self.assertEqual(got['CFA|' + p], {'id': 'CFA|' + p, 'course': 'CFA', 'path': p, 'title': 'From frontmatter',
                                           'kind': 'cfa', 'md': md, 'updatedAt': 1700000000123})
        self.assertEqual(got['CFA|NOTES/heading.md']['title'], 'The heading')
        self.assertEqual(got['CFA|NOTES/plain name.md']['title'], 'plain name')
        self.assertEqual(Fake.calls[0]['token'], TOKEN)
        self.assertEqual(Fake.calls[0]['type'], 'application/json')
        with open(cfa_sync.log_path()) as f:
            log = f.read()
        self.assertIn('sent=3 deleted=0 errors=0', log)
        self.assertNotIn(TOKEN, log)

    def test_only_changes_and_deletes(self):
        self.note('a.md', 'A')
        self.note('b.md', 'B')
        self.assertEqual(self.run_sync(), 0)
        Fake.calls = []
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual(Fake.calls, [])
        self.note('a.md', 'A changed')
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual(list(self.puts()), ['CFA|a.md'])
        Fake.calls = []
        os.remove(os.path.join(self.vault, 'b.md'))
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual((self.puts(), self.dels()), ({}, ['CFA|b.md']))
        self.assertEqual(list(self.state()), ['CFA|a.md'])
        Fake.calls = []
        self.assertEqual(self.run_sync('--all'), 0)
        self.assertEqual(list(self.puts()), ['CFA|a.md'])

    def test_include_only(self):
        self.config(['NOTES'])
        self.note('NOTES/a.md', 'A')
        self.note('OTHER/b.md', 'B')
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual(list(self.puts()), ['CFA|NOTES/a.md'])

    def test_missing_or_empty_vault_never_deletes(self):
        self.note('a.md', 'A')
        self.assertEqual(self.run_sync(), 0)
        Fake.calls = []
        os.remove(os.path.join(self.vault, 'a.md'))
        self.assertEqual(self.run_sync(), 1)
        shutil.rmtree(self.vault)
        self.assertEqual(self.run_sync(), 1)
        self.assertEqual(Fake.calls, [])
        self.assertEqual(list(self.state()), ['CFA|a.md'])

    def test_oversize_note_skipped_not_deleted(self):
        self.note('a.md', 'A')
        self.note('b.md', 'B')
        self.assertEqual(self.run_sync(), 0)
        Fake.calls = []
        self.note('a.md', 'x' * (cfa_sync.MAX_MD + 1))
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual(Fake.calls, [])
        self.assertIn('CFA|a.md', self.state())

    def test_batches(self):
        for i in range(45):
            self.note('n%02d.md' % i, str(i))
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual([len(c['body']['put']) for c in Fake.calls], [40, 5])

    def test_batches_by_size(self):
        for i in range(5):
            self.note('n%d.md' % i, 'x' * (1024 * 1024))
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual([len(c['body']['put']) for c in Fake.calls], [3, 2])

    def test_server_error_keeps_state(self):
        for i in range(45):
            self.note('n%02d.md' % i, str(i))
        Fake.fail_at = 2
        self.assertEqual(self.run_sync(), 1)
        self.assertEqual(len(self.state()), 40)
        Fake.calls, Fake.fail_at = [], 0
        self.assertEqual(self.run_sync(), 0)
        self.assertEqual(len(self.puts()), 5)

    def test_dry_run(self):
        self.note('a.md', 'A')
        self.assertEqual(self.run_sync('--dry-run'), 0)
        self.assertEqual((Fake.calls, self.state()), ([], {}))
        self.assertIn('would send   CFA|a.md', self.out)

    def test_log_is_trimmed(self):
        for _ in range(3):
            cfa_sync.log('x' * 600000)
        self.assertLess(os.path.getsize(cfa_sync.log_path()), cfa_sync.LOG_LIMIT)


NODE = shutil.which('node')
CASES = """
const good = {id:"CFA|NOTES/BOOK 1/a.md",course:"CFA",path:"NOTES/BOOK 1/a.md",title:"t",kind:"cfa",md:"# x",updatedAt:1700000000000};
const note = (o) => ({put:[{...good,...o}]});
const at = (path) => note({path, id:"CFA|"+path});
const cases = {
  good: [{put:[good], del:["CFA|old.md"]}, 0], empty: [{}, 0], notObject: [[], 400], extraBodyKey: [{x:1}, 400],
  wrongId: [note({id:"CFA|b.md"}), 400], course: [note({course:"Tax"}), 400], kind: [note({kind:"module"}), 400],
  extraKey: [note({$del:false}), 400], notMd: [at("a.txt"), 400], slash: [at("/a.md"), 400], backslash: [at("a\\\\b.md"), 400],
  dotdot: [at("x/../a.md"), 400], control: [at("a\\nb.md"), 400], long: [at("a".repeat(298)+".md"), 400],
  dotsInName: [at("a..b.md"), 0], title: [note({title:"t".repeat(201)}), 400], mdType: [note({md:5}), 400],
  mdBig: [note({md:"x".repeat(1572865)}), 413], time: [note({updatedAt:1.5}), 400], time0: [note({updatedAt:0}), 400],
  manyPut: [{put:Array(41).fill(good)}, 413], manyDel: [{del:Array(201).fill("CFA|a.md")}, 413],
  delCourse: [{del:["Tax|a.md"]}, 400], delPath: [{del:["CFA|../a.md"]}, 400],
};
const out = [];
for (const [name, [body, want]] of Object.entries(cases)) {
  const r = validate(body), got = r.ok ? 0 : r.status;
  if (got !== want) out.push(name + " got " + got + " " + (r.error ?? ""));
}
console.log(JSON.stringify(out));
"""


class ValidatorTest(unittest.TestCase):
    @unittest.skipUnless(NODE, 'node is not installed')
    def test_edge_function_validator(self):
        with open(os.path.join(ROOT, 'app', 'cloud', '12-cfa-notes-function.ts'), encoding='utf-8') as f:
            src = f.read()
        block = src[src.index('// --- validator start'):src.index('// --- validator end')]
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, 'v.mts')
            with open(path, 'w', encoding='utf-8') as f:
                f.write(block + CASES)
            r = subprocess.run([NODE, '--experimental-strip-types', path], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(json.loads(r.stdout), [])


if __name__ == '__main__':
    unittest.main()
