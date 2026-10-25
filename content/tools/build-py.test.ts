// build-stage1.mjs on the py track, against the tiny fixture lessons in content/tools/fixtures/py-root (never content/py/):
// sample running on Pyodide, key filling and --reverify, hash-seed stability, stderr noise, timeouts, lint, docs-verified, new-track.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { validatePack } from '../../src/lib/content/validate';

const HERE = resolve(__dirname);
const BUILD = join(HERE, 'build-stage1.mjs');
const T = 240_000;
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

const STAGE1 = 'src/stage1/basics.mjs';
const STEPS = 'src/steps/basics.mjs';
/** A copy of the fixture content root, with text edits applied to files (relative to py/). */
function sandbox(edits: Record<string, (t: string) => string> = {}) {
  const root = mkdtempSync(join(tmpdir(), 'inkling-build-py-'));
  dirs.push(root);
  cpSync(join(HERE, 'fixtures', 'py-root', 'py'), join(root, 'py'), { recursive: true });
  for (const [file, fn] of Object.entries(edits)) {
    const p = join(root, 'py', file);
    const before = readFileSync(p, 'utf8');
    const after = fn(before);
    if (after === before) throw new Error(`edit of ${file} changed nothing`);
    writeFileSync(p, after);
  }
  return root;
}
function build(root: string, args: string[] = [], env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, [BUILD, 'py', ...args], { encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: root, ...env }, timeout: 200_000 });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const read = (root: string, file: string) => readFileSync(join(root, 'py', file), 'utf8');
const swap = (file: string, from: string, to: string) => ({ [file]: (t: string) => t.replace(from, to) });
const dry = (edits: Record<string, (t: string) => string>, env: Record<string, string> = {}) => build(sandbox(edits), ['--dry-run'], env);
const A = 'print(n, n * 5)'; // the first predict program of the fixture

