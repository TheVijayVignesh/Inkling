// The pure helpers behind the C and C++ runner (src/lib/runner/cSupport.ts). The diagnostic samples are real output of
// Apple clang 21.0.0 and Homebrew clang 22.1.8 run with the runner's flags (-Wall -Wextra -Wpedantic -Wshadow), except
// where a test says otherwise.
import { describe, expect, it, vi } from 'vitest';
import type { CRunResult } from '../../src/lib/runner/c';
import {
  LIMITS,
  LruCache,
  adaptResult,
  buildArgs,
  cacheKey,
  capOutput,
  compilerFor,
  entriesOf,
  formatDiagnostic,
  hash53,
  isCStd,
  langOfFile,
  makeResult,
  normalizeStream,
  parseDiagnostics,
  relativeFile,
  splitDiagnostics,
  stdFor,
  stdFromSource,
  toRunResult,
  validateRequest,
  withTimeout,
} from '../../src/lib/runner/cSupport';

// w.c: warnings only on clang 21; on clang 22 the pointer-type mismatch (line 8) is an error.
const W_CLANG21 = `w.c:2:18: warning: unused parameter 'b' [-Wunused-parameter]
    2 | int g(int a, int b) { return a; }
      |                  ^
w.c:5:9: warning: declaration shadows a local variable [-Wshadow]
    5 |   { int x = 2; (void)x; }
      |         ^
w.c:4:7: note: previous declaration is here
    4 |   int x = 1;
      |       ^
w.c:7:25: warning: format specifies type 'long' but the argument has type 'int' [-Wformat]
    7 |   printf("%d %ld\\n", x, 3);
      |              ~~~        ^
      |              %d
w.c:8:20: warning: incompatible pointer types initializing 'int *' with an expression of type 'long *' [-Wincompatible-pointer-types]
    8 |   long n = 5; int *p = &n;
      |                    ^   ~~
w.c:6:7: warning: unused variable 'y' [-Wunused-variable]
    6 |   int y;
      |       ^
w.c:8:20: warning: unused variable 'p' [-Wunused-variable]
    8 |   long n = 5; int *p = &n;
      |                    ^
6 warnings generated.
`;
const W_CLANG22 = W_CLANG21.replace("w.c:8:20: warning: incompatible pointer types", "w.c:8:20: error: incompatible pointer types").replace('6 warnings generated.', '5 warnings and 1 error generated.');

// s.c: three syntax and semantic errors; identical text on both versions.
const S_BOTH = `s.c:4:20: error: expected ';' after expression
    4 |   printf("%d\\n", x)
      |                    ^
      |                    ;
s.c:5:3: error: call to undeclared function 'undeclared_fn'; ISO C99 and later do not support implicit function declarations [-Wimplicit-function-declaration]
    5 |   undeclared_fn(3);
      |   ^
s.c:6:10: error: incompatible pointer to integer conversion returning 'char[2]' from a function with result type 'int' [-Wint-conversion]
    6 |   return "s";
      |          ^~~
3 errors generated.
`;
const MISSING_HEADER_22 = `a.c:2:10: fatal error: 'missing.h' file not found
    2 | #include <missing.h>
      |          ^~~~~~~~~~~
1 error generated.
`;
// b.cpp on clang 22 (libc++ note carries a long header path); clang 21 prints the SDK path instead.
const CPP_22 = `b.cpp:6:5: error: no matching member function for call to 'push_back'
    6 |   v.push_back("x");
      |   ~~^~~~~~~~~
/opt/homebrew/Cellar/llvm/22.1.8/bin/../include/c++/v1/__vector/vector.h:462:60: note: candidate function not viable: no known conversion from 'const char[2]' to 'const value_type' (aka 'const int') for 1st argument
  462 |   _LIBCPP_CONSTEXPR_SINCE_CXX20 _LIBCPP_HIDE_FROM_ABI void push_back(const_reference __x) { emplace_back(__x); }
      |                                                            ^         ~~~~~~~~~~~~~~~~~~~
b.cpp:7:3: error: no matching function for call to 'h'
    7 |   h(3);
      |   ^
b.cpp:3:6: note: candidate function not viable: no known conversion from 'int' to 'S' for 1st argument
    3 | void h(S s);
      |      ^ ~~~
b.cpp:9:3: error: cannot use 'try' with exceptions disabled
    9 |   try { } catch (...) { }
      |   ^
3 errors generated.
`;
const LINK_APPLE_21 = `Undefined symbols for architecture arm64:
  "_missing", referenced from:
      _main in l-3d7398.o
ld: symbol(s) not found for architecture arm64
clang: error: linker command failed with exit code 1 (use -v to see invocation)
`;

