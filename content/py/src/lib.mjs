// Shared authoring helpers for the Python track (steps and checks). Not read by the build itself; imported by
// src/steps/*.mjs, src/stage1/*.mjs and src/primer.mjs. Written by WP-PY-01; later writers reuse them.
export const L = (...lines) => lines.join('\n');
/** A fenced block with the one allowed tag. */
export const F = (code) => '```python\n' + code + '\n```';

// ---- step builders (the shapes build-stage1.mjs reads)
/** A guess about a program's output: `output` is what it prints, `sample` overrides the run spec (error, exit, stdin…). */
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
/** An explain part. `spec` is the expected stdout (string) or a run spec ({ output, exit, stdin, error, stderr, allowWarnings }). */
export const explain = (title, text, code, spec) => ({
  kind: 'explain',
  title,
  text,
  ...(code ? { code } : {}),
  ...(code ? { verify: typeof spec === 'string' ? { output: spec } : spec ?? { exit: 0 } } : {}),
});
/** An explain part whose program ends with an uncaught exception: `type` (e.g. 'ZeroDivisionError'), optional `contains`, optional stdout printed before it, optional extra run spec (stdin…). */
export const explainErr = (title, text, code, type, contains, output, extra = {}) => ({
  kind: 'explain',
  title,
  text,
  code,
  verify: { error: contains ? { type, contains } : type, ...(output !== undefined ? { output } : {}), ...extra },
});
export const watch = (text, spec) => ({ kind: 'watch', text, ...(spec ? { verify: typeof spec === 'string' ? { output: spec } : spec } : {}) });
export const gotcha = (text, code, spec) => ({ kind: 'gotcha', text, ...(code ? { code, verify: typeof spec === 'string' ? { output: spec } : spec ?? { exit: 0 } } : {}) });
export const recap = (...points) => ({ kind: 'recap', points });
export const ref = (title, url) => ({ title, url });
/** docs.python.org page: pydoc('tutorial/introduction.html', 'An informal introduction'). */
export const pydoc = (path, title) => ({ title: `Python docs: ${title}`, url: `https://docs.python.org/3/${path}` });
/** A PEP: pep(572, 'Assignment expressions'). */
export const pep = (n, title) => ({ title: `PEP ${n}: ${title}`, url: `https://peps.python.org/pep-${String(n).padStart(4, '0')}/` });

// ---- check builders (stage1 files)
export const po = (key, difficulty, ask, code, hints = []) => ({ key, type: 'predict_output', difficulty, prompt: `${ask}\n${F(code)}`, hints, verify: {} });
export const mcq = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'mcq', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const multi = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'multi_select', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const sa = (key, difficulty, prompt, accept, match, hints, verify) => ({ key, type: 'short_answer', difficulty, prompt, answerKey: { accept, match }, hints, verify });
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
