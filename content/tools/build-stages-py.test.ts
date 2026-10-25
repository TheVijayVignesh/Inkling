// build-stages.mjs, build-bosses.mjs and scripts/publish-content.mjs on the py track, against fixtures in content/tools/fixtures
// (never content/py): a Stage 2 repo, three tiny bosses, the full publish with the app's own validators, and the failures each step
// must catch.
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

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), 'inkling-stages-py-'));
  dirs.push(root);
  cpSync(join(HERE, 'fixtures', 'py-root', 'py'), join(root, 'py'), { recursive: true });
  return root;
}
function node(args: string[], root: string, env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: root, ...env }, timeout: 200_000 });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const tool = (name: string) => join(HERE, name);
const stages = (root: string, extra: string[] = []) => node([tool('build-stages.mjs'), 'py', ...extra], root);
const bosses = (root: string) => node([tool('build-bosses.mjs'), 'py'], root);
const publish = (root: string, pub: string) => node([join(REPO, 'scripts', 'publish-content.mjs'), 'py'], root, { INKLING_PUBLIC_ROOT: pub });
const edit = (root: string, file: string, fn: (t: string) => string) => {
  const p = join(root, 'py', file);
  const before = readFileSync(p, 'utf8');
  const after = fn(before);
  if (after === before) throw new Error(`edit of ${file} changed nothing`);
  writeFileSync(p, after);
};
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const S2 = 'src/stage2/tally.mjs';
const TALLY = 'repos/py-s2-tally/files/tally.py';

