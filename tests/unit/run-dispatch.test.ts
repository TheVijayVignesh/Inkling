// E7: how a predict_output question gets its real output per track (src/lib/runner/dispatch.ts), and how that grades.
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/lib/runner/sandbox', async (orig) => {
  const real = await orig<typeof import('../../src/lib/runner/sandbox')>();
  return { ...real, runCode: vi.fn(async () => ({ lines: [{ level: 'log', text: '3' }], output: '3', status: 'ok', ms: 1 })) };
});

import { runCode, type RunResult } from '../../src/lib/runner/sandbox';
import { runForTrack, recordedResult } from '../../src/lib/runner/dispatch';
import { setCRunner } from '../../src/lib/runner/c';
import { setPyRunner } from '../../src/lib/runner/py';
import { FakePyRunner, errorPyResult, okPyResult } from '../../src/lib/runner/pyFake';
import { createPyStub } from '../../src/lib/runner/pyStub';
import { makePyResult } from '../../src/lib/runner/pySupport';
import { FakeRunner, errorResult, okResult } from '../../src/lib/runner/cFake';
import { createStubRunner } from '../../src/lib/runner/cStub';
import { makeResult } from '../../src/lib/runner/cSupport';
import { gradeAnswer, gradePredictOutput, normalizeOutput } from '../../src/lib/grading/graders';
import { dailyEligible } from '../../src/lib/progress/daily';
import { validatePack } from '../../src/lib/content/validate';
import type { Question } from '../../src/lib/types';

afterEach(() => {
  setCRunner(null);
  setPyRunner(null);
  vi.clearAllMocks();
});

const CODE = '#include <stdio.h>\nint main(void) { printf("3 1\\n"); }';

describe('runForTrack: JavaScript', () => {
  it('runs the sandbox (with the repo modules for a driver) and grades its output', async () => {
    const r = await runForTrack('js', 'console.log(3)', { modules: { 'a.js': 'x' }, expected: 'ignored' });
    expect(runCode).toHaveBeenCalledWith('console.log(3)', { modules: { 'a.js': 'x' } });
    expect(r).toMatchObject({ actual: '3', source: 'run' });
    expect(r.blocked).toBeUndefined();
    await runForTrack('svelte', 'x');
    expect(runCode).toHaveBeenLastCalledWith('x', {});
  });
  it.each<[string, RunResult['lines']]>([
    ['no output', []],
    ['partial output', [{ level: 'log', text: '1' }]],
  ])('a timeout with %s blocks the answer (the learner is not marked wrong for the machine)', async (_, lines) => {
    vi.mocked(runCode).mockResolvedValueOnce({ lines, output: lines.map((l) => l.text).join('\n'), status: 'timeout', ms: 3000 });
    const r = await runForTrack('js', 'console.log(1); console.log(2)');
    expect(r).toMatchObject({ actual: null, source: 'run', result: { status: 'timeout' } });
    expect(r.blocked).toMatch(/ran out of time/);
  });
  it('an uncaught error is still graded on what it printed', async () => {
    vi.mocked(runCode).mockResolvedValueOnce({ lines: [{ level: 'error', text: 'Uncaught Error: no' }], output: 'Uncaught Error: no', status: 'error', ms: 1 });
    const r = await runForTrack('js', "throw new Error('no')");
    expect(r).toMatchObject({ actual: 'Uncaught Error: no', source: 'run' });
    expect(r.blocked).toBeUndefined();
  });
});