describe('parseDiagnostics', () => {
  it('parses clang 21 warnings with flags, notes, line and column, and skips excerpts and the summary line', () => {
    const d = parseDiagnostics(W_CLANG21);
    expect(d).toHaveLength(7);
    expect(d[0]).toEqual({ file: 'w.c', line: 2, col: 18, severity: 'warning', message: "unused parameter 'b'", flag: '-Wunused-parameter' });
    expect(d[2]).toEqual({ file: 'w.c', line: 4, col: 7, severity: 'note', message: 'previous declaration is here' });
    expect(d.filter((x) => x.severity === 'warning').map((x) => x.line)).toEqual([2, 5, 7, 8, 6, 8]);
    expect(d.some((x) => x.severity === 'error')).toBe(false);
  });

  it('parses the same file on clang 22, where one warning is an error', () => {
    const d = parseDiagnostics(W_CLANG22);
    expect(d.filter((x) => x.severity === 'error')).toEqual([
      { file: 'w.c', line: 8, col: 20, severity: 'error', message: "incompatible pointer types initializing 'int *' with an expression of type 'long *'", flag: '-Wincompatible-pointer-types' },
    ]);
    expect(d).toHaveLength(7);
  });

  it('gives the same diagnostics for clang 21 and 22 on text they print alike', () => {
    const d = parseDiagnostics(S_BOTH);
    expect(d.map((x) => [x.line, x.col, x.severity])).toEqual([[4, 20, 'error'], [5, 3, 'error'], [6, 10, 'error']]);
    expect(d[0].message).toBe("expected ';' after expression");
    expect(d[0].flag).toBeUndefined();
    expect(d[1].flag).toBe('-Wimplicit-function-declaration');
  });

  it('reads fatal errors, including a missing header', () => {
    expect(parseDiagnostics(MISSING_HEADER_22)).toEqual([{ file: 'a.c', line: 2, col: 10, severity: 'error', message: "'missing.h' file not found" }]);
  });

  it('keeps C++ notes with their error, ignores system-header paths in notes only as text, and reads the -fno-exceptions error', () => {
    const d = parseDiagnostics(CPP_22);
    expect(d.map((x) => `${x.file}:${x.line}:${x.severity}`)).toEqual([
      'b.cpp:6:error',
      '/opt/homebrew/Cellar/llvm/22.1.8/bin/../include/c++/v1/__vector/vector.h:462:note',
      'b.cpp:7:error',
      'b.cpp:3:note',
      'b.cpp:9:error',
    ]);
    expect(d[4].message).toBe("cannot use 'try' with exceptions disabled");
  });

  it('reads driver and linker errors that have no location', () => {
    expect(parseDiagnostics(LINK_APPLE_21)).toEqual([{ file: '', line: 0, col: 0, severity: 'error', message: 'linker command failed with exit code 1 (use -v to see invocation)' }]);
    // The wasm-ld form (LLD's documented wording; not produced on this machine).
    expect(parseDiagnostics('wasm-ld: error: main.o: undefined symbol: missing\n')).toEqual([{ file: '', line: 0, col: 0, severity: 'error', message: 'main.o: undefined symbol: missing' }]);
  });

  it('accepts a location with no column, strips ./ and a build directory, and ignores non-diagnostic text', () => {
    expect(parseDiagnostics('./main.c:3: error: stop\n')).toEqual([{ file: 'main.c', line: 3, col: 0, severity: 'error', message: 'stop' }]);
    expect(parseDiagnostics('/work/main.c:3:1: warning: x [-Wshadow]\n', { root: '/work' })[0].file).toBe('main.c');
    expect(relativeFile('/work/sub/a.h', '/work/')).toBe('sub/a.h');
    expect(parseDiagnostics('hello\nIn file included from main.c:1:\n  3 | int x;\n')).toEqual([]);
    expect(parseDiagnostics('main.c:1:1: remark: fyi\n')[0].severity).toBe('note');
  });

  it('formats a diagnostic the way the learner reads it', () => {
    const [d] = parseDiagnostics(MISSING_HEADER_22);
    expect(formatDiagnostic(d)).toBe("a.c:2:10: error: 'missing.h' file not found");
    expect(formatDiagnostic({ file: '', line: 0, col: 0, severity: 'error', message: 'boom' })).toBe('error: boom');
  });
});