describe('build-stages on py', () => {
  it('builds a Stage 2 repo: the repo runs, every check runs on Pyodide, repo.json carries run and the index comes from the Python indexer', () => {
    const root = sandbox();
    const r = stages(root);
    expect(r.out).toMatch(/2 questions verified, 0 problem\(s\)/);
    expect(r.status).toBe(0);
    const repo = json(join(root, 'py', 'repos', 'py-s2-tally', 'repo.json'));
    expect(repo).toMatchObject({ id: 'py-s2-tally', language: 'py', run: { entry: 'main.py' }, symbols: [] });
    expect('build' in repo).toBe(false);
    const pack = json(join(root, 'py', 'pack.json'));
    expect(pack.repoIds).toEqual(['py-s2-tally']);
    expect(pack.briefings['py-s2-tally'].files.map((f: any) => f.path)).toEqual(['main.py', 'tally.py']);
    const q = pack.questions.filter((x: any) => x.stage === 2);
    expect(q.map((x: any) => x.type)).toEqual(['click_line', 'ordered_trace']);
    expect(q.every((x: any) => !('verify' in x))).toBe(true);
    const md = readFileSync(join(root, 'py', 'VERIFICATION.stages.md'), 'utf8');
    expect(md).toMatch(/pyodide@314\.0\.7/);
    expect(md).toMatch(/runs main\.py to exit 0/);
  }, T);

  it('--dry-run writes nothing', () => {
    const root = sandbox();
    const before = readFileSync(join(root, 'py', 'pack.json'), 'utf8');
    expect(stages(root, ['--dry-run']).status).toBe(0);
    expect(readFileSync(join(root, 'py', 'pack.json'), 'utf8')).toBe(before);
    expect(existsSync(join(root, 'py', 'repos', 'py-s2-tally', 'repo.json'))).toBe(false);
  }, T);

  it('rejects: a fix check the original already passes, a bad run entry, a briefing that misses a file, a broken or noisy original, a bad run block', () => {
    let root = sandbox();
    edit(root, S2, (t) => t.replace("print(t.total())\\n', '1')", "print(t.total())\\n', '0')"));
    let r = stages(root, ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/py-s2-tally-q1: original repo: the original code already passes the check/);

    root = sandbox();
    edit(root, S2, (t) => t.replace("run: { entry: 'main.py' }", "run: { entry: 'gone.py' }"));
    r = stages(root, ['--dry-run']);
    expect(r.out).toMatch(/run\.entry: gone\.py is not in the repo/);

    root = sandbox();
    edit(root, S2, (t) => t.replace("run: { entry: 'main.py' }", "run: { entry: 'README.md' }"));
    expect(stages(root, ['--dry-run']).out).toMatch(/run\.entry: README\.md is not a \.py file/);

    root = sandbox();
    edit(root, S2, (t) => t.replace("run: { entry: 'main.py' }", "run: { entry: 'main.py', std: 'c17' }"));
    expect(stages(root, ['--dry-run']).out).toMatch(/run\.std: unknown field/);

    root = sandbox();
    edit(root, S2, (t) => t.replace("      { path: 'tally.py', role: 'The Tally class: add, total and largest.' },\n", ''));
    expect(stages(root, ['--dry-run']).out).toMatch(/briefing\.files misses tally\.py/);

    root = sandbox();
    writeFileSync(join(root, 'py', TALLY), 'class Tally:\n    def total(self):\n        return undeclared\n');
    r = stages(root, ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/the repo does not run with run\.entry: uncaught (ImportError|NameError|AttributeError|TypeError)/s);

    root = sandbox();
    edit(root, TALLY, (t) => t.replace('BUCKETS = 3\n', 'BUCKETS = 3\nimport warnings\nwarnings.warn("noisy")\n'));
    r = stages(root, ['--dry-run']);
    expect(r.out).toMatch(/the repo does not run with run\.entry: writes to stderr: .*UserWarning/s);
  }, T);

  it('a locate prompt that names the answer is rejected', () => {
    const root = sandbox();
    edit(root, S2, (t) => t.replace('never show up in the printed sum', 'never show up in the total'));
    expect(stages(root, ['--dry-run']).out).toMatch(/locate prompt names the answer total/);
  }, T);

  it('a trace whose probes print the wrong order fails; the steps name a method the index knows', () => {
    const root = sandbox();
    edit(root, S2, (t) => t.replace("{ file: 'tally.py', name: 'add' }, { file: 'tally.py', name: 'total' }", "{ file: 'tally.py', name: 'total' }, { file: 'tally.py', name: 'add' }"));
    const r = stages(root, ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/steps differ from the run: main > __init__ > add > total/);
    const root2 = sandbox();
    edit(root2, S2, (t) => t.replace("name: 'total' }] },", "name: 'nothing' }] },"));
    expect(stages(root2, ['--dry-run']).out).toMatch(/trace step tally\.py:nothing not an indexed symbol/);
  }, T);

  it('a probe anchor that is not found exactly once is reported', () => {
    const root = sandbox();
    edit(root, S2, (t) => t.replace("from: 'def main():\\n'", "from: 'def nowhere():\\n'"));
    expect(stages(root, ['--dry-run']).out).toMatch(/probe anchor not found once in main\.py/);
  }, T);
});

