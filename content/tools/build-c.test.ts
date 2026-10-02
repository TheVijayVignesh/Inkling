// build-stage1.mjs on the c and cpp tracks, against the tiny fixture lessons in content/tools/fixtures (never content/c/):
// sample running, key filling and --reverify, the C17 + C23 double compile, -fno-exceptions, warnings, timeouts, lint, docs-verified.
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

type Track = 'c' | 'cpp';
/** A copy of the fixture content root for `track`, with text edits applied to files (relative to <track>/). */
function sandbox(track: Track, edits: Record<string, (t: string) => string> = {}) {
  const root = mkdtempSync(join(tmpdir(), `inkling-build-${track}-`));
  dirs.push(root);
  cpSync(join(HERE, 'fixtures', `${track}-root`, track), join(root, track), { recursive: true });
  for (const [file, fn] of Object.entries(edits)) {
    const p = join(root, track, file);
    writeFileSync(p, fn(readFileSync(p, 'utf8')));
  }
  return root;
}
function build(root: string, track: Track, args: string[] = [], env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, [BUILD, track, ...args], { encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: root, ...env }, timeout: 200_000 });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const read = (root: string, track: Track, file: string) => readFileSync(join(root, track, file), 'utf8');
const STAGE1 = 'src/stage1/basics.mjs';
const STEPS = 'src/steps/basics.mjs';

