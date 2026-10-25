// The Python runner contract: the stub, the fake, and the registry that runs a snippet or a request through whichever is installed
// (src/lib/runner/{py,pyStub,pyFake,registry}.ts). The real runner (Pyodide) is exercised by the e2e suites.
import { afterEach, describe, expect, it } from 'vitest';
import { getPyRunner, setPyRunner } from '../../src/lib/runner/py';
import { createPyStub } from '../../src/lib/runner/pyStub';
import { errorPyResult, FakePyRunner, okPyResult } from '../../src/lib/runner/pyFake';
import { canRun, pythonLanguage, pySnippetRequest, runnerFor, runPyRequest, runPython } from '../../src/lib/runner/registry';
import { pyCacheKey } from '../../src/lib/runner/pySupport';
import { runPyRequestFlow, runPySnippetFlow } from '../../src/lib/lesson/pyRunFlow';

afterEach(() => {
  setPyRunner(null);
  delete (globalThis as { __INKLING_PY_RUNNER__?: unknown }).__INKLING_PY_RUNNER__;
});

describe('getPyRunner', () => {
  it('is the stub when nothing is installed: unavailable, and every run says so', async () => {
    const r = getPyRunner();
    expect(r.status()).toBe('unavailable');
    expect(await r.run({ files: { 'main.py': 'print(1)' } })).toMatchObject({ unavailable: true, exitCode: null });
    await expect(r.prepare()).resolves.toBeUndefined();
    expect(canRun('py')).toBe(false);
  });
  it('an injected runner wins, then window.__INKLING_PY_RUNNER__, then the stub', () => {
    const a = new FakePyRunner();
    const b = new FakePyRunner();
    (globalThis as { __INKLING_PY_RUNNER__?: unknown }).__INKLING_PY_RUNNER__ = b;
    expect(getPyRunner()).toBe(b);
    setPyRunner(a);
    expect(getPyRunner()).toBe(a);
    setPyRunner(null);
    expect(getPyRunner()).toBe(b);
  });
  it('the registry gives the same runtime to the UI for py as for the native tracks, and none for js', () => {
    const f = new FakePyRunner({ status: 'cold' });
    setPyRunner(f);
    expect(runnerFor('py')).toBe(f);
    expect(runnerFor('js')).toBeNull();
    expect(runnerFor('c')).not.toBeNull();
    expect(canRun('py')).toBe(true);
    expect(pythonLanguage('py')).toBe('py');
    expect(pythonLanguage('c')).toBeNull();
    expect(pythonLanguage(undefined)).toBeNull();
  });
});

describe('FakePyRunner', () => {
  it('answers by rule (later rules win), then by queue, then by fallback, and records every call', async () => {
    const f = new FakePyRunner({ fallback: { stdout: 'fb\n' } });
    f.when('print(1)', { stdout: '1\n' }).when(/two/, { stdout: '2\n' }).when((r) => !!r.stdin, (r) => ({ stdout: r.stdin }));
    f.queue({ stdout: 'q1\n' });
    expect((await f.run({ files: { 'main.py': 'print(1)' } })).stdout).toBe('1\n');
    expect((await f.run({ files: { 'main.py': '# two' } })).stdout).toBe('2\n');
    expect((await f.run({ files: { 'main.py': 'x' }, stdin: 'in' })).stdout).toBe('in');
    expect((await f.run({ files: { 'main.py': 'x' } })).stdout).toBe('q1\n');
    expect((await f.run({ files: { 'main.py': 'x' } })).stdout).toBe('fb\n');
    expect(f.calls).toHaveLength(5);
    expect(FakePyRunner.keyOf(f.calls[0])).toBe(pyCacheKey(f.calls[0]));
  });
  it('prepare moves cold to ready and reports progress; dispose goes cold', async () => {
    const f = new FakePyRunner({ status: 'cold' });
    const seen: number[] = [];
    await f.prepare((d) => seen.push(d));
    expect([f.status(), seen, f.prepared]).toEqual(['ready', [1], 1]);
    f.dispose();
    expect(f.status()).toBe('cold');
  });
  it('okPyResult and errorPyResult build the usual results', () => {
    expect(okPyResult('a\n')).toMatchObject({ stdout: 'a\n', exitCode: 0 });
    const e = errorPyResult('NameError', "name 'x' is not defined", 3);
    expect(e).toMatchObject({ exitCode: 1, error: { type: 'NameError', line: 3, file: 'main.py' } });
    expect(e.stderr).toMatch(/File "main.py", line 3/);
  });
});

