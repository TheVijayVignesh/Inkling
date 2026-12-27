// What the Python run UI shows (src/lib/lesson/pyOutput.ts): states, headlines, traceback lines with positions, the recorded run.
import { describe, expect, it } from 'vitest';
import { NO_JSPI_NOTE, recordedView, runtimeNote, traceLines, viewOf } from '../../src/lib/lesson/pyOutput';
import { makePyResult } from '../../src/lib/runner/pySupport';
import { errorPyResult } from '../../src/lib/runner/pyFake';

describe('traceLines', () => {
  it('learner frames carry their file and line; library frames and code lines do not', () => {
    const t = traceLines('Traceback (most recent call last):\n  File "pkg/mod.py", line 8, in run\n    json.loads(text)\n  File "/lib/python314.zip/json/__init__.py", line 346, in loads\nValueError: x\n');
    expect(t.map((l) => [l.file, l.line])).toEqual([[undefined, undefined], ['pkg/mod.py', 8], [undefined, undefined], [undefined, undefined], [undefined, undefined]]);
    expect(t[1].text).toBe('  File "pkg/mod.py", line 8, in run');
    expect(traceLines('')).toEqual([]);
  });
});

describe('viewOf', () => {
  it('ok: exit code 0, timing in ms, and a start-up time only when it was noticeable', () => {
    const v = viewOf(makePyResult({ stdout: '7\n', ms: { load: 0, run: 4.2 } }));
    expect(v).toMatchObject({ state: 'ok', headline: 'It ran and exited with code 0.', stdout: '7\n', exitText: 'Exited with code 0.', timing: 'Ran in 4 ms.' });
    expect(viewOf(makePyResult({ ms: { load: 1500, run: 10 } })).timing).toBe('Ran in 10 ms, after 1.5 s to start Python.');
  });
  it('an uncaught exception names the type and the line (and the file when it is not main.py)', () => {
    expect(viewOf(errorPyResult('ZeroDivisionError', 'division by zero', 3))).toMatchObject({ state: 'exception', headline: 'It stopped with ZeroDivisionError on line 3.', exitText: 'Exited with code 1.' });
    expect(viewOf(errorPyResult('KeyError', "'x'", 7, 'pkg/mod.py')).headline).toBe('It stopped with KeyError on line 7 of pkg/mod.py.');
    expect(viewOf(makePyResult({ exitCode: 1, error: { type: 'SystemError', message: '' } })).headline).toBe('It stopped with SystemError.');
  });
  it('a non-zero exit without an exception says the code', () => {
    expect(viewOf(makePyResult({ exitCode: 3 }))).toMatchObject({ state: 'exit', exitText: 'Exited with code 3.' });
  });
  it('timeout, crash and unavailable keep what was printed (except unavailable)', () => {
    expect(viewOf(makePyResult({ timedOut: true, stdout: 'part\n' }))).toMatchObject({ state: 'timeout', stdout: 'part\n' });
    expect(viewOf(makePyResult({ timedOut: true })).headline).toMatch(/after 5 seconds/);
    expect(viewOf(makePyResult({ crashed: 'out of memory\nmore' }))).toMatchObject({ state: 'crash', headline: 'The Python runtime stopped: out of memory' });
    expect(viewOf(makePyResult({ unavailable: true, stderr: 'x' }))).toMatchObject({ state: 'unavailable', stdout: '', stderr: '', trace: [] });
  });
  it('truncation is a note, and a program stopped for printing too much did not run to the end', () => {
    expect(viewOf(makePyResult({ truncated: true })).notes).toEqual(['Output cut at 64 KB or 1,000 lines.']);
    expect(viewOf(makePyResult({ truncated: true })).state).toBe('ok');
    expect(viewOf(makePyResult({ truncated: true, exitCode: null }))).toMatchObject({ state: 'truncated', exitText: null });
  });
});

describe('a browser without stack switching', () => {
  it('explains the RuntimeError asyncio.run raises there', () => {
    const v = viewOf(errorPyResult('RuntimeError', 'WebAssembly stack switching not supported in this JavaScript runtime', 5));
    expect(v.state).toBe('exception');
    expect(v.notes).toEqual([NO_JSPI_NOTE]);
    expect(viewOf(errorPyResult('RuntimeError', 'something else')).notes).toEqual([]);
  });
});

describe('recordedView (the run recorded when the lesson was built)', () => {
  it('null without a recorded run', () => {
    expect(recordedView(undefined)).toBeNull();
  });
  it('shows the output with a note that it was not run here', () => {
    const v = recordedView({ std: 'python3.14', exit: 0, stdout: '7\n' })!;
    expect(v).toMatchObject({ state: 'ok', stdout: '7\n', recorded: true });
    expect(v.notes[0]).toMatch(/Recorded when the lesson was built \(python3\.14\)/);
  });
  it('a recorded traceback is an exception with a parsed type and line', () => {
    const v = recordedView({ std: 'python3.14', exit: 1, stderr: 'Traceback (most recent call last):\n  File "main.py", line 1, in <module>\n    print(1 / 0)\n          ~~^~~\nZeroDivisionError: division by zero\n' })!;
    expect(v).toMatchObject({ state: 'exception', headline: 'It stopped with ZeroDivisionError on line 1.', error: { type: 'ZeroDivisionError' } });
    expect(v.trace.find((l) => l.line === 1)?.file).toBe('main.py');
  });
  it('another exit code and a null exit', () => {
    expect(recordedView({ std: 'python3.14', exit: 2 })).toMatchObject({ state: 'exit', exitText: 'Exited with code 2.' });
    expect(recordedView({ std: 'python3.14', exit: null })!.state).toBe('crash');
  });
});

describe('runtimeNote', () => {
  it('says what a learner needs before the first run', () => {
    expect(runtimeNote('unavailable')).toMatch(/not installed/);
    expect(runtimeNote('cold')).toMatch(/downloads once \(about 14 MB\)/);
    expect(runtimeNote('downloading')).toMatch(/Downloading/);
    expect(runtimeNote('ready')).toBeNull();
    expect(runtimeNote('cold', true)).toBeNull();
    expect(runtimeNote('downloading', true)).toBeNull();
  });
});
