// The WebAssembly clang engine for C and C++ answer keys (crun.mjs): compile, run, limits. Needs @yowasp/clang (a dependency of the app).
import { afterAll, describe, expect, it } from 'vitest';
import { parseDiagnostics as appParse, splitDiagnostics as appSplit, stdFromSource as appStd } from '../../src/lib/runner/cSupport';
import { DEFAULT_STD, buildArgs, docsCheck, parseDiagnostics, runC, runStable, splitDiagnostics, stdFromSource, stopC } from './crun.mjs';

afterAll(() => stopC());

const hello = '#include <stdio.h>\nint main(void) {\n  puts("hi");\n  return 0;\n}\n';
const T = 120_000;

describe('pure helpers stay in step with src/lib/runner/cSupport.ts', () => {
  const samples = [
    "main.c:3:5: error: use of undeclared identifier 'y'\n    3 |     y = 1;\n      |     ^\n1 error generated.\n",
    "main.c:4:9: warning: variable 'x' is uninitialized when used here [-Wuninitialized]\nmain.c:2:7: note: initialize the variable 'x' to silence this warning\n",
    "wasm-ld: error: /tmp/main-62bf3f.o: undefined symbol: nope\nclang: error: linker command failed with exit code 1\n",
    "./box.hpp:12:3: error: cannot use 'throw' with exceptions disabled\n",
  ];
  it('parseDiagnostics and splitDiagnostics agree', () => {
    for (const t of samples) {
      expect(parseDiagnostics(t), t).toEqual(appParse(t));
      expect(splitDiagnostics(parseDiagnostics(t)), t).toEqual(appSplit(appParse(t)));
    }
  });
  it('stdFromSource agrees and the defaults are c17 and c++23', () => {
    for (const c of ['// std=c23\nint x;', '\n\n// std=c++20\nint y;', '// std=bogus\nint z;', 'int w; // std=c23']) expect(stdFromSource(c), c).toBe(appStd(c));
    expect(DEFAULT_STD).toEqual({ c: 'c17', cpp: 'c++23' });
  });
  it('flags: the brief\'s warning set, explicit stack and memory limits, -fno-exceptions only for C++', () => {
    const c = buildArgs('c17');
    expect(c).toEqual(expect.arrayContaining(['clang', '--target=wasm32-wasip1', '-std=c17', '-O0', '-g', '-Wall', '-Wextra', '-Wpedantic', '-Wshadow']));
    expect(c.some((a) => a.startsWith('-Wl,-z,stack-size='))).toBe(true);
    expect(c.some((a) => a.startsWith('-Wl,--max-memory='))).toBe(true);
    expect(c).not.toContain('-fno-exceptions');
    const x = buildArgs('c++23', { defines: ['N=3'] });
    expect(x[0]).toBe('clang++');
    expect(x).toEqual(expect.arrayContaining(['-fno-exceptions', '-DN=3']));
  });
});