describe('splitDiagnostics', () => {
  it('warnings alone never count as a compile failure', () => {
    const { compileErrors, warnings } = splitDiagnostics(parseDiagnostics(W_CLANG21));
    expect(compileErrors).toEqual([]);
    expect(warnings).toHaveLength(7);
  });
  it('an error makes it a failure, notes stay with the diagnostic before them, warnings after it stay warnings', () => {
    const { compileErrors, warnings } = splitDiagnostics(parseDiagnostics(CPP_22));
    expect(compileErrors.map((d) => `${d.severity}${d.line}`)).toEqual(['error6', 'note462', 'error7', 'note3', 'error9']);
    expect(warnings).toEqual([]);
    const mixed = splitDiagnostics(parseDiagnostics(W_CLANG22));
    expect(mixed.compileErrors).toHaveLength(1);
    expect(mixed.warnings.map((d) => `${d.severity}${d.line}`)).toEqual(['warning2', 'warning5', 'note4', 'warning7', 'warning6', 'warning8']);
  });
  it('drops a leading note with no owner', () => {
    expect(splitDiagnostics([{ file: 'a.c', line: 1, col: 1, severity: 'note', message: 'x' }]).warnings).toEqual([]);
  });
});

describe('standards and arguments', () => {
  it('knows the six standards and picks clang or clang++ from the prefix', () => {
    for (const s of ['c11', 'c17', 'c23', 'c++17', 'c++20', 'c++23']) expect(isCStd(s), s).toBe(true);
    for (const s of ['c99', 'c++', 'gnu17', '', 3, undefined]) expect(isCStd(s), String(s)).toBe(false);
    expect(compilerFor('c17')).toBe('clang');
    expect(compilerFor('c23')).toBe('clang');
    expect(compilerFor('c++23')).toBe('clang++');
  });
  it('builds the agreed flags: -O0 -g -Wall -Wextra -Wpedantic -Wshadow, never -Werror, no C++ exceptions', () => {
    expect(buildArgs({ std: 'c17' })).toEqual({ compiler: 'clang', args: ['-std=c17', '-O0', '-g', '-Wall', '-Wextra', '-Wpedantic', '-Wshadow', '-fno-color-diagnostics'] });
    const cpp = buildArgs({ std: 'c++23', opt: 'O2' });
    expect(cpp.compiler).toBe('clang++');
    expect(cpp.args.slice(0, 2)).toEqual(['-std=c++23', '-O2']);
    expect(cpp.args).toContain('-fno-exceptions');
    expect(buildArgs({ std: 'c17' }).args).not.toContain('-fno-exceptions');
    expect(cpp.args.join(' ')).not.toMatch(/Werror/);
  });
  it('reads a first-line "// std=" comment, only when valid and for the right language', () => {
    expect(stdFromSource('// std=c23\nint main(void){}')).toBe('c23');
    expect(stdFromSource('\n  // std=c++20  \nint main(){}')).toBe('c++20');
    expect(stdFromSource('int x; // std=c23')).toBeUndefined();
    expect(stdFromSource('// std=c99\n')).toBeUndefined();
    expect(stdFor('c', '')).toBe('c17');
    expect(stdFor('cpp', '')).toBe('c++23');
    expect(stdFor('c', '// std=c23\n')).toBe('c23');
    expect(stdFor('c', '// std=c++20\n')).toBe('c17'); // a C++ standard on a C snippet is ignored
    expect(stdFor('cpp', '// std=c++17\n')).toBe('c++17');
  });
  it('decides entries by extension and language', () => {
    const files = { 'b.c': '', 'a.c': '', 'a.h': '', 'x.cpp': '', 'y.cc': '' };
    expect(entriesOf({ files, std: 'c17' })).toEqual(['a.c', 'b.c']);
    expect(entriesOf({ files, std: 'c++20' })).toEqual(['x.cpp', 'y.cc']);
    expect(entriesOf({ files, std: 'c17', entries: ['b.c'] })).toEqual(['b.c']);
    expect([langOfFile('a.h'), langOfFile('a.hpp'), langOfFile('x.CPP'), langOfFile('x.js')]).toEqual(['c', 'cpp', 'cpp', null]);
  });
});

