// E6: the C / C++ console and Study support: build plan from repo.build, entry file, repo.build validation, defines,
// quick-open of C symbols, and a console "Build and run" through the fake runner.
import { afterEach, describe, expect, it } from 'vitest';
import { cConsoleSupport, isCodeFile, planBuild } from '../../src/lib/ide/consoleSupport';
import { bossEntry, defaultEntry } from '../../src/lib/ide/entry';
import { validateRepo, ContentError } from '../../src/lib/content/validate';
import { buildArgs, cacheKey, validateRequest } from '../../src/lib/runner/cSupport';
import { setCRunner } from '../../src/lib/runner/c';
import { FakeRunner, errorResult, okResult } from '../../src/lib/runner/cFake';
import { runRequestFlow } from '../../src/lib/lesson/nativeRunFlow';
import { filterQuick, quickItems } from '../../src/lib/ide/quickopen';
import { buildContentIndex } from '../../scripts/indexing/content-index.mjs';
import { symbolKindLabel } from '../../src/lib/ide/symbols';
import type { Repo } from '../../src/lib/types';

afterEach(() => setCRunner(null));

const FILES = {
  'README.md': '# demo',
  'src/main.c': '#include "util.h"\nint main(void) { return twice(N); }\n',
  'src/util.c': '#include "util.h"\nint twice(int x) { return 2 * x; }\n',
  'src/util.h': 'int twice(int);\n#define N 4\n',
  'data/in.txt': '1 2 3\n',
};
const repoOf = (over: Partial<Repo> = {}): Repo =>
  ({ id: 'c-s2-demo', language: 'c', sizeTier: 'small', files: FILES, symbolIndex: buildContentIndex(FILES), ...over }) as Repo;

describe('cConsoleSupport', () => {
  it('lists sources, headers and the sources that define main', () => {
    expect(cConsoleSupport(FILES, 'c')).toEqual({ sources: ['src/main.c', 'src/util.c'], headers: ['src/util.h'], mains: ['src/main.c'] });
  });
  it('a C++ repo has .cpp / .cc sources and .hpp headers', () => {
    const s = cConsoleSupport({ 'a.cpp': 'int main() {}', 'b.cc': 'int f();', 'c.hpp': '', 'd.c': 'int main(void){}' }, 'cpp');
    expect(s).toEqual({ sources: ['a.cpp', 'b.cc'], headers: ['c.hpp'], mains: ['a.cpp'] });
  });
  it('knows which files the console can open', () => {
    expect(['a.c', 'a.h', 'a.cpp', 'a.hpp', 'a.cc', 'a.ipp'].every(isCodeFile)).toBe(true);
    expect(['README.md', 'a.js', 'in.txt'].some(isCodeFile)).toBe(false);
  });
});

describe('planBuild', () => {
  it('uses repo.build: its entries, standard and macros; sends code files and the listed data files only', () => {
    const p = planBuild(repoOf({ build: { entries: ['src/main.c', 'src/util.c'], std: 'c11', defines: ['MODE=2', 'DEBUG'], library: ['data/in.txt'] } }));
    expect(p.problem).toBeNull();
    expect(p.request).toMatchObject({ entries: ['src/main.c', 'src/util.c'], std: 'c11', defines: ['MODE=2', 'DEBUG'] });
    expect(Object.keys(p.request.files).sort()).toEqual(['data/in.txt', 'src/main.c', 'src/util.c', 'src/util.h']);
  });
  it('without repo.build: every source of the language, the track standard', () => {
    const p = planBuild(repoOf());
    expect(p.entries).toEqual(['src/main.c', 'src/util.c']);
    expect(p.std).toBe('c17');
    expect(p.request.defines).toBeUndefined();
    expect(Object.keys(p.request.files)).not.toContain('data/in.txt');
  });
  it('the learner\'s edited copy replaces the repo file in the request, and the repo is untouched', () => {
    const repo = repoOf();
    const p = planBuild(repo, { 'src/util.c': 'int twice(int x) { return 3 * x; }\n' });
    expect(p.request.files['src/util.c']).toContain('3 * x');
    expect(repo.files['src/util.c']).toContain('2 * x');
  });
  it('the console\'s standard select wins; a C++ repo defaults to the track standard', () => {
    expect(planBuild(repoOf({ build: { entries: ['src/main.c'], std: 'c11' } }), {}, { std: 'c23' }).std).toBe('c23');
    expect(planBuild({ language: 'cpp', files: { 'main.cpp': 'int main() {}' } }).std).toBe('c++23');
  });
  it('says why there is nothing to build: no source, or no main', () => {
    expect(planBuild({ language: 'c', files: { 'a.h': '' } }).problem).toMatch(/no \.c file/);
    expect(planBuild({ language: 'c', files: { 'a.c': 'int f(void){return 1;}' } }).problem).toMatch(/defines main/);
  });
  it('a lesson snippet is one main file', () => {
    const p = planBuild({ language: 'cpp', files: { 'main.cpp': 'int main() { return 0; }' } });
    expect(p.entries).toEqual(['main.cpp']);
    expect(p.problem).toBeNull();
  });
});