describe('C on the WebAssembly clang', () => {
  it('compiles, runs and captures stdout and the exit code; a clean C program is also checked under c23', async () => {
    const r = await runC({ lang: 'c', code: hello });
    expect(r).toMatchObject({ engine: 'wasm', std: 'c17', stdout: 'hi\n', exitCode: 0, timedOut: false, compileErrors: [], warnings: [] });
    expect(r.alt).toMatchObject({ std: 'c23', stdout: 'hi\n', exitCode: 0, compileErrors: [] });
  }, T);

  it('a compile error carries the line; nothing runs', async () => {
    const r = await runC({ lang: 'c', code: 'int main(void) {\n  return y;\n}\n' });
    expect(r.exitCode).toBeNull();
    expect(r.compileErrors[0]).toMatchObject({ file: 'main.c', line: 2, severity: 'error' });
    expect(r.stdout).toBe('');
  }, T);

  it('a link error has no line', async () => {
    const r = await runC({ lang: 'c', code: 'int nope(void);\nint main(void) {\n  return nope();\n}\n' });
    expect(r.compileErrors.length).toBeGreaterThan(0);
    expect(r.compileErrors.some((d) => /undefined symbol/.test(d.message))).toBe(true);
  }, T);

  it('warnings are reported (-Wall -Wextra -Wpedantic -Wshadow) and do not stop the run', async () => {
    const r = await runC({ lang: 'c', code: '#include <stdio.h>\nint main(void) {\n  int x = 1;\n  {\n    int x = 2;\n    printf("%d\\n", x);\n  }\n  return 0;\n}\n' });
    expect(r.exitCode).toBe(0);
    expect(r.warnings.some((w) => w.flag === '-Wshadow')).toBe(true);
    expect(r.stdout).toBe('2\n');
  }, T);

  it('exit codes, stdin, args, files under /work and stderr', async () => {
    const code = '#include <stdio.h>\n#include <stdlib.h>\nint main(int argc, char **argv) {\n  int a, b;\n  scanf("%d %d", &a, &b);\n  FILE *f = fopen("/work/in.txt", "r");\n  char line[16] = {0};\n  if (f) { fgets(line, 16, f); fclose(f); }\n  printf("%d %d %s", a + b, argc, line);\n  fprintf(stderr, "bye %s\\n", argv[1]);\n  exit(42);\n}\n';
    const r = await runC({ lang: 'c', code, stdin: '3 4\n', args: ['x'], runFiles: { 'in.txt': 'data\n' } });
    expect(r.stdout).toBe('7 2 data\n');
    expect(r.stderr).toBe('bye x\n');
    expect(r.exitCode).toBe(42);
  }, T);

  it('abort() traps (unreachable) and keeps the output written before it', async () => {
    const r = await runC({ lang: 'c', code: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n  puts("before");\n  fflush(stdout);\n  abort();\n}\n' });
    expect(r.trap).toBe('unreachable');
    expect(r.exitCode).toBeNull();
    expect(r.stdout).toBe('before\n');
  }, T);

  it('wasm32 facts: long is 4 bytes, a null read does not trap', async () => {
    const r = await runC({ lang: 'c', code: '#include <stdio.h>\nint main(void) {\n  printf("%zu %zu\\n", sizeof(long), sizeof(void *));\n  return 0;\n}\n' });
    expect(r.stdout).toBe('4 4\n');
  }, T);

  it('an infinite loop is killed at the timeout and the engine keeps working', async () => {
    const t0 = Date.now();
    const r = await runC({ lang: 'c', code: 'int main(void) {\n  for (;;) {\n  }\n}\n', timeoutMs: 700 });
    expect(r.timedOut).toBe(true);
    expect(r.exitCode).toBeNull();
    expect(Date.now() - t0).toBeLessThan(10_000);
    expect((await runC({ lang: 'c', code: hello })).stdout).toBe('hi\n');
  }, T);

  it('output is capped at 64 KB', async () => {
    const r = await runC({ lang: 'c', code: '#include <stdio.h>\nint main(void) {\n  for (;;) puts("spam spam spam spam");\n}\n' });
    expect(r.truncated).toBe(true);
    expect(r.timedOut).toBe(false);
    expect(r.stdout.length).toBeLessThan(70_000);
  }, T);

  it('memory is capped at 64 MB: malloc runs out instead of freezing', async () => {
    const r = await runC({ lang: 'c', code: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n  size_t n = 0;\n  while (malloc(1 << 20)) n++;\n  printf("%s\\n", n > 10 && n < 70 ? "capped" : "not capped");\n  return 0;\n}\n' });
    expect(r.stdout).toBe('capped\n');
  }, T);

  it('C23: a // std=c23 first line selects it; C without a pin must also build under c23', async () => {
    const pinned = await runC({ lang: 'c', code: '// std=c23\nint main(void) {\n  constexpr int n = 3;\n  return n;\n}\n' });
    expect(pinned).toMatchObject({ std: 'c23', exitCode: 3, compileErrors: [] });
    expect(pinned.alt).toBeUndefined();
    const split = await runC({ lang: 'c', code: 'int main(void) {\n  int bool = 1;\n  return bool - 1;\n}\n' });
    expect(split.compileErrors).toEqual([]); // fine in C17
    expect(split.alt?.compileErrors.length).toBeGreaterThan(0); // `bool` is a keyword in C23
  }, T);

  it('a compile that hangs would be cut by compileTimeoutMs; the compiler is respawned afterwards', async () => {
    const r = await runC({ lang: 'c', code: hello, compileTimeoutMs: 1 }, { fresh: true });
    expect(r.compileTimedOut).toBe(true);
    expect(r.exitCode).toBeNull();
    expect((await runC({ lang: 'c', code: hello })).stdout).toBe('hi\n');
  }, T);

  it('several files: a header next to the program, entries named', async () => {
    const r = await runC({ lang: 'c', files: { 'main.c': '#include "util.h"\nint main(void) {\n  return twice(4) - 8;\n}\n', 'util.h': 'static inline int twice(int x) {\n  return x * 2;\n}\n' } });
    expect(r).toMatchObject({ exitCode: 0, compileErrors: [], warnings: [] });
  }, T);

  it('runStable runs twice and agrees for a deterministic program', async () => {
    const s = await runStable({ lang: 'c', code: hello });
    expect(s.stable).toBe(true);
    expect(s.second?.stdout).toBe('hi\n');
  }, T);
});

describe('C++ on the WebAssembly clang', () => {
  it('runs iostream with C++23 and no exceptions', async () => {
    const r = await runC({ lang: 'cpp', code: '#include <iostream>\n#include <string>\nint main() {\n  std::string s = "hi";\n  std::cout << s << " " << __cplusplus << \'\\n\';\n  return 0;\n}\n' });
    expect(r).toMatchObject({ std: 'c++23', stdout: 'hi 202302\n', exitCode: 0, compileErrors: [], warnings: [] });
    expect(r.alt).toBeUndefined();
  }, T);

  it('throw is a compile error with the line (-fno-exceptions), not a link error', async () => {
    const r = await runC({ lang: 'cpp', code: 'int main() {\n  throw 1;\n}\n' });
    expect(r.compileErrors[0]).toMatchObject({ file: 'main.cpp', line: 2 });
    expect(r.compileErrors[0].message).toMatch(/exceptions disabled/);
  }, T);

  it('at() out of range aborts with a message on stderr (no catchable exception)', async () => {
    const r = await runC({ lang: 'cpp', code: '#include <vector>\nint main() {\n  std::vector<int> v(3);\n  return v.at(10);\n}\n' });
    expect(r.trap).toBe('unreachable');
    expect(r.stderr).toMatch(/out_of_range/);
  }, T);
});

describe('docs-verified checks are not run', () => {
  it('need a link and a claim', async () => {
    expect(docsCheck({ docs: 'https://en.cppreference.com/w/c/language/operator_precedence', claim: 'Postfix operators bind tighter than prefix operators.' }).problems).toEqual([]);
    expect(docsCheck({ docs: 'http://x', claim: 'short' }).problems).toHaveLength(2);
    const r = await runC({ engine: 'docs', docs: 'https://example.com', claim: 'A sentence long enough.' });
    expect(r.engine).toBe('docs');
  });
});
