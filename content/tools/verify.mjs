// Executes the `verify` specs that hand-written content carries (content/<track>/src/**) and compares outcomes.
// Shared by build-stage1.mjs and the later stage builds. A spec ("check") per track:
//   js      { code, output }                                   code runs as a snippet (async function body)
//           { files, driver, output }                          an ES-module driver against repo files
//   svelte  { files, entry?, props?, actions?, texts? | text? | html? | logs? }   mounted in jsdom
//           { ssr: true, files, entry?, props?, html }          server-rendered
//           { module, files?, output }                         a .svelte.js module with runes
//           { js, output }                                     plain JS (e.g. SvelteKit load functions) as a snippet
//           { files, driver, output }                          an ES-module driver against plain .js repo files
//   sql     { setup?, sql, output? | error? }                  error: true (any error) or a substring of it
//   c, cpp  { code | files + entries, std?, stdin?, args?, defines?, flags?, runFiles?, output?, error?, exit?, stderr?, trap?,
//             allowWarnings? }   compiled and run on the WebAssembly clang the learner's browser runs (content/tools/crun.mjs):
//             output = stdout; error = true | 'substring' | { line, contains }: it must NOT compile; exit defaults to 0;
//             warnings fail the check unless allowWarnings; a C example without `std` must also match under -std=c23;
//             { engine: 'docs', docs: 'https://…', claim } is not run (docs-verified, listed in UNVERIFIED.json)
//   react   { files, entry?, props?, actions?, texts? | text? | html? | output? | logs? | error? | warns? }   run in jsdom on React's
//           development build (content/tools/reactrun.mjs): the entry's default export is rendered with createRoot, or the entry runs
//           as a script; output = the console.log/info/debug lines (what predict_output grades); logs = every line, warnings and
//           errors labelled; error = substring of the first uncaught error; warns = substring of a React warning (console.error/
//           warn or an error boundary's catch). A warning or uncaught error nobody asked for fails the check (allowWarnings: true
//           accepts warnings).
//           types: true (the files type-check) | 'TS2322' or a message substring (some error has it): TypeScript with
//           @types/react in memory (content/tools/reacttypes.mjs), strict, as a Vite React + TS project; may stand alone or
//           go with run expectations. Only the type check runs when it is the only expectation.
//           { ssr: true, files, entry?, props?, html }   react-dom/server renderToString
//           { js, output }                              plain JS as a snippet
//   py      { code | files + entry?, stdin?, args?, runFiles?, output?, error?, exit?, stderr?, allowWarnings? }   run on Pyodide
//           (CPython 3.14 on WebAssembly, content/tools/pyrun.mjs) in a fresh instance as `python entry args…`;
//           output = stdout, exact apart from a trailing newline; error = true | 'Type' | { type, contains? }: the program must end
//           with that uncaught exception (exit 1 unless `exit` says otherwise); exit defaults to 0; stderr = a substring of stderr;
//           stderr output nobody asked for (a warning, a stray print to stderr) fails the check unless allowWarnings;
//           { engine: 'docs', docs: 'https://…', claim } is not run (docs-verified, listed in UNVERIFIED.json)
//   rust    { code | files (+ entry?), mode?: 'run' | 'test', profile?: 'debug' | 'release', lints?: 'clippy', stdin?, args?, runFiles?,
//             output?, error?, panic?, exit?, stderr?, warnings?, allowWarnings? }   compiled and run natively at build time with the
//           pinned rustc (content/tools/rustrun.mjs); a `files` map with a Cargo.toml is a cargo project (offline, no registry);
//           output = stdout, exact apart from trailing newlines; contains = a substring of stdout (a cargo test transcript); error = true | 'E0382' | 'substring' | { code?, line?, file?, contains? }:
//           it must NOT compile and some error must match every field given; panic = true | 'substring' | { contains?, line? }: the
//           program must panic (exit 101 unless `exit` says otherwise); exit defaults to 0; stderr = a substring of stderr;
//           warnings = ['unused_variables', 'clippy::needless_range_loop', 'E…']: each must be among the warnings (implies
//           allowWarnings); any other warning fails the check unless allowWarnings; stderr nobody asked for fails it too;
//           { engine: 'docs', docs: 'https://…', claim } is not run (docs-verified, listed in UNVERIFIED.json)
// Expectation keys present in a spec are all compared; at least one is required.
import { runDriver, runSnippet, normalizeOutput } from './jsrun.mjs';
import { cleanHtml, mountRun, runModule, ssr } from './svelterun.mjs';
import { runSql } from './sqlrun.mjs';
import { formatDiagnostic, runC } from './crun.mjs';
import { runPy } from './pyrun.mjs';
import { mountRun as reactMount, ssr as reactSsr, cleanHtml as reactHtml } from './reactrun.mjs';
import { typeErrors } from './reacttypes.mjs';
import { formatDiagnostic as formatRust, runRust } from './rustrun.mjs';
import { isNative, isPython, isReact, isRust } from './tracks.mjs';

