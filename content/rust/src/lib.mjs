// Shared authoring helpers for the Rust track (steps and checks). Not read by the build itself; imported by src/steps/*.mjs,
// src/stage1/*.mjs and src/primer.mjs. Every example is compiled and run by build-stage1.mjs with the pinned native rustc
// (content/tools/rustrun.mjs); the app shows those recorded runs. See docs/audit/rust/BRIEF_RUST_COMMON.md.
export const L = (...lines) => lines.join('\n');
/** A fenced block with the one allowed tag. */
export const F = (code) => '```rust\n' + code + '\n```';

// ---- step builders (the shapes build-stage1.mjs reads)
/**
 * A guess about a program. `output` is what it prints; `sample` overrides the run spec: { error: { code: 'E0382', line } } for a
 * program rustc rejects, { panic: 'index out of bounds' } for one that panics, { stdin } for one that reads input.
 */
export const guess = (prompt, code, choices, correct, reveal, output, sample) => ({
  kind: 'guess',
  prompt,
  code,
  choices,
  correct,
  reveal,
  ...(sample ? { sample } : {}),
  verify: { checks: [{ code, ...(sample ?? {}), ...(output !== undefined ? { output } : {}) }] },
});
/** A guess with no program to run (settled by reasoning, source named in the reveal). */
export const reasoned = (prompt, choices, correct, reveal, reasoning) => ({ kind: 'guess', prompt, choices, correct, reveal, verify: { reasoning } });
/** An explain part. `spec` is the expected stdout (string) or a run spec ({ output, exit, stdin, panic, stderr, warnings, allowWarnings, profile, mode }). */
export const explain = (title, text, code, spec) => ({
  kind: 'explain',
  title,
  text,
  ...(code ? { code } : {}),
  ...(code ? { verify: typeof spec === 'string' ? { output: spec } : spec ?? { exit: 0 } } : {}),
});
/**
 * An explain part whose code rustc rejects on purpose: `error` is { code: 'E0382', line?, contains? } (the error the text explains).
 * The lesson shows rustc's full message, recorded at build time.
 */
export const explainCE = (title, text, code, error) => ({ kind: 'explain', title, text, code, expectCompileError: error });
/** An explain part whose program panics: `panic` is a substring of the panic message; `output` what it printed first. */
export const explainPanic = (title, text, code, panic, output) => ({ kind: 'explain', title, text, code, verify: { panic, ...(output !== undefined ? { output } : {}) } });
export const watch = (text, spec) => ({ kind: 'watch', text, ...(spec ? { verify: typeof spec === 'string' ? { output: spec } : spec } : {}) });
/** The gotcha. With `error` ({ code, line? }) its code is meant not to compile; otherwise `spec` is its stdout or run spec. */
export const gotcha = (text, code, spec, error) => ({
  kind: 'gotcha',
  text,
  ...(code ? { code } : {}),
  ...(code && error ? { expectCompileError: error } : code ? { verify: typeof spec === 'string' ? { output: spec } : spec ?? { exit: 0 } } : {}),
});
export const recap = (...points) => ({ kind: 'recap', points });
export const ref = (title, url) => ({ title, url });
/** The Rust Book: book('ch04-01-what-is-ownership.html', 'What is ownership?'). */
export const book = (path, title) => ({ title: `The Rust Book: ${title}`, url: `https://doc.rust-lang.org/book/${path}` });
/** The standard library docs: std('std/marker/trait.Copy.html', 'Copy'). */
export const std = (path, title) => ({ title: `std: ${title}`, url: `https://doc.rust-lang.org/${path}` });
/** The Rust Reference: reference('destructors.html', 'Destructors'). */
export const reference = (path, title) => ({ title: `The Rust Reference: ${title}`, url: `https://doc.rust-lang.org/reference/${path}` });
/** The compiler error index: errorCode('E0382'). */
export const errorCode = (code, title) => ({ title: `Error index: ${code}${title ? ` (${title})` : ''}`, url: `https://doc.rust-lang.org/error_codes/${code}.html` });

// ---- check builders (stage1 files)
export const po = (key, difficulty, ask, code, hints = []) => ({ key, type: 'predict_output', difficulty, prompt: `${ask}\n${F(code)}`, hints, verify: {} });
export const mcq = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'mcq', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const multi = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'multi_select', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const sa = (key, difficulty, prompt, accept, match, hints, verify) => ({ key, type: 'short_answer', difficulty, prompt, answerKey: { accept, match }, hints, verify });
/** A check run that must not compile: rejects(code, 'E0382', 8) → { code, error: { code: 'E0382', line: 8 } }. */
export const rejects = (code, errorCode, line) => ({ code, error: { code: errorCode, ...(line !== undefined ? { line } : {}) } });
/** fill_blank: `code` holds `___` markers; `blanks` is one list of accepted answers per marker (first = the key); `output` the stdout of the filled program (or a run spec). */
export const fb = (key, difficulty, ask, code, blanks, output, hints = []) => ({
  key,
  type: 'fill_blank',
  difficulty,
  prompt: `${ask}\n${F(code)}`,
  answerKey: { blanks },
  hints,
  verify: typeof output === 'string' ? { output } : output,
});
/** fix-the-bug: `lines` are the 1-based lines that may be named; `fixSpec` { line, text } is the replacement; `intended` the stdout (or run spec) of the corrected program. */
export const fix = (key, difficulty, ask, code, lines, fixSpec, intended, hints = [], extra = {}) => ({
  key,
  type: 'spot_error',
  difficulty,
  prompt: `${ask}\n${F(code)}`,
  answerKey: { lines },
  hints,
  verify: { fix: fixSpec, intended, ...extra },
});
