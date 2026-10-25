// The pure helpers behind the Python runner (src/lib/runner/pySupport.ts): request validation, caps, cache key, traceback parsing,
// and the adaptation to the RunResult the lesson UIs render.
import { describe, expect, it } from 'vitest';
import {
  adaptPyResult,
  entryOf,
  framesOf,
  isLearnerFile,
  isNondeterministic,
  lastLearnerFrame,
  LruCache,
  makePyResult,
  parseTraceback,
  PY_LIMITS,
  pyCacheKey,
  toRunResult,
  validatePyRequest,
} from '../../src/lib/runner/pySupport';
import { gradePredictOutput } from '../../src/lib/grading/graders';

const TB_ZERO = `Traceback (most recent call last):
  File "main.py", line 5, in <module>
    f(0)
    ~^^^
  File "main.py", line 2, in f
    return g(x)
  File "main.py", line 4, in g
    return 1/x
           ~^~
ZeroDivisionError: division by zero
`;

describe('validatePyRequest', () => {
  const ok = { files: { 'main.py': 'print(1)' } };
  it('accepts a main.py snippet, and an entry named in files', () => {
    expect(validatePyRequest(ok)).toBeNull();
    expect(validatePyRequest({ files: { 'app/run.py': 'x', 'app/util.py': 'y' }, entry: 'app/run.py', args: ['a'], timeoutMs: 100 })).toBeNull();
    expect(entryOf(ok)).toBe('main.py');
    expect(entryOf({ files: {}, entry: 'app/run.py' })).toBe('app/run.py');
  });
  it('refuses no files, a missing entry, a non-.py entry, and bad paths', () => {
    expect(validatePyRequest({ files: {} })).toMatch(/No files/);
    expect(validatePyRequest({ files: { 'a.py': '' } })).toMatch(/"main.py" is not among/);
    expect(validatePyRequest({ files: { 'main.py': '', 'run.txt': '' }, entry: 'run.txt' })).toMatch(/not a \.py file/);
    expect(validatePyRequest({ files: { 'main.py': '', '/etc/x.py': '' } })).toMatch(/relative/);
    expect(validatePyRequest({ files: { 'main.py': '', '../x.py': '' } })).toMatch(/relative/);
  });
  it('caps files (32) and size (256 KB)', () => {
    const many = Object.fromEntries(Array.from({ length: 33 }, (_, i) => [i === 0 ? 'main.py' : `f${i}.py`, '']));
    expect(validatePyRequest({ files: many })).toMatch(/Too many files \(33; the limit is 32\)/);
    const thirty2 = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [i === 0 ? 'main.py' : `f${i}.py`, '']));
    expect(validatePyRequest({ files: thirty2 })).toBeNull();
    expect(validatePyRequest({ files: { 'main.py': 'x'.repeat(256 * 1024 + 1) } })).toMatch(/too large/);
    expect(validatePyRequest({ files: { 'main.py': 'x'.repeat(256 * 1024) } })).toBeNull();
    expect(validatePyRequest({ files: { 'main.py': 'é'.repeat(130 * 1024) } })).toMatch(/too large/); // bytes, not characters
  });
  it('checks args and the timeout', () => {
    expect(validatePyRequest({ ...ok, args: [1 as unknown as string] })).toMatch(/args/);
    expect(validatePyRequest({ ...ok, timeoutMs: 0 })).toMatch(/timeoutMs/);
    expect(validatePyRequest({ ...ok, timeoutMs: NaN })).toMatch(/timeoutMs/);
  });
});

describe('makePyResult', () => {
  it('defaults to a clean run, and has no exit code when the run did not end', () => {
    expect(makePyResult()).toMatchObject({ stdout: '', stderr: '', exitCode: 0, timedOut: false, ms: { load: 0, run: 0 } });
    expect(makePyResult({ timedOut: true }).exitCode).toBeNull();
    expect(makePyResult({ unavailable: true }).exitCode).toBeNull();
    expect(makePyResult({ crashed: 'x' }).exitCode).toBeNull();
    expect(makePyResult({ exitCode: 2 }).exitCode).toBe(2);
  });
});