describe('py track', () => {
  it('builds the fixture: samples run on Pyodide, predict keys are filled (not stored in the pack), steps carry their run', () => {
    const root = sandbox();
    const r = build(root);
    expect(r.out).toMatch(/0 problem\(s\)/);
    expect(r.out).toMatch(/\[\d\d:\d\d\] py-fx-values: snippet/); // progress lines
    expect(r.status).toBe(0);
    const pack = JSON.parse(read(root, 'pack.json'));
    expect(() => validatePack(pack)).not.toThrow();
    expect(pack.questions).toHaveLength(8);
    const a = pack.questions.find((q: any) => q.id === 'py-s1-fx-values-a');
    expect(a).toMatchObject({ type: 'predict_output', answerKey: null });
    expect(pack.questions.every((q: any) => !('verify' in q))).toBe(true);
    const keys = JSON.parse(read(root, 'src/keys.json'));
    expect(keys.toolchain).toBe('pyodide@314.0.7 (CPython 3.14.2)');
    expect(keys.keys['py-s1-fx-values-a']).toMatchObject({ output: '2 10\n' });
    expect(keys.keys['py-s1-fx-loops-a']).toMatchObject({ output: '6\n' });
    expect(Object.keys(keys.keys['py-s1-fx-values-a']).sort()).toEqual(['code', 'output']); // no std for Python
    const lesson = pack.lessons[0];
    expect(lesson.run).toEqual({ std: 'python3.14', exit: 0, stdout: '7\n' });
    const byKind = Object.fromEntries(lesson.steps.map((s: any) => [s.kind, s]));
    expect(byKind.explain.run).toEqual({ std: 'python3.14', exit: 0, stdout: '42\n' });
    expect(lesson.steps.find((s: any) => s.stdin)).toMatchObject({ stdin: '21\n', run: { exit: 0, stdout: '42\n' } });
    expect(byKind.gotcha.run).toMatchObject({ exit: 1 });
    expect(byKind.gotcha.run.stderr).toMatch(/^Traceback[\s\S]*ZeroDivisionError: division by zero\n$/);
    expect(read(root, 'VERIFICATION.stage1.md')).toMatch(/execution \(Pyodide\)/);
    // the docs-verified mcq is listed, not run
    expect(JSON.parse(read(root, 'UNVERIFIED.json'))).toEqual([expect.objectContaining({ id: 'py-s1-fx-loops-b', docs: expect.stringMatching(/^https:\/\/docs\.python\.org/) })]);
    expect(read(root, 'VERIFICATION.stage1.md')).toMatch(/docs-verified \(not run\)/);
  }, T);

  it('a second build keeps the keys; --reverify recomputes them; a changed key with the same code fails until --refill', () => {
    const root = sandbox();
    expect(build(root).status).toBe(0);
    const keysFile = join(root, 'py', 'src', 'keys.json');
    const before = readFileSync(keysFile, 'utf8');
    expect(build(root).status).toBe(0);
    expect(readFileSync(keysFile, 'utf8')).toBe(before);
    const re = build(root, ['--reverify']);
    expect(re.status).toBe(0);
    expect(re.out).toMatch(/all 2 filled keys recomputed.*none differ/);

    const tampered = JSON.parse(before);
    tampered.keys['py-s1-fx-values-a'].output = '9 9\n';
    writeFileSync(keysFile, JSON.stringify(tampered));
    const bad = build(root, ['--reverify']);
    expect(bad.status).toBe(1);
    expect(bad.out).toMatch(/DIFF {2}py-s1-fx-values-a: stored "9 9\\n", now "2 10\\n"/);
    expect(JSON.parse(readFileSync(keysFile, 'utf8')).keys['py-s1-fx-values-a'].output).toBe('9 9\n'); // reverify writes nothing
    expect(build(root).out).toMatch(/filled key changed with the same code/);
    expect(build(root, ['--refill']).status).toBe(0);
    expect(JSON.parse(readFileSync(keysFile, 'utf8')).keys['py-s1-fx-values-a'].output).toBe('2 10\n');
  }, T);

  it('a changed program refills its key without --refill; --dry-run writes nothing', () => {
    const root = sandbox();
    const packBefore = read(root, 'pack.json');
    expect(build(root, ['--dry-run']).status).toBe(0);
    expect(read(root, 'pack.json')).toBe(packBefore);
    expect(existsSync(join(root, 'py', 'src', 'keys.json'))).toBe(false);
    build(root);
    writeFileSync(join(root, 'py', STAGE1), read(root, STAGE1).replace('n * 5', 'n * 6'));
    expect(build(root).status).toBe(0);
    expect(JSON.parse(read(root, 'src/keys.json')).keys['py-s1-fx-values-a'].output).toBe('2 12\n');
  }, T);

  it('output that depends on the hash seed is caught: a set of strings differs between instances', () => {
    const r = dry(swap(STAGE1, A, 'print({"b", "a", "c", "d", "e", "f"})'));
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/py-s1-fx-values-a .*not stable between two runs/);
    expect(r.out).toMatch(/warn .*builds a set of strings/); // the lint warns before the run proves it
  }, T);

  it('stderr noise in a lesson snippet fails the build (a warning would show in the learner\'s Run panel)', () => {
    const r = dry(swap(STAGE1, "snippet: 'x = 3\\ny = 4\\nprint(x + y)\\n'", "snippet: 'import warnings\\nwarnings.warn(\"w\")\\nx = 3\\ny = 4\\nprint(x + y)\\n'"));
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/py-fx-values lesson: snippet check: writes to stderr: .*UserWarning/s);
  }, T);

  it('a step that must raise says so with error: { type }; the wrong type or no error fails', () => {
    expect(dry(swap(STEPS, "error: { type: 'ZeroDivisionError', contains: 'zero' }", "error: { type: 'ValueError' }")).out).toMatch(/uncaught ZeroDivisionError: "division by zero", expected ValueError/);
    expect(dry(swap(STEPS, "code: 'print(1 / 0)\\n',", "code: 'print(1)\\n',")).out).toMatch(/expected an uncaught exception \(ZeroDivisionError\), the program ended with exit 0/);
    const raises = dry(swap(STEPS, "verify: { error: { type: 'ZeroDivisionError', contains: 'zero' } },", ''));
    expect(raises.status).toBe(1);
    expect(raises.out).toMatch(/uncaught ZeroDivisionError.*say error: \{ type: 'ZeroDivisionError' \}/s);
    const c = dry(swap(STEPS, "verify: { error: { type: 'ZeroDivisionError', contains: 'zero' } },", "expectCompileError: { line: 1 },"));
    expect(c.out).toMatch(/expectCompileError is for C and C\+\+/);
  }, T);

  it('text that says what the code prints is compared with the run', () => {
    const r = dry(swap(STEPS, 'This prints `42`.', 'This prints `43`.'));
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/says it prints `43`, but the code prints "42\\n"/);
  }, T);

  it('an infinite loop is killed at the run timeout and reported', () => {
    const t0 = Date.now();
    const r = dry(swap(STAGE1, "snippet: 'x = 3\\ny = 4\\nprint(x + y)\\n'", "snippet: 'while True:\\n    pass\\n'"), { INKLING_PY_RUN_MS: '800' });
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/timed out/);
    expect(Date.now() - t0).toBeLessThan(60_000);
  }, T);

  it('lint: nondeterminism, stdin, wrong fence tag, traceback wording, blank-marker collisions', () => {
    expect(dry(swap(STAGE1, 'n = 2\\nprint', 'import random\\nn = 2\\nprint')).out).toMatch(/predict_output code must be deterministic: no import random/);
    expect(dry(swap(STAGE1, 'n = 2\\nprint', 'n = int(input())\\nprint')).out).toMatch(/must not read stdin/);
    expect(dry(swap(STAGE1, 'n = 2\\nprint', 'n = id(2)\\nprint')).out).toMatch(/deterministic: no id\(/);
    expect(dry(swap(STAGE1, 'n = 2\\nprint', 'import time\\nn = int(time.time())\\nprint')).out).toMatch(/deterministic: no time\.time/);
    expect(dry(swap(STAGE1, '```python\\nn = 2', '```py\\nn = 2')).out).toMatch(/fence tag `py`: write ```python/);
    expect(dry(swap(STAGE1, "accept: ['ZeroDivisionError']", "accept: ['ZeroDivisionError: division by zero']")).out).toMatch(/must not be traceback or exception-message lines/);
    expect(dry(swap(STAGE1, 'print(___)', 'a___b = 1; print(___)')).out).toMatch(/3\+ underscores touches a blank marker/);
  }, T);

  it('code over 14 lines in a step fails (the cap is 14 for Python, like js, svelte and sql)', () => {
    const long = Array.from({ length: 15 }, (_, i) => `v${i} = ${i}`).join('\\n');
    const r = dry(swap(STEPS, "code: 'print(42)\\n',", `code: '${long}\\n',`));
    expect(r.out).toMatch(/code: up to 14 lines/);
    expect(r.status).toBe(1);
  }, T);

  it('docs-verified checks are not run and need a link and a claim; building without them removes UNVERIFIED.json', () => {
    const bad = dry(swap(STAGE1, "docs: 'https://docs.python.org/3/library/stdtypes.html#ranges',", "docs: 'nope',"));
    expect(bad.status).toBe(1);
    expect(bad.out).toMatch(/docs: an https link/);
    const root = sandbox();
    expect(build(root).out).toMatch(/1 docs-verified/);
    expect(existsSync(join(root, 'py', 'UNVERIFIED.json'))).toBe(true);
    writeFileSync(join(root, 'py', STAGE1), read(root, STAGE1).replace(/verify: \{ docs:[^}]*\},/, "verify: { reasoning: 'x' },"));
    expect(build(root).status).toBe(0);
    expect(existsSync(join(root, 'py', 'UNVERIFIED.json'))).toBe(false);
  }, T);

  it('a short answer whose accepted value is not in any check output is a warning, not a failure', () => {
    const r = dry(swap(STAGE1, "accept: ['3']", "accept: ['4']"));
    expect(r.status).toBe(0);
    expect(r.out).toMatch(/warn .*no check output equals an accepted answer/);
  }, T);
});

describe('new-track.mjs py', () => {
  it('scaffolds a valid empty pack and a keys.json seed that build-stage1 accepts, and refuses to overwrite', () => {
    const root = mkdtempSync(join(tmpdir(), 'inkling-newtrack-py-'));
    dirs.push(root);
    const env = { ...process.env, INKLING_CONTENT_ROOT: root };
    const make = (track = 'py') => spawnSync(process.execPath, [join(HERE, 'new-track.mjs'), track], { encoding: 'utf8', env });
    expect(make().status).toBe(0);
    expect(() => validatePack(JSON.parse(readFileSync(join(root, 'py', 'pack.json'), 'utf8')))).not.toThrow();
    for (const d of ['stage1', 'steps', 'stage2', 'stage3', 'bosses']) expect(existsSync(join(root, 'py', 'src', d)), d).toBe(true);
    expect(JSON.parse(readFileSync(join(root, 'py', 'src', 'keys.json'), 'utf8'))).toEqual({ toolchain: 'pyodide@314.0.7 (CPython 3.14.2)', keys: {} });
    expect(readFileSync(join(root, 'py', 'src', 'chapters.mjs'), 'utf8')).toMatch(/Pyodide/);
    expect(make().status).toBe(1);
    const r = build(root, ['--dry-run']);
    expect(r.out).toMatch(/0 concepts, 0 questions/);
    expect(r.status).toBe(0);
    expect(make('js').status).toBe(2);
    expect(dirname(join(root, 'py'))).toBe(root);
  }, T);
});
