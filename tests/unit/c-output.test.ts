// The C / C++ lesson run UI as data: view-model of a run (cOutput.ts) and one Run press (nativeRunFlow.ts), with the fake runner.
import { afterEach, describe, expect, it } from 'vitest';
import { buildView, toolsNote, viewOf } from '../../src/lib/lesson/cOutput';
import { runSnippetFlow } from '../../src/lib/lesson/nativeRunFlow';
import { setCRunner } from '../../src/lib/runner/c';
import { FakeRunner, errorResult, okResult } from '../../src/lib/runner/cFake';
import { createStubRunner, unavailableResult } from '../../src/lib/runner/cStub';
import { describeTrap, makeResult } from '../../src/lib/runner/cSupport';

afterEach(() => setCRunner(null));

const diag = (over: object = {}) => ({ file: 'main.c', line: 3, col: 5, severity: 'warning' as const, message: 'unused variable', ...over });

describe('viewOf: what a run looks like', () => {
  it('ok: stdout, exit 0, no exit line', () => {
    const v = viewOf(okResult('hi\n'));
    expect(v).toMatchObject({ state: 'ok', stdout: 'hi\n', exitText: null, diagnostics: [] });
    expect(v.headline).toContain('exited with code 0');
  });
  it('non-zero exit keeps stdout and says the code', () => {
    const v = viewOf(okResult('x\n', { exitCode: 3 }));
    expect(v).toMatchObject({ state: 'exit', exitText: 'Exited with code 3.', stdout: 'x\n' });
  });
  it('compile error: diagnostics with a clickable line, notes follow, no output, no run', () => {
    const v = viewOf(makeResult({ compileErrors: [diag({ severity: 'error', line: 2, message: 'use of undeclared identifier' }), diag({ severity: 'note', line: 1, message: 'declared here' })], stdout: 'ignored' }));
    expect(v.state).toBe('compile-error');
    expect(v.headline).toBe('It did not compile: 1 error. Nothing ran.');
    expect(v.diagnostics.map((d) => [d.severity, d.line])).toEqual([['error', 2], ['note', 1]]);
    expect(v.diagnostics[0].text).toBe('main.c:2:5: error: use of undeclared identifier');
    expect(v.stdout).toBe('');
  });
  it('warnings are listed with the output and never block it', () => {
    const v = viewOf(makeResult({ stdout: '1\n', warnings: [diag()] }));
    expect(v.state).toBe('ok');
    expect(v.diagnostics).toHaveLength(1);
    expect(v.headline).toContain('1 warning');
  });
  it('trap and timeout keep what was printed and say why it stopped', () => {
    expect(viewOf(makeResult({ stdout: 'a\n', trap: 'integer divide by zero' }))).toMatchObject({
      state: 'trap',
      headline: 'The program crashed: integer division by zero.',
      trapText: 'WebAssembly trap: integer divide by zero',
      stdout: 'a\n',
    });
    expect(viewOf(makeResult({ timedOut: true, stdout: 'a\n' }))).toMatchObject({ state: 'timeout' });
    expect(viewOf(makeResult({ timedOut: true })).headline).toContain('5 seconds');
  });
  it('an assert or library failure (unreachable plus stderr) points at the error output; a bare abort() names its causes', () => {
    const asserted = viewOf(makeResult({ trap: 'unreachable', stderr: 'Assertion failed: x == 2 (main.c: main: 3)\n' }));
    expect(asserted).toMatchObject({ state: 'trap', stderr: 'Assertion failed: x == 2 (main.c: main: 3)\n', trapText: 'WebAssembly trap: unreachable' });
    expect(asserted.headline).toMatch(/^The program crashed: .*error output below explains why/);
    const bare = viewOf(makeResult({ trap: 'unreachable' }));
    expect(bare.headline).toMatch(/abort\(\).*assert.*__builtin_trap\(\)/);
    expect(bare.headline).not.toContain('error output');
  });
  it('stderr is kept apart from stdout; a cut stream says so', () => {
    const v = viewOf(makeResult({ stdout: 'out\n', stderr: 'oops\n', truncated: true }));
    expect([v.stdout, v.stderr]).toEqual(['out\n', 'oops\n']);
    expect(v.notes[0]).toContain('cut');
  });
  it('the stub result is "unavailable" with nothing else', () => {
    const v = viewOf(unavailableResult());
    expect(v).toMatchObject({ state: 'unavailable', diagnostics: [], stdout: '' });
    expect(v.headline).toBe('The C tools are not installed in this build.');
  });
  it('a multi-file listing maps file:line to the listing line, and drops files that are not in it', () => {
    const offsets = { 'util.h': 1, 'main.c': 4 };
    const v = viewOf(makeResult({ compileErrors: [diag({ file: 'main.c', line: 2, severity: 'error' }), diag({ file: 'util.h', line: 1, severity: 'error' }), diag({ file: 'stdio.h', line: 9, severity: 'error' }), diag({ file: '', line: 0, severity: 'error' })] }), { offsets });
    expect(v.diagnostics.map((d) => d.line)).toEqual([6, 2, null, null]);
  });
});

