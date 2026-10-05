// build-stages.mjs, build-bosses.mjs and scripts/publish-content.mjs on the c and cpp tracks (E9), against fixtures in
// content/tools/fixtures (never content/c or content/cpp): a Stage 2 repo, three tiny bosses, the full publish with the app's
// own validators, and the failures each step must catch.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
// @ts-expect-error plain .mjs fixture generator
import { writeBossFixtures } from './fixtures/boss-fixture.mjs';

const HERE = resolve(__dirname);
const REPO = resolve(HERE, '..', '..');
const T = 240_000;
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
type Track = 'c' | 'cpp';

function sandbox(track: Track) {
  const root = mkdtempSync(join(tmpdir(), `inkling-stages-${track}-`));
  dirs.push(root);
  if (track === 'c') cpSync(join(HERE, 'fixtures', 'c-root', 'c'), join(root, 'c'), { recursive: true });
  else node([join(HERE, 'new-track.mjs'), 'cpp'], root);
  return root;
}
function node(args: string[], root: string, env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: root, ...env }, timeout: 200_000 });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const tool = (name: string) => join(HERE, name);
const stages = (root: string, track: Track = 'c', extra: string[] = []) => node([tool('build-stages.mjs'), track, ...extra], root);
const bosses = (root: string, track: Track) => node([tool('build-bosses.mjs'), track], root);
const publish = (root: string, pub: string, track: Track) => node([join(REPO, 'scripts', 'publish-content.mjs'), track], root, { INKLING_PUBLIC_ROOT: pub });
const edit = (root: string, track: Track, file: string, fn: (t: string) => string) => {
  const p = join(root, track, file);
  writeFileSync(p, fn(readFileSync(p, 'utf8')));
};
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const S2 = 'src/stage2/tally.mjs';

describe('build-stages on c', () => {
  it('builds a Stage 2 repo: the repo builds and runs, every check runs on the wasm engine, repo.json carries build', () => {
    const root = sandbox('c');
    const r = stages(root);
    expect(r.out).toMatch(/4 questions verified, 0 problem\(s\)/);
    expect(r.status).toBe(0);
    const repo = json(join(root, 'c', 'repos', 'c-s2-tally', 'repo.json'));
    expect(repo).toMatchObject({ id: 'c-s2-tally', language: 'c', build: { entries: ['main.c', 'tally.c'], std: 'c17' }, symbols: [] });
    const pack = json(join(root, 'c', 'pack.json'));
    expect(pack.repoIds).toEqual(['c-s2-tally']);
    expect(pack.briefings['c-s2-tally'].files.map((f: any) => f.path)).toEqual(['main.c', 'tally.c', 'tally.h']);
    const q = pack.questions.filter((x: any) => x.stage === 2);
    expect(q.map((x: any) => x.type)).toEqual(['click_line', 'click_function', 'mcq', 'ordered_trace']);
    expect(q.every((x: any) => !('verify' in x))).toBe(true);
    const md = readFileSync(join(root, 'c', 'VERIFICATION.stages.md'), 'utf8');
    expect(md).toMatch(/wasm32-wasip1/);
    expect(md).toMatch(/builds with main\.c tally\.c/);
  }, T);

  it('--dry-run writes nothing', () => {
    const root = sandbox('c');
    const before = readFileSync(join(root, 'c', 'pack.json'), 'utf8');
    expect(stages(root, 'c', ['--dry-run']).status).toBe(0);
    expect(readFileSync(join(root, 'c', 'pack.json'), 'utf8')).toBe(before);
    expect(existsSync(join(root, 'c', 'repos', 'c-s2-tally', 'repo.json'))).toBe(false);
  }, T);

  it('rejects: a fix check the original already passes, a bad build entry, a briefing that misses a header, a broken original', () => {
    let root = sandbox('c');
    edit(root, 'c', S2, (t) => t.replace("'1'),\n      },\n    },\n    {\n      key: 'q2'", "'0'),\n      },\n    },\n    {\n      key: 'q2'"));
    let r = stages(root, 'c', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/c-s2-tally-q1: original repo: the original code already passes the check/);

    root = sandbox('c');
    edit(root, 'c', S2, (t) => t.replace("entries: ['main.c', 'tally.c']", "entries: ['main.c', 'gone.c']"));
    r = stages(root, 'c', ['--dry-run']);
    expect(r.out).toMatch(/build\.entries: gone\.c is not in the repo/);

    root = sandbox('c');
    edit(root, 'c', S2, (t) => t.replace("      { path: 'tally.h', role: 'The Tally type and its function declarations.' },\n", ''));
    r = stages(root, 'c', ['--dry-run']);
    expect(r.out).toMatch(/briefing\.files misses tally\.h/);

    root = sandbox('c');
    writeFileSync(join(root, 'c', 'repos', 'c-s2-tally', 'files', 'tally.c'), '#include "tally.h"\nint tally_total(const Tally *t) { return undeclared; }\n');
    r = stages(root, 'c', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/does not build and run with build\.entries.*undeclared/s);
  }, T);

  it('a trace whose probes print the wrong order fails', () => {
    const root = sandbox('c');
    edit(root, 'c', S2, (t) => t.replace("{ file: 'tally.c', name: 'tally_add' }, { file: 'tally.c', name: 'tally_total' }", "{ file: 'tally.c', name: 'tally_total' }, { file: 'tally.c', name: 'tally_add' }"));
    const r = stages(root, 'c', ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/steps differ from the run: main > tally_init > tally_add > tally_total/);
  }, T);
});