describe('validateRequest', () => {
  const ok = { files: { 'main.c': 'int main(void){return 0;}' }, std: 'c17' as const };
  it('accepts a normal request, including a header next to its source', () => {
    expect(validateRequest(ok)).toBeNull();
    expect(validateRequest({ ...ok, files: { ...ok.files, 'a.h': '#pragma once' } })).toBeNull();
  });
  it('rejects empty, oversized, over-many, unsafe, mismatched and malformed requests with a readable reason', () => {
    expect(validateRequest({ ...ok, files: {} })).toMatch(/No files/);
    expect(validateRequest({ ...ok, files: Object.fromEntries(Array.from({ length: LIMITS.maxFiles + 1 }, (_, i) => [`f${i}.c`, ''])) })).toMatch(/Too many files/);
    expect(validateRequest({ ...ok, files: { 'main.c': 'x'.repeat(LIMITS.maxRequestBytes + 1) } })).toMatch(/too large/);
    expect(validateRequest({ ...ok, files: { '../main.c': '' } })).toMatch(/relative/);
    expect(validateRequest({ ...ok, files: { '/etc/main.c': '' } })).toMatch(/relative/);
    expect(validateRequest({ ...ok, std: 'c99' as never })).toMatch(/Unknown language standard/);
    expect(validateRequest({ files: { 'a.h': '' }, std: 'c17' })).toMatch(/No \.c file/);
    expect(validateRequest({ files: { 'a.c': '' }, std: 'c++20' })).toMatch(/No \.cpp file/);
    expect(validateRequest({ ...ok, entries: ['gone.c'] })).toMatch(/not among the files/);
    expect(validateRequest({ ...ok, files: { ...ok.files, 'x.cpp': '' }, entries: ['x.cpp'] })).toMatch(/not a C source file/);
    expect(validateRequest({ ...ok, timeoutMs: 0 })).toMatch(/timeoutMs/);
    expect(validateRequest({ ...ok, compileTimeoutMs: Number.NaN })).toMatch(/compileTimeoutMs/);
  });
  it('counts size in bytes, not characters', () => {
    expect(validateRequest({ ...ok, files: { 'main.c': 'é'.repeat(LIMITS.maxRequestBytes / 2 + 1) } })).toMatch(/too large/);
  });
});

describe('output normalisation and caps', () => {
  it('folds line endings and removes NUL bytes and colour codes', () => {
    expect(normalizeStream('a\r\nb\rc\u0000d\u001b[31mred\u001b[0m')).toBe('a\nb\ncdred');
  });
  it('caps at 1,000 lines, keeping the first ones', () => {
    const text = Array.from({ length: 1500 }, (_, i) => `l${i}`).join('\n') + '\n';
    const r = capOutput(text);
    expect(r.truncated).toBe(true);
    expect(r.text.split('\n')).toHaveLength(1001);
    expect(r.text.endsWith('l999\n')).toBe(true);
    expect(capOutput('a\nb\n')).toEqual({ text: 'a\nb\n', truncated: false });
    expect(capOutput(Array.from({ length: 1000 }, () => 'x').join('\n'))).toMatchObject({ truncated: false }); // exactly 1,000 lines, no trailing newline
  });
  it('caps at 64 KB of UTF-8 without splitting a character', () => {
    const r = capOutput('é'.repeat(40_000)); // 80,000 bytes
    expect(r.truncated).toBe(true);
    expect(new TextEncoder().encode(r.text).length).toBeLessThanOrEqual(65_536);
    expect(r.text).not.toContain('�');
    expect(r.text).toHaveLength(32_768);
    expect(capOutput('x'.repeat(65_536))).toMatchObject({ truncated: false });
    expect(capOutput('x'.repeat(65_537)).truncated).toBe(true);
  });
  it('adaptResult normalises both streams and flags truncation', () => {
    const r = adaptResult(makeResult({ stdout: 'a\r\n' + 'x\n'.repeat(1200), stderr: 'e\r\n' }));
    expect(r.stdout.startsWith('a\nx\n')).toBe(true);
    expect(r.stderr).toBe('e\n');
    expect(r.truncated).toBe(true);
    expect(adaptResult(makeResult({ stdout: 'ok\n' })).truncated).toBeUndefined();
  });
});