describe('buildView: the run the content build recorded', () => {
  it('shows the recorded stdout and says it was not run here', () => {
    const v = buildView({ std: 'c17', exit: 0, stdout: '42\n' }, { entry: 'main.c' })!;
    expect(v).toMatchObject({ state: 'ok', stdout: '42\n', recorded: true });
    expect(v.notes[0]).toContain('not run in your browser');
  });
  it('an example meant not to compile keeps its diagnostics, with line numbers to click', () => {
    const v = buildView({ std: 'c17', exit: null, diagnostics: [{ line: 4, col: 3, severity: 'error', message: 'expected ;' }] }, { entry: 'main.c' })!;
    expect(v.state).toBe('compile-error');
    expect(v.diagnostics).toEqual([{ severity: 'error', file: 'main.c', line: 4, text: 'main.c:4:3: error: expected ;' }]);
  });
  it('a non-zero exit is shown; nothing recorded is null', () => {
    expect(buildView({ std: 'c17', exit: 2, stdout: '' })).toMatchObject({ state: 'exit', exitText: 'Exited with code 2.' });
    expect(buildView(undefined)).toBeNull();
  });
  it('recorded diagnostics of a listing land on the entry file lines', () => {
    const v = buildView({ std: 'c17', exit: null, diagnostics: [{ line: 2, col: 1, severity: 'error', message: 'x' }] }, { entry: 'main.c', offsets: { 'util.h': 1, 'main.c': 4 } })!;
    expect(v.diagnostics[0].line).toBe(6);
  });
});

describe('toolsNote', () => {
  it('says what state the tools are in', () => {
    expect(toolsNote('ready')).toBeNull();
    expect(toolsNote('cold', true)).toBeNull();
    expect(toolsNote('downloading', true)).toBeNull();
    expect(toolsNote('unavailable')).toContain('not installed');
    expect(toolsNote('cold')).toContain('download');
    expect(toolsNote('downloading')).toContain('Downloading');
  });
});