describe('build-bosses and publish on c', () => {
  it('builds three bosses (before/after on the engine, licence, build with defines) and publishes them with stage 1 keys, build and symbols', () => {
    const root = sandbox('c');
    // Stage 1 (fills the predict key), a step that reads input, Stage 2, bosses.
    edit(root, 'c', 'src/steps/basics.mjs', (t) =>
      t.replace(/text: 'printf formats values into text\. This prints `42`\.',\n\s+code: '[^\n]*',/, `text: 'scanf reads a number from the input box.',\n      code: '#include <stdio.h>\\nint main(void) {\\n  int n = 0;\\n  scanf("%d", &n);\\n  printf("%d\\\\n", n);\\n  return 0;\\n}\\n',\n      verify: { stdin: '7\\n', output: '7' },`),
    );
    expect(node([tool('build-stage1.mjs'), 'c'], root).status).toBe(0);
    expect(stages(root).status).toBe(0);
    writeBossFixtures(root, 'c');
    const b = bosses(root, 'c');
    expect(b.out).toMatch(/built 3 bosses across 3 repos/);
    const log = readFileSync(join(root, 'c', 'bosses', 'c-boss-mini-a-01', 'verification', 'log.txt'), 'utf8');
    expect(log).toMatch(/--- before \(exit 0, 0 warning\(s\)\) ---\nverbose\nsum=7/);
    expect(log).toMatch(/--- after .*\nverbose\nsum=12/);
    expect(json(join(root, 'c', 'repos', 'c-boss-mini-a', 'repo.json'))).toMatchObject({
      build: { entries: ['driver.c', 'mini.c'], std: 'c17', defines: ['MINI_VERBOSE=1'] },
      license: { spdx: 'MIT', file: 'LICENSE.txt' },
      origin: { url: 'https://github.com/example/mini' },
    });

    const pub = mkdtempSync(join(tmpdir(), 'inkling-pub-'));
    dirs.push(pub);
    const p = publish(root, pub, 'c');
    expect(p.status, p.out).toBe(0);
    const pack = validatePack(json(join(pub, 'content', 'c', 'pack.json')));
    const predict = pack.questions.find((q) => q.type === 'predict_output')!;
    expect(predict.answerKey).toBeNull();
    expect(predict.expectedOutput).toBe('2 10\n');
    const lesson = pack.lessons[0];
    expect(lesson.steps?.find((s) => s.kind === 'explain')).toMatchObject({ stdin: '7\n' });
    // The on-disk staging pack is not changed by publishing.
    expect(json(join(root, 'c', 'pack.json')).questions.find((q: any) => q.type === 'predict_output').expectedOutput).toBeUndefined();
    expect(pack.repoIds.sort()).toEqual(['c-boss-mini-a', 'c-boss-mini-b', 'c-boss-mini-c', 'c-s2-tally']);
    const tally = validateRepo(json(join(pub, 'content', 'c', 'repos', 'c-s2-tally.json')), 'c-s2-tally');
    expect(tally.build).toEqual({ entries: ['main.c', 'tally.c'], std: 'c17' });
    const names = tally.symbolIndex.files['tally.c'].symbols.map((s) => `${s.kind}:${s.name}`);
    expect(names).toEqual(expect.arrayContaining(['function:tally_total', 'function:tally_add']));
    expect(tally.symbolIndex.files['main.c'].imports.map((i) => i.resolvedFile)).toContain('tally.h');
    const boss = validateRepo(json(join(pub, 'content', 'c', 'repos', 'c-boss-mini-a.json')), 'c-boss-mini-a');
    expect(boss.build?.defines).toEqual(['MINI_VERBOSE=1']);
    expect('license' in boss).toBe(false); // licence metadata stays in content/, the bundle is what the app loads
  }, T);

  it('rejects a boss whose driver does not show the bug, wrong before text, a missing licence file, a missing boss.json', () => {
    const attempt = (change: (issue: any, boss: any) => void, mutate?: (root: string) => void) => {
      const root = sandbox('c');
      writeBossFixtures(root, 'c', change);
      mutate?.(root);
      return bosses(root, 'c');
    };
    let r = attempt((_i: any, boss: any) => { boss.after.stdout = boss.before.stdout; });
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/after: output .*sum=7.* ≠ .*sum=7|the driver prints the same before and after|after: output/);
    r = attempt((_i: any, boss: any) => { boss.before.stdout = 'verbose\nsum=8\n'; });
    expect(r.out).toMatch(/before: output .*sum=7.* ≠ .*sum=8/);
    r = attempt((_i: any, boss: any) => { boss.license.file = 'COPYING'; });
    expect(r.out).toMatch(/licence file COPYING is not in the snapshot/);
    r = attempt(() => {}, (root) => rmSync(join(root, 'c', 'bosses', 'c-boss-mini-b-01', 'boss.json')));
    expect(r.out).toMatch(/missing bosses\/c-boss-mini-b-01\/boss\.json/);
    r = attempt((_i: any, boss: any) => { boss.build.entries = ['driver.c']; });
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/before: does not compile:.*undefined symbol|before: .*mini_run/s);
  }, T);

  it('a boss whose reference diff changes nothing observable is rejected', () => {
    const root = sandbox('c');
    writeBossFixtures(root, 'c', (_i: any, boss: any) => { boss.build.entries = ['driver.c', 'mini.c']; });
    // The driver ignores the library: the sum is not printed, so before and after are equal.
    const p = join(root, 'c', 'repos', 'c-boss-mini-a', 'files', 'driver.c');
    writeFileSync(p, readFileSync(p, 'utf8').replace('mini_run(v, 4)', '0'));
    const cfg = join(root, 'c', 'bosses', 'c-boss-mini-a-01', 'boss.json');
    writeFileSync(cfg, JSON.stringify({ ...json(cfg), before: { stdout: 'verbose\nsum=0\n' }, after: { stdout: 'verbose\nsum=0\n' } }));
    const r = bosses(root, 'c');
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/prints the same before and after the fix/);
  }, T);

  it('publish fails on a predict question without a filled key, and on a repo without build', () => {
    const root = sandbox('c');
    expect(node([tool('build-stage1.mjs'), 'c'], root).status).toBe(0);
    rmSync(join(root, 'c', 'src', 'keys.json'));
    const pub = mkdtempSync(join(tmpdir(), 'inkling-pub-'));
    dirs.push(pub);
    let r = publish(root, pub, 'c');
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/c-s1-fx-basics-a: predict_output without a filled key/);
    expect(existsSync(join(pub, 'content', 'c', 'pack.json'))).toBe(false);

    const root2 = sandbox('c');
    expect(stages(root2).status).toBe(0);
    const rj = join(root2, 'c', 'repos', 'c-s2-tally', 'repo.json');
    const repo = json(rj);
    delete repo.build;
    writeFileSync(rj, JSON.stringify(repo));
    r = publish(root2, pub, 'c');
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/c-s2-tally: repo\.json has no build/);
  }, T);
});