describe('toRunResult (the shape RunOutput, QuestionBody and gradePredictOutput already use)', () => {
  const run = (over: Partial<CRunResult>) => toRunResult(makeResult({ ms: { compile: 10.4, run: 2.2 }, ...over }));
  it('stdout lines are log, stderr lines are error, and output is stdout only', () => {
    const r = run({ stdout: 'a\nb\n', stderr: 'oops\n', exitCode: 0 });
    expect(r.lines).toEqual([{ level: 'log', text: 'a' }, { level: 'log', text: 'b' }, { level: 'error', text: 'oops' }]);
    expect(r.output).toBe('a\nb\n');
    expect(r.status).toBe('ok');
    expect(r.ms).toBe(13);
  });
  it('lists warnings first (never blocking) and a non-zero exit code as info', () => {
    const w = splitDiagnostics(parseDiagnostics(W_CLANG21)).warnings;
    const r = run({ stdout: 'x\n', warnings: w, exitCode: 3 });
    expect(r.lines[0]).toEqual({ level: 'warn', text: "w.c:2:18: warning: unused parameter 'b'" });
    expect(r.lines.some((l) => l.level === 'info' && l.text.includes('previous declaration'))).toBe(true);
    expect(r.lines.at(-1)).toEqual({ level: 'info', text: 'Exited with code 3.' });
    expect(r.status).toBe('ok');
  });
  it('a compile failure shows the errors (line numbers match the editor), prints nothing and is an error', () => {
    const e = splitDiagnostics(parseDiagnostics(S_BOTH)).compileErrors;
    const r = run({ compileErrors: e, stdout: 'must not show' });
    expect(r.lines.map((l) => l.level)).toEqual(['error', 'error', 'error']);
    expect(r.lines[0].text).toBe("s.c:4:20: error: expected ';' after expression");
    expect(r.output).toBe('');
    expect(r.status).toBe('error');
  });
  it('a trap is an error with its reason; a timeout is a timeout; truncated output is flagged', () => {
    expect(run({ stdout: 'before\n', trap: 'integer divide by zero' })).toMatchObject({
      status: 'error',
      output: 'before\n',
      lines: [{ level: 'log', text: 'before' }, { level: 'error', text: 'The program crashed: integer division by zero.' }, { level: 'info', text: 'WebAssembly trap: integer divide by zero' }],
    });
    expect(run({ timedOut: true, stdout: 'tick\n' }).status).toBe('timeout');
    expect(run({ timedOut: true }).lines).toEqual([]);
    expect(run({ stdout: 'x\n', truncated: true }).status).toBe('truncated');
  });
  it('an unavailable runner says so and has no output', () => {
    const r = toRunResult(makeResult({ unavailable: true }));
    expect(r.lines).toEqual([{ level: 'info', text: 'The C tools are not installed in this build.' }]);
    expect(r.output).toBe('');
    expect(r.status).toBe('error');
  });
});

describe('withTimeout', () => {
  it('passes the value through before the deadline and clears its timer', async () => {
    vi.useFakeTimers();
    try {
      const r = withTimeout(Promise.resolve(7), 1000);
      await expect(r).resolves.toEqual({ timedOut: false, value: 7 });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
  it('resolves timedOut and runs the callback when the work never finishes', async () => {
    vi.useFakeTimers();
    try {
      const onTimeout = vi.fn();
      const r = withTimeout(new Promise<number>(() => {}), 500, onTimeout);
      await vi.advanceTimersByTimeAsync(499);
      expect(onTimeout).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(2);
      await expect(r).resolves.toEqual({ timedOut: true });
      expect(onTimeout).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
  it('lets a rejection through', async () => {
    await expect(withTimeout(Promise.reject(new Error('boom')), 1000)).rejects.toThrow('boom');
  });
});

describe('cache key and LRU', () => {
  const req = { files: { 'main.c': 'a', 'b.h': 'b' }, std: 'c17' as const };
  it('is stable across file order and differs for any input that changes the run', () => {
    const k = cacheKey(req);
    expect(cacheKey({ files: { 'b.h': 'b', 'main.c': 'a' }, std: 'c17' })).toBe(k);
    expect(cacheKey({ ...req, entries: ['main.c'] })).toBe(k); // the default entries are the same
    for (const other of [{ ...req, std: 'c11' as const }, { ...req, stdin: 'x' }, { ...req, args: ['1'] }, { ...req, opt: 'O2' as const }, { ...req, files: { ...req.files, 'main.c': 'z' } }])
      expect(cacheKey(other)).not.toBe(k);
    expect(cacheKey({ ...req, opt: 'O0', stdin: '', args: [] })).toBe(k);
    expect(hash53('x')).toBe(hash53('x'));
    expect(hash53('x')).not.toBe(hash53('y'));
  });
  it('evicts the least recently used entry past its size', () => {
    const c = new LruCache<number>(3);
    c.set('a', 1);
    c.set('b', 2);
    c.set('c', 3);
    expect(c.get('a')).toBe(1); // a is now the most recent
    c.set('d', 4); // evicts b
    expect([c.get('a'), c.get('b'), c.get('c'), c.get('d')]).toEqual([1, undefined, 3, 4]);
    expect(c.length).toBe(3);
    expect(new LruCache<number>().length).toBe(0);
    expect(LIMITS.cacheSize).toBe(20);
  });
});