describe('pyCacheKey', () => {
  it('is the same for the same program, whatever the file order, and differs by code, entry, stdin and args', () => {
    const a = pyCacheKey({ files: { 'main.py': '1', 'b.py': '2' } });
    expect(pyCacheKey({ files: { 'b.py': '2', 'main.py': '1' } })).toBe(a);
    expect(pyCacheKey({ files: { 'main.py': '1', 'b.py': '3' } })).not.toBe(a);
    expect(pyCacheKey({ files: { 'main.py': '1', 'b.py': '2' }, entry: 'b.py' })).not.toBe(a);
    expect(pyCacheKey({ files: { 'main.py': '1', 'b.py': '2' }, stdin: 'x' })).not.toBe(a);
    expect(pyCacheKey({ files: { 'main.py': '1', 'b.py': '2' }, args: ['x'] })).not.toBe(a);
    expect(pyCacheKey({ files: { 'main.py': '1', 'b.py': '2' }, entry: 'main.py' })).toBe(a);
  });
  it('the LRU keeps the newest entries', () => {
    const c = new LruCache<number>(2);
    c.set('a', 1);
    c.set('b', 2);
    c.get('a');
    c.set('c', 3);
    expect(c.get('b')).toBeUndefined();
    expect(c.get('a')).toBe(1);
    expect(c.length).toBe(2);
  });
  it('programs that read the clock, random numbers or ids are not cached', () => {
    expect(isNondeterministic({ 'main.py': 'import random\nprint(random.random())' })).toBe(true);
    expect(isNondeterministic({ 'main.py': 'from datetime import datetime' })).toBe(true);
    expect(isNondeterministic({ 'main.py': 'print(id(x))' })).toBe(true);
    expect(isNondeterministic({ 'main.py': 'print(1 + 2)' })).toBe(false);
  });
});

