// content/tools/rustrun.mjs: the build-time Rust runner (native rustc / cargo, pinned, sandboxed). Every Rust key and recorded run
// comes from here, so these pin what a writer can rely on: diagnostics with codes and lines, panics, normalisation, stdin, profiles,
// test mode, cargo projects (offline), clippy, determinism checks, timeouts and the sandbox.
import { describe, expect, it } from 'vitest';
import { diagnosticOf, normalizeText, parsePanic, runRust, runStable, toolchain, PINNED } from './rustrun.mjs';
import { commandOf, registryDeps, runsProblems, specWithRuns } from './rustbuild.mjs';

const T = 120_000;
const fresh = { fresh: true };
const main = (...lines: string[]) => `fn main() {\n${lines.map((l) => `    ${l}`).join('\n')}\n}\n`;
const CARGO = '[package]\nname = "tally"\nversion = "0.1.0"\nedition = "2024"\n\n[dependencies]\n';

describe('rustrun', () => {
  it('runs on the pinned toolchain', () => {
    expect(toolchain.ok).toBe(true);
    expect(toolchain.version).toBe(PINNED);
    expect(toolchain.label).toBe(`rustc ${PINNED} (edition 2024)`);
  });

  it('compiles and runs a program: stdout, exit 0, no diagnostics', async () => {
    const r = await runRust({ code: main('let v: Vec<i32> = (1..=4).collect();', 'println!("{}", v.iter().sum::<i32>());') }, fresh);
    expect(r).toMatchObject({ stdout: '10\n', stderr: '', exitCode: 0, compileErrors: [], warnings: [], diagnosticsText: '' });
  }, T);

  it('reports a borrow-check error with its code, primary line and rustc text; nothing runs', async () => {
    const r = await runRust({ code: main('let s = String::from("hi");', 'let t = s;', 'println!("{s} {t}");') }, fresh);
    expect(r.exitCode).toBeNull();
    expect(r.compileErrors).toEqual([{ file: 'main.rs', line: 4, col: 16, severity: 'error', code: 'E0382', message: 'borrow of moved value: `s`' }]);
    expect(r.diagnosticsText).toMatch(/^error\[E0382\]: borrow of moved value: `s`\n --> main\.rs:4:16\n/);
    expect(r.diagnosticsText).toMatch(/For more information about this error, try `rustc --explain E0382`\./);
    expect(r.diagnosticsText).not.toMatch(/inkling-rust-|\/tmp\/|\/var\//);
  }, T);

  it('keeps warnings with their lint names', async () => {
    const r = await runRust({ code: main('let unused = 3;', 'println!("ok");') }, fresh);
    expect(r.exitCode).toBe(0);
    expect(r.warnings).toEqual([expect.objectContaining({ line: 2, severity: 'warning', lint: 'unused_variables' })]);
  }, T);

  it('parses a panic and removes the thread id; exit 101', async () => {
    const r = await runRust({ code: main('let v = vec![1];', 'println!("a");', 'let i = 3;', 'println!("{}", v[i]);') }, fresh);
    expect(r.exitCode).toBe(101);
    expect(r.stdout).toBe('a\n');
    expect(r.stderr).toMatch(/thread 'main' panicked at main\.rs:5:21:\nindex out of bounds/);
    expect(r.panic).toEqual({ thread: 'main', file: 'main.rs', line: 5, col: 21, message: 'index out of bounds: the len is 1 but the index is 3' });
  }, T);

  it('debug builds check overflow, release builds wrap', async () => {
    const code = main('let x: u8 = std::hint::black_box(255);', 'println!("{}", x + 1);');
    expect((await runRust({ code }, fresh)).panic?.message).toBe('attempt to add with overflow');
    expect(await runRust({ code, profile: 'release' }, fresh)).toMatchObject({ stdout: '0\n', exitCode: 0 });
  }, T);

  it('feeds stdin and arguments', async () => {
    const code = main('let mut s = String::new();', 'std::io::stdin().read_line(&mut s).unwrap();', 'let a: Vec<String> = std::env::args().skip(1).collect();', 'println!("{} {:?}", s.trim(), a);');
    expect((await runRust({ code, stdin: 'Ada\n', args: ['-v', 'x'] }, fresh)).stdout).toBe('Ada ["-v", "x"]\n');
  }, T);

  it('runs tests one thread at a time; a failing test is exit 101 with its report on stdout', async () => {
    const code = 'fn add(a: i32, b: i32) -> i32 { a + b }\n#[test]\nfn adds() { assert_eq!(add(2, 2), 4); }\n#[test]\nfn fails() { assert_eq!(add(2, 2), 5); }\n';
    const r = await runRust({ code, mode: 'test' }, fresh);
    expect(r.exitCode).toBe(101);
    expect(r.stdout).toMatch(/running 2 tests\ntest adds \.\.\. ok\ntest fails \.\.\. FAILED/);
    expect(r.stdout).toMatch(/test result: FAILED\. 1 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out\n/);
    expect(r.stdout).not.toMatch(/finished in/);
  }, T);

  it('compiles a single-file program with modules, and a cargo project offline (lib, bin, tests, doc-tests; path dependencies only)', async () => {
    expect((await runRust({ files: { 'main.rs': 'mod shapes;\nfn main() { println!("{}", shapes::area(2, 3)); }\n', 'shapes.rs': 'pub fn area(w: u32, h: u32) -> u32 { w * h }\n' } }, fresh)).stdout).toBe('6\n');
    const files = {
      'Cargo.toml': CARGO,
      'src/lib.rs': '/// ```\n/// assert_eq!(tally::count("a b"), 2);\n/// ```\npub fn count(s: &str) -> usize { s.split_whitespace().count() }\n',
      'src/main.rs': 'fn main() { println!("{}", tally::count("one two three")); }\n',
      'tests/it.rs': '#[test]\nfn empty() { assert_eq!(tally::count(""), 0); }\n',
    };
    expect(await runRust({ files }, fresh)).toMatchObject({ stdout: '3\n', exitCode: 0 });
    const t = await runRust({ files, mode: 'test' }, fresh);
    expect(t.exitCode).toBe(0);
    expect(t.stdout).toMatch(/Running tests\/it\.rs \(target\/debug\/deps\/it\)\n\nrunning 1 test\ntest empty \.\.\. ok/);
    expect(t.stdout).toMatch(/Doc-tests tally\n\nrunning 1 test\ntest src\/lib\.rs - count \(line 1\) \.\.\. ok/);
    const bad = await runRust({ files: { ...files, 'src/main.rs': 'fn main() { let x: i32 = "no"; }\n' } }, fresh);
    expect(bad.compileErrors[0]).toMatchObject({ file: 'src/main.rs', line: 1, code: 'E0308' });
    expect(bad.diagnosticsText).toMatch(/error: could not compile `tally` \(bin "tally"\) due to 1 previous error/);
    const reg = await runRust({ files: { ...files, 'Cargo.toml': CARGO + 'rand = "0.8"\n' } }, fresh);
    expect(reg.compileErrors[0].message).toMatch(/rand/);
  }, T);

  it('runs a crate example (a boss driver) and Clippy', async () => {
    const files = { 'Cargo.toml': CARGO, 'src/lib.rs': 'pub fn two() -> i32 { 2 }\n', 'examples/driver.rs': 'fn main() { println!("{}", tally::two()); }\n' };
    expect((await runRust({ files, example: 'driver' }, fresh)).stdout).toBe('2\n');
    const c = await runRust({ lints: 'clippy', code: main('let v = vec![1, 2, 3];', 'let mut n = 0;', 'for i in 0..v.len() {', '    n += v[i];', '}', 'println!("{n}");') }, fresh);
    expect(c.warnings.map((w) => w.lint)).toEqual(['clippy::needless_range_loop', 'clippy::useless_vec']);
  }, T);

  it('runStable runs three processes: HashMap order is seeded per process', async () => {
    const hm = await runStable({ code: main('let m: std::collections::HashMap<&str, i32> = [("a", 1), ("b", 2), ("c", 3), ("d", 4), ("e", 5), ("f", 6)].into();', 'let k: Vec<_> = m.keys().collect();', 'println!("{k:?}");') }, fresh);
    expect(hm.stable).toBe(false);
    const ok = await runStable({ code: main('println!("same");') }, fresh);
    expect(ok.stable).toBe(true);
  }, T);

  it('stops a program that runs too long; the sandbox has no network and no writes outside the job', async () => {
    const r = await runRust({ code: main('loop { std::hint::black_box(0); }'), timeoutMs: 1000 }, fresh);
    expect(r.timedOut).toBe(true);
    expect(r.exitCode).toBeNull();
    if (process.platform === 'darwin') {
      const s = await runRust({ code: main('println!("{}", std::net::TcpStream::connect("1.1.1.1:80").is_ok());', 'println!("{}", std::fs::write("/tmp/inkling-rustrun-escape", "x").is_ok());', 'println!("{}", std::fs::write("here.txt", "x").is_ok());') }, fresh);
      expect(s.stdout).toBe('false\nfalse\ntrue\n');
    }
  }, 2 * T);

  it('helpers: normalisation, panics, diagnostics, runs blocks', () => {
    expect(normalizeText("thread 'main' (1234) panicked at x\ntest result: ok. 1 passed; finished in 0.01s\ntarget/debug/deps/it-0123456789abcdef\nat /tmp/inkling-rust-x/src/a.rs and /tmp/inkling-rust-x", '/tmp/inkling-rust-x')).toBe("thread 'main' panicked at x\ntest result: ok. 1 passed\ntarget/debug/deps/it\nat src/a.rs and .");
    expect(normalizeText('--> /Users/x/.rustup/toolchains/stable-aarch64-apple-darwin/lib/rustlib/src/rust/library/core/src/ops/arith.rs:98:9')).toBe('--> /rustc/library/core/src/ops/arith.rs:98:9');
    expect(parsePanic('nothing')).toBeNull();
    expect(diagnosticOf({ message: 'aborting due to 1 previous error', level: 'error', spans: [] })).toBeNull();
    expect(registryDeps('[dependencies]\nserde = "1"\nlocal = { path = "x" }\n')).toEqual(['serde']);
    expect(runsProblems('rust', undefined, { 'src/main.rs': '' })).toEqual(['a Rust repo is a Cargo project: Cargo.toml at the root of files/']);
    expect(commandOf({ mode: 'test', args: ['parse'] })).toBe('cargo test -- parse');
    expect(specWithRuns({ mode: 'run', args: ['a'] }, { 'Cargo.toml': CARGO }, { files: { 'src/main.rs': 'x' }, output: '1' })).toEqual({ mode: 'run', args: ['a'], output: '1', files: { 'Cargo.toml': CARGO, 'src/main.rs': 'x' } });
  });
});