describe('runForTrack: C and C++', () => {
  it('runs the program and grades its stdout (the real run wins over the recorded key)', async () => {
    const f = new FakeRunner({ fallback: { stdout: '3 1\n' } });
    setCRunner(f);
    const r = await runForTrack('c', CODE, { expected: 'something else' });
    expect(r).toMatchObject({ actual: '3 1\n', source: 'run' });
    expect(f.calls[0]).toMatchObject({ files: { 'main.c': CODE }, std: 'c17' });
    expect(runCode).not.toHaveBeenCalled();
  });
  it('C++ runs as main.cpp', async () => {
    const f = new FakeRunner({ fallback: { stdout: 'x\n' } });
    setCRunner(f);
    await runForTrack('cpp', 'int main() {}');
    expect(f.calls[0]).toMatchObject({ files: { 'main.cpp': 'int main() {}' }, std: 'c++23' });
  });
  it('a program that does not compile blocks the answer and shows the diagnostics, even if a key exists', async () => {
    setCRunner(new FakeRunner({ fallback: errorResult('main.c', 2, "use of undeclared identifier 'y'") }));
    const r = await runForTrack('c', CODE, { expected: '3 1\n' });
    expect(r.actual).toBeNull();
    expect(r.blocked).toMatch(/does not compile/);
    expect(r.result.lines.some((l) => l.level === 'error' && l.text.includes('main.c:2'))).toBe(true);
  });
  it('a non-zero exit is still graded on what it printed', async () => {
    setCRunner(new FakeRunner({ fallback: okResult('a\n', { exitCode: 1 }) }));
    expect(await runForTrack('c', CODE)).toMatchObject({ actual: 'a\n', source: 'run' });
  });
  it('no toolchain: the recorded output stands in; without one the question is blocked with a reason', async () => {
    setCRunner(createStubRunner());
    const r = await runForTrack('c', CODE, { expected: '3 1\n' });
    expect(r).toMatchObject({ actual: '3 1\n', source: 'recorded' });
    expect(r.result.output).toBe('3 1\n');
    const none = await runForTrack('c', CODE);
    expect(none.actual).toBeNull();
    expect(none.blocked).toMatch(/not installed/);
  });
  it('a timeout or a trap falls back to the recorded output (the learner is not marked wrong for the machine)', async () => {
    const stuck = new FakeRunner({ fallback: makeResult({ timedOut: true }) });
    setCRunner(stuck);
    expect(await runForTrack('c', CODE, { expected: 'k\n' })).toMatchObject({ actual: 'k\n', source: 'recorded' });
    setCRunner(new FakeRunner({ fallback: makeResult({ trap: 'unreachable', stdout: 'part' }) }));
    expect((await runForTrack('c', CODE)).blocked).toMatch(/crashed here/);
  });
  it('a cold toolchain is downloaded first (progress reported); a failed download falls back to the key', async () => {
    const f = new FakeRunner({ status: 'cold', fallback: { stdout: 'ok\n' } });
    setCRunner(f);
    const seen: string[] = [];
    expect(await runForTrack('c', CODE, { onProgress: (d, t) => seen.push(`${d}/${t}`) })).toMatchObject({ actual: 'ok\n' });
    expect(seen).toEqual(['1/1']);
    const broken = new FakeRunner({ status: 'cold' });
    broken.prepare = async () => {
      throw new Error('offline');
    };
    setCRunner(broken);
    expect(await runForTrack('c', CODE, { expected: 'k' })).toMatchObject({ actual: 'k', source: 'recorded' });
    expect(broken.calls).toHaveLength(0);
  });
});

const PY = 'n = 2\nprint(n, n * 5)\n';

describe('runForTrack: Python', () => {
  it('runs the program as main.py and grades its stdout (the real run wins over the recorded key)', async () => {
    const f = new FakePyRunner({ fallback: { stdout: '2 10\n' } });
    setPyRunner(f);
    const r = await runForTrack('py', PY, { expected: 'something else' });
    expect(r).toMatchObject({ actual: '2 10\n', source: 'run' });
    expect(f.calls[0]).toMatchObject({ files: { 'main.py': PY } });
    expect(runCode).not.toHaveBeenCalled();
  });
  it('an uncaught exception blocks the answer and shows the traceback, even if a key exists', async () => {
    setPyRunner(new FakePyRunner({ fallback: errorPyResult('ZeroDivisionError', 'division by zero', 2) }));
    const r = await runForTrack('py', PY, { expected: '2 10\n' });
    expect(r.actual).toBeNull();
    expect(r.blocked).toMatch(/ZeroDivisionError/);
    expect(r.result.lines.some((l) => l.level === 'error' && l.text.includes('File "main.py", line 2'))).toBe(true);
  });
  it('a non-zero exit without an exception (sys.exit) is still graded on what it printed', async () => {
    setPyRunner(new FakePyRunner({ fallback: okPyResult('a\n', { exitCode: 3 }) }));
    expect(await runForTrack('py', PY)).toMatchObject({ actual: 'a\n', source: 'run' });
  });
  it('no runtime: the recorded output stands in; without one the question is blocked with a reason', async () => {
    setPyRunner(createPyStub());
    const r = await runForTrack('py', PY, { expected: '2 10\n' });
    expect(r).toMatchObject({ actual: '2 10\n', source: 'recorded' });
    expect(r.result.output).toBe('2 10\n');
    const none = await runForTrack('py', PY);
    expect(none.actual).toBeNull();
    expect(none.blocked).toMatch(/not installed/);
    expect(none.blocked).toMatch(/Python runtime/);
  });
  it('a timeout or a crash falls back to the recorded output (the learner is not marked wrong for the machine)', async () => {
    setPyRunner(new FakePyRunner({ fallback: makePyResult({ timedOut: true }) }));
    expect(await runForTrack('py', PY, { expected: 'k\n' })).toMatchObject({ actual: 'k\n', source: 'recorded' });
    setPyRunner(new FakePyRunner({ fallback: makePyResult({ crashed: 'out of memory' }) }));
    expect(await runForTrack('py', PY, { expected: 'k\n' })).toMatchObject({ actual: 'k\n', source: 'recorded' });
    expect((await runForTrack('py', PY)).blocked).toMatch(/stopped here/);
  });
  it('a cold runtime is downloaded first (progress reported); a failed download falls back to the key', async () => {
    const f = new FakePyRunner({ status: 'cold', fallback: { stdout: 'ok\n' } });
    setPyRunner(f);
    const seen: string[] = [];
    expect(await runForTrack('py', PY, { onProgress: (d, t) => seen.push(`${d}/${t}`) })).toMatchObject({ actual: 'ok\n' });
    expect(seen).toEqual(['1/1']);
    const broken = new FakePyRunner({ status: 'cold' });
    broken.prepare = async () => {
      throw new Error('offline');
    };
    setPyRunner(broken);
    expect(await runForTrack('py', PY, { expected: 'k' })).toMatchObject({ actual: 'k', source: 'recorded' });
    expect(broken.calls).toHaveLength(0);
  });
  it('Python output grades like every track (trailing spaces, blank lines, CRLF)', async () => {
    setPyRunner(new FakePyRunner({ fallback: { stdout: '1  2\n\n3\n' } }));
    const r = await runForTrack('py', PY);
    const q = { id: 'py-s1-a-a', type: 'predict_output', answerKey: null } as unknown as Question & { type: 'predict_output' };
    expect(gradeAnswer(q, '1 2\r\n3 ', { actualOutput: r.actual! }).correct).toBe(true);
  });
});