/** The first fenced code block of a prompt, exactly as the app's validator reads it. */
export const codeOf = (prompt) => /```[a-z]*\n([\s\S]*?)```/.exec(prompt)?.[1];
export const codeLines = (code) => code.replace(/\n$/, '').split('\n');

const EXPECT = { js: ['output'], svelte: ['texts', 'text', 'html', 'logs', 'output', 'error'], sql: ['output', 'error'], c: ['output', 'error', 'exit', 'stderr', 'trap'], cpp: ['output', 'error', 'exit', 'stderr', 'trap'], py: ['output', 'error', 'exit', 'stderr'], react: ['texts', 'text', 'html', 'output', 'logs', 'error', 'warns', 'types'], rust: ['output', 'contains', 'error', 'panic', 'exit', 'stderr', 'warnings'] };

/** Puts question code into a check spec: the snippet (js), the entry component or module (svelte), the query (sql). */
export function withCode(track, spec, code) {
  if (track === 'js' || isNative(track) || isPython(track) || isRust(track)) return { ...spec, code };
  if (track === 'sql') return { ...spec, sql: code };
  if (spec.as === 'module') return { ...spec, module: code };
  const name = spec.as ?? spec.entry ?? (isReact(track) ? 'App.jsx' : 'App.svelte');
  return { ...spec, files: { ...(spec.files ?? {}), [name]: code }, entry: spec.entry ?? name };
}

