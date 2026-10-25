// The Pyodide engine for Python answer keys (pyrun.mjs): real runs in fresh instances, the contract the build tools rely on.
import { afterAll, describe, expect, it } from 'vitest';
import { docsCheck, jobOf, runPy, runStable, stopPy, toolchain } from './pyrun.mjs';

afterAll(() => stopPy());
const T = 60_000;
const fresh = { fresh: true };
// A unique marker keeps a test's cache entry its own.
const nonce = () => `${Date.now()}_${Math.random().toString(36).slice(2)}`;

describe('pyrun (Pyodide in Node)', () => {
  it('uses the pinned Pyodide: CPython 3.14.2 on emscripten', async () => {
    expect(toolchain).toMatchObject({ name: 'pyodide', version: '314.0.7', python: '3.14.2' });
    const r = await runPy({ code: 'import sys, platform\nprint(sys.version_info[:3], sys.platform, platform.python_implementation())' }, fresh);
    expect(r.stdout).toBe("(3, 14, 2) emscripten CPython\n");
  }, T);

  it('captures stdout and exit code 0; the entry runs as __main__ with sys.argv and its directory on sys.path', async () => {
    const r = await runPy({ code: 'import sys\nprint("hi", __name__, sys.argv)\nif __name__ == "__main__":\n    print("main")', args: ['a', 'b'] }, fresh);
    expect(r).toMatchObject({ engine: 'pyodide', stdout: "hi __main__ ['main.py', 'a', 'b']\nmain\n", stderr: '', exitCode: 0, timedOut: false });
    expect(r.traceback).toBeUndefined();
  }, T);

  it('feeds stdin to input() and sys.stdin; end of input is EOFError', async () => {
    const r = await runPy({ code: 'name = input("name? ")\nrest = __import__("sys").stdin.read()\nprint(name.upper(), repr(rest))', stdin: 'ada\nx\ny\n' }, fresh);
    expect(r.stdout).toBe("name? ADA 'x\\ny\\n'\n");
    const eof = await runPy({ code: 'input()' }, fresh);
    expect(eof).toMatchObject({ exitCode: 1, errorType: 'EOFError' });
  }, T);

  it('an uncaught exception is exit 1 with the learner\'s traceback only (file names as given, no runner frames)', async () => {
    const r = await runPy({ files: { 'main.py': 'import util\nutil.boom()\n', 'util.py': 'def boom():\n    raise ValueError("bad")\n' } }, fresh);
    expect(r.exitCode).toBe(1);
    expect(r).toMatchObject({ errorType: 'ValueError', errorMessage: 'bad', stdout: '' });
    expect(r.traceback).toBe(r.stderr);
    expect(r.stderr).toMatch(/^Traceback \(most recent call last\):\n {2}File "main.py", line 2, in <module>\n/);
    expect(r.stderr).toContain('File "util.py", line 2, in boom');
    expect(r.stderr).not.toMatch(/inkling|<exec>|\/work\/|callPromising/);
    expect(r.stderr.endsWith('ValueError: bad\n')).toBe(true);
  }, T);

  it('a syntax error names main.py and has no traceback header', async () => {
    const r = await runPy({ code: 'x = (\n' }, fresh);
    expect(r).toMatchObject({ exitCode: 1, errorType: 'SyntaxError' });
    expect(r.stderr).toContain('File "main.py", line 1');
  }, T);

  it('sys.exit(n) gives exit n, sys.exit("text") prints it on stderr with exit 1, output before it is kept', async () => {
    expect(await runPy({ code: 'import sys\nprint("a")\nsys.exit(3)' }, fresh)).toMatchObject({ exitCode: 3, stdout: 'a\n', stderr: '' });
    expect(await runPy({ code: 'import sys\nsys.exit("nope")' }, fresh)).toMatchObject({ exitCode: 1, stderr: 'nope\n' });
    expect(await runPy({ code: 'raise SystemExit' }, fresh)).toMatchObject({ exitCode: 0 });
  }, T);

  it('os._exit(n) is exit n (not a crash); non-ASCII output survives chunk boundaries', async () => {
    const r = await runPy({ code: 'import os, sys\nsys.stdout.write("a" * 8191 + "é€😀" * 400 + "\\n")\nprint("done")\nos._exit(5)' }, fresh);
    expect(r).toMatchObject({ exitCode: 5, timedOut: false });
    expect(r.crashed).toBeUndefined();
    expect(r.stdout).toBe('a'.repeat(8191) + 'é€😀'.repeat(400) + '\ndone\n');
  }, T);

  it('keeps the order within each stream and keeps the streams apart', async () => {
    const r = await runPy({ code: 'import sys\nprint("a")\nprint("b", file=sys.stderr)\nprint("c")\nsys.stderr.write("d")' }, fresh);
    expect(r).toMatchObject({ stdout: 'a\nc\n', stderr: 'b\nd' });
  }, T);

  it('an endless loop is stopped at the timeout and reported, with the output so far', async () => {
    const r = await runPy({ code: 'print("start", flush=True)\nwhile True:\n    pass', timeoutMs: 1000 }, fresh);
    expect(r).toMatchObject({ timedOut: true, exitCode: null });
    expect(r.stdout).toBe('start\n');
    expect(r.ms.run).toBeGreaterThanOrEqual(1000);
    expect(r.ms.run).toBeLessThan(4000);
  }, T);

  it('runaway output is cut at 64 KB and the worker ends', async () => {
    const r = await runPy({ code: 'while True:\n    print("x" * 100)' }, fresh);
    expect(r.truncated).toBe(true);
    expect(r.exitCode).toBeNull();
    expect(r.stdout.length).toBeLessThanOrEqual(64 * 1024);
  }, T);

  it('two files and a package import; files and extra run files sit in the working directory', async () => {
    const r = await runPy({
      files: { 'main.py': 'from pkg import mod\nimport pathlib\nprint(mod.f(), pathlib.Path("data.txt").read_text().strip(), sorted(p.name for p in pathlib.Path(".").iterdir()))', 'pkg/__init__.py': '', 'pkg/mod.py': 'def f():\n    return "ok"\n' },
      runFiles: { 'data.txt': 'hello\n' },
    }, fresh);
    expect(r.stdout).toBe("ok hello ['data.txt', 'main.py', 'pkg']\n");
  }, T);

  it('a nested entry puts its own directory first on sys.path; asyncio.run, dataclasses and unittest.main work', async () => {
    const r = await runPy({
      files: { 'app/run.py': 'import helper\nimport asyncio\nfrom dataclasses import dataclass\n@dataclass\nclass P:\n    x: int\nasync def m():\n    await asyncio.sleep(0.01)\n    return P(helper.N)\nprint(asyncio.run(m()))', 'app/helper.py': 'N = 4\n' },
      entry: 'app/run.py',
    }, fresh);
    expect(r).toMatchObject({ stdout: 'P(x=4)\n', exitCode: 0 });
    const u = await runPy({ code: 'import unittest\nclass T(unittest.TestCase):\n    def test_a(self):\n        self.assertEqual(1, 1)\nunittest.main()' }, fresh);
    expect(u).toMatchObject({ exitCode: 0 });
    expect(u.stderr).toContain('Ran 1 test');
  }, T);

  it('threads cannot start (RuntimeError), as in the learner\'s browser', async () => {
    const r = await runPy({ code: 'import threading\nthreading.Thread(target=print).start()' }, fresh);
    expect(r).toMatchObject({ exitCode: 1, errorType: 'RuntimeError', errorMessage: "can't start new thread" });
  }, T);

  it('every program gets a fresh instance: no module or global state leaks, and set order of strings differs between instances', async () => {
    const mark = 'import sys\nsys.leak = getattr(sys, "leak", 0) + 1\nprint(sys.leak)';
    expect((await runPy({ code: mark }, fresh)).stdout).toBe('1\n');
    expect((await runPy({ code: mark }, fresh)).stdout).toBe('1\n');
    const unstable = await runStable({ code: 'print({"b", "a", "c", "d", "e", "f", "g"})' }, fresh);
    expect(unstable.stable).toBe(false);
    const ok = await runStable({ code: 'print(sorted({"b", "a"}), {1, 2, 3})' }, fresh);
    expect(ok).toMatchObject({ stable: true });
    expect(ok.first.stdout).toBe("['a', 'b'] {1, 2, 3}\n");
  }, T);

  it('caches results by a hash of what ran; fresh and INKLING_PY_CACHE=0 bypass; a timeout is never cached', async () => {
    const code = `print("${nonce()}")`;
    const a = await runPy({ code });
    expect(a.cached).toBe(false);
    const b = await runPy({ code });
    expect(b).toMatchObject({ cached: true, stdout: a.stdout, exitCode: 0 });
    expect((await runPy({ code }, fresh)).cached).toBe(false);
    const slow = { code: `# ${nonce()}\nwhile True: pass`, timeoutMs: 500 };
    expect((await runPy(slow)).timedOut).toBe(true);
    expect((await runPy(slow)).cached).toBe(false);
  }, T);

  it('jobOf: code is main.py, the entry defaults to main.py or the first .py file, a missing entry is an error', () => {
    expect(jobOf({ code: 'x' })).toMatchObject({ files: { 'main.py': 'x' }, entry: 'main.py' });
    expect(jobOf({ files: { 'a.py': 'x' } }).entry).toBe('a.py');
    expect(() => jobOf({ files: { 'a.py': 'x' }, entry: 'b.py' })).toThrow(/entry b\.py/);
    expect(() => jobOf({})).toThrow(/needs code/);
    // code with files: the code is the entry file (a driver over repo files)
    expect(jobOf({ code: 'y', files: { 'a.py': 'x' } })).toMatchObject({ files: { 'a.py': 'x', 'main.py': 'y' }, entry: 'main.py' });
  });

  it('docsCheck needs an https link and a claim; a docs spec is not run', async () => {
    expect(docsCheck({ docs: 'https://docs.python.org/3/', claim: 'the sentence the page states' }).problems).toEqual([]);
    expect(docsCheck({ docs: 'http://x', claim: 'short' }).problems).toHaveLength(2);
    expect((await runPy({ engine: 'docs', docs: 'https://docs.python.org/3/', claim: 'a sentence long enough' })).engine).toBe('docs');
  });
});