describe('the Study opens the right file first', () => {
  it('main.c / main.cpp (also in a folder), the build entry first', () => {
    expect(defaultEntry(Object.keys(FILES))).toBe('src/main.c');
    expect(defaultEntry(Object.keys(FILES), { entries: ['src/util.c'] })).toBe('src/util.c');
    expect(defaultEntry(['b.hpp', 'main.cpp', 'a.cpp'])).toBe('main.cpp');
    expect(defaultEntry(['a.c', 'b.c'])).toBe('a.c');
  });
  it('js, ts and svelte repos are unchanged', () => {
    expect(defaultEntry(['README.md', 'src/App.svelte', 'src/lib.js'])).toBe('src/App.svelte');
    expect(defaultEntry(['lib/index.js', 'lib/a.js'])).toBe('lib/index.js');
    expect(defaultEntry(['zeta.js', 'alpha.js'])).toBe('alpha.js');
  });
  it('python repos open the root main.py (a stage repo) or driver.py (a boss), not README, LICENSE or a nested main.py', () => {
    expect(defaultEntry(['README.md', 'humanize/__init__.py', 'main.py'])).toBe('main.py');
    expect(defaultEntry(['LICENSE', 'driver.py', 'src/dotenv/main.py'])).toBe('driver.py');
  });
});

describe('a boss fight opens on the right file, not on LICENSE', () => {
  it('the language entry wins: Rust driver, Python driver, C driver (build entry), JS index', () => {
    expect(bossEntry(['Cargo.toml', 'LICENSE', 'README.md', 'examples/driver.rs', 'src/lib.rs'])).toBe('examples/driver.rs');
    expect(bossEntry(['LICENSE', 'driver.py', 'src/dotenv/main.py'])).toBe('driver.py');
    expect(bossEntry(['LICENSE.txt', 'README', 'driver.c', 'src/ini.c'], { entries: ['driver.c'] })).toBe('driver.c');
    expect(bossEntry(['LICENSE', 'lib/index.js', 'lib/a.js'])).toBe('lib/index.js');
    expect(bossEntry(['LICENSE', 'inkling-driver.jsx', 'src/index.ts', 'src/hooks.tsx'])).toBe('inkling-driver.jsx');
  });
  it('with no entry of its language it takes the first source file, never licence, readme or manifest; else today’s first file', () => {
    expect(bossEntry(['LICENSE.md', 'README.md', 'package.json', 'src/Lexer.js', 'src/marked.js'])).toBe('src/Lexer.js');
    expect(bossEntry(['LICENSE', 'Cargo.toml', 'src/util.rs'])).toBe('src/util.rs');
    expect(bossEntry(['LICENSE', 'README.md'])).toBe('LICENSE');
    expect(bossEntry([])).toBeUndefined();
  });
  it('the Study’s defaultEntry is unchanged for a repo with no entry', () => {
    expect(defaultEntry(['LICENSE', 'src/util.rs'])).toBe('LICENSE');
  });
});

describe('repo.build validation', () => {
  const base = { id: 'c-r', language: 'c', sizeTier: 'small', files: FILES, symbolIndex: { files: {}, defs: {} } };
  it('accepts entries, a C standard, macros and library files', () => {
    const r = validateRepo({ ...base, build: { entries: ['src/main.c'], std: 'c11', defines: ['N=3', 'DEBUG'], library: ['data/in.txt'] } });
    expect(r.build?.entries).toEqual(['src/main.c']);
  });
  it('rejects a missing entry, a header or non-C entry, a wrong-language standard, bad macros and unknown library files', () => {
    const bad = (build: unknown) => () => validateRepo({ ...base, build });
    expect(bad({ entries: ['nope.c'] })).toThrow(/not in repo\.files/);
    expect(bad({ entries: ['src/util.h'] })).toThrow(/not a \.c source file/);
    expect(bad({ entries: [] })).toThrow(/entries/);
    expect(bad({ entries: ['src/main.c'], std: 'c++20' })).toThrow(/standard/);
    expect(bad({ entries: ['src/main.c'], defines: ['A B'] })).toThrow(/defines/);
    expect(bad({ entries: ['src/main.c'], defines: ['X; rm'] })).toThrow(ContentError);
    expect(bad({ entries: ['src/main.c'], library: ['missing.txt'] })).toThrow(/library/);
  });
  it('a C++ repo needs .cpp entries and a C++ standard; other languages cannot build', () => {
    const cpp = { ...base, id: 'cpp-r', language: 'cpp', files: { 'main.cpp': 'int main() {}', 'x.c': 'int x;' } };
    expect(validateRepo({ ...cpp, build: { entries: ['main.cpp'], std: 'c++20' } }).build?.std).toBe('c++20');
    expect(() => validateRepo({ ...cpp, build: { entries: ['x.c'] } })).toThrow(/source file/);
    expect(() => validateRepo({ ...cpp, build: { entries: ['main.cpp'], std: 'c17' } })).toThrow(/standard/);
    expect(() => validateRepo({ id: 'r', language: 'js', sizeTier: 'file', files: { 'a.js': '' }, symbolIndex: { files: {}, defs: {} }, build: { entries: ['a.js'] } })).toThrow(/only C and C\+\+/);
  });
});