/** Runs a check and returns what happened ({ output } | { texts, text, html, logs } | { output, error }). */
export async function outcomeOf(track, spec) {
  if (isNative(track)) {
    if (spec.engine === 'docs') return { docs: true };
    const r = await runC({ ...spec, lang: track }, { fresh: process.env.INKLING_C_FRESH === '1' });
    return { native: r, output: r.stdout, stderr: r.stderr, exit: r.exitCode, trap: r.trap, error: r.compileErrors[0], warnings: r.warnings };
  }
  if (isPython(track)) {
    if (spec.engine === 'docs') return { docs: true };
    let r;
    try {
      r = await runPy(spec, { fresh: process.env.INKLING_C_FRESH === '1' });
    } catch (e) {
      r = { engine: 'pyodide', stdout: '', stderr: '', exitCode: null, timedOut: false, crashed: e instanceof Error ? e.message : String(e), ms: { load: 0, run: 0 } }; // a spec that names no entry file
    }
    return { native: r, output: r.stdout, stderr: r.stderr, exit: r.exitCode };
  }
  if (isRust(track)) {
    if (spec.engine === 'docs') return { docs: true };
    const r = await runRust(spec, { fresh: process.env.INKLING_C_FRESH === '1' });
    return { native: r, output: r.stdout, stderr: r.stderr, exit: r.exitCode, error: r.compileErrors[0], warnings: r.warnings };
  }
  if (track === 'js') {
    if (spec.driver !== undefined) return { output: await runDriver(spec.files ?? {}, spec.driver) };
    if (typeof spec.code !== 'string') throw new Error('js check needs code (or files + driver)');
    return { output: await runSnippet(spec.code) };
  }
  if (isReact(track)) {
    try {
      if (spec.js !== undefined) return { output: await runSnippet(spec.js) };
      const entry = spec.entry ?? 'App.jsx';
      if (!spec.files?.[entry]) throw new Error(`react check needs files['${entry}']`);
      const types = spec.types !== undefined ? typeErrors(spec.files) : undefined;
      if (types && !EXPECT.react.some((k) => k !== 'types' && k in spec)) return { types };
      if (spec.ssr) return { html: await reactSsr(spec.files, entry, spec.props ?? {}) };
      const r = await reactMount(spec.files, entry, { props: spec.props ?? {}, actions: spec.actions ?? [], placeholders: !!spec.placeholders });
      return { react: r, texts: r.texts, text: r.text, html: r.html, output: r.output, logs: r.logs, error: r.error, warnings: r.warnings, types };
    } catch (e) {
      return { crashed: e instanceof Error ? e.message : String(e) };
    }
  }
  if (track === 'sql') {
    if (typeof spec.sql !== 'string') throw new Error('sql check needs sql');
    const r = runSql(spec.sql, { setup: spec.setup ?? '' });
    return { output: r.output, error: r.error };
  }
  try {
    if (spec.js !== undefined) return { output: await runSnippet(spec.js) };
    if (spec.driver !== undefined) return { output: await runDriver(spec.files ?? {}, spec.driver) };
    if (spec.module !== undefined) return { output: await runModule(spec.module, spec.files ?? {}) };
    const entry = spec.entry ?? 'App.svelte';
    if (!spec.files?.[entry]) throw new Error(`svelte check needs files['${entry}']`);
    if (spec.ssr) return { html: await ssr(spec.files, entry, spec.props ?? {}) };
    const r = await mountRun(spec.files, entry, { props: spec.props ?? {}, actions: spec.actions ?? [] });
    return { texts: r.texts, text: r.texts.at(-1), html: r.html, logs: r.logs };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** Compares an outcome with the spec's expectation keys. Returns null when it matches, else a description. */
export function mismatch(track, spec, got) {
  if (isNative(track)) return nativeMismatch(track, spec, got);
  if (isPython(track)) return pyMismatch(spec, got);
  if (isReact(track)) return reactMismatch(spec, got);
  if (isRust(track)) return rustMismatch(spec, got);
  const keys = EXPECT[track].filter((k) => k in spec);
  if (!keys.length) return `no expectation (one of ${EXPECT[track].join(', ')})`;
  if (track !== 'js' && got.error && !('error' in spec)) return `unexpected error: ${got.error}`;
  for (const k of keys) {
    const want = spec[k];
    const have = got[k];
    if (k === 'error') {
      if (!have) return 'expected an error, got none';
      if (want !== true && !String(have).includes(want)) return `error ${JSON.stringify(have)} lacks ${JSON.stringify(want)}`;
    } else if (k === 'texts') {
      if (JSON.stringify(have) !== JSON.stringify(want)) return `texts ${JSON.stringify(have)} ≠ ${JSON.stringify(want)}`;
    } else if (k === 'html') {
      if (have !== cleanHtml(want)) return `html ${JSON.stringify(have)} ≠ ${JSON.stringify(cleanHtml(want))}`;
    } else if (normalizeOutput(String(have ?? '')) !== normalizeOutput(String(want))) {
      return `${k} ${JSON.stringify(normalizeOutput(String(have ?? '')))} ≠ ${JSON.stringify(normalizeOutput(String(want)))}`;
    }
  }
  return null;
}

/** The app's comparison of program output (src/lib/grading/graders.ts normalizeOutput): spacing within a line and blank lines do not matter. */
export const appNormalize = (text) =>
  String(text)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim().replace(/[ \t]+/g, ' '))
    .filter((l) => l !== '')
    .join('\n');
const brief = (ds) => ds.slice(0, 3).map((d) => formatDiagnostic(d) + (d.flag ? ` [${d.flag}]` : '')).join(' | ');

/** c / cpp: compile, warnings, standard, exit, trap, stdout, stderr (see the header). */
function nativeMismatch(track, spec, got) {
  if (got.docs) return null;
  const keys = EXPECT[track].filter((k) => k in spec);
  if (!keys.length) return `no expectation (one of ${EXPECT[track].join(', ')})`;
  const r = got.native;
  if (r.compileTimedOut) return 'the compile timed out';
  if ('error' in spec) {
    const e = r.compileErrors[0];
    if (!e) return 'expected a compile error, but it compiled';
    const want = spec.error;
    if (want && typeof want === 'object') {
      if (want.line !== undefined && e.line !== want.line) return `compile error on line ${e.line} (${e.message}), expected line ${want.line}`;
      if (want.contains !== undefined && !e.message.toLowerCase().includes(String(want.contains).toLowerCase())) return `compile error ${JSON.stringify(e.message)} lacks ${JSON.stringify(want.contains)}`;
    } else if (typeof want === 'string' && !e.message.toLowerCase().includes(want.toLowerCase())) return `compile error ${JSON.stringify(e.message)} lacks ${JSON.stringify(want)}`;
    return null; // a program that must not compile has nothing else to compare (except an explicit output/exit, which cannot exist)
  }
  if (r.compileErrors.length) return `does not compile: ${brief(r.compileErrors)}`;
  if (r.timedOut) return `timed out after ${(r.ms.run / 1000).toFixed(1)} s`;
  if (r.warnings.length && !spec.allowWarnings) return `compiles with warnings (-Wall -Wextra -Wpedantic -Wshadow): ${brief(r.warnings)}`;
  const alt = r.alt;
  if (alt && !spec.allowWarnings) {
    if (alt.compileErrors.length) return `does not compile under -std=${alt.std}: ${brief(alt.compileErrors)} (pin a standard with a first line \`// std=c17\` if intended)`;
    if (alt.warnings.length) return `warnings under -std=${alt.std}: ${brief(alt.warnings)}`;
    if (alt.stdout !== r.stdout || alt.exitCode !== r.exitCode) return `behaves differently under -std=${alt.std} (prints ${JSON.stringify(alt.stdout)}, exit ${alt.exitCode})`;
  }
  const wantTrap = 'trap' in spec;
  if (r.trap && !wantTrap) return `trapped (${r.trap}) with output ${JSON.stringify(r.stdout)}; expected a normal exit (say trap: '${r.trap}')`;
  if (wantTrap && !r.trap) return `expected a trap (${spec.trap}), the program ended with exit ${r.exitCode}`;
  if (wantTrap && spec.trap !== true && !String(r.trap).includes(spec.trap)) return `trap ${JSON.stringify(r.trap)} lacks ${JSON.stringify(spec.trap)}`;
  if (r.truncated) return 'the output is longer than the runner shows (64 KB)';
  const wantExit = 'exit' in spec ? spec.exit : wantTrap ? null : 0;
  if (r.exitCode !== wantExit) return `exit code ${r.exitCode}, expected ${wantExit}`;
  if ('output' in spec && appNormalize(r.stdout) !== appNormalize(spec.output)) return `output ${JSON.stringify(appNormalize(r.stdout))} ≠ ${JSON.stringify(appNormalize(spec.output))}`;
  if ('stderr' in spec && appNormalize(r.stderr) !== appNormalize(spec.stderr)) return `stderr ${JSON.stringify(appNormalize(r.stderr))} ≠ ${JSON.stringify(appNormalize(spec.stderr))}`;
  return null;
}

/** py: exit, uncaught exception, stdout, stderr (see the header). */
function pyMismatch(spec, got) {
  if (got.docs) return null;
  const keys = EXPECT.py.filter((k) => k in spec);
  if (!keys.length) return `no expectation (one of ${EXPECT.py.join(', ')})`;
  const r = got.native;
  if (r.crashed) return `the runner crashed: ${r.crashed.split('\n').at(-1)}`;
  if (r.timedOut) return `timed out after ${(r.ms.run / 1000).toFixed(1)} s`;
  if (r.truncated) return 'the output is longer than the runner shows (64 KB)';
  const brief = (s) => JSON.stringify(s.length > 120 ? s.slice(0, 117) + '…' : s);
  if ('error' in spec) {
    const want = spec.error === true ? {} : typeof spec.error === 'string' ? { type: spec.error } : spec.error ?? {};
    if (!r.errorType) return `expected an uncaught exception${want.type ? ` (${want.type})` : ''}, the program ended with exit ${r.exitCode}${r.exitCode === 0 ? '' : ` and stderr ${brief(r.stderr)}`}`;
    if (want.type !== undefined && r.errorType !== want.type) return `uncaught ${r.errorType}: ${brief(r.errorMessage)}, expected ${want.type}`;
    if (want.contains !== undefined && !r.errorMessage.includes(want.contains) && !r.stderr.includes(want.contains)) return `${r.errorType} message ${brief(r.errorMessage)} lacks ${brief(want.contains)}`;
  } else if (r.errorType) return `uncaught ${r.errorType}: ${brief(r.errorMessage)} (say error: { type: '${r.errorType}' } if it is meant to fail)`;
  const wantExit = 'exit' in spec ? spec.exit : 'error' in spec ? 1 : 0;
  if (r.exitCode !== wantExit) return `exit code ${r.exitCode}, expected ${wantExit}`;
  // Output nobody asked for on stderr (a warning, a leftover debug print) would show in the learner's Run panel.
  if (!('stderr' in spec) && !('error' in spec) && !spec.allowWarnings && r.stderr.trim() !== '') return `writes to stderr: ${brief(r.stderr)} (state it with stderr: '…' or allowWarnings: true)`;
  const trim = (t) => t.replace(/\n+$/, '');
  if ('output' in spec && trim(r.stdout) !== trim(String(spec.output))) return `output ${JSON.stringify(trim(r.stdout))} ≠ ${JSON.stringify(trim(String(spec.output)))}`;
  if ('stderr' in spec && !r.stderr.includes(spec.stderr)) return `stderr ${brief(r.stderr)} lacks ${brief(spec.stderr)}`;
  return null;
}

/** react: crash, uncaught errors and warnings nobody asked for, then each expectation (see the header). */
function reactMismatch(spec, got) {
  const keys = EXPECT.react.filter((k) => k in spec);
  if (!keys.length) return `no expectation (one of ${EXPECT.react.join(', ')})`;
  if (got.crashed) return `the run failed: ${got.crashed}`;
  if (got.error && !('error' in spec)) return `unexpected error: ${got.error} (say error: '…' if it is meant to fail)`;
  const warnings = got.warnings ?? [];
  if (warnings.length && !('warns' in spec) && !spec.allowWarnings) return `React warns: ${JSON.stringify(warnings[0].split('\n')[0])} (say warns: '…' or allowWarnings: true if intended)`;
  for (const k of keys) {
    const want = spec[k];
    const have = got[k];
    if (k === 'types') {
      const errs = have ?? [];
      const brief = errs.slice(0, 3).map((e) => `${e.file}:${e.line} ${e.code} ${e.message}`).join(' | ');
      if (want === true && errs.length) return `does not type-check: ${brief}`;
      if (want !== true && !errs.some((e) => e.code === want || e.message.includes(want))) return `no type error ${JSON.stringify(want)} (${errs.length ? brief : 'it type-checks'})`;
    } else if (k === 'error') {
      if (!have) return 'expected an uncaught error, got none';
      if (want !== true && !String(have).includes(want)) return `error ${JSON.stringify(have)} lacks ${JSON.stringify(want)}`;
    } else if (k === 'warns') {
      if (!warnings.length) return 'expected a React warning, got none';
      if (want !== true && !warnings.some((w) => w.includes(want))) return `no warning contains ${JSON.stringify(want)} (warnings: ${JSON.stringify(warnings.map((w) => w.split('\n')[0]))})`;
    } else if (k === 'texts') {
      if (JSON.stringify(have) !== JSON.stringify(want)) return `texts ${JSON.stringify(have)} ≠ ${JSON.stringify(want)}`;
    } else if (k === 'html') {
      if (have !== reactHtml(want)) return `html ${JSON.stringify(have)} ≠ ${JSON.stringify(reactHtml(want))}`;
    } else if (normalizeOutput(String(have ?? '')) !== normalizeOutput(String(want))) {
      return `${k} ${JSON.stringify(normalizeOutput(String(have ?? '')))} ≠ ${JSON.stringify(normalizeOutput(String(want)))}`;
    }
  }
  return null;
}

/** rust: compile errors, warnings, panic, exit, stdout, stderr (see the header). */
function rustMismatch(spec, got) {
  if (got.docs) return null;
  const keys = EXPECT.rust.filter((k) => k in spec);
  if (!keys.length) return `no expectation (one of ${EXPECT.rust.join(', ')})`;
  const r = got.native;
  const list = (ds) => ds.slice(0, 3).map(formatRust).join(' | ');
  if (r.compileTimedOut) return 'the compile timed out';
  if ('error' in spec) {
    if (!r.compileErrors.length) return `expected a compile error, but it compiled${r.exitCode !== null ? ` (and exited ${r.exitCode})` : ''}`;
    const want = spec.error === true ? {} : typeof spec.error === 'string' ? (/^E\d{4}$/.test(spec.error) ? { code: spec.error } : { contains: spec.error }) : spec.error;
    const fits = (e) =>
      (want.code === undefined || e.code === want.code) &&
      (want.line === undefined || e.line === want.line) &&
      (want.file === undefined || e.file === want.file) &&
      (want.contains === undefined || e.message.toLowerCase().includes(String(want.contains).toLowerCase()));
    if (!r.compileErrors.some(fits)) return `no compile error matches ${JSON.stringify(want)}; rustc said: ${list(r.compileErrors)}`;
    return null; // a program that must not compile has nothing else to compare
  }
  if (r.compileErrors.length) return `does not compile: ${list(r.compileErrors)}`;
  if (r.timedOut) return `timed out after ${(r.ms.run / 1000).toFixed(1)} s`;
  if (r.truncated) return 'the output is longer than the runner keeps (64 KB)';
  const wanted = spec.warnings ?? [];
  for (const w of wanted) if (!r.warnings.some((d) => d.lint === w || d.code === w)) return `expected the warning ${w}; rustc warned: ${list(r.warnings) || 'nothing'}`;
  const extra = r.warnings.filter((d) => !wanted.includes(d.lint) && !wanted.includes(d.code));
  if (extra.length && !spec.allowWarnings && !wanted.length) return `compiles with warnings: ${list(extra)} (fix the code, or say warnings: [...] / allowWarnings: true)`;
  const brief = (s) => JSON.stringify(s.length > 160 ? s.slice(0, 157) + '…' : s);
  if ('panic' in spec) {
    if (!r.panic) return `expected a panic, the program ended with exit ${r.exitCode}${r.stderr ? ` and stderr ${brief(r.stderr)}` : ''}`;
    const want = spec.panic === true ? {} : typeof spec.panic === 'string' ? { contains: spec.panic } : spec.panic;
    if (want.contains !== undefined && !r.panic.message.includes(want.contains)) return `panic message ${brief(r.panic.message)} lacks ${brief(want.contains)}`;
    if (want.line !== undefined && r.panic.line !== want.line) return `panicked on line ${r.panic.line}, expected line ${want.line}`;
  } else if (r.panic && spec.mode !== 'test') return `panicked on line ${r.panic.line}: ${brief(r.panic.message)} (say panic: … if it is meant to)`;
  const wantExit = 'exit' in spec ? spec.exit : 'panic' in spec ? 101 : 0;
  if (r.exitCode !== wantExit) return `exit code ${r.exitCode}, expected ${wantExit}${r.stderr ? ` (stderr ${brief(r.stderr)})` : ''}`;
  if (!('stderr' in spec) && !('panic' in spec) && spec.mode !== 'test' && !spec.allowWarnings && r.stderr.trim() !== '') return `writes to stderr: ${brief(r.stderr)} (state it with stderr: '…' or allowWarnings: true)`;
  const trim = (t) => String(t).replace(/\n+$/, '');
  if ('output' in spec && trim(r.stdout) !== trim(spec.output)) return `output ${JSON.stringify(trim(r.stdout))} ≠ ${JSON.stringify(trim(spec.output))}`;
  if ('contains' in spec && !r.stdout.includes(spec.contains)) return `output ${brief(r.stdout)} lacks ${brief(spec.contains)}`;
  if ('stderr' in spec && !r.stderr.includes(spec.stderr)) return `stderr ${brief(r.stderr)} lacks ${brief(spec.stderr)}`;
  return null;
}

/** Runs a check; returns { ok, got, why }. */
export async function check(track, spec) {
  const got = await outcomeOf(track, spec);
  const why = mismatch(track, spec, got);
  return { ok: why === null, got, why };
}

/** The code with line `line` (1-based) replaced by `text` (which may span several lines). */
export function replaceLine(code, line, text) {
  const lines = codeLines(code);
  if (line < 1 || line > lines.length) throw new Error(`fix line ${line} outside the code (${lines.length} lines)`);
  lines.splice(line - 1, 1, ...text.split('\n'));
  return lines.join('\n') + '\n';
}

/** Fills each ___ blank with the given strings, in order. */
export function fillBlanks(code, fills) {
  let i = 0;
  return code.replace(/_{3,}/g, () => fills[i++]);
}
