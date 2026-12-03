// The rust pack of the engine tests' fixture content (tests/fixtures/content/rust, written by scripts/build-rust-fixtures.mjs from the
// real content tools): it validates like any pack, routes to its track, is not listed yet, and carries what the Rust paths read
// (recorded predict output, recorded lesson runs with rustc's text, the repo's recorded cargo runs, the symbol index from rs-index).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
import { gradeAnswer } from '../../src/lib/grading/graders';
import { enclosingSymbols } from '../../src/lib/ide/symbols';
import { rustView, recordedRunView } from '../../src/lib/lesson/rustOutput';
import { hasRuntime, isListed, isRust, runsInBrowser, type BuildRun, type ContentPack, type Repo } from '../../src/lib/types';
import { trackOf } from '../../src/lib/track.svelte';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const rust = validatePack(read('tests/fixtures/content/rust/pack.json')) as ContentPack;
const tally = validateRepo(read('tests/fixtures/content/rust/repos/rust-s2-tally.json'), 'rust-s2-tally') as Repo;

describe('rust fixture pack', () => {
  it('validates and belongs to the rust track: recorded runs, nothing in the browser, unlisted', () => {
    expect(rust.language).toBe('rust');
    expect(isRust('rust') && hasRuntime('rust') && !runsInBrowser('rust') && !isListed('rust')).toBe(true);
    for (const id of [...rust.questions.map((q) => q.id), ...rust.lessons.map((l) => l.id), ...rust.concepts.map((x) => x.id), ...rust.repoIds]) expect(trackOf(id), id).toBe('rust');
  });

  it('predict questions carry the recorded output and grade against it', () => {
    const predict = rust.questions.find((q) => q.id === 'rust-s1-fx-values-a')!;
    expect(predict.answerKey).toBeNull();
    expect(predict.expectedOutput).toBe('2 10\n');
    expect(gradeAnswer(predict, '2 10', { actualOutput: predict.expectedOutput }).score).toBe(1);
    expect(gradeAnswer(predict, '2 11', { actualOutput: predict.expectedOutput }).score).toBe(0);
    const sa = rust.questions.find((q) => q.id === 'rust-s1-fx-values-c')!;
    expect(gradeAnswer(sa, 'e0384').score).toBe(1);
  });

  it('lesson steps carry their recorded runs; a step meant not to compile carries rustc\'s message and reads as a compile error', () => {
    const lesson = rust.lessons.find((l) => l.conceptId === 'rust-fx-values')!;
    expect(lesson.run).toEqual({ std: 'rustc 1.97.1 (edition 2024)', exit: 0, stdout: '7\n' });
    const gotcha = lesson.steps!.find((s) => s.kind === 'gotcha') as { run: BuildRun };
    const v = rustView(gotcha.run);
    expect(v.state).toBe('compile-error');
    expect(v.headline).toBe('It does not compile: rustc reports 1 error (first: E0384) on line 3.');
    expect(v.compiler.find((l) => l.line)).toEqual({ text: ' --> main.rs:3:5', file: 'main.rs', line: 3 });
  });

  it('the repo carries its recorded cargo runs and a symbol index from the Rust grammar', () => {
    expect(tally.recorded!.map((r) => r.command)).toEqual(['cargo run', 'cargo test']);
    expect(recordedRunView(tally.recorded![0])).toMatchObject({ state: 'ok', stdout: 'total 3\n', command: 'cargo run' });
    expect(enclosingSymbols(tally, 'src/lib.rs', 16).map((s) => s.name)).toContain('total');
  });
});