describe('build-bosses and publish on py', () => {
  it('builds three bosses (before/after on Pyodide, licence, run entry) and publishes them with stage 1 keys, run and a Python symbol index', () => {
    const root = sandbox();
    expect(node([tool('build-stage1.mjs'), 'py'], root).status).toBe(0);
    expect(stages(root).status).toBe(0);
    writeBossFixtures(root, 'py');
    const b = bosses(root);
    expect(b.out).toMatch(/built 3 bosses across 3 repos/);
    expect(b.status).toBe(0);
    const log = readFileSync(join(root, 'py', 'bosses', 'py-boss-mini-a-01', 'verification', 'log.txt'), 'utf8');
    expect(log).toMatch(/engine: pyodide@314\.0\.7/);
    expect(log).toMatch(/--- before \(exit 0, no uncaught exception\) ---\nsum=7/);
    expect(log).toMatch(/--- after .*\nsum=12/);
    expect(json(join(root, 'py', 'repos', 'py-boss-mini-a', 'repo.json'))).toMatchObject({
      run: { entry: 'driver.py' },
      license: { spdx: 'MIT', file: 'LICENSE.txt' },
      origin: { url: 'https://github.com/example/mini' },
    });

    const pub = mkdtempSync(join(tmpdir(), 'inkling-pub-'));
    dirs.push(pub);
    const p = publish(root, pub);
    expect(p.status, p.out).toBe(0);
    const pack = validatePack(json(join(pub, 'content', 'py', 'pack.json')));
    const predict = pack.questions.find((q) => q.type === 'predict_output')!;
    expect(predict.answerKey).toBeNull();
    expect(predict.expectedOutput).toBe('2 10\n');
    // The on-disk staging pack is not changed by publishing.
    expect(json(join(root, 'py', 'pack.json')).questions.find((q: any) => q.type === 'predict_output').expectedOutput).toBeUndefined();
    expect(pack.repoIds.sort()).toEqual(['py-boss-mini-a', 'py-boss-mini-b', 'py-boss-mini-c', 'py-s2-tally']);
    const tally = validateRepo(json(join(pub, 'content', 'py', 'repos', 'py-s2-tally.json')), 'py-s2-tally');
    expect(tally.run).toEqual({ entry: 'main.py' });
    expect(tally.build).toBeUndefined();
    const names = tally.symbolIndex.files['tally.py'].symbols.map((s) => `${s.kind}:${s.parent ?? ''}.${s.name}`);
    expect(names).toEqual(expect.arrayContaining(['class:.Tally', 'method:Tally.total', 'method:Tally.add', 'variable:.BUCKETS']));
    expect(tally.symbolIndex.files['main.py'].imports).toEqual([{ source: 'tally', names: ['Tally'], resolvedFile: 'tally.py' }]);
    const boss = validateRepo(json(join(pub, 'content', 'py', 'repos', 'py-boss-mini-a.json')), 'py-boss-mini-a');
    expect(boss.run).toEqual({ entry: 'driver.py' });
    expect('license' in boss).toBe(false); // licence metadata stays in content/, the bundle is what the app loads
    expect(boss.symbolIndex.files['mini.py'].symbols.map((s) => s.name)).toEqual(['load', 'add_up', 'run']);
  }, T);

  it('rejects a boss whose driver does not show the bug, wrong before text, a missing licence file, a missing boss.json, C fields', () => {
    const attempt = (change: (issue: any, boss: any) => void, mutate?: (root: string) => void) => {
      const root = sandbox();
      writeBossFixtures(root, 'py', change);
      mutate?.(root);
      return bosses(root);
    };
    let r = attempt((_i: any, boss: any) => { boss.after.stdout = boss.before.stdout; });
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/after: output .*sum=7.* ≠ .*sum=7|the driver prints the same before and after the fix|after: output/);
    r = attempt((_i: any, boss: any) => { boss.before.stdout = 'sum=8\n'; });
    expect(r.out).toMatch(/before: output .*sum=7.* ≠ .*sum=8/);
    r = attempt((_i: any, boss: any) => { boss.license.file = 'COPYING'; });
    expect(r.out).toMatch(/licence file COPYING is not in the snapshot/);
    r = attempt(() => {}, (root) => rmSync(join(root, 'py', 'bosses', 'py-boss-mini-b-01', 'boss.json')));
    expect(r.out).toMatch(/missing bosses\/py-boss-mini-b-01\/boss\.json/);
    r = attempt((_i: any, boss: any) => { boss.run.entry = 'driver.c'; });
    expect(r.out).toMatch(/run\.entry: driver\.c is not in the repo/);
    r = attempt((_i: any, boss: any) => { boss.build = { entries: ['driver.py'] }; boss.std = 'c17'; });
    expect(r.out).toMatch(/boss\.json: build is for C and C\+\+/);
    expect(r.out).toMatch(/boss\.json: std is for C and C\+\+/);
  }, T);

  it('a crashing before-driver is allowed only when boss.json says which exception', () => {
    const crash = (issue: any, boss: any) => { boss.before = { stdout: '', exit: 1 }; void issue; };
    const root = sandbox();
    writeBossFixtures(root, 'py', crash);
    // make the first driver raise before printing
    writeFileSync(join(root, 'py', 'repos', 'py-boss-mini-a', 'files', 'driver.py'), 'from mini import run\n\nprint("sum=%d" % run([3, -1, 4, 5]))\nraise ValueError("boom")\n');
    const cfg = join(root, 'py', 'bosses', 'py-boss-mini-a-01', 'boss.json');
    writeFileSync(cfg, JSON.stringify({ ...json(cfg), before: { stdout: 'sum=7\n', exit: 1 }, after: { stdout: 'sum=12\n', exit: 1 } }));
    expect(bosses(root).out).toMatch(/uncaught ValueError: "boom" \(say error: \{ type: 'ValueError' \}/);
    writeFileSync(cfg, JSON.stringify({ ...json(cfg), before: { stdout: 'sum=7\n', error: { type: 'ValueError' } }, after: { stdout: 'sum=12\n', error: { type: 'ValueError' } } }));
    const r = bosses(root);
    expect(r.out).toMatch(/built 3 bosses/);
    expect(readFileSync(join(root, 'py', 'bosses', 'py-boss-mini-a-01', 'verification', 'log.txt'), 'utf8')).toMatch(/--- before \(exit 1, ValueError\) ---/);
  }, T);

  it('a boss whose reference diff changes nothing observable is rejected', () => {
    const root = sandbox();
    writeBossFixtures(root, 'py');
    const p = join(root, 'py', 'repos', 'py-boss-mini-a', 'files', 'driver.py');
    writeFileSync(p, readFileSync(p, 'utf8').replace('run([3, -1, 4, 5])', '0'));
    const cfg = join(root, 'py', 'bosses', 'py-boss-mini-a-01', 'boss.json');
    writeFileSync(cfg, JSON.stringify({ ...json(cfg), before: { stdout: 'sum=0\n' }, after: { stdout: 'sum=0\n' } }));
    const r = bosses(root);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/prints the same before and after the fix/);
  }, T);

  it('publish fails on a predict question without a filled key, and on a repo without run; an unbuilt scaffold publishes nothing', () => {
    const root = sandbox();
    expect(node([tool('build-stage1.mjs'), 'py'], root).status).toBe(0);
    rmSync(join(root, 'py', 'src', 'keys.json'));
    const pub = mkdtempSync(join(tmpdir(), 'inkling-pub-'));
    dirs.push(pub);
    let r = publish(root, pub);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/py-s1-fx-values-a: predict_output without a filled key/);
    expect(existsSync(join(pub, 'content', 'py', 'pack.json'))).toBe(false);

    const root2 = sandbox();
    expect(stages(root2).status).toBe(0);
    const rj = join(root2, 'py', 'repos', 'py-s2-tally', 'repo.json');
    const repo = json(rj);
    delete repo.run;
    writeFileSync(rj, JSON.stringify(repo));
    r = publish(root2, pub);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/py-s2-tally: repo\.json has no run/);

    const empty = mkdtempSync(join(tmpdir(), 'inkling-empty-'));
    dirs.push(empty);
    expect(node([tool('new-track.mjs'), 'py'], empty).status).toBe(0);
    r = publish(empty, pub);
    expect(r.status).toBe(0);
    expect(r.out).toMatch(/nothing published/);
    expect(existsSync(join(pub, 'content', 'py', 'pack.json'))).toBe(false);
  }, T);
});

describe('usage lines', () => {
  it('every script lists py', () => {
    for (const script of ['build-stages.mjs', 'build-bosses.mjs', 'build-stage1.mjs']) {
      const r = spawnSync(process.execPath, [tool(script), 'nope'], { encoding: 'utf8' });
      expect(r.status).toBe(2);
      expect(r.stderr).toMatch(/js\|svelte\|sql\|c\|cpp\|py/);
    }
  });
});
