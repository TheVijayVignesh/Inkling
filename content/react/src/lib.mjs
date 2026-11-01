// Shared authoring helpers for the React track (steps, checks, primer). Not read by the build itself; imported by src/steps/*.mjs,
// src/stage1/*.mjs and src/primer.mjs. Every code sample is rendered by build-stage1.mjs on React's development build in jsdom
// (content/tools/reactrun.mjs), the same transform and React the learner's browser runs. Written with the worked example
// (react-effects); writers reuse them. See docs/audit/react/BRIEF_REACT_COMMON.md.
export const L = (...lines) => lines.join('\n');
/** A fenced block with the track's tag: ```jsx, or ```tsx for TypeScript (both run the same way). */
export const F = (code, tag = 'jsx') => '```' + tag + '\n' + code + '\n```';
/** The files of a check whose entry is App.jsx: app(code) or app(code, { 'Row.jsx': … }). */
export const app = (code, extra = {}) => ({ 'App.jsx': code, ...extra });
/** n clicks on `sel` (default: the first button). */
export const clicks = (n = 1, sel = 'button') => Array.from({ length: n }, () => ({ click: sel }));

// ---- step builders (the shapes build-stage1.mjs reads)
/**
 * The warm-up guess. `spec` settles it by a run: { text } | { output } | { texts, actions } … (verify.mjs, react). Without code,
 * pass `reasoning` (a sentence that names the source) instead of a spec.
 */
export const guess = (prompt, code, choices, correct, reveal, spec) => ({
  kind: 'guess',
  prompt,
  ...(code ? { code } : {}),
  choices,
  correct,
  reveal,
  verify: code ? { checks: [{ files: app(code), ...spec }] } : { reasoning: spec },
});
/** An explain part; `spec` is what the code must show ({ text, output, texts + actions, warns, error, files }). No spec: it must render without an error or a React warning. */
export const explain = (title, text, code, spec) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(code && spec ? { verify: spec } : {}) });
/** The watch part: renders the lesson snippet live (or its own code). */
export const watch = (text, code, spec) => ({ kind: 'watch', text, ...(code ? { code } : {}), ...(spec ? { verify: spec } : {}) });
export const gotcha = (text, code, spec) => ({ kind: 'gotcha', text, ...(code ? { code } : {}), ...(code && spec ? { verify: spec } : {}) });
export const recap = (...points) => ({ kind: 'recap', points });
export const ref = (title, url) => ({ title, url });
/** react.dev pages: learn('synchronizing-with-effects', 'Synchronizing with Effects'), api('react/useEffect', 'useEffect'). */
export const learn = (path, title) => ({ title: `react.dev: ${title}`, url: `https://react.dev/learn/${path}` });
export const api = (path, title) => ({ title: `react.dev reference: ${title}`, url: `https://react.dev/reference/${path}` });

// ---- check builders (stage1 files)
/** predict_output: the console.log lines the component prints by the time it settles after mounting (no clicks). */
export const po = (key, difficulty, ask, code, output, hints = []) => ({ key, type: 'predict_output', difficulty, prompt: `${ask}\n${F(code)}`, hints, verify: { output } });
export const mcq = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'mcq', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const multi = (key, difficulty, prompt, choices, correct, hints, verify) => ({ key, type: 'multi_select', difficulty, prompt, choices, answerKey: { correct }, hints, verify });
export const sa = (key, difficulty, prompt, accept, match, hints, verify) => ({ key, type: 'short_answer', difficulty, prompt, answerKey: { accept, match }, hints, verify });
/** fill_blank: `code` holds `___` markers; `blanks` one list of accepted answers per marker (first = the key); `spec` what the filled code shows. */
export const fb = (key, difficulty, ask, code, blanks, spec, hints = []) => ({ key, type: 'fill_blank', difficulty, prompt: `${ask}\n${F(code)}`, answerKey: { blanks }, hints, verify: spec });
/** spot_error: `lines` the faulty line(s); `fix` { line, text } must give `intended` (a react spec), the original must not. */
export const spot = (key, difficulty, ask, code, lines, fix, intended, hints = []) => ({ key, type: 'spot_error', difficulty, prompt: `${ask}\n${F(code)}`, answerKey: { lines }, hints, verify: { fix, intended } });
/** Code from a template literal, dedented by nothing: write it at column 0 and escape backticks and dollar-braces. J`...` */
export const J = (s) => String(s[0]).replace(/^\n/, '').replace(/\s+$/, '');
