// The content pipeline on the rust track, against the fixtures in content/tools/fixtures/rust-root (never content/rust):
// build-stage1 (keys filled from real runs, compile-error steps recorded with rustc's text, the checks a writer must not get past),
// build-stages (a Cargo repo, its runs recorded for the console), build-bosses (three tiny bosses, before/after on cargo), the
// publish with the app's own validators, and new-track.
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
const T = 300_000;
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

function sandbox(edits: Record<string, (t: string) => string> = {}) {
  const root = mkdtempSync(join(tmpdir(), 'inkling-build-rust-'));
  dirs.push(root);
  cpSync(join(HERE, 'fixtures', 'rust-root', 'rust'), join(root, 'rust'), { recursive: true });
  for (const [file, fn] of Object.entries(edits)) {
    const p = join(root, 'rust', file);
    const before = readFileSync(p, 'utf8');
    const after = fn(before);
    if (after === before) throw new Error(`edit of ${file} changed nothing`);
    writeFileSync(p, after);
  }
  return root;
}
function node(args: string[], root: string, env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: root, ...env }, timeout: 280_000 });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const stage1 = (root: string, extra: string[] = []) => node([join(HERE, 'build-stage1.mjs'), 'rust', ...extra], root);
const stages = (root: string) => node([join(HERE, 'build-stages.mjs'), 'rust'], root);
const bosses = (root: string) => node([join(HERE, 'build-bosses.mjs'), 'rust'], root);
const publish = (root: string, pub: string) => node([join(REPO, 'scripts', 'publish-content.mjs'), 'rust'], root, { INKLING_PUBLIC_ROOT: pub });
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const S1 = 'src/stage1/basics.mjs';
const S2 = 'src/stage2/tally.mjs';