describe('c track', () => {
  it('builds the fixture: samples run, the predict key is filled (not stored in the pack), steps carry their run', () => {
    const root = sandbox('c');
    const r = build(root, 'c');
    expect(r.out).toMatch(/0 problem\(s\)/);
    expect(r.out).toMatch(/\[\d\d:\d\d\] c-fx-basics: snippet/); // progress lines
    expect(r.status).toBe(0);
    const pack = JSON.parse(read(root, 'c', 'pack.json'));
    expect(() => validatePack(pack)).not.toThrow();
    const a = pack.questions.find((q: any) => q.id === 'c-s1-fx-basics-a');
    expect(a.type).toBe('predict_output');
    expect(a.answerKey).toBeNull();
    expect(pack.questions.every((q: any) => !('verify' in q))).toBe(true);
    const keys = JSON.parse(read(root, 'c', 'src/keys.json'));
    expect(keys.keys['c-s1-fx-basics-a']).toMatchObject({ std: 'c17', output: '2 10\n' });
    const lesson = pack.lessons[0];
    expect(lesson.run).toEqual({ std: 'c17', exit: 0, stdout: '7\n' });
    const byKind = Object.fromEntries(lesson.steps.map((s: any) => [s.kind, s]));
    expect(byKind.explain.run.stdout).toBe('42\n');
    expect(byKind.gotcha.run).toMatchObject({ exit: null, diagnostics: [{ line: 1, severity: 'error' }] });
    expect(read(root, 'c', 'VERIFICATION.stage1.md')).toMatch(/execution \(wasm32\)/);
    expect(existsSync(join(root, 'c', 'UNVERIFIED.json'))).toBe(false);
  }, T);

  it('a second build keeps the key; --reverify recomputes it; a changed key with the same code fails until --refill', () => {
    const root = sandbox('c');
    expect(build(root, 'c').status).toBe(0);
    const keysFile = join(root, 'c', 'src', 'keys.json');
    const before = readFileSync(keysFile, 'utf8');
    expect(build(root, 'c').status).toBe(0);
    expect(readFileSync(keysFile, 'utf8')).toBe(before);
    const re = build(root, 'c', ['--reverify']);
    expect(re.status).toBe(0);
    expect(re.out).toMatch(/all 1 filled keys recomputed.*none differ/);

    const tampered = JSON.parse(before);
    tampered.keys['c-s1-fx-basics-a'].output = '9 9\n';
    writeFileSync(keysFile, JSON.stringify(tampered));
    const bad = build(root, 'c', ['--reverify']);
    expect(bad.status).toBe(1);
    expect(bad.out).toMatch(/DIFF {2}c-s1-fx-basics-a: stored "9 9\\n", now "2 10\\n"/);
    expect(JSON.parse(readFileSync(keysFile, 'utf8')).keys['c-s1-fx-basics-a'].output).toBe('9 9\n'); // reverify writes nothing
    expect(build(root, 'c').out).toMatch(/filled key changed with the same code/);
    expect(build(root, 'c', ['--refill']).status).toBe(0);
    expect(JSON.parse(readFileSync(keysFile, 'utf8')).keys['c-s1-fx-basics-a'].output).toBe('2 10\n');
  }, T);

  it('a changed program refills its key without --refill', () => {
    const root = sandbox('c');
    build(root, 'c');
    writeFileSync(join(root, 'c', STAGE1), read(root, 'c', STAGE1).replace('n * 5', 'n * 6'));
    expect(build(root, 'c').status).toBe(0);
    expect(JSON.parse(read(root, 'c', 'src/keys.json')).keys['c-s1-fx-basics-a'].output).toBe('2 12\n');
  }, T);

  it('--dry-run writes nothing', () => {
    const root = sandbox('c');
    const before = read(root, 'c', 'pack.json');
    expect(build(root, 'c', ['--dry-run']).status).toBe(0);
    expect(read(root, 'c', 'pack.json')).toBe(before);
    expect(existsSync(join(root, 'c', 'src', 'keys.json'))).toBe(false);
  }, T);

  it('a warning in a lesson snippet fails the build (-Wall -Wextra ...)', () => {
    const root = sandbox('c', { [STAGE1]: (t) => t.replace('snippet: \'#include <stdio.h>\\nint main(void) {\\n', "snippet: '#include <stdio.h>\\nint main(void) {\\n  int unused = 0;\\n") });
    const r = build(root, 'c', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/c-fx-basics lesson: snippet check: compiles with warnings.*-Wunused/s);
  }, T);

  it('a step example that behaves differently under C17 and C23 fails; a pinned standard passes', () => {
    const split = 'int main(void) {\\n  int bool = 1;\\n  return bool - 1;\\n}\\n';
    const withSplit = (code: string) => (t: string) => t.replace("code: 'int main(void) { return y; }\\n',\n      expectCompileError: { line: 1, contains: 'undeclared' },", `code: '${code}',\n      verify: { exit: 0 },`);
    const bad = build(sandbox('c', { [STEPS]: withSplit(split) }), 'c', ['--dry-run']);
    expect(bad.status).toBe(1);
    expect(bad.out).toMatch(/does not compile under -std=c23/);
    const good = build(sandbox('c', { [STEPS]: withSplit('// std=c17\\n' + split) }), 'c', ['--dry-run']);
    expect(good.out).toMatch(/0 problem\(s\)/);
    expect(good.status).toBe(0);
  }, T);

  it('a step meant not to compile must fail at the stated line', () => {
    const root = sandbox('c', { [STEPS]: (t) => t.replace('expectCompileError: { line: 1,', 'expectCompileError: { line: 3,') });
    const r = build(root, 'c', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/compile error on line 1 .*expected line 3/);
  }, T);

  it('text that says what the code prints is compared with the run', () => {
    const root = sandbox('c', { [STEPS]: (t) => t.replace('This prints `42`.', 'This prints `43`.') });
    const r = build(root, 'c', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/says it prints `43`, but the code prints "42\\n"/);
  }, T);

  it('an infinite loop is killed at the run timeout and reported', () => {
    const root = sandbox('c', { [STAGE1]: (t) => t.replace('printf("%d\\\\n", 3 + 4);\\n  return 0;', 'for (;;) {}\\n  return 0;') });
    const t0 = Date.now();
    const r = build(root, 'c', ['--dry-run'], { INKLING_C_RUN_MS: '800' });
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/timed out/);
    expect(Date.now() - t0).toBeLessThan(60_000);
  }, T);

  it('lint: nondeterminism, stdin, wrong fence tag, compiler wording, blank-marker collisions', () => {
    const edit = (from: string, to: string) => ({ [STAGE1]: (t: string) => t.replace(from, to) });
    const run = (e: Record<string, (t: string) => string>) => build(sandbox('c', e), 'c', ['--dry-run']);
    expect(run(edit('int n = 2;', 'int n = rand();')).out).toMatch(/predict_output code must be deterministic/);
    expect(run(edit('int n = 2;', 'int n = 2; scanf("%d", &n);')).out).toMatch(/must not read stdin/);
    expect(run(edit('```c\\n#include <stdio.h>\\nint main(void) {\\n  int n = 2;', '```c++\\n#include <stdio.h>\\nint main(void) {\\n  int n = 2;')).out).toMatch(/fence tag `c\+\+`/);
    expect(run(edit("accept: ['7']", "accept: ['error: x']")).out).toMatch(/must not be compiler messages/);
    expect(run(edit('printf("%d\\\\n", ___);', 'int a__b___c; printf("%d\\\\n", ___);')).out).toMatch(/3\+ underscores touches a blank marker/);
  }, T);

  it('code over 20 lines in a step fails; 14 would have passed for the other tracks', () => {
    const long = Array.from({ length: 21 }, (_, i) => `int v${i};`).join('\\n') + '\\nint main(void) { return 0; }\\n';
    const root = sandbox('c', { [STEPS]: (t) => t.replace("code: '#include <stdio.h>\\nint main(void) {\\n  printf(\"%d\\\\n\", 42);\\n  return 0;\\n}\\n',", `code: '${long}',`) });
    const r = build(root, 'c', ['--dry-run']);
    expect(r.out).toMatch(/code: up to 20 lines/);
    expect(r.status).toBe(1);
  }, T);

  it('docs-verified checks are not run, need a link and a claim, and are listed in UNVERIFIED.json', () => {
    const docs = (verify: string) => ({ [STAGE1]: (t: string) => t.replace("verify: { checks: [{ code: '#include <stdio.h>\\nint main(void) {\\n  puts(\"main ran\");\\n  return 0;\\n}\\n', output: 'main ran' }] },", `verify: ${verify},`) });
    const root = sandbox('c', docs("{ docs: 'https://en.cppreference.com/w/c/language/main_function', claim: 'The program starts at the function called main.' }"));
    const r = build(root, 'c');
    expect(r.out).toMatch(/1 docs-verified/);
    expect(r.status).toBe(0);
    expect(JSON.parse(read(root, 'c', 'UNVERIFIED.json'))).toEqual([{ id: 'c-s1-fx-basics-b', docs: 'https://en.cppreference.com/w/c/language/main_function', claim: 'The program starts at the function called main.' }]);
    expect(read(root, 'c', 'VERIFICATION.stage1.md')).toMatch(/docs-verified \(not run\)/);
    const bad = build(sandbox('c', docs("{ docs: 'nope' }")), 'c', ['--dry-run']);
    expect(bad.status).toBe(1);
    expect(bad.out).toMatch(/docs: an https link/);
    expect(bad.out).toMatch(/claim: the sentence/);
    // building again without the docs check removes the list
    writeFileSync(join(root, 'c', STAGE1), read(root, 'c', STAGE1).replace(/verify: \{ docs:[^}]*\},/, "verify: { reasoning: 'x' },"));
    expect(build(root, 'c').status).toBe(0);
    expect(existsSync(join(root, 'c', 'UNVERIFIED.json'))).toBe(false);
  }, T);
});