describe('runPyRequest / runPython', () => {
  it('validates before running, and never calls the runner with a bad request', async () => {
    const f = new FakePyRunner();
    setPyRunner(f);
    const r = await runPyRequest({ files: { 'a.py': '' } });
    expect(r.crashed).toMatch(/not among the files/);
    expect(r.exitCode).toBeNull();
    expect(f.calls).toHaveLength(0);
  });
  it('runs a snippet as main.py and returns the lesson RunResult next to the raw result', async () => {
    const f = new FakePyRunner({ fallback: { stdout: '7\n' } });
    setPyRunner(f);
    const { raw, result } = await runPython('print(7)', { stdin: 'x' });
    expect(f.calls[0]).toEqual(pySnippetRequest('print(7)', { stdin: 'x' }));
    expect(raw.stdout).toBe('7\n');
    expect(result).toMatchObject({ output: '7\n', status: 'ok' });
  });
  it('an unavailable runner answers unavailable; a runner that throws becomes a crash result', async () => {
    setPyRunner(createPyStub());
    expect((await runPython('x')).raw.unavailable).toBe(true);
    const f = new FakePyRunner();
    f.run = async () => {
      throw new Error('boom');
    };
    setPyRunner(f);
    const r = await runPython('x');
    expect(r.raw).toMatchObject({ exitCode: null, crashed: 'boom' });
    expect(r.result.status).toBe('error');
  });
  it('adapts the result: an exception on stderr with exit 1 gets its parsed error', async () => {
    setPyRunner(new FakePyRunner({ fallback: { exitCode: 1, stderr: 'Traceback (most recent call last):\n  File "main.py", line 2, in <module>\n    f()\nKeyError: 1\n' } }));
    expect((await runPython('f()')).raw.error).toMatchObject({ type: 'KeyError', message: '1', line: 2 });
  });
});

describe('the Run flow (no UI)', () => {
  it('a cold runtime is downloaded first, then the program runs; the view carries the output and the state', async () => {
    const f = new FakePyRunner({ status: 'cold', fallback: { stdout: '42\n' } });
    setPyRunner(f);
    const states: string[] = [];
    const v = await runPySnippetFlow({ snippet: 'print(42)', stdin: '21\n', onState: () => states.push(f.status()) });
    expect(v).toMatchObject({ state: 'ok', stdout: '42\n' });
    expect(f.prepared).toBe(1);
    expect(f.calls[0]).toMatchObject({ files: { 'main.py': 'print(42)' }, stdin: '21\n' });
    expect(states).toEqual(['ready', 'ready'].map(() => expect.any(String)));
    await runPySnippetFlow({ snippet: 'print(42)' });
    expect(f.prepared).toBe(1); // not downloaded again
    expect(f.calls[1].stdin).toBeUndefined();
  });
  it('a failed download is an error view, and nothing runs', async () => {
    const f = new FakePyRunner({ status: 'cold' });
    f.prepare = async () => {
      throw new Error('offline');
    };
    setPyRunner(f);
    const v = await runPySnippetFlow({ snippet: 'x' });
    expect(v.state).toBe('crash');
    expect(v.headline).toMatch(/could not be downloaded: offline/);
    expect(f.calls).toHaveLength(0);
  });
  it('a request flow (the console) returns the view and the raw result', async () => {
    setPyRunner(new FakePyRunner({ fallback: errorPyResult('ZeroDivisionError', 'division by zero', 4, 'pkg/mod.py') }));
    const { view, raw } = await runPyRequestFlow({ request: { files: { 'main.py': '', 'pkg/mod.py': '' }, entry: 'main.py' } });
    expect(view).toMatchObject({ state: 'exception', headline: 'It stopped with ZeroDivisionError on line 4 of pkg/mod.py.' });
    expect(raw?.exitCode).toBe(1);
  });
});
