// The C and C++ runner contract (src/lib/runner/c.ts): every CRunner honours it; the registry dispatches by language
// without touching js, svelte or sql. The real WASM runner (step E11) joins the contract suite behind INKLING_C_REAL=1.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCRunner, registerCRunnerFactory, setCRunner, type CRunner, type CRunRequest, type CRunResult } from '../../src/lib/runner/c';
import { createStubRunner, unavailableResult } from '../../src/lib/runner/cStub';
import { FakeRunner, errorResult, okResult } from '../../src/lib/runner/cFake';
import { makeResult } from '../../src/lib/runner/cSupport';
import { canRun, nativeLanguage, runNative, runRequest, runnerFor, snippetRequest } from '../../src/lib/runner/registry';
import { gradePredictOutput } from '../../src/lib/grading/graders';
import { LANGUAGES } from '../../src/lib/types';

const HELLO: CRunRequest = { files: { 'main.c': '#include <stdio.h>\nint main(void) { puts("hi"); return 0; }\n' }, std: 'c17' };

afterEach(() => {
  setCRunner(null);
  registerCRunnerFactory(null);
  delete (globalThis as { __INKLING_C_RUNNER__?: CRunner }).__INKLING_C_RUNNER__;
  vi.useRealTimers();
});

const runners: [string, () => CRunner][] = [
  ['stub', createStubRunner],
  ['fake', () => new FakeRunner({ fallback: { stdout: 'hi\n' } })],
];

describe.each(runners)('CRunner contract: %s', (_name, make) => {
  it('has a status, a prepare that resolves, a result of the agreed shape, and a dispose', async () => {
    const r = make();
    expect(['unavailable', 'cold', 'downloading', 'ready']).toContain(r.status());
    await expect(r.prepare()).resolves.toBeUndefined();
    const res = await r.compileAndRun(HELLO);
    expect(Object.keys(res).sort()).toEqual(expect.arrayContaining(['compileErrors', 'exitCode', 'ms', 'stderr', 'stdout', 'timedOut', 'warnings']));
    expect(typeof res.stdout).toBe('string');
    expect(typeof res.stderr).toBe('string');
    expect(Array.isArray(res.compileErrors) && Array.isArray(res.warnings)).toBe(true);
    expect(res.exitCode === null || Number.isInteger(res.exitCode)).toBe(true);
    expect([typeof res.ms.compile, typeof res.ms.run]).toEqual(['number', 'number']);
    r.dispose();
  });
});

describe('StubRunner', () => {
  it('says the C tools are not installed: unavailable, no exit code, no compile errors', async () => {
    const r = createStubRunner();
    expect(r.status()).toBe('unavailable');
    expect(await r.compileAndRun(HELLO)).toEqual(unavailableResult());
    expect(unavailableResult()).toMatchObject({ unavailable: true, exitCode: null, compileErrors: [], stdout: '', timedOut: false });
    expect(unavailableResult().stderr).toBe('The C tools are not installed in this build.');
  });
});