describe('parseTraceback', () => {
  it('reads the type, message and the innermost learner frame', () => {
    expect(parseTraceback(TB_ZERO)).toEqual({ type: 'ZeroDivisionError', message: 'division by zero', line: 4, file: 'main.py' });
  });
  it('skips library frames and takes the innermost frame in the learner files (a package module)', () => {
    const tb = `Traceback (most recent call last):
  File "main.py", line 3, in <module>
    run()
  File "pkg/mod.py", line 8, in run
    json.loads(text)
  File "/lib/python314.zip/json/__init__.py", line 346, in loads
    return _default_decoder.decode(s)
  File "/lib/python314.zip/json/decoder.py", line 345, in decode
    obj, end = self.raw_decode(s, idx=_w(s, 0).end())
json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)
`;
    expect(parseTraceback(tb)).toEqual({ type: 'JSONDecodeError', message: 'Expecting value: line 1 column 1 (char 0)', line: 8, file: 'pkg/mod.py' });
  });
  it('a chained exception reports the last traceback', () => {
    const tb = `Traceback (most recent call last):
  File "main.py", line 2, in <module>
    int("x")
ValueError: invalid literal for int() with base 10: 'x'

The above exception was the direct cause of the following exception:

Traceback (most recent call last):
  File "main.py", line 4, in <module>
    raise RuntimeError("bad input") from e
RuntimeError: bad input
`;
    expect(parseTraceback(tb)).toEqual({ type: 'RuntimeError', message: 'bad input', line: 4, file: 'main.py' });
  });
  it('a SyntaxError has no header: the position is the learner frame', () => {
    const tb = `  File "main.py", line 1\n    x = (\n        ^\nSyntaxError: '(' was never closed\n`;
    expect(parseTraceback(tb)).toEqual({ type: 'SyntaxError', message: "'(' was never closed", line: 1, file: 'main.py' });
  });
  it('a SyntaxError in an imported module comes after the import frames', () => {
    const tb = `Traceback (most recent call last):\n  File "main.py", line 1, in <module>\n    import util\n  File "util.py", line 2\n    def f(:\n          ^\nSyntaxError: invalid syntax\n`;
    expect(parseTraceback(tb)).toMatchObject({ type: 'SyntaxError', file: 'util.py', line: 2 });
  });
  it('keeps a note added with add_note as part of the message and a message without text', () => {
    expect(parseTraceback(`Traceback (most recent call last):\n  File "main.py", line 3, in <module>\n    raise ValueError("a")\nValueError: a\nnote text\n`)).toMatchObject({ type: 'ValueError', message: 'a\nnote text' });
    expect(parseTraceback(`Traceback (most recent call last):\n  File "main.py", line 1, in <module>\n    raise KeyboardInterrupt\nKeyboardInterrupt\n`)).toEqual({ type: 'KeyboardInterrupt', message: '', line: 1, file: 'main.py' });
  });
  it('a custom exception class is found without a recognisable name', () => {
    expect(parseTraceback(`Traceback (most recent call last):\n  File "main.py", line 3, in <module>\n    raise Boom("x")\nBoom: x\n`)).toMatchObject({ type: 'Boom', message: 'x' });
  });
  it('is undefined when the text does not end with an uncaught exception', () => {
    expect(parseTraceback('')).toBeUndefined();
    expect(parseTraceback('bye\n')).toBeUndefined(); // sys.exit("bye")
    expect(parseTraceback('main.py:2: UserWarning: careful\n  warnings.warn("careful")\n')).toBeUndefined();
    // a failed unittest prints a traceback and then the report: the program did not die of the exception
    expect(parseTraceback('F\n======\nFAIL: test\nTraceback (most recent call last):\n  File "main.py", line 4, in test\n    self.assertEqual(1, 2)\nAssertionError: 1 != 2\n\n----\nRan 1 test in 0.001s\n\nFAILED (failures=1)\n')).toBeUndefined();
  });
  it('an ExceptionGroup is reported as the group', () => {
    const tb = `  + Exception Group Traceback (most recent call last):\n  |   File "main.py", line 2, in <module>\n  |     raise ExceptionGroup("g", [ValueError(1), TypeError(2)])\n  | ExceptionGroup: g (2 sub-exceptions)\n  +-+---------------- 1 ----------------\n    | ValueError: 1\n    +---------------- 2 ----------------\n    | TypeError: 2\n    +------------------------------------\n`;
    expect(parseTraceback(tb)).toMatchObject({ type: 'ExceptionGroup', message: 'g (2 sub-exceptions)', line: 2, file: 'main.py' });
  });
  it('frames and the last learner frame', () => {
    expect(framesOf(TB_ZERO).map((f) => `${f.file}:${f.line}:${f.name}`)).toEqual(['main.py:5:<module>', 'main.py:2:f', 'main.py:4:g']);
    expect(lastLearnerFrame(TB_ZERO)).toMatchObject({ file: 'main.py', line: 4 });
    expect(lastLearnerFrame('  File "/lib/python314.zip/x.py", line 3, in f\n')).toBeUndefined();
    expect(isLearnerFile('pkg/mod.py')).toBe(true);
    expect(isLearnerFile('/lib/python314.zip/json/decoder.py')).toBe(false);
    expect(isLearnerFile('<frozen runpy>')).toBe(false);
  });
});