describe('macros reach the compiler', () => {
  it('-D arguments, the cache key, and request validation', () => {
    expect(buildArgs({ std: 'c17', defines: ['N=3', 'DEBUG'] }).args).toEqual(expect.arrayContaining(['-DN=3', '-DDEBUG']));
    const a = { files: { 'main.c': 'x' }, std: 'c17' as const };
    expect(cacheKey({ ...a, defines: ['N=1'] })).not.toBe(cacheKey(a));
    expect(validateRequest({ ...a, defines: ['N=1'] })).toBeNull();
    expect(validateRequest({ ...a, defines: ['N=1 -o /etc/x'] })).toMatch(/not a macro/);
  });
});

describe('quick-open and the outline know C symbols', () => {
  const items = quickItems(repoOf());
  it('files .c .h and symbols of every kind from the index', () => {
    expect(items.filter((i) => i.type === 'file').map((i) => i.label)).toContain('src/util.h');
    expect(items.find((i) => i.type === 'symbol' && i.label === 'N')).toMatchObject({ kind: 'macro', file: 'src/util.h' });
    expect(filterQuick(items, 'twi')[0]).toMatchObject({ type: 'symbol', label: 'twice', kind: 'function' });
  });
  it('struct and typedef kinds have outline labels', () => {
    expect([symbolKindLabel('struct'), symbolKindLabel('macro'), symbolKindLabel('typedef')]).toEqual(['struct', '#def', 'type']);
  });
});

describe('Build and run through the runner (fake)', () => {
  const plan = planBuild(repoOf({ build: { entries: ['src/main.c', 'src/util.c'], std: 'c11', defines: ['MODE=2'] } }));
  it('sends the whole repo build with its standard, macros, stdin and args; shows stdout', async () => {
    const f = new FakeRunner({ fallback: { stdout: '8\n' } });
    setCRunner(f);
    const { view } = await runRequestFlow({ language: 'c', request: { ...plan.request, stdin: '5\n', args: ['-v'] } });
    expect(view).toMatchObject({ state: 'ok', stdout: '8\n' });
    expect(f.calls[0]).toMatchObject({ std: 'c11', defines: ['MODE=2'], stdin: '5\n', args: ['-v'], entries: ['src/main.c', 'src/util.c'] });
    expect(Object.keys(f.calls[0].files)).toContain('src/util.h');
  });
  it('warnings are shown with the output; the exit code of the program is reported', async () => {
    setCRunner(new FakeRunner({ fallback: okResult('x\n', { exitCode: 2, warnings: [{ file: 'src/util.c', line: 2, col: 9, severity: 'warning', message: 'unused variable', flag: '-Wunused-variable' }] }) }));
    const { view } = await runRequestFlow({ language: 'c', request: plan.request });
    expect(view.state).toBe('exit');
    expect(view.diagnostics[0]).toMatchObject({ severity: 'warning', file: 'src/util.c', line: 2 });
    expect(view.exitText).toBe('Exited with code 2.');
  });
  it('a compile error in another file points at that file and line (the Study opens it)', async () => {
    setCRunner(new FakeRunner({ fallback: errorResult('src/util.c', 2, "use of undeclared identifier 'y'") }));
    const { view } = await runRequestFlow({ language: 'c', request: plan.request });
    expect(view.state).toBe('compile-error');
    expect(view.diagnostics[0]).toMatchObject({ file: 'src/util.c', line: 2 });
  });
  it('an invalid request (a C file sent as C++) is an error view, not a throw', async () => {
    setCRunner(new FakeRunner());
    const { view } = await runRequestFlow({ language: 'cpp', request: { files: { 'main.c': 'x' }, std: 'c++20' } });
    expect(view.state).toBe('compile-error');
  });
  it('no tools: the unavailable view', async () => {
    const { view } = await runRequestFlow({ language: 'c', request: plan.request });
    expect(view.state).toBe('unavailable');
  });
});