describe('FakeRunner', () => {
  it('records every request and answers from rules, then the queue, then the fallback', async () => {
    const f = new FakeRunner();
    f.when('puts("hi")', { stdout: 'hi\n' }).queue({ stdout: 'first\n' }, { stdout: 'second\n', exitCode: 2 });
    expect((await f.compileAndRun(HELLO)).stdout).toBe('hi\n');
    const other = { files: { 'main.c': 'int main(void){return 0;}' }, std: 'c17' as const };
    expect((await f.compileAndRun(other)).stdout).toBe('first\n');
    expect(await f.compileAndRun(other)).toMatchObject({ stdout: 'second\n', exitCode: 2 });
    expect(await f.compileAndRun(other)).toMatchObject({ stdout: '', exitCode: 0 }); // fallback
    expect(f.calls).toHaveLength(4);
    expect(f.calls[0]).toBe(HELLO);
  });
  it('matches by pattern or predicate, later rules win, results may depend on the request', async () => {
    const f = new FakeRunner();
    f.when(/printf/, { stdout: 'p\n' }).when((req) => req.std === 'c++20', { stdout: 'cpp20\n' }).when('main', (req) => ({ stdout: `${Object.keys(req.files)[0]}\n` }));
    expect((await f.compileAndRun({ files: { 'a.c': 'int main(void){ printf("x"); }' }, std: 'c17' })).stdout).toBe('a.c\n'); // the latest rule that matches
    expect((await f.compileAndRun({ files: { 'a.cpp': 'void g(){}' }, std: 'c++20' })).stdout).toBe('cpp20\n');
  });
  it('exit code is null whenever the program did not run to the end, and the helpers build common shapes', async () => {
    expect(okResult('x\n')).toMatchObject({ stdout: 'x\n', exitCode: 0 });
    expect(errorResult('main.c', 3, 'boom')).toMatchObject({ exitCode: null, compileErrors: [{ file: 'main.c', line: 3, col: 1, severity: 'error', message: 'boom' }] });
    expect(makeResult({ timedOut: true }).exitCode).toBeNull();
    expect(makeResult({ trap: 'unreachable' }).exitCode).toBeNull();
    expect(makeResult({ trap: 'unreachable', exitCode: 134 }).exitCode).toBe(134); // an explicit value wins
  });
  it('prepare moves a cold runner to ready and reports progress; dispose makes it cold again', async () => {
    const f = new FakeRunner({ status: 'cold' });
    const progress = vi.fn();
    await f.prepare(progress);
    expect(f.status()).toBe('ready');
    expect(progress).toHaveBeenCalledWith(1, 1);
    expect(f.prepared).toBe(1);
    f.dispose();
    expect(f.status()).toBe('cold');
  });
});

describe('getCRunner', () => {
  it('is the stub until something else is registered', () => {
    expect(getCRunner().status()).toBe('unavailable');
    expect(getCRunner()).toBe(getCRunner());
  });
  it('prefers an injected runner, then window.__INKLING_C_RUNNER__, then a registered real runner, then the stub', () => {
    const real = new FakeRunner();
    registerCRunnerFactory(() => real);
    expect(getCRunner()).toBe(real);
    const e2e = new FakeRunner();
    (globalThis as { __INKLING_C_RUNNER__?: CRunner }).__INKLING_C_RUNNER__ = e2e;
    expect(getCRunner()).toBe(e2e);
    const injected = new FakeRunner();
    setCRunner(injected);
    expect(getCRunner()).toBe(injected);
    setCRunner(null);
    delete (globalThis as { __INKLING_C_RUNNER__?: CRunner }).__INKLING_C_RUNNER__;
    expect(getCRunner()).toBe(real);
    registerCRunnerFactory(null);
    expect(getCRunner().status()).toBe('unavailable');
  });
  it('constructs the real runner lazily, once', () => {
    const make = vi.fn(() => new FakeRunner());
    registerCRunnerFactory(make);
    expect(make).not.toHaveBeenCalled();
    getCRunner();
    getCRunner();
    expect(make).toHaveBeenCalledOnce();
  });
});

