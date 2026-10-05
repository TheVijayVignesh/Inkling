// Authoring helpers shared by the C++ track's steps/ and stage1/ sources (not loaded by the build on its own).
export const L = (...lines) => lines.join('\n');
export const fence = (code) => '```cpp\n' + code + '\n```';
/** A guess step: the code runs on the Inkling runner, `output` is its stdout. */
export const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
/** An explain step; `verify` is passed to the build (output, exit, std, allowWarnings, skipOutputText). */
export const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });
/** An explain step whose code must fail to compile at `line` with a message containing `contains`. */
export const explainErr = (title, text, code, line, contains) => ({ kind: 'explain', title, text, code, expectCompileError: { line, contains } });
export const watch = (text) => ({ kind: 'watch', text });
export const gotcha = (text) => ({ kind: 'gotcha', text });
export const recap = (...points) => ({ kind: 'recap', points });
export const link = (title, url) => ({ title, url });
export const cppref = (path, title) => link(`cppreference: ${title}`, `https://en.cppreference.com/w/${path}`);
export const cpg = (anchor, title) => link(`C++ Core Guidelines: ${title}`, `https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#${anchor}`);

// ---- check builders (stage1 sources) ----
/** predict_output: the key is filled by the build from a real run. */
export const po = (key, difficulty, prompt, code, hints = [], verify = {}) => ({ key, type: 'predict_output', difficulty, prompt: `${prompt}\n${fence(code)}`, hints, verify });
export const mcq = (key, difficulty, prompt, choices, correct, hints, verify, code) => ({ key, type: 'mcq', difficulty, prompt: code ? `${prompt}\n${fence(code)}` : prompt, choices, answerKey: { correct }, hints, verify });
export const multi = (key, difficulty, prompt, choices, correct, hints, verify, code) => ({ key, type: 'multi_select', difficulty, prompt: code ? `${prompt}\n${fence(code)}` : prompt, choices, answerKey: { correct }, hints, verify });
export const sa = (key, difficulty, prompt, accept, hints, verify, match = 'text', code) => ({ key, type: 'short_answer', difficulty, prompt: code ? `${prompt}\n${fence(code)}` : prompt, answerKey: { accept, match }, hints, verify });
export const fix = (key, difficulty, prompt, code, lines, hints, fixSpec, intended) => ({ key, type: 'spot_error', difficulty, prompt: `${prompt}\n${fence(code)}`, answerKey: { lines }, hints, verify: { fix: fixSpec, intended } });
export const blank = (key, difficulty, prompt, code, blanks, hints, verify) => ({ key, type: 'fill_blank', difficulty, prompt: `${prompt}\n${fence(code)}`, answerKey: { blanks }, hints, verify });
export const reason = (text) => ({ reasoning: text });

/** Tagged template for C++ source: raw (backslashes stay), the first and last newline dropped. */
export const cpp = (strings, ...values) => String.raw(strings, ...values).replace(/^\n/, '').replace(/\n$/, '');