describe('build-bosses and publish on cpp', () => {
  it('builds three C++ bosses (c++20, defines) and publishes them', () => {
    const root = sandbox('cpp');
    writeBossFixtures(root, 'cpp');
    const b = bosses(root, 'cpp');
    expect(b.out).toMatch(/built 3 bosses across 3 repos/);
    expect(b.status).toBe(0);
    const pub = mkdtempSync(join(tmpdir(), 'inkling-pub-'));
    dirs.push(pub);
    const p = publish(root, pub, 'cpp');
    expect(p.status, p.out).toBe(0);
    const pack = validatePack(json(join(pub, 'content', 'cpp', 'pack.json')));
    expect(pack.issues).toHaveLength(3);
    const repo = validateRepo(json(join(pub, 'content', 'cpp', 'repos', 'cpp-boss-mini-a.json')), 'cpp-boss-mini-a');
    expect(repo.build).toEqual({ entries: ['driver.cpp', 'mini.cpp'], std: 'c++20', defines: ['MINI_VERBOSE=1'] });
    const sum = repo.symbolIndex.files['mini.cpp'].symbols.find((s) => s.name === 'sum');
    expect(sum).toMatchObject({ kind: 'method', parent: 'Mini' });
  }, T);
});

describe('unchanged tracks', () => {
  it('js, svelte and sql still take their usage line unchanged, and c/cpp are accepted by every script', () => {
    for (const script of ['build-stages.mjs', 'build-bosses.mjs']) {
      const r = spawnSync(process.execPath, [tool(script), 'nope'], { encoding: 'utf8' });
      expect(r.status).toBe(2);
      expect(r.stderr).toMatch(/js\|svelte\|sql\|c\|cpp/);
    }
  });
});