describe('adaptPyResult', () => {
  it('folds line endings, strips NULs and colour codes, and fills error from a traceback on stderr with exit 1', () => {
    const r = adaptPyResult(makePyResult({ stdout: 'a\r\nb\u0000\u001b[31mc\u001b[0m\n', stderr: TB_ZERO, exitCode: 1 }));
    expect(r.stdout).toBe('a\nbc\n');
    expect(r.error).toMatchObject({ type: 'ZeroDivisionError', line: 4 });
  });
  it('keeps the error the runner gave, and does not invent one for exit 0 or a timeout', () => {
    const given = { type: 'X', message: 'm' };
    expect(adaptPyResult(makePyResult({ stderr: TB_ZERO, exitCode: 1, error: given })).error).toBe(given);
    expect(adaptPyResult(makePyResult({ stderr: TB_ZERO, exitCode: 0 })).error).toBeUndefined();
    expect(adaptPyResult(makePyResult({ stderr: TB_ZERO, timedOut: true })).error).toBeUndefined();
  });
  it('caps output at 1,000 lines and 64 KB and says so', () => {
    const many = Array.from({ length: 1500 }, (_, i) => String(i)).join('\n') + '\n';
    const r = adaptPyResult(makePyResult({ stdout: many }));
    expect(r.stdout.split('\n').length - 1).toBe(PY_LIMITS.maxOutputLines);
    expect(r.truncated).toBe(true);
    const wide = adaptPyResult(makePyResult({ stdout: 'é'.repeat(40 * 1024) }));
    expect(new TextEncoder().encode(wide.stdout).length).toBeLessThanOrEqual(PY_LIMITS.maxOutputBytes);
    expect(wide.truncated).toBe(true);
    expect(adaptPyResult(makePyResult({ stdout: 'x\n' })).truncated).toBeUndefined();
  });
  it('keeps stdout and stderr separate', () => {
    const r = adaptPyResult(makePyResult({ stdout: '1\n3\n', stderr: '2\n' }));
    expect([r.stdout, r.stderr]).toEqual(['1\n3\n', '2\n']);
  });
});

describe('toRunResult', () => {
  it('stdout lines are log, stderr lines error, and output is stdout only (what predict grading compares)', () => {
    const r = toRunResult(makePyResult({ stdout: '1\n3\n', stderr: 'warn\n' }));
    expect(r.lines).toEqual([
      { level: 'log', text: '1' },
      { level: 'log', text: '3' },
      { level: 'error', text: 'warn' },
    ]);
    expect(r.output).toBe('1\n3\n');
    expect(r.status).toBe('ok');
  });
  it('an uncaught exception is an error with the traceback lines; sys.exit(n) says the code; a timeout says the limit', () => {
    const e = toRunResult(adaptPyResult(makePyResult({ stdout: 'a\n', stderr: TB_ZERO, exitCode: 1 })));
    expect(e.status).toBe('error');
    expect(e.lines.filter((l) => l.level === 'error').length).toBeGreaterThan(5);
    expect(e.lines.at(-1)).toEqual({ level: 'error', text: 'ZeroDivisionError: division by zero' });
    const x = toRunResult(makePyResult({ exitCode: 3 }));
    expect(x.status).toBe('error');
    expect(x.lines.at(-1)).toEqual({ level: 'info', text: 'Exited with code 3.' });
    const t = toRunResult(makePyResult({ stdout: 'part\n', timedOut: true }));
    expect(t.status).toBe('timeout');
    expect(t.lines.at(-1)?.text).toMatch(/stopped after 5 seconds/);
    expect(toRunResult(makePyResult({ truncated: true })).status).toBe('truncated');
    expect(toRunResult(makePyResult({ truncated: true, exitCode: null })).lines.at(-1)?.text).toMatch(/printed more than the output limit/);
    expect(toRunResult(makePyResult({ crashed: 'out of memory' })).status).toBe('error');
  });
  it('unavailable says so and has no output', () => {
    const r = toRunResult(makePyResult({ unavailable: true }));
    expect(r.output).toBe('');
    expect(r.lines[0].text).toMatch(/not installed/);
  });
  it('gradePredictOutput works on it unchanged', () => {
    const r = toRunResult(makePyResult({ stdout: '2 10\n' }));
    expect(gradePredictOutput('2 10', r.output).correct).toBe(true);
    expect(gradePredictOutput('2 11', r.output).correct).toBe(false);
  });
});
