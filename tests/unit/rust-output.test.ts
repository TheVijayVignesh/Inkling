// The Rust run view (src/lib/lesson/rustOutput.ts) and the predict-output dispatch for Rust: nothing runs in the browser, the
// recorded run of the exact code is what the learner sees and is graded against.
import { describe, expect, it } from 'vitest';
import { errorCodeUrl, panicOf, recordedRunView, rustLines, rustView } from '../../src/lib/lesson/rustOutput';
import { runForTrack } from '../../src/lib/runner/dispatch';
import { canRun, runnerFor } from '../../src/lib/runner/registry';

const STD = 'rustc 1.97.1 (edition 2024)';
const COMPILER = [
  'error[E0382]: use of moved value: `word`',
  ' --> main.rs:8:15',
  '  |',
  '7 |     print_len(word);',
  '  |               ---- value moved here',
  '',
  'error: aborting due to 1 previous error',
].join('\n');

describe('rustView', () => {
  it('a program rustc rejects: the first error, its code and line, the compiler text with clickable positions, no exit code', () => {
    const v = rustView({ std: STD, exit: null, compiler: COMPILER, diagnostics: [{ line: 8, col: 15, severity: 'error', message: 'use of moved value: `word`', code: 'E0382' }] });
    expect(v.state).toBe('compile-error');
    expect(v.headline).toBe('It does not compile: rustc reports 1 error (first: E0382) on line 8.');
    expect(v.exitText).toBeNull();
    expect(v.codes).toEqual(['E0382']);
    expect(v.compiler[1]).toEqual({ text: ' --> main.rs:8:15', file: 'main.rs', line: 8 });
    expect(v.compiler[0]).toEqual({ text: 'error[E0382]: use of moved value: `word`' });
    expect(v.notes[0]).toMatch(/rustc 1\.97\.1 .*does not run in your browser/);
  });

  it('a clean run, and one with warnings', () => {
    expect(rustView({ std: STD, exit: 0, stdout: '4 bytes\n' })).toMatchObject({ state: 'ok', headline: 'It compiled and ran to the end.', exitText: 'Exited with code 0.', stdout: '4 bytes\n', compiler: [] });
    const w = rustView({ std: STD, exit: 0, stdout: '1\n', compiler: 'warning: unused variable: `x`\n', diagnostics: [{ line: 2, col: 9, severity: 'warning', message: 'unused variable: `x`' }] });
    expect(w.headline).toBe('It compiled (with 1 warning) and ran to the end.');
  });

  it('a panic: where and why, exit 101, the panic line clickable', () => {
    const stderr = "\nthread 'main' panicked at main.rs:5:21:\nindex out of bounds: the len is 1 but the index is 3\nnote: run with `RUST_BACKTRACE=1` environment variable to display a backtrace\n";
    const v = rustView({ std: STD, exit: 101, stdout: 'a\n', stderr });
    expect(v.state).toBe('panic');
    expect(v.headline).toBe('It compiled, then panicked on line 5: index out of bounds: the len is 1 but the index is 3');
    expect(v.exitText).toBe('Exited with code 101.');
    expect(v.stderr.find((l) => l.line)).toEqual({ text: "thread 'main' panicked at main.rs:5:21:", file: 'main.rs', line: 5 });
    expect(panicOf(stderr)).toEqual({ file: 'main.rs', line: 5, message: 'index out of bounds: the len is 1 but the index is 3' });
  });

  it('a repo run: the command, crate paths, test results', () => {
    const v = recordedRunView({ command: 'cargo test', toolchain: STD, exit: 101, stdout: 'running 2 tests\ntest a ... ok\ntest b ... FAILED\n\ntest result: FAILED. 1 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out\n', stderr: "thread 'b' panicked at src/lib.rs:9:5:\nboom\n" });
    expect(v).toMatchObject({ state: 'exit', command: 'cargo test', headline: 'The tests ran: 1 failed, 1 passed.' });
    const p = recordedRunView({ command: 'cargo run', toolchain: STD, exit: 101, stderr: "thread 'main' panicked at src/parse.rs:3:9:\nbad input\n" });
    expect(p.headline).toBe('It compiled, then panicked on line 3 of src/parse.rs: bad input');
    const ok = recordedRunView({ command: 'cargo test', toolchain: STD, exit: 0, stdout: 'test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out\n' });
    expect(ok.headline).toBe('The tests ran and passed.');
  });

  it('helpers', () => {
    expect(rustLines('')).toEqual([]);
    expect(errorCodeUrl('E0499')).toBe('https://doc.rust-lang.org/error_codes/E0499.html');
  });
});

describe('Rust predict_output dispatch', () => {
  it('has no runner in the browser', () => {
    expect(runnerFor('rust')).toBeNull();
    expect(canRun('rust')).toBe(false);
  });
  it('grades against the recorded output; without one the question is blocked', async () => {
    expect(await runForTrack('rust', 'fn main() {}', { expected: '7 7 x x\n' })).toMatchObject({ actual: '7 7 x x\n', source: 'recorded' });
    const none = await runForTrack('rust', 'fn main() {}');
    expect(none.actual).toBeNull();
    expect(none.blocked).toMatch(/No run of this program was recorded/);
  });
});
