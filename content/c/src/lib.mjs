// Shared authoring helpers for the C track (steps and checks). Not read by the build itself; imported by src/steps/*.mjs
// and src/stage1/*.mjs. Written by WP-C-01; later writers may reuse them.
export const L = (...lines) => lines.join('\n');
/** A full program: `#include <stdio.h>`, a blank line, `int main(void) {`, the body indented two spaces, `return 0;`, `}`. Five lines are overhead. */
export const P = (...body) => L('#include <stdio.h>', '', 'int main(void) {', ...body.map((l) => (l === '' ? '' : '  ' + l)), '  return 0;', '}');
/** The same with extra includes (strings such as '<string.h>') before the blank line. */
export const PI = (includes, ...body) => L('#include <stdio.h>', ...includes.map((i) => `#include ${i}`), '', 'int main(void) {', ...body.map((l) => (l === '' ? '' : '  ' + l)), '  return 0;', '}');
export const F = (code) => '```c\n' + code + '\n```';

// ---- step builders (the shapes build-stage1.mjs reads)
/** A guess about a program's output: `output` is what it prints, `sample` overrides the run spec (exit, allowWarnings…). */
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
/** An explain part. `spec` is the expected output (string) or a run spec ({ output, exit, stdin, allowWarnings }). */
export const explain = (title, text, code, spec) => ({
  kind: 'explain',
  title,
  text,
  ...(code ? { code } : {}),
  ...(code ? { verify: typeof spec === 'string' ? { output: spec } : spec ?? { exit: 0 } } : {}),
});
/** An explain part whose program must not compile (line, a lowercase substring of the message). */
export const explainErr = (title, text, code, line, contains) => ({ kind: 'explain', title, text, code, expectCompileError: { line, ...(contains ? { contains } : {}) } });
export const watch = (text, spec) => ({ kind: 'watch', text, ...(spec ? { verify: spec } : {}) });
export const gotcha = (text, code, spec) => ({ kind: 'gotcha', text, ...(code ? { code, verify: typeof spec === 'string' ? { output: spec } : spec ?? { exit: 0 } } : {}) });
export const recap = (...points) => ({ kind: 'recap', points });
export const ref = (title, url) => ({ title, url });
export const cpp = (page, title) => ({ title: `cppreference (C): ${title}`, url: `https://en.cppreference.com/w/c/${page}` });
export const man = (page, title) => ({ title: `Linux man-pages: ${title}`, url: `https://man7.org/linux/man-pages/man3/${page}.3.html` });

// ---- check builders (stage1 files)
export const po = (key, difficulty, ask, code, hints) => ({ key, type: 'predict_output', difficulty, prompt: `${ask}\n${F(code)}`, hints, verify: {} });
export const mcq = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'mcq', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const multi = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'multi_select', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const sa = (key, difficulty, prompt, accept, match, hints, verify) => ({ key, type: 'short_answer', difficulty, prompt, answerKey: { accept, match }, hints, verify });
/** fix-the-bug: `lines` are the 1-based lines of the code that must change; `fix` the replacement for one of them. */
export const fix = (key, difficulty, ask, code, lines, fixSpec, intended, hints, extra = {}) => ({
  key,
  type: 'spot_error',
  difficulty,
  prompt: `${ask}\n${F(code)}`,
  answerKey: { lines },
  hints,
  verify: { fix: fixSpec, intended, ...extra },
});