describe('new-track.mjs', () => {
  it('scaffolds a valid empty pack that build-stage1 accepts, and refuses to overwrite', () => {
    const root = mkdtempSync(join(tmpdir(), 'inkling-newtrack-'));
    dirs.push(root);
    const env = { ...process.env, INKLING_CONTENT_ROOT: root };
    const make = () => spawnSync(process.execPath, [join(HERE, 'new-track.mjs'), 'cpp'], { encoding: 'utf8', env });
    expect(make().status).toBe(0);
    expect(() => validatePack(JSON.parse(readFileSync(join(root, 'cpp', 'pack.json'), 'utf8')))).not.toThrow();
    expect(existsSync(join(root, 'cpp', 'src', 'stage1'))).toBe(true);
    expect(make().status).toBe(1);
    const r = build(root, 'cpp', ['--dry-run']);
    expect(r.out).toMatch(/0 concepts, 0 questions/);
    expect(r.status).toBe(0);
    expect(spawnSync(process.execPath, [join(HERE, 'new-track.mjs'), 'js'], { encoding: 'utf8', env }).status).toBe(2);
  }, T);
});

describe('cpp track', () => {
  it('builds the fixture on C++23 with -fno-exceptions: throw is a compile error with a line', () => {
    const root = sandbox('cpp');
    const r = build(root, 'cpp');
    expect(r.out).toMatch(/0 problem\(s\)/);
    expect(r.status).toBe(0);
    const pack = JSON.parse(read(root, 'cpp', 'pack.json'));
    expect(() => validatePack(pack)).not.toThrow();
    expect(pack.lessons[0].run).toEqual({ std: 'c++23', exit: 0, stdout: '7\n' });
    const gotcha = pack.lessons[0].steps.find((s: any) => s.kind === 'gotcha');
    expect(gotcha.run.diagnostics[0]).toMatchObject({ line: 2, severity: 'error' });
    expect(gotcha.run.diagnostics[0].message).toMatch(/exceptions disabled/);
    expect(JSON.parse(read(root, 'cpp', 'src/keys.json')).keys['cpp-s1-fx-basics-a']).toMatchObject({ std: 'c++23', output: '3 9\n' });
  }, T);

  it('code that throws without saying so fails the build', () => {
    const root = sandbox('cpp', { [STEPS]: (t) => t.replace(', contains: \'exceptions\' }', ', contains: \'exceptions\' }, verify: { exit: 0 }').replace("expectCompileError: { line: 2, contains: 'exceptions' }, verify: { exit: 0 }", 'verify: { exit: 0 }') });
    const r = build(root, 'cpp', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/does not compile: main\.cpp:2.*exceptions disabled/);
  }, T);

  it('a C++ fence tag is cpp; ```c++ is rejected', () => {
    const root = sandbox('cpp', { [STAGE1]: (t) => t.replace('```cpp', '```c++') });
    const r = build(root, 'cpp', ['--dry-run']);
    expect(r.out).toMatch(/fence tag `c\+\+`/);
    expect(r.status).toBe(1);
  }, T);
});