describe('registry: dispatch by language', () => {
  it('only the languages with a downloadable runtime (c, cpp, py) have a runner here; js, svelte and sql keep their own dispatch', () => {
    expect(LANGUAGES.filter((l) => runnerFor(l) !== null)).toEqual(['c', 'cpp', 'py']);
    expect(nativeLanguage('c')).toBe('c');
    expect(nativeLanguage('cpp')).toBe('cpp');
    for (const s of ['js', 'svelte', 'sql', 'py', 'c++', '', undefined]) expect(nativeLanguage(s)).toBeNull();
  });
  it('canRun follows the runner status: the stub cannot, a ready fake can', () => {
    expect(canRun('c')).toBe(false);
    expect(canRun('js')).toBe(false);
    setCRunner(new FakeRunner());
    expect(canRun('c')).toBe(true);
    expect(canRun('cpp')).toBe(true);
    expect(canRun('sql')).toBe(false);
    setCRunner(new FakeRunner({ status: 'cold' }));
    expect(canRun('c')).toBe(true);
  });
  it('builds one-file snippet requests with the track entry and standard', () => {
    expect(snippetRequest('c', 'int x;')).toEqual({ files: { 'main.c': 'int x;' }, std: 'c17' });
    expect(snippetRequest('cpp', '// std=c++20\nint x;')).toMatchObject({ files: { 'main.cpp': '// std=c++20\nint x;' }, std: 'c++20' });
    expect(snippetRequest('c', 'x', { stdin: 'in' }).stdin).toBe('in');
  });
  it('with the stub: an unavailable result, mapped to a note and no output', async () => {
    const { raw, result } = await runNative('c', 'int main(void){}');
    expect(raw.unavailable).toBe(true);
    expect(result).toMatchObject({ output: '', status: 'error', lines: [{ level: 'info', text: 'The C tools are not installed in this build.' }] });
  });
  it('with a fake: runs the snippet, and the output grades a prediction like JS output does', async () => {
    const f = new FakeRunner().when('puts', { stdout: 'hi\n' });
    setCRunner(f);
    const { raw, result } = await runNative('c', HELLO.files['main.c']);
    expect(raw.exitCode).toBe(0);
    expect(result.output).toBe('hi\n');
    expect(f.calls[0]).toMatchObject({ files: { 'main.c': HELLO.files['main.c'] }, std: 'c17' });
    expect(gradePredictOutput('  hi  \n\n', result.output).score).toBe(1);
    expect(gradePredictOutput('ho', result.output).score).toBe(0);
  });
  it('a compile error comes back as an error result with the diagnostics, and nothing runs', async () => {
    setCRunner(new FakeRunner({ fallback: errorResult('main.c', 4, "expected ';' after expression", 20) }));
    const { result } = await runNative('c', 'int main(void) {\n}\n');
    expect(result.status).toBe('error');
    expect(result.lines).toEqual([{ level: 'error', text: "main.c:4:20: error: expected ';' after expression" }]);
  });
  it('refuses an invalid request without calling the runner, and says why', async () => {
    const f = new FakeRunner();
    setCRunner(f);
    const raw = await runRequest('c', { files: {}, std: 'c17' });
    expect(raw.compileErrors[0].message).toMatch(/No files/);
    const cppOnC = await runRequest('c', { files: { 'a.cpp': '' }, std: 'c++20' });
    expect(cppOnC.compileErrors[0].message).toMatch(/not a C standard/);
    expect(f.calls).toHaveLength(0);
  });
  it('caps the output of a runner that prints too much', async () => {
    setCRunner(new FakeRunner({ fallback: { stdout: 'x\n'.repeat(5000) } }));
    const { raw, result } = await runNative('c', 'int main(void){}');
    expect(raw.truncated).toBe(true);
    expect(raw.stdout.split('\n')).toHaveLength(1001);
    expect(result.status).toBe('truncated');
  });
  it('a runner that throws becomes an error result; one that hangs is cut off at the deadline and disposed', async () => {
    const throwing: CRunner = { ...createStubRunner(), status: () => 'ready', compileAndRun: async () => { throw new Error('worker died'); } };
    setCRunner(throwing);
    expect((await runNative('c', 'x')).raw).toMatchObject({ exitCode: null, stderr: 'The C tools failed: worker died' });

    vi.useFakeTimers();
    const dispose = vi.fn();
    const hanging: CRunner = { ...createStubRunner(), status: () => 'ready', compileAndRun: () => new Promise<CRunResult>(() => {}), dispose };
    setCRunner(hanging);
    const p = runNative('c', 'x', { compileTimeoutMs: 100, timeoutMs: 100 });
    await vi.advanceTimersByTimeAsync(2300);
    const { raw, result } = await p;
    expect(raw.timedOut).toBe(true);
    expect(result.status).toBe('timeout');
    expect(dispose).toHaveBeenCalledOnce();
  });
});
