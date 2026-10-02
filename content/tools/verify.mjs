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
// Expectation keys present in a spec are all compared; at least one is required.
import { runDriver, runSnippet, normalizeOutput } from './jsrun.mjs';
import { cleanHtml, mountRun, runModule, ssr } from './svelterun.mjs';
import { runSql } from './sqlrun.mjs';
import { formatDiagnostic, runC } from './crun.mjs';
import { isNative } from './tracks.mjs';

/** The first fenced code block of a prompt, exactly as the app's validator reads it. */
export const codeOf = (prompt) => /```[a-z]*\n([\s\S]*?)```/.exec(prompt)?.[1];
export const codeLines = (code) => code.replace(/\n$/, '').split('\n');

const EXPECT = { js: ['output'], svelte: ['texts', 'text', 'html', 'logs', 'output', 'error'], sql: ['output', 'error'], c: ['output', 'error', 'exit', 'stderr', 'trap'], cpp: ['output', 'error', 'exit', 'stderr', 'trap'] };

/** Puts question code into a check spec: the snippet (js), the entry component or module (svelte), the query (sql). */
export function withCode(track, spec, code) {
  if (track === 'js' || isNative(track)) return { ...spec, code };
  if (track === 'sql') return { ...spec, sql: code };
  if (spec.as === 'module') return { ...spec, module: code };
  const name = spec.as ?? spec.entry ?? 'App.svelte';
  return { ...spec, files: { ...(spec.files ?? {}), [name]: code }, entry: spec.entry ?? name };
}

/** Runs a check and returns what happened ({ output } | { texts, text, html, logs } | { output, error }). */
export async function outcomeOf(track, spec) {
  if (isNative(track)) {
    if (spec.engine === 'docs') return { docs: true };
    const r = await runC({ ...spec, lang: track }, { fresh: process.env.INKLING_C_FRESH === '1' });
    return { native: r, output: r.stdout, stderr: r.stderr, exit: r.exitCode, trap: r.trap, error: r.compileErrors[0], warnings: r.warnings };
  }
  if (track === 'js') {
    if (spec.driver !== undefined) return { output: await runDriver(spec.files ?? {}, spec.driver) };
    if (typeof spec.code !== 'string') throw new Error('js check needs code (or files + driver)');
    return { output: await runSnippet(spec.code) };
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