describe('runSnippetFlow: one press of Run', () => {
  it('runs a C snippet as main.c with the track standard and shows stdout', async () => {
    const f = new FakeRunner({ fallback: { stdout: 'hi\n' } });
    setCRunner(f);
    const v = await runSnippetFlow({ language: 'c', snippet: 'int main(void){}' });
    expect(v.stdout).toBe('hi\n');
    expect(f.calls[0]).toMatchObject({ files: { 'main.c': 'int main(void){}' }, std: 'c17' });
    expect(f.calls[0].stdin).toBeUndefined();
  });
  it('a C++ snippet runs as main.cpp, a // std= comment picks the standard, stdin is forwarded when declared', async () => {
    const f = new FakeRunner();
    setCRunner(f);
    await runSnippetFlow({ language: 'cpp', snippet: '// std=c++20\nint main(){}', stdin: '3 4\n' });
    expect(f.calls[0]).toMatchObject({ files: { 'main.cpp': '// std=c++20\nint main(){}' }, std: 'c++20', stdin: '3 4\n' });
  });
  it('a compile error comes back as a compile-error view with the line', async () => {
    setCRunner(new FakeRunner({ fallback: errorResult('main.c', 2, 'expected ;') }));
    const v = await runSnippetFlow({ language: 'c', snippet: 'int main(void){\n x\n}' });
    expect(v.state).toBe('compile-error');
    expect(v.diagnostics[0].line).toBe(2);
  });
  it('a listing is sent as its files (not as main.c) and diagnostics map to the listing', async () => {
    const f = new FakeRunner({ fallback: errorResult('main.c', 2, 'bad') });
    setCRunner(f);
    const v = await runSnippetFlow({ language: 'c', snippet: '// util.h\nint f(void);\n// main.c\n#include "util.h"\nint main(void){}\n' });
    expect(Object.keys(f.calls[0].files)).toEqual(['util.h', 'main.c']);
    expect(v.diagnostics[0].line).toBe(5);
  });
  it('a cold toolchain is downloaded first (progress reported), then the code runs', async () => {
    const f = new FakeRunner({ status: 'cold', fallback: { stdout: 'ok\n' } });
    setCRunner(f);
    const seen: string[] = [];
    const v = await runSnippetFlow({ language: 'c', snippet: 'int main(void){}', onProgress: (d, t) => seen.push(`${d}/${t}`), onState: () => seen.push(f.status()) });
    expect(f.prepared).toBe(1);
    expect(seen).toEqual(['cold', '1/1', 'ready']);
    expect(v.stdout).toBe('ok\n');
  });
  it('a failed download is an error view, nothing is run', async () => {
    const f = new FakeRunner({ status: 'cold' });
    f.prepare = async () => {
      throw new Error('offline');
    };
    setCRunner(f);
    const v = await runSnippetFlow({ language: 'c', snippet: 'int main(void){}' });
    expect(v.state).toBe('compile-error');
    expect(v.headline).toContain('Nothing ran');
    expect(v.diagnostics[0].text).toContain('offline');
    expect(f.calls).toHaveLength(0);
  });
  it('the stub (no tools) gives the unavailable view and never throws', async () => {
    setCRunner(createStubRunner());
    expect((await runSnippetFlow({ language: 'cpp', snippet: 'int main(){}' })).state).toBe('unavailable');
  });
  it('a runner that hangs past the deadline is stopped (never rejects)', async () => {
    const f = new FakeRunner();
    f.compileAndRun = async () => makeResult({ timedOut: true });
    setCRunner(f);
    expect((await runSnippetFlow({ language: 'c', snippet: 'int main(void){for(;;);}' })).state).toBe('timeout');
  });
});

describe('describeTrap: every trap the runner reports has a plain headline and keeps its raw name', () => {
  it.each([
    ['unreachable', /abort\(\)/],
    ['integer divide by zero', /division by zero/],
    ['integer overflow', /did not fit/],
    ['out of bounds memory access', /memory it does not own.*stack overflow/],
    ['stack overflow', /stack overflow.*recursion/],
    ['out of memory', /out of memory.*64 MiB/],
    ['invalid indirect call', /pointer/],
  ])('%s', (trap, headline) => {
    const t = describeTrap(trap);
    expect(t.headline).toMatch(/^The program crashed: /);
    expect(t.headline).toMatch(headline);
    expect(t.detail).toBe(`WebAssembly trap: ${trap}`);
  });
  it('an unknown trap is "crashed" plus its raw text, never hidden', () => {
    expect(describeTrap('RuntimeError: something new')).toEqual({ headline: 'The program crashed.', detail: 'WebAssembly trap: RuntimeError: something new' });
  });
});