describe('grading what the dispatch returns', () => {
  const q = { id: 'c-s1-ptr-a', type: 'predict_output', answerKey: null } as unknown as Question & { type: 'predict_output' };
  it('C output is compared the way every track compares output: trailing spaces, blank lines, CRLF, tabs', () => {
    const actual = '1  2\n\n  3\t4  \r\n';
    for (const guess of ['1 2\n3 4', '1 2\r\n3 4\r\n', ' 1\t2\n\n3 4 ']) expect(gradeAnswer(q, guess, { actualOutput: actual }).correct, guess).toBe(true);
    expect(gradeAnswer(q, '1 2 3 4', { actualOutput: actual }).correct).toBe(false);
    expect(normalizeOutput('a\r\nb')).toBe('a\nb');
    expect(gradePredictOutput('x', 'y').score).toBe(0);
  });
  it('the recorded fallback grades exactly like a run', () => {
    const rec = recordedResult('3 1\n');
    expect(rec.lines).toEqual([{ level: 'log', text: '3 1' }]);
    expect(gradeAnswer(q, '3 1', { actualOutput: rec.output }).correct).toBe(true);
  });
});

describe('the recorded output in the pack', () => {
  const pack = (q: object) => ({
    language: 'c',
    concepts: [{ id: 'c-a', language: 'c', title: 'A', prerequisites: [], stage: 1 }],
    lessons: [],
    questions: [{ id: 'c-s1-a-a', conceptIds: ['c-a'], stage: 1, type: 'predict_output', prompt: 'Prints?\n```c\nint main(void){}\n```', answerKey: null, hints: [], difficulty: 1, ...q }],
    issues: [],
    repoIds: [],
  });
  it('predict_output accepts expectedOutput (string); other types and other shapes are rejected', () => {
    expect(validatePack(pack({ expectedOutput: '3 1\n' })).questions[0].expectedOutput).toBe('3 1\n');
    expect(() => validatePack(pack({ expectedOutput: 3 }))).toThrow(/expectedOutput/);
    expect(() => validatePack(pack({ type: 'mcq', choices: ['a', 'b'], answerKey: { correct: 0 }, expectedOutput: 'x' }))).toThrow(/expectedOutput/);
  });
  it('steps and lessons accept a stdin string', () => {
    const step = (stdin: unknown) => ({ kind: 'watch', text: 't', code: 'int main(void){}', stdin });
    const lesson = (stdin: unknown) => ({ id: 'c-lesson-a', conceptId: 'c-a', mentalModel: 'm', snippet: 's', gotcha: 'g', questionIds: [], stdin, steps: [step('1 2\n')] });
    const withLesson = (l: object) => ({ ...pack({}), questions: [], lessons: [l] });
    expect(() => validatePack(withLesson(lesson('3\n')))).not.toThrow();
    expect(() => validatePack(withLesson(lesson(3)))).toThrow(/stdin/);
    expect(() => validatePack(withLesson({ ...lesson('x'), steps: [step(5)] }))).toThrow(/stdin/);
  });
});

describe('daily challenge', () => {
  const base = { conceptIds: ['c-a'], stage: 1, type: 'predict_output', prompt: 'p', answerKey: null, hints: [], difficulty: 1 };
  it('a C, C++ or Python predict question is offered only with a recorded output; other tracks and kinds are unchanged', () => {
    expect(dailyEligible({ ...base, id: 'c-s1-a-a' } as Question)).toBe(false);
    expect(dailyEligible({ ...base, id: 'cpp-s1-a-a', expectedOutput: '1' } as Question)).toBe(true);
    expect(dailyEligible({ ...base, id: 'js-s1-a-a' } as Question)).toBe(true);
    expect(dailyEligible({ ...base, id: 'py-s1-a-a' } as Question)).toBe(false);
    expect(dailyEligible({ ...base, id: 'py-s1-a-b', expectedOutput: '1' } as Question)).toBe(true);
    expect(dailyEligible({ ...base, id: 'c-s1-a-b', type: 'mcq', answerKey: { correct: 0 } } as unknown as Question)).toBe(true);
    expect(dailyEligible({ ...base, id: 'c-s1-a-c', expectedOutput: '1', codeRef: { repoId: 'r', file: 'f' } } as unknown as Question)).toBe(false);
  });
});