describe('build-stage1 on rust', () => {
  it('verifies every key by compiling and running, fills the predict key, records runs and compile errors on the steps', () => {
    const root = sandbox();
    const r = stage1(root);
    expect(r.out).toMatch(/rust: 2 concepts, 8 questions, 8 verified, 1 lessons with steps, 0 problem\(s\), 0 warning\(s\)/);
    expect(r.status).toBe(0);
    const keys = json(join(root, 'rust', 'src', 'keys.json'));
    expect(keys.toolchain).toBe('rustc 1.97.1 (edition 2024)');
    expect(keys.keys['rust-s1-fx-values-a'].output).toBe('2 10\n');
    const pack = json(join(root, 'rust', 'pack.json'));
    const lesson = pack.lessons.find((l: any) => l.conceptId === 'rust-fx-values');
    expect(lesson.run).toEqual({ std: 'rustc 1.97.1 (edition 2024)', exit: 0, stdout: '7\n' });
    const gotcha = lesson.steps.find((s: any) => s.kind === 'gotcha');
    expect(gotcha.run.exit).toBeNull();
    expect(gotcha.run.diagnostics[0]).toMatchObject({ line: 3, severity: 'error', code: 'E0384' });
    expect(gotcha.run.compiler).toMatch(/^error\[E0384\]: cannot assign twice to immutable variable `x`\n --> main\.rs:3:5/);
    expect(lesson.steps.find((s: any) => s.title === 'stdin')).toMatchObject({ stdin: '21\n', run: { stdout: '42\n' } });
    expect(pack.questions.find((q: any) => q.id === 'rust-s1-fx-values-a').answerKey).toBeNull();
    expect(() => validatePack(pack)).not.toThrow();
    expect(readFileSync(join(root, 'rust', 'VERIFICATION.stage1.md'), 'utf8')).toMatch(/Execution engine: rustc 1\.97\.1 \(edition 2024\), native/);
  }, T);

  it('fails a wrong error code, a stated output that differs, compiler text as an accepted answer, and a nondeterministic predict', () => {
    const wrongCode = stage1(sandbox({ [S1]: (t) => t.replace("error: { code: 'E0384', line: 3 } }] },", "error: { code: 'E0382', line: 3 } }] },") }), ['--dry-run']);
    expect(wrongCode.status).toBe(1);
    expect(wrongCode.out).toMatch(/rust-s1-fx-values-c .*no compile error matches \{"code":"E0382","line":3\}; rustc said: main\.rs:3:5: error\[E0384\]/);
    const wrongText = stage1(sandbox({ [S1]: (t) => t.replace("This lesson adds two names and prints `7`.", "This lesson adds two names and prints `8`.") }), ['--dry-run']);
    expect(wrongText.out).toMatch(/the text says it prints `8`, but the code prints "7\\n"/);
    const wording = stage1(sandbox({ [S1]: (t) => t.replace("accept: ['E0384']", "accept: ['E0384', 'cannot assign twice to immutable variable']") }), ['--dry-run']);
    expect(wording.out).toMatch(/accepted answers must not be compiler or panic message text/);
    const hash = stage1(
      sandbox({ [S1]: (t) => t.replace('let n = 2;\\n    println!("{} {}", n, n * 5);', 'let m: std::collections::HashMap<i32, i32> = (0..8).map(|i| (i, i)).collect();\\n    let k: Vec<_> = m.keys().collect();\\n    println!("{k:?}");') }),
      ['--dry-run'],
    );
    expect(hash.status).toBe(1);
    expect(hash.out).toMatch(/not stable between two runs .*HashMap\/HashSet order/);
  }, T);

  it('new-track scaffolds rust with an empty keys file labelled with the toolchain', () => {
    const root = mkdtempSync(join(tmpdir(), 'inkling-newtrack-rust-'));
    dirs.push(root);
    const r = node([join(HERE, 'new-track.mjs'), 'rust'], root);
    expect(r.status).toBe(0);
    expect(json(join(root, 'rust', 'src', 'keys.json'))).toEqual({ toolchain: 'rustc 1.97.1 (edition 2024)', keys: {} });
    expect(readFileSync(join(root, 'rust', 'src', 'chapters.mjs'), 'utf8')).toMatch(/```rust; code <= 18 lines/);
  });
});

describe('build-stages, build-bosses and publish on rust', () => {
  it('builds a Cargo repo: its runs are recorded for the console, checks run against it, the index comes from rs-index', () => {
    const root = sandbox();
    expect(stage1(root).status).toBe(0);
    const r = stages(root);
    expect(r.out).toMatch(/rust: 1 repos, 2 questions verified, 0 problem\(s\)/);
    const repo = json(join(root, 'rust', 'repos', 'rust-s2-tally', 'repo.json'));
    expect(repo.runs).toEqual([{ mode: 'run', output: 'total 3' }, { mode: 'test' }]);
    expect(repo.recorded[0]).toEqual({ command: 'cargo run', toolchain: 'rustc 1.97.1 (edition 2024)', exit: 0, stdout: 'total 3\n' });
    expect(repo.recorded[1]).toMatchObject({ command: 'cargo test', exit: 0 });
    expect(repo.recorded[1].stdout).toMatch(/Running tests\/total\.rs \(target\/debug\/deps\/total\)\n\nrunning 1 test\ntest counts_first_bucket \.\.\. ok/);
    const pub = join(root, 'pub');
    const p = publish(root, pub);
    expect(p.out).toMatch(/published rust: 2 concepts, 2 lessons, questions S1 8 \/ S2 2 \/ S3 0, 0 bosses, 1 repos/);
    const bundle = json(join(pub, 'content', 'rust', 'repos', 'rust-s2-tally.json'));
    expect(() => validateRepo(bundle, 'rust-s2-tally')).not.toThrow();
    expect(bundle.recorded).toEqual(repo.recorded);
    expect(bundle.symbolIndex.files['src/lib.rs'].symbols.map((s: any) => `${s.kind} ${s.name}`)).toEqual(['struct Tally', 'variable counts', 'method new', 'method add', 'method total']);
    const pack = json(join(pub, 'content', 'rust', 'pack.json'));
    expect(() => validatePack(pack)).not.toThrow();
    expect(pack.questions.find((q: any) => q.id === 'rust-s1-fx-values-a').expectedOutput).toBe('2 10\n');
  }, T);

  it('fails a repo whose declared run is wrong, a registry dependency, and a locate check that does not depend on the fixed line', () => {
    const run = stages(sandbox({ [S2]: (t) => t.replace("output: 'total 3'", "output: 'total 4'") }));
    expect(run.status).toBe(1);
    expect(run.out).toMatch(/runs\[0\] \(cargo run\) does not give what it declares: output "total 3" ≠ "total 4"/);
    const reg = stages(sandbox({ 'repos/rust-s2-tally/files/Cargo.toml': (t) => t + 'serde = "1"\n' }));
    expect(reg.out).toMatch(/depends on the registry crate serde: builds are offline/);
    const locate = stages(sandbox({ [S2]: (t) => t.replace("text: '        self.counts.iter().sum()'", "text: '        self.counts[..2].iter().sum()'") }));
    expect(locate.out).toMatch(/rust-s2-tally-q1/);
    expect(locate.status).toBe(1);
  }, T);

  it('accepts planned concept ids only behind --planned-concepts, and appends a probe module to the patched file', () => {
    const planned = (t: string) => t.replaceAll('rust-fx-values', 'rust-planned-x');
    const root = sandbox({ [S2]: planned });
    expect(stage1(root).status).toBe(0);
    const strict = stages(root);
    expect(strict.status).toBe(1);
    expect(strict.out).toMatch(/concepts must be known concept ids/);
    writeFileSync(join(root, 'rust', 'src', 'planned-concepts.json'), JSON.stringify(['rust-planned-x']));
    const lax = node([join(HERE, 'build-stages.mjs'), 'rust', '--planned-concepts'], root);
    expect(lax.out).toMatch(/--planned-concepts: concept ids from planned-concepts.json are accepted/);
    expect(lax.out).toMatch(/rust: 1 repos, 2 questions verified, 0 problem\(s\)/);
    // `append` follows the patched file: the fix of q1 (line 16 of src/lib.rs) must be in the module the probe is appended to.
    const probe = "{ mode: 'test', args: ['--nocapture', '--exact', 'inkling_probe::probe'], append: { 'src/lib.rs': '#[cfg(test)]\\nmod inkling_probe {\\n    use super::*;\\n    #[test]\\n    fn probe() {\\n        let mut t = Tally::new();\\n        t.add(2);\\n        println!(\"probe {}\", t.total());\\n    }\\n}\\n' }, contains: 'probe 1' }";
    const appended = stages(sandbox({ [S2]: (t) => t.replace(/check: probe\([^\n]*\),\n/, `check: ${probe},\n`) }));
    expect(appended.out).toMatch(/rust: 1 repos, 2 questions verified, 0 problem\(s\)/);
    expect(appended.status).toBe(0);
  }, T);

  it('builds three bosses: before and after on cargo (an Inkling example driver), recorded runs for the console', () => {
    const root = sandbox();
    writeBossFixtures(root, 'rust');
    const r = bosses(root);
    expect(r.out).toMatch(/rust: built 3 bosses across 3 repos/);
    expect(r.status).toBe(0);
    const repo = json(join(root, 'rust', 'repos', 'rust-boss-mini-a', 'repo.json'));
    expect(repo.recorded.map((x: any) => x.command)).toEqual(['cargo run --example driver', 'cargo test']);
    expect(repo.recorded[0].stdout).toBe('sum=7\n');
    expect(readFileSync(join(root, 'rust', 'bosses', 'rust-boss-mini-a-01', 'verification', 'log.txt'), 'utf8')).toMatch(/--- before \(exit 0, 0 warning\(s\)\) ---\nsum=7\n\n--- after \(exit 0, 0 warning\(s\)\) ---\nsum=12/);
    const same = sandbox();
    writeBossFixtures(same, 'rust', (_issue: any, boss: any) => (boss.after = { stdout: 'sum=7\n' }));
    expect(bosses(same).out).toMatch(/after: output "sum=12" ≠ "sum=7"/);
    expect(existsSync(join(same, 'rust', 'repos', 'rust-boss-mini-a', 'repo.json'))).toBe(false);
  }, T);
});
