#!/usr/bin/env node
// Builds Stage 1 of a track from hand-written sources and verifies every answer key by execution.
//
//   node content/tools/build-stage1.mjs <js|svelte|sql|c|cpp|py|react|rust>      verify all groups, write pack.json + report
//   node content/tools/build-stage1.mjs <track> --only <group> [--dry-run]  verify one group file, write nothing
//   node content/tools/build-stage1.mjs <track> --dry-run                   verify all groups, write nothing
//   node content/tools/build-stage1.mjs <c|cpp|py> --reverify               recompute every filled predict-output key on the WASM engine
//                                                                           (compile/result cache bypassed), print differences, write nothing
//   node content/tools/build-stage1.mjs <c|cpp|py> --refill                 accept changed keys (after a toolchain bump) and rewrite src/keys.json
//   node content/tools/build-stage1.mjs <c|cpp|py> --fresh                  bypass the compile/result cache for this build
// c and cpp (E8): every code example is compiled and run on the WebAssembly clang the learner's browser runs
// (content/tools/crun.mjs): warning-free under -Wall -Wextra -Wpedantic -Wshadow, C also under -std=c17 AND -std=c23 (unless
// the code pins `// std=`), a per-run timeout that kills the worker. A predict_output question carries `verify: {}` (no
// `output`): the build runs the program twice, requires identical output, and records it in content/<track>/src/keys.json
// (filled keys; the pack keeps answerKey null, the browser grades against a real run). Progress lines go to stdout.
// py: every code example runs on Pyodide (CPython 3.14 on WebAssembly, content/tools/pyrun.mjs), the engine the learner's browser
// runs, in a fresh instance: exit 0 and silent on stderr unless the spec says otherwise (`verify: { output, exit, error: { type },
// stderr, stdin, args }`, see verify.mjs). A predict_output question carries `verify: {}`; the build runs it under three hash
// seeds, requires identical output, and records it in content/py/src/keys.json (pack answerKey stays null, as for c/cpp).
// react: every code example (lesson snippet, explain/watch/gotcha code) is rendered on React's development build in jsdom
// (content/tools/reactrun.mjs, the same transform and mount contract as the browser frame) and must run without an uncaught
// error or a React warning unless its `verify` says so (`verify: { texts, output, error, warns, allowWarnings, actions, files }`,
// see verify.mjs). predict_output states its key in `verify.output` (the console.log lines), like JS, and is graded in the app
// by a real run in the learner's browser.
// rust: every code example is compiled and run with the pinned native rustc (content/tools/rustrun.mjs; Rust does not run in the
// browser, so the app shows these recorded runs): warning-free unless the spec says otherwise, exit 0 and silent on stderr unless
// it says `panic`, `exit` or `stderr`; a step meant not to compile says expectCompileError: { code: 'E0382', line? } and its
// recorded run keeps rustc's rendered messages. A predict_output question carries `verify: {}`; the build compiles it once, runs it
// three times (HashMap order is seeded per process), requires identical output and records it in content/rust/src/keys.json.
// INKLING_CONTENT_ROOT=<dir> builds from <dir>/<track>/ instead of content/<track>/ (the content vitest uses fixtures).
//
// Sources: content/<track>/src/stage1/<group>.mjs, each `export default [{ concept, lesson?, questions: [4–8] }]`.
// M10: content/<track>/src/chapters.mjs sets the chapters, the concept order and new concepts (a new concept's lesson
// text comes from its entry's `lesson`); lesson steps come from `lesson.steps` or content/<track>/src/steps/*.mjs
// (`export default { [conceptId]: steps }`) and are verified like questions (JS "watch" steps record a trace).
// The build replaces every Stage 1 question and each lesson's questionIds (and any lesson overrides) in
// content/<track>/pack.json, leaving concepts, Stage 2–4 questions, issues and repoIds untouched. `verify` and `key`
// never reach the pack. Fails (exit 1) on any structural problem or verification mismatch.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { check, codeLines, codeOf, fillBlanks, replaceLine, withCode } from './verify.mjs';
import { DEFAULT_STD, docsCheck, formatDiagnostic, runStable, stdFromSource, stopC, toolchain } from './crun.mjs';
import { prewarm as prewarmPy, runStable as runStablePy, stopPy, toolchain as pyToolchain } from './pyrun.mjs';
import { runStable as runStableRust, stopRust, toolchain as rustToolchain } from './rustrun.mjs';
import { runSql, stopCluster } from './sqlrun.mjs';
import { runSnippet } from './jsrun.mjs';
import { recordTrace } from './trace.mjs';
import { CHECK_KEYS, checkCountProblem } from './checkcap.mjs';
import { FENCE, REACT_FENCES, STAGE1_TRACKS, TRACKS, codeLineLimit, hasRuntime, isNative, isPython, isReact, isRust, usageTracks } from './tracks.mjs';
import { outcomeOf } from './verify.mjs';
import { toolchain as reactToolchain } from './reactrun.mjs';

const root = process.env.INKLING_CONTENT_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const track = args[0];
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const reverify = args.includes('--reverify');
const refill = args.includes('--refill');
const dryRun = args.includes('--dry-run') || only !== null || reverify;
if (args.includes('--fresh') || reverify) process.env.INKLING_C_FRESH = '1';
if (!STAGE1_TRACKS.includes(track)) {
  console.error(`usage: build-stage1.mjs <${usageTracks(STAGE1_TRACKS)}> [--only <group>] [--dry-run] [--reverify] [--refill] [--fresh]`);
  process.exit(2);
}
if ((reverify || refill) && !hasRuntime(track)) {
  console.error('--reverify and --refill are for the c, cpp, py and rust tracks (filled predict-output keys)');
  process.exit(2);
}
// `native`: the track runs code on a downloadable runtime (c, cpp: clang; py: Pyodide), so keys are filled by real runs and every example runs.
const native = hasRuntime(track);
const py = isPython(track);
const react = isReact(track);
const rs = isRust(track);
const tool = py ? pyToolchain : rs ? rustToolchain : toolchain;
if (rs && !rustToolchain.ok) {
  console.error(`rust: ${rustToolchain.problem}`);
  process.exit(2);
}
if (py) prewarmPy();
const LINE_CAP = codeLineLimit(track);
const t0 = Date.now();
/** Progress line for the runtime tracks (a full build takes minutes: no silence). */
const progress = (msg) => {
  if (!native) return;
  const sec = Math.round((Date.now() - t0) / 1000);
  console.log(`[${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}] ${msg}`);
};

const EDITOR_FREE = ['mcq', 'multi_select', 'short_answer', 'fill_blank', 'spot_error', 'predict_output'];
const BANNED = [/all of the above/i, /none of the above/i, /follow each statement/i, /which statements about the code are true/i];
const KEYS = CHECK_KEYS;

const packPath = join(root, track, 'pack.json');
const pack = JSON.parse(readFileSync(packPath, 'utf8'));
const problems = [];
const warnings = [];
const report = []; // { id, type, method, detail }
const reasoning = []; // { id, text }
const problem = (at, msg) => problems.push(`${at}: ${msg}`);
// Native tracks: filled predict-output keys (src/keys.json), docs-verified checks (UNVERIFIED.json), run counters.
const keysPath = join(root, track, 'src', 'keys.json');
const unverifiedPath = join(root, track, 'UNVERIFIED.json');
const storedKeys = existsSync(keysPath) ? JSON.parse(readFileSync(keysPath, 'utf8')).keys ?? {} : {};
const filledKeys = {}; // { [question id]: { code: sha, std, output } } written at the end
const keyDiffs = [];
const unverified = []; // { id, docs, claim }
const stats = { runs: 0, cached: 0, compileMs: 0, runMs: 0 };
const shaOf = (...parts) => createHash('sha1').update(parts.join('\u0000')).digest('hex').slice(0, 12);

// ---- chapters (M10): chapter list, concept order, new concepts ----
const chaptersPath = join(root, track, 'src', 'chapters.mjs');
const chapterSrc = existsSync(chaptersPath) ? await import(pathToFileURL(chaptersPath).href) : null;
if (chapterSrc) {
  const byId = new Map(pack.concepts.map((c) => [c.id, c]));
  const listed = new Set(chapterSrc.concepts.map((c) => c.id));
  for (const c of pack.concepts) if (c.stage === 1 && !listed.has(c.id)) problem('chapters', `Stage 1 concept ${c.id} is in no chapter`);
  const chapterNs = new Set(chapterSrc.chapters.map((h) => h.n));
  const stage1 = chapterSrc.concepts.map((src) => {
    if (!chapterNs.has(src.chapter)) problem('chapters', `${src.id}: unknown chapter ${src.chapter}`);
    const old = byId.get(src.id);
    if (!old && !src.new) problem('chapters', `${src.id}: not in the pack (mark new concepts with new: true)`);
    // A new concept already in the pack from an earlier build has its chapter; one without is an older concept.
    if (old && src.new && old.chapter === undefined) problem('chapters', `${src.id}: marked new but already in the pack`);
    const base = old ?? { id: src.id, language: track, title: src.title, prerequisites: [], stage: 1 };
    const c = { ...base, ...(src.title ? { title: src.title } : {}), ...(src.prerequisites ? { prerequisites: src.prerequisites } : {}), chapter: src.chapter };
    if (src.buildsOn?.length) c.buildsOn = src.buildsOn;
    else delete c.buildsOn;
    return c;
  });
  // Prerequisites must come earlier in the order (a chapter never waits on a later one).
  const pos = new Map(stage1.map((c, i) => [c.id, i]));
  for (const c of stage1)
    for (const p of [...c.prerequisites, ...(c.buildsOn ?? [])])
      if (!pos.has(p)) problem('chapters', `${c.id}: unknown prerequisite ${p}`);
      else if (pos.get(p) > pos.get(c.id)) problem('chapters', `${c.id}: prerequisite ${p} comes later`);
  pack.chapters = chapterSrc.chapters.map((h) => {
    // `needs`: chapters 0..upTo of another track to do first (suggested, never locking).
    if (h.needs && !(TRACKS.includes(h.needs.language) && h.needs.language !== track && Number.isInteger(h.needs.upTo) && h.needs.upTo >= 0))
      problem('chapters', `chapter ${h.n}: needs { language (another track), upTo }`);
    return { stage: 1, n: h.n, title: h.title, blurb: h.blurb, ...(h.needs ? { needs: h.needs } : {}) };
  });
  pack.concepts = [...stage1, ...pack.concepts.filter((c) => c.stage !== 1)];
}
const conceptIds = new Set(pack.concepts.map((c) => c.id));
const srcDir = join(root, track, 'src', 'stage1');
const groups = readdirSync(srcDir)
  .filter((f) => f.endsWith('.mjs'))
  .map((f) => f.replace(/\.mjs$/, ''))
  .filter((g) => !only || g === only)
  .sort();
if (only && !groups.length) {
  console.error(`no ${srcDir}/${only}.mjs`);
  process.exit(2);
}

const entries = [];
for (const g of groups) {
  const mod = await import(pathToFileURL(join(srcDir, `${g}.mjs`)).href + `?t=${Date.now()}`);
  if (!Array.isArray(mod.default)) problem(g, 'default export must be an array');
  else for (const e of mod.default) entries.push({ group: g, ...e });
}

const seen = new Set();
for (const e of entries) {
  if (e.snippetRuns === false && e.concept !== 'js-modules') problem(e.group, `snippetRuns: false is only allowed for js-modules`);
  if (e.snippetRuns === false && !e.lesson?.verify) problem(e.group, `${e.concept}: a non-running snippet needs lesson.verify ({ files, driver, output })`);
  if (!conceptIds.has(e.concept)) problem(e.group, `unknown concept ${e.concept}`);
  if (seen.has(e.concept)) problem(e.group, `concept ${e.concept} authored twice`);
  seen.add(e.concept);
}
if (!only) for (const c of pack.concepts) if (!seen.has(c.id)) problem('pack', `concept ${c.id} has no Stage 1 source`);

const suffixOf = (conceptId) => conceptId.replace(new RegExp(`^${track}-`), '');
const stripCode = (prompt) => prompt.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// ---- structure ----
const COMPILER_WORDING = /\b(?:error|warning):|implicit declaration|undeclared identifier|use of undeclared|expected ['"‘]?[;)\]}]|incompatible pointer|undefined reference|undefined symbol/i;
/** c / cpp: fence tag, compiler wording a learner would have to type, blank-marker collisions, nondeterminism and stdin in predict code. */
function nativeLint(q, at) {
  const prompt = q.prompt ?? '';
  for (const m of prompt.matchAll(/```([^\n]*)\n/g))
    if (m[1] !== '' && m[1] !== FENCE[track]) problem(at, `fence tag \`${m[1]}\`: write \`\`\`${FENCE[track]} (never \`\`\`c++)`);
  if (q.type === 'short_answer' && (q.answerKey?.accept ?? []).some((a) => COMPILER_WORDING.test(a)))
    problem(at, 'accepted answers must not be compiler messages (they differ between clang versions): ask for a line, a kind of error, or use mcq');
  const code = codeOf(prompt) ?? '';
  if (q.type === 'fill_blank' && /\w_{3,}|_{3,}\w/.test(code)) problem(at, 'an identifier with 3+ underscores touches a blank marker (___): rename it');
  if (q.type === 'predict_output') {
    if (/\b(?:scanf|fscanf|sscanf_s|gets|fgets|getchar|getc|fgetc|getline|fread|cin)\b/.test(code)) problem(at, 'predict_output code must not read stdin (lessons run without input)');
    if (/\b(?:rand|srand|time|clock|getenv|random|arc4random|clock_gettime|gettimeofday)\s*\(|%p|__DATE__|__TIME__|\bthis_thread\b|\bchrono::\w*_clock\b|\bstd::random_device\b/.test(code))
      problem(at, 'predict_output code must be deterministic: no rand/time/clock/getenv, %p or printed addresses');
    if (/\b(?:abort|raise|assert)\s*\(|\bsizeof\s*\(\s*(?:long|void\s*\*|size_t|ptrdiff_t|intptr_t|long\s+double)\b/.test(code))
      warnings.push(`${at}: predict_output depends on the 32-bit runner (sizeof long/pointer, abort/assert): fine only if the question says "on the Inkling runner"`);
  }
}

// py: accepted answers must not be traceback or exception-message lines (the wording changes between Python versions).
const TRACEBACK_WORDING = /Traceback \(most recent call last\)|File ".+", line \d+|^\s*\w*(?:Error|Exception|Warning|Exit): \S/m;
// py: nothing a predict_output program prints may depend on the run (clock, randomness, addresses, hash seed, environment).
const PY_NONDETERMINISTIC =
  /\b(?:import\s+(?:random|secrets|uuid)\b|from\s+(?:random|secrets|uuid|time)\s+import\b|random\.|secrets\.|uuid\d\s*\(|time\.(?:time|time_ns|perf_counter|perf_counter_ns|monotonic|process_time|localtime|gmtime|ctime|strftime|asctime)\b|datetime\.(?:now|today|utcnow)|date\.today|time\.(?:timezone|altzone|tzname|mktime)\b|\.astimezone\(\s*\)|fromtimestamp\((?![^)]*tz)|os\.(?:environ|getenv|urandom|getpid|getcwd|listdir|getlogin)|object\s*\(\s*\)|(?<![\w.])id\s*\(|(?<![\w.])hash\s*\()/;
// react: nothing a predict_output program prints may depend on the run (time, randomness, timers racing React's scheduler).
const REACT_NONDETERMINISTIC = /\bMath\.random\b|\bDate\.now\b|\bnew Date\s*\(\s*\)|\bperformance\.now\b|\bcrypto\.|\bsetInterval\s*\(|\brequestAnimationFrame\s*\(/;
/** react: fence tags, React's warning wording in short answers, blank-marker collisions, nondeterminism in predict code. */
function reactLint(q, at) {
  const prompt = q.prompt ?? '';
  for (const m of prompt.matchAll(/```([^\n]*)\n/g))
    if (m[1] !== '' && !REACT_FENCES.includes(m[1])) problem(at, `fence tag \`${m[1]}\`: write \`\`\`jsx (or \`\`\`tsx for TypeScript)`);
  if (q.type === 'short_answer' && (q.answerKey?.accept ?? []).some((a) => /Each child in a list|Uncaught|react\.dev\/(?:link|errors)/i.test(a)))
    problem(at, 'accepted answers must not be React warning or error text (it changes between React versions): ask for the prop, the line or the hook, or use mcq');
  const code = codeOf(prompt) ?? '';
  if (q.type === 'fill_blank' && /\w_{3,}|_{3,}\w/.test(code)) problem(at, 'an identifier with 3+ underscores touches a blank marker (___): rename it');
  if (q.type === 'predict_output') {
    const bad = REACT_NONDETERMINISTIC.exec(code);
    if (bad) problem(at, `predict_output code must be deterministic: no ${bad[0].trim()} (time, randomness and repeating timers change between runs)`);
    // Suspense and transitions: how many times a component renders while it suspends or yields differs between the browser's
    // scheduler and Node's (measured 2026-11-10: a component that suspends on a 30 ms promise logs twice in Chromium, once in Node).
    // What they finally show is the same, so teach them with `texts` checks, never with predicted console lines.
    const conc = /\b(?:Suspense|use\s*\(|lazy\s*\(|useTransition|startTransition|useDeferredValue|useOptimistic|useActionState|Activity|ViewTransition)\b/.exec(code);
    if (conc) problem(at, `predict_output must not use ${conc[0].replace(/\s*\($/, '')}: render counts around Suspense and transitions differ between the browser and the build; check what is shown (verify texts) instead`);
    if (/\bsetTimeout\s*\(/.test(code)) warnings.push(`${at}: predict_output uses setTimeout: the browser waits for ${'400'} ms of quiet, so a timer longer than that may print after the run is graded`);
    if (/\buseId\s*\(/.test(code)) warnings.push(`${at}: predict_output prints useId()? its format changes between React versions`);
  }
}

/** py: fence tag, traceback wording in short answers, blank-marker collisions, nondeterminism and stdin in predict code. */
function pyLint(q, at) {
  const prompt = q.prompt ?? '';
  for (const m of prompt.matchAll(/```([^\n]*)\n/g))
    if (m[1] !== '' && m[1] !== FENCE[track]) problem(at, `fence tag \`${m[1]}\`: write \`\`\`${FENCE[track]} (never \`\`\`py or python3)`);
  if (q.type === 'short_answer' && (q.answerKey?.accept ?? []).some((a) => TRACEBACK_WORDING.test(a)))
    problem(at, 'accepted answers must not be traceback or exception-message lines (the wording differs between Python versions): ask for the exception type, a line number, or use mcq');
  const code = codeOf(prompt) ?? '';
  if (q.type === 'fill_blank' && /\w_{3,}|_{3,}\w/.test(code)) problem(at, 'an identifier with 3+ underscores touches a blank marker (___): rename it');
  if (q.type === 'predict_output') {
    if (/\binput\s*\(|\bsys\.stdin\b|\bfileinput\b/.test(code)) problem(at, 'predict_output code must not read stdin (lessons run without input)');
    const bad = PY_NONDETERMINISTIC.exec(code);
    if (bad) problem(at, `predict_output code must be deterministic: no ${bad[0].trim()} (random, time, datetime.now, id(), hash(), os.environ, uuid, secrets and addresses change between runs)`);
    if (/\bset\s*\(|\{\s*(?:'[^']*'|"[^"]*")\s*(?:,\s*(?:'[^']*'|"[^"]*")\s*)+\}/.test(code) && /['"]/.test(code))
      warnings.push(`${at}: predict_output builds a set of strings: its print order changes with the hash seed (fine only if the code sorts it or prints a single element)`);
    if (/\b(?:threading|subprocess|socket|multiprocessing)\b/.test(code)) warnings.push(`${at}: predict_output uses threads, processes or sockets, which the runner cannot start`);
  }
}

// rust: accepted answers must not be compiler message text (the wording changes between rustc versions); error codes (E0382),
// line numbers and lint names are stable and fine.
const RUSTC_WORDING = /^(?:error|warning)(?:\[E\d{4}\])?:|\bcannot (?:borrow|move|assign)\b|\bborrow of moved value\b|\bdoes not live long enough\b|\bmismatched types\b|\bpanicked at\b/i;
const RUST_NONDETERMINISTIC = /\b(?:std::time|Instant::now|SystemTime|thread_rng|rand::|RandomState|std::env::(?:var|vars|args)|env::var|process::id)\b|\{:p\}|\{:#p\}|as \*const|addr_of!/;
/** rust: fence tag, compiler wording in short answers, blank-marker collisions, nondeterminism and stdin in predict code. */
function rustLint(q, at) {
  const prompt = q.prompt ?? '';
  for (const m of prompt.matchAll(/```([^\n]*)\n/g))
    if (m[1] !== '' && m[1] !== FENCE[track]) problem(at, `fence tag \`${m[1]}\`: write \`\`\`${FENCE[track]} (never \`\`\`rs)`);
  if (q.type === 'short_answer' && (q.answerKey?.accept ?? []).some((a) => RUSTC_WORDING.test(a)))
    problem(at, 'accepted answers must not be compiler or panic message text (the wording differs between rustc versions): ask for the error code (E0382), a line, a lint name, or use mcq');
  const code = codeOf(prompt) ?? '';
  if (q.type === 'fill_blank' && /\w_{3,}|_{3,}\w/.test(code)) problem(at, 'an identifier with 3+ underscores touches a blank marker (___): rename it');
  if (q.type === 'predict_output') {
    if (/\bstdin\s*\(|\bread_line\b|\bio::stdin\b/.test(code)) problem(at, 'predict_output code must not read stdin (lessons run without input)');
    const bad = RUST_NONDETERMINISTIC.exec(code);
    if (bad) problem(at, `predict_output code must be deterministic: no ${bad[0]} (time, randomness, the environment and addresses change between runs)`);
    if (/\bHash(?:Map|Set)\b/.test(code) && /\bfor\b[^\n]*\bin\b|\.(?:iter|keys|values|into_iter|drain)\s*\(|\{:\??#?\?\}/.test(code))
      warnings.push(`${at}: predict_output iterates or prints a HashMap/HashSet: its order changes from run to run (fine only if it sorts, uses a BTreeMap, or looks up single keys)`);
    if (/\bthread::spawn\b|\bthread::scope\b/.test(code)) warnings.push(`${at}: predict_output starts threads: the printed order must not depend on scheduling (join before printing, or send results through a channel in a fixed order)`);
  }
}

function lint(e, q, lesson, at) {
  if (!KEYS.includes(q.key)) problem(at, `key must be one of ${KEYS.join(', ')}`);
  if (!EDITOR_FREE.includes(q.type)) problem(at, `type ${q.type} is not allowed in Stage 1`);
  if (q.type === 'predict_output' && !native && track !== 'js' && !react) problem(at, `predict_output needs a runner (${track} has none in the app)`);
  if (react) reactLint(q, at);
  else if (py) pyLint(q, at);
  else if (rs) rustLint(q, at);
  else if (native) nativeLint(q, at);
  if (typeof q.prompt !== 'string' || q.prompt.trim().length < 10) problem(at, 'prompt missing');
  for (const re of BANNED) if (re.test(q.prompt ?? '') || (q.choices ?? []).some((c) => re.test(c))) problem(at, `banned wording ${re}`);
  if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 5) problem(at, 'difficulty 1–5');
  if (!Array.isArray(q.hints) || q.hints.length > 3 || q.hints.some((h) => typeof h !== 'string' || h.trim().length < 8))
    problem(at, 'hints: [] or up to 3 specific strings');
  const code = codeOf(q.prompt ?? '');
  if ((q.prompt ?? '').split('```').length - 1 > 2) problem(at, 'at most one fenced code block');
  // js-modules is the one JS lesson whose snippet is a two-file listing (decided 2026-10-13): no Predict-then-run.
  if (track === 'js' && q.key === 'a' && e.snippetRuns === false) {
    if (q.type === 'predict_output') problem(at, 'snippetRuns: false, so question a cannot predict the snippet');
  } else if (track === 'js' && q.key === 'a') {
    if (q.type !== 'predict_output' || code !== undefined) problem(at, 'JS question a predicts the lesson snippet: predict_output without its own code');
  } else if (q.type === 'predict_output' && code === undefined) problem(at, 'predict_output needs its own fenced code (only question a uses the snippet)');
  if ((q.type === 'spot_error' || q.type === 'fill_blank') && code === undefined) problem(at, `${q.type} needs its own fenced code`);
  switch (q.type) {
    case 'mcq':
      if (!Array.isArray(q.choices) || q.choices.length < 3 || q.choices.length > 5) problem(at, 'mcq needs 3–5 choices');
      if (!Number.isInteger(q.answerKey?.correct) || q.answerKey.correct < 0 || q.answerKey.correct >= (q.choices?.length ?? 0)) problem(at, 'mcq answerKey.correct out of range');
      break;
    case 'multi_select': {
      const c = q.answerKey?.correct;
      if (!Array.isArray(q.choices) || q.choices.length < 4 || q.choices.length > 6) problem(at, 'multi_select needs 4–6 choices');
      if (!Array.isArray(c) || c.length < 2 || new Set(c).size !== c.length || c.some((i) => !Number.isInteger(i) || i < 0 || i >= (q.choices?.length ?? 0)))
        problem(at, 'multi_select answerKey.correct: ≥ 2 distinct indexes in range');
      else if ((q.choices?.length ?? 0) - c.length < 2) warnings.push(`${at}: multi_select has fewer than 2 wrong choices`);
      break;
    }
    case 'short_answer':
      if (!Array.isArray(q.answerKey?.accept) || !q.answerKey.accept.length || !['exact', 'text', 'number'].includes(q.answerKey.match))
        problem(at, "short_answer answerKey { accept: string[], match: 'exact'|'text'|'number' }");
      else if (q.answerKey.match === 'number' && q.answerKey.accept.some((x) => Number.isNaN(Number(x)))) problem(at, 'number match needs numeric accepts');
      break;
    case 'fill_blank': {
      const n = (code ?? '').match(/_{3,}/g)?.length ?? 0;
      if (!Array.isArray(q.answerKey?.blanks) || q.answerKey.blanks.length !== n || n === 0 || q.answerKey.blanks.some((b) => !Array.isArray(b) || !b.length))
        problem(at, `fill_blank: ${n} blank(s) in the code, answerKey.blanks must match`);
      break;
    }
    case 'spot_error':
      if (!Array.isArray(q.answerKey?.lines) || !q.answerKey.lines.length) problem(at, 'spot_error answerKey { lines: [n] }');
      else if (code !== undefined && q.answerKey.lines.some((l) => l < 1 || l > codeLines(code).length)) problem(at, 'spot_error line outside the code');
      break;
    case 'predict_output':
      if (q.answerKey !== undefined && q.answerKey !== null) problem(at, 'predict_output answerKey must be null (or omitted)');
      break;
  }
  if (!q.verify || typeof q.verify !== 'object') problem(at, 'verify missing');
  // Engine error text differs between browsers (V8 vs JavaScriptCore): a learner must never have to type it.
  if (q.type === 'predict_output' && !native && /Uncaught|Error:/.test(q.verify?.output ?? '')) problem(at, 'predicted output must not contain an uncaught error');
  if (q.type === 'short_answer' && (q.answerKey?.accept ?? []).some((a) => /is not (defined|a function)|Cannot read propert/.test(a)))
    problem(at, 'accepted answers must not be engine error messages');
}

// ---- c / cpp: what the run produced, stored for the lesson "Run" UI; text that states output ----
/** { std, exit, stdout?, diagnostics? }: the run's standard, exit code, stdout (cut at 2000 chars), and compile diagnostics (kept when the step is meant not to compile). */
function runInfo(n) {
  if (rs) {
    const cut = (s) => (s.length > 4000 ? s.slice(0, 4000) : s);
    const diag = [...n.compileErrors, ...n.warnings].map((d) => ({ line: d.line, col: d.col, severity: d.severity, message: d.message, ...(d.code ? { code: d.code } : {}) }));
    return {
      std: rustToolchain.label,
      exit: n.exitCode,
      ...(n.stdout ? { stdout: cut(n.stdout) } : {}),
      ...(n.stderr ? { stderr: cut(n.stderr) } : {}),
      ...(diag.length ? { diagnostics: diag } : {}),
      ...(n.diagnosticsText ? { compiler: cut(n.diagnosticsText) } : {}),
    };
  }
  if (py) return { std: `python${pyToolchain.python.split('.').slice(0, 2).join('.')}`, exit: n.exitCode, ...(n.stdout ? { stdout: n.stdout.length > 2000 ? n.stdout.slice(0, 2000) : n.stdout } : {}), ...(n.stderr ? { stderr: n.stderr.length > 2000 ? n.stderr.slice(0, 2000) : n.stderr } : {}) };
  const diag = [...n.compileErrors, ...n.warnings].map((d) => ({ line: d.line, col: d.col, severity: d.severity, message: d.message }));
  return {
    std: n.std,
    exit: n.exitCode,
    ...(n.stdout ? { stdout: n.stdout.length > 2000 ? n.stdout.slice(0, 2000) : n.stdout } : {}),
    ...(diag.length ? { diagnostics: diag } : {}),
  };
}
const STATES_OUTPUT = /\b(?:prints?|printed|outputs?|displays?)\s*(?:is|:)?\s*`([^`\n]+)`/gi;
/** Prose such as "prints `42`" must match what the code prints (the build fails otherwise). A step can opt out with skipOutputText. */
function statesOutput(at, text, n, spec) {
  if (spec?.skipOutputText || !n || n.compileErrors?.length) return;
  const flat = n.stdout.replace(/\s+/g, ' ');
  for (const m of text.matchAll(STATES_OUTPUT)) {
    const literal = m[1].replace(/^["']|["']$/g, '').replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();
    if (literal && !flat.includes(literal)) problem(at, `the text says it prints \`${m[1]}\`, but the code prints ${JSON.stringify(n.stdout.length > 80 ? n.stdout.slice(0, 77) + '…' : n.stdout)}`);
  }
}

// ---- verification ----
const EXEC = py ? 'execution (Pyodide)' : rs ? 'execution (rustc, native)' : native ? 'execution (wasm32)' : react ? 'execution (React, jsdom)' : 'execution';
function countRun(r) {
  const n = r?.got?.native;
  if (!n) return;
  stats.runs++;
  if (n.cached) stats.cached++;
  stats.compileMs += n.ms.compile ?? n.ms.load ?? 0;
  stats.runMs += n.ms.run;
}
/** A docs-verified check: not run; needs a link and the documented claim; listed in UNVERIFIED.json. */
function docsOk(at, label, spec) {
  const d = docsCheck(spec);
  for (const x of d.problems) problem(at, `${label}: ${x}`);
  unverified.push({ id: at.split(' ')[0], docs: spec.docs, claim: spec.claim });
  return { ok: true, got: { docs: true }, why: null };
}
/**
 * predict_output on c / cpp: the key is not written in the source. `verify: {}` (or `output: null`): run the program twice on
 * the WASM engine, require a clean compile and identical output, fill the key into src/keys.json. `verify.output` (a string)
 * states the output and must equal the run. With a stored key and the same code, a different output is a failure (--refill accepts it).
 */
async function fillOrCheckKey(q, v, code, at) {
  const { code: _c, ...rest } = v;
  const spec = { ...Object.fromEntries(Object.entries(rest).filter(([k]) => !['output', 'reasoning'].includes(k))), code };
  if (spec.stdin !== undefined) problem(at, 'predict_output must not use stdin (lessons run without input)');
  const std = py ? 'python' : rs ? 'rust' : (stdFromSource(code) ?? DEFAULT_STD[track]);
  const stable = await (py ? runStablePy : rs ? runStableRust : runStable)({ ...spec, lang: track }, { fresh: process.env.INKLING_C_FRESH === '1' });
  countRun({ got: { native: stable.first } });
  if (stable.second) countRun({ got: { native: stable.second } });
  const first = await check(track, { ...spec, ...(typeof v.output === 'string' ? { output: v.output } : { exit: 0 }) });
  if (!first.ok) return problem(at, `predicted output: ${first.why}`);
  if (!stable.stable) return problem(at, `predicted output is not stable between two runs (${JSON.stringify(stable.first.stdout)} vs ${JSON.stringify(stable.second.stdout)}): nondeterministic${py ? ' (the order of a set of strings, hash(), id(), time, random?)' : rs ? ' (HashMap/HashSet order, threads, time?)' : ' or stdin-dependent'}`);
  const out = stable.first.stdout;
  if (out.trim() === '') return problem(at, 'the program prints nothing: nothing to predict');
  if (typeof v.output === 'string') return { method: EXEC, detail: 'output matches the run (stated in the source)' };
  const sha = shaOf(code, std, JSON.stringify(spec.defines ?? []), JSON.stringify(spec.flags ?? []));
  const old = storedKeys[q.id];
  filledKeys[q.id] = py || rs ? { code: sha, output: out } : { code: sha, std, output: out };
  if (old && old.code === sha && old.output !== out) {
    keyDiffs.push({ id: q.id, was: old.output, now: out });
    if (!refill) return problem(at, `the filled key changed with the same code: stored ${JSON.stringify(old.output)}, the run now prints ${JSON.stringify(out)} (the toolchain changed? --refill accepts it)`);
    progress(`refilled ${q.id}`);
  } else if (reverify && !old) return problem(at, 'no filled key stored yet (run the build once without --reverify)');
  return { method: EXEC, detail: `key ${old && old.code === sha ? 'matches the stored key' : 'filled'}: ${JSON.stringify(out.length > 60 ? out.slice(0, 57) + '…' : out)}` };
}
async function verify(q, lesson, at) {
  const v = q.verify ?? {};
  const code = codeOf(q.prompt) ?? (q.type === 'predict_output' ? lesson.snippet : undefined);
  const runs = [];
  const run = async (label, spec, want = true) => {
    if (native && spec.engine === 'docs') return docsOk(at, label, spec);
    const r = await check(track, spec);
    countRun(r);
    runs.push(label);
    if (r.ok !== want) problem(at, want ? `${label}: ${r.why}` : `${label}: the faulty code already gives the intended result`);
    return r;
  };
  if (native && v.docs !== undefined) {
    // Docs-verified (not run): the key must be stored in the source; nothing is filled.
    if (q.type === 'predict_output' && typeof v.output !== 'string') return problem(at, 'a docs-verified predict_output stores its output in verify.output');
    docsOk(at, 'docs', { ...v, engine: 'docs' });
    return { method: 'docs-verified (not run)', detail: v.docs };
  }
  if (q.type === 'predict_output' && native) return fillOrCheckKey(q, v, code, at);
  if (q.type === 'predict_output' && react) {
    // React: the key is the console.log lines of a real render (the learner's browser runs the same code); it must print something.
    if (typeof v.output !== 'string') return problem(at, 'verify.output (the exact console.log lines) required');
    if (v.output.trim() === '') return problem(at, 'the program prints nothing: nothing to predict');
    const { output, reasoning: _r, ...ctx } = v;
    await run('predicted output', withCode(track, { ...ctx, output }, code));
    return { method: EXEC, detail: 'output matches the run' };
  }
  if (q.type === 'predict_output') {
    if (typeof v.output !== 'string') return problem(at, 'verify.output (the exact printed output) required');
    await run('predicted output', { code, output: v.output });
    return { method: 'execution', detail: 'output matches the run' };
  }
  if (q.type === 'spot_error') {
    const { fix, intended, ...ctx } = v;
    if (!fix || !Number.isInteger(fix.line) || typeof fix.text !== 'string') return problem(at, 'verify.fix { line, text } required');
    if (intended === undefined) return problem(at, 'verify.intended required');
    if (!q.answerKey.lines.includes(fix.line)) problem(at, `answerKey.lines must include the fixed line ${fix.line}`);
    const expect = typeof intended === 'string' ? { output: intended } : intended;
    // Rust: a warning (a Clippy lint) is a legitimate fault, so the faulty original keeps the strict warning check.
    await run('original code', withCode(track, { ...ctx, ...expect, ...(native && !rs ? { allowWarnings: true } : {}) }, code), false);
    await run(`fixed line ${fix.line}`, withCode(track, { ...ctx, ...expect }, replaceLine(code, fix.line, fix.text)));
    return { method: EXEC, detail: `faulty ≠ intended; line ${fix.line} fixed = intended` };
  }
  if (q.type === 'fill_blank') {
    const blanks = q.answerKey.blanks;
    const base = blanks.map((b) => b[0]);
    const { ...ctx } = v;
    await run('first accepted answers', withCode(track, ctx, fillBlanks(code, base)));
    let alts = 0;
    for (let i = 0; i < blanks.length; i++)
      for (const alt of blanks[i].slice(1)) {
        alts++;
        await run(`blank ${i + 1} = ${JSON.stringify(alt)}`, withCode(track, ctx, fillBlanks(code, base.map((b, j) => (j === i ? alt : b)))));
      }
    return { method: EXEC, detail: `filled code gives the expected result${alts ? ` (+${alts} alternative answers)` : ''}` };
  }
  // mcq, multi_select, short_answer: SvelteKit behaviour checked in a real SvelteKit app (verify.kit: see
  // content/svelte/verification/sveltekit/verify.mjs, which writes results.json), or checks and/or reasoning
  if (v.kit) {
    const file = join(root, 'svelte', 'verification', 'sveltekit', 'results.json');
    const r = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).results?.[q.id] : undefined;
    if (!r) return problem(at, 'verify.kit: no result in svelte/verification/sveltekit/results.json (run its verify.mjs)');
    const key = q.type === 'mcq' ? q.choices.map((_, i) => i === q.answerKey.correct) : q.choices.map((_, i) => q.answerKey.correct.includes(i));
    if (!r.pass || JSON.stringify(r.observed) !== JSON.stringify(key)) return problem(at, `verify.kit: the SvelteKit run observed ${JSON.stringify(r.observed)}`);
    return { method: 'execution (SvelteKit app)', detail: 'every choice observed in a running SvelteKit 3 app' };
  }
  const checks = v.checks ?? [];
  if (!checks.length && !v.reasoning) return problem(at, 'verify.checks (executable) or verify.reasoning required');
  const defaults = track === 'sql' ? { setup: v.setup } : track === 'svelte' || react ? { files: v.files } : {};
  const outs = [];
  for (const [i, c] of checks.entries()) {
    const spec = { ...Object.fromEntries(Object.entries(defaults).filter(([, x]) => x !== undefined)), ...c };
    if ((track === 'svelte' || react) && c.files && v.files) spec.files = { ...v.files, ...c.files };
    const r = await run(`check ${i + 1}`, spec);
    outs.push(...['output', 'text', 'html', 'error', 'logs'].filter((k) => k in c).map((k) => String(c[k]?.type ?? c[k]?.code ?? c[k]?.contains ?? c[k])), ...(c.texts ?? []));
  }
  if (q.type === 'short_answer' && checks.length) {
    // Loose on purpose (a review signal, not a proof): an accepted answer appears as a token in some check's result.
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fold = (s) => (q.answerKey.match === 'exact' ? s : s.replace(/\s+/g, ' ').toLowerCase());
    const tied = q.answerKey.accept.some((a) =>
      q.answerKey.match === 'number'
        ? outs.some((o) => (o.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) ?? []).some((n) => Number(n) === Number(a)))
        : outs.some((o) => new RegExp(`(^|[^\\w])${esc(fold(a.trim()))}($|[^\\w])`).test(fold(o))),
    );
    if (!tied) warnings.push(`${at}: no check output equals an accepted answer (key tied by reasoning only)`);
  }
  if (v.reasoning) reasoning.push({ id: q.id, text: v.reasoning });
  return {
    method: checks.length ? (v.reasoning ? `${EXEC} + reasoning` : EXEC) : 'reasoning',
    detail: checks.length ? `${checks.length} check(s) pass` : 'see reasoning',
  };
}

const suffixOfId = (conceptId) => conceptId.replace(new RegExp(`^${track}-`), '');
for (const e of entries)
  if (!pack.lessons.some((l) => l.conceptId === e.concept) && conceptIds.has(e.concept)) {
    const l = e.lesson ?? {};
    if (!['mentalModel', 'snippet', 'gotcha'].every((k) => typeof l[k] === 'string')) problem(e.group, `${e.concept}: a new concept's lesson needs mentalModel, snippet and gotcha`);
    else pack.lessons.push({ id: `${track}-lesson-${suffixOfId(e.concept)}`, conceptId: e.concept, mentalModel: l.mentalModel, snippet: l.snippet, gotcha: l.gotcha, questionIds: [] });
  }
const lessonsByConcept = new Map(pack.lessons.map((l) => [l.conceptId, l]));
const newQuestions = [];
const promptsSeen = new Map();
const hintsSeen = new Map();
for (const e of entries) {
  const lesson = lessonsByConcept.get(e.concept);
  if (!lesson) {
    problem(e.group, `no lesson for ${e.concept}`);
    continue;
  }
  const override = e.lesson ?? {};
  for (const k of ['mentalModel', 'snippet', 'gotcha']) if (override[k] !== undefined) lesson[k] = override[k];
  if (override.sources !== undefined) {
    if (!Array.isArray(override.sources) || !override.sources.every((x) => typeof x?.title === 'string' && /^https:\/\//.test(x?.url ?? '')))
      problem(e.concept, 'lesson.sources: { title, url (https) }[]');
    else lesson.sources = override.sources;
  }
  if (reverify) {
    // keys only
  } else if (native) {
    // A C, C++ or Python lesson snippet always runs: it compiles warning-free (C: under c17 and c23; Python: silent on stderr), exits 0 and gives its stated output.
    progress(`${e.concept}: snippet`);
    const r = await check(track, withCode(track, override.verify ?? { exit: 0 }, lesson.snippet));
    countRun(r);
    if (!r.ok) problem(`${e.concept} lesson`, `snippet check: ${r.why}`);
    else {
      lesson.run = runInfo(r.got.native);
      statesOutput(`${e.concept} lesson`, `${lesson.mentalModel} ${lesson.gotcha}`, r.got.native, override.verify);
    }
  } else if (react) {
    // A React lesson snippet always renders: no uncaught error and no React warning, unless lesson.verify says otherwise.
    const why = await reactRuns(lesson.snippet, override.verify);
    if (why) problem(`${e.concept} lesson`, `snippet check: ${why}`);
  } else if (override.verify) {
    const r = await check(track, withCode(track, override.verify, lesson.snippet));
    if (!r.ok) problem(`${e.concept} lesson`, `snippet check: ${r.why}`);
  }
  const qs = e.questions ?? [];
  progress(`${e.concept}: ${qs.length} questions`);
  const countProblem = checkCountProblem(qs.length);
  if (countProblem) problem(e.concept, countProblem);
  if (new Set(qs.map((q) => q.type)).size < 2) problem(e.concept, 'at least 2 question types');
  if (new Set(qs.map((q) => q.key)).size !== qs.length) problem(e.concept, 'duplicate keys');
  else if (qs.some((q, i) => q.key !== KEYS[i])) problem(e.concept, `keys must run ${KEYS.slice(0, qs.length).join(', ')} in order`);
  for (let i = 1; i < qs.length; i++) if (qs[i].difficulty < qs[i - 1].difficulty) problem(e.concept, 'difficulty must not decrease from the first question to the last');
  const ids = [];
  for (const src of qs) {
    const id = `${track}-s1-${suffixOf(e.concept)}-${src.key}`;
    const at = `${id} (${e.group})`;
    const q = {
      id,
      conceptIds: [e.concept],
      stage: 1,
      type: src.type,
      prompt: src.prompt,
      ...(src.choices ? { choices: src.choices } : {}),
      answerKey: src.type === 'predict_output' ? null : src.answerKey,
      hints: src.hints ?? [],
      difficulty: src.difficulty,
    };
    lint(e, src, lesson, at);
    const p = stripCode(q.prompt ?? '');
    if (promptsSeen.has(p)) problem(at, `prompt text (without code) repeats ${promptsSeen.get(p)}`);
    promptsSeen.set(p, id);
    for (const h of q.hints) {
      const k = h.trim().toLowerCase();
      if (hintsSeen.has(k)) problem(at, `hint repeats ${hintsSeen.get(k)}: ${JSON.stringify(h)}`);
      hintsSeen.set(k, id);
    }
    if (problems.some((x) => x.startsWith(at))) {
      ids.push(id);
      continue;
    }
    if (reverify && !(native && src.type === 'predict_output')) {
      ids.push(id);
      continue;
    }
    const r = await verify({ ...src, id, answerKey: q.answerKey }, lesson, at);
    if (r) report.push({ id, type: q.type, ...r });
    ids.push(id);
    newQuestions.push(q);
  }
  lesson.questionIds = ids;
}

// ---- lesson steps (M10) ----
const stepsDir = join(root, track, 'src', 'steps');
const stepSources = new Map();
if (existsSync(stepsDir))
  for (const f of readdirSync(stepsDir).filter((n) => n.endsWith('.mjs')).sort()) {
    const mod = await import(pathToFileURL(join(stepsDir, f)).href + `?t=${Date.now()}`);
    for (const [conceptId, steps] of Object.entries(mod.default)) {
      if (stepSources.has(conceptId)) problem(`steps/${f}`, `${conceptId} has steps twice`);
      stepSources.set(conceptId, steps);
    }
  }
// "Learn more" links for lessons whose steps live in steps/ (`export const sources = { [conceptId]: [{ title, url }] }`).
const stepLinks = new Map();
if (existsSync(stepsDir))
  for (const f of readdirSync(stepsDir).filter((n) => n.endsWith('.mjs')).sort()) {
    const mod = await import(pathToFileURL(join(stepsDir, f)).href + `?t=${Date.now()}`);
    for (const [conceptId, links] of Object.entries(mod.sources ?? {})) {
      if (!stepSources.has(conceptId)) problem(`steps/${f}`, `sources for ${conceptId}, which has no steps`);
      if (!Array.isArray(links) || !links.length || links.length > 4 || !links.every((x) => typeof x?.title === 'string' && /^https:\/\//.test(x?.url ?? '')))
        problem(`steps/${f}`, `${conceptId} sources: 1–4 { title, url (https) }`);
      stepLinks.set(conceptId, links);
    }
  }
for (const e of entries) if (e.lesson?.steps) {
  if (stepSources.has(e.concept)) problem(e.group, `${e.concept}: steps in both the entry and steps/`);
  stepSources.set(e.concept, e.lesson.steps);
}
for (const id of stepSources.keys()) if (!conceptIds.has(id)) problem('steps', `unknown concept ${id}`);

/** c / cpp: a step whose example reads input carries it (`verify.stdin`) so the Run UI starts its stdin box with the same text. */
const stdinOf = (st) => (native && typeof st.verify?.stdin === 'string' && st.verify.stdin !== '' ? { stdin: st.verify.stdin } : {});

/** react: null when `code` renders as `spec` says (no spec: without an uncaught error or a React warning), else why not. */
async function reactRuns(code, spec) {
  if (spec) {
    const r = await check(track, withCode(track, spec, code));
    return r.ok ? null : r.why;
  }
  const got = await outcomeOf(track, withCode(track, {}, code));
  if (got.crashed) return `the run failed: ${got.crashed}`;
  if (got.error) return `uncaught error: ${got.error} (give the step verify: { error: '…' } if it is meant to fail)`;
  if (got.warnings?.length) return `React warns: ${JSON.stringify(got.warnings[0].split('\n')[0])} (give the step verify: { warns: '…' } if it is meant to)`;
  return null;
}

/** Code in an explain step runs without an error (or gives its verify spec's result). */
async function stepCodeRuns(at, st) {
  if (react) {
    const why = await reactRuns(st.code, st.verify);
    if (why) problem(at, `code: ${why}`);
    return;
  }
  if (native) {
    // Every native example runs: warning-free, exit 0, unless the step says otherwise (verify: { output, exit, stdin … }) or is
    // meant not to compile (expectCompileError: { line, contains? }).
    progress(`${at}`);
    if (st.verify?.engine === 'docs') {
      // A docs-verified step example (not run): needs a link and a claim, and is listed in UNVERIFIED.json with the checks.
      const d = docsCheck(st.verify);
      for (const x of d.problems) problem(at, `docs: ${x}`);
      unverified.push({ id: at, docs: st.verify.docs, claim: st.verify.claim });
      return;
    }
    if (py && st.expectCompileError) problem(at, 'expectCompileError is for C and C++: a Python example that must fail says verify: { error: { type: \'TypeError\' } }');
    const spec = st.expectCompileError ? { error: st.expectCompileError } : st.verify ?? { exit: 0 };
    const r = await check(track, withCode(track, spec, st.code));
    countRun(r);
    if (!r.ok) problem(at, `code: ${r.why}`);
    else if (r.got.native) {
      statesOutput(at, st.text ?? '', r.got.native, spec);
      return r.got.native;
    }
    return;
  }
  if (st.verify) {
    const r = await check(track, withCode(track, st.verify, st.code));
    if (!r.ok) problem(at, `code: ${r.why}`);
    return;
  }
  if (track === 'js') {
    const out = await runSnippet(st.code);
    if (/(^|\n)Uncaught |SyntaxError/.test(out)) problem(at, `code throws: ${out.split('\n').find((l) => /Uncaught|Error/.test(l))}`);
  } else if (track === 'sql') {
    const r = runSql(st.code);
    if (r.error && !st.allowError) problem(at, `code fails on PostgreSQL: ${r.error}`);
  } else {
    const { compile } = await import('svelte/compiler');
    try {
      compile(st.code, { generate: 'client', filename: 'Step.svelte' });
    } catch (err) {
      problem(at, `code does not compile: ${err.message.split('\n')[0]}`);
    }
  }
}

const stepsVerified = [];
for (const e of entries) {
  const lesson = lessonsByConcept.get(e.concept);
  const src = stepSources.get(e.concept);
  if (!lesson || !src || reverify) continue;
  const at = `${e.concept} steps`;
  const kinds = src.map((st) => st.kind);
  const count = (k) => kinds.filter((x) => x === k).length;
  // A guess comes first, or second after one introductory explain step (Chapter 0 lessons for beginners).
  const g = kinds[0] === 'explain' ? 1 : 0;
  if (kinds[g] !== 'guess') problem(at, 'the first step is a guess (optionally after one intro explain step)');
  if (kinds.at(-1) !== 'recap' || count('recap') !== 1) problem(at, 'the last step is the one recap');
  if (count('explain') < 1 || count('explain') > 6) problem(at, '1–6 explain steps');
  if (count('gotcha') !== 1) problem(at, 'exactly one gotcha step');
  if (count('guess') !== 1) problem(at, 'exactly one guess step');
  const watchable = !(track === 'js' && e.snippetRuns === false);
  if (count('watch') !== (watchable ? 1 : 0)) problem(at, watchable ? 'exactly one watch step' : 'no watch step (the snippet does not run)');
  const out = [];
  for (const [i, st] of src.entries()) {
    const sat = `${at}[${i}] ${st.kind}`;
    for (const k of ['text', 'prompt', 'reveal', 'title']) if (st[k] !== undefined && (typeof st[k] !== 'string' || !st[k].trim())) problem(sat, `${k} must be text`);
    if ((st.text ?? '').length > 700) problem(sat, 'text over 700 characters: split it');
    if (st.code !== undefined && (typeof st.code !== 'string' || codeLines(st.code).length > LINE_CAP)) problem(sat, `code: up to ${LINE_CAP} lines`);
    switch (st.kind) {
      case 'guess': {
        if (!Array.isArray(st.choices) || st.choices.length < 2 || st.choices.length > 4 || !Number.isInteger(st.correct) || st.correct < 0 || st.correct >= st.choices.length)
          problem(sat, 'guess: 2–4 choices and correct index');
        if (!st.reveal) problem(sat, 'guess: reveal text required');
        const prompt = st.code ? `${st.prompt}\n\`\`\`\n${st.code}\n\`\`\`` : st.prompt;
        if (native && st.code && !(st.verify?.checks ?? []).some((c) => c.code === st.code)) await stepCodeRuns(sat, { code: st.code, verify: st.sample ?? { exit: 0 } });
        const r = await verify({ id: `${e.concept}-guess`, type: 'mcq', prompt, choices: st.choices, answerKey: { correct: st.correct }, verify: st.verify }, lesson, sat);
        if (r) stepsVerified.push(`${e.concept} guess: ${r.method}`);
        out.push({ kind: 'guess', prompt: st.prompt, ...(st.code ? { code: st.code } : {}), choices: st.choices, correct: st.correct, reveal: st.reveal });
        break;
      }
      case 'explain':
        if (!st.title || !st.text) problem(sat, 'explain: title and text');
        const runN = st.code ? await stepCodeRuns(sat, st) : undefined;
        // Svelte examples that import other components keep those files, so the lesson preview can mount them.
        const mainFile = st.verify?.as ?? st.verify?.entry ?? (react ? 'App.jsx' : 'App.svelte');
        const extra = (track === 'svelte' || react) && st.verify?.files ? Object.fromEntries(Object.entries(st.verify.files).filter(([n]) => n !== mainFile && !(st.verify.as && n === st.verify.entry))) : null;
        out.push({ kind: 'explain', title: st.title, text: st.text, ...(st.code ? { code: st.code } : {}), ...(extra && Object.keys(extra).length ? { files: extra } : {}), ...(runN ? { run: runInfo(runN) } : {}), ...stdinOf(st) });
        break;
      case 'watch': {
        const code = st.code ?? lesson.snippet;
        const step = { kind: 'watch', text: st.text, ...(st.code ? { code: st.code } : {}), ...stdinOf(st) };
        if (track === 'js') {
          const trace = await recordTrace(code);
          const plain = await runSnippet(code);
          if (trace.output.join('\n') !== plain) problem(sat, 'the recorded trace prints something else than a plain run');
          if (trace.steps.length < 2) problem(sat, 'the trace has fewer than 2 steps');
          step.trace = trace;
          stepsVerified.push(`${e.concept} watch: ${trace.steps.length} steps recorded`);
        } else {
          const n = await stepCodeRuns(sat, { ...st, code });
          if (n) step.run = runInfo(n);
        }
        out.push(step);
        break;
      }
      case 'gotcha':
        const gotchaRun = st.code ? await stepCodeRuns(sat, st) : undefined;
        out.push({ kind: 'gotcha', text: st.text ?? lesson.gotcha, ...(st.code ? { code: st.code } : {}), ...(gotchaRun ? { run: runInfo(gotchaRun) } : {}), ...stdinOf(st) });
        break;
      case 'recap':
        if (!Array.isArray(st.points) || st.points.length < 2 || st.points.length > 4 || st.points.some((x) => typeof x !== 'string' || !x.trim()))
          problem(sat, 'recap: 2–4 points');
        out.push({ kind: 'recap', points: st.points });
        break;
      default:
        problem(sat, `unknown step kind ${st.kind}`);
    }
  }
  lesson.steps = out;
  if (stepLinks.has(e.concept)) lesson.sources = stepLinks.get(e.concept);
}

// ---- primer: reading before lesson 1 (content/<track>/src/primer.mjs) ----
// Explain pages (code run like lesson code), then self-checks (verified like a warm-up guess, never scored), then the
// recap; sources checked like a lesson's.
const primerPath = join(root, track, 'src', 'primer.mjs');
if (existsSync(primerPath) && !only && !reverify) {
  const p = (await import(pathToFileURL(primerPath).href + `?t=${Date.now()}`)).default;
  const at = 'primer';
  for (const k of ['id', 'title', 'blurb']) if (typeof p[k] !== 'string' || !p[k].trim()) problem(at, `${k} must be text`);
  if (p.id !== `${track}-primer`) problem(at, `id must be ${track}-primer`);
  if (!Number.isInteger(p.minutes) || p.minutes < 1) problem(at, 'minutes: whole number ≥ 1');
  if (p.sources !== undefined && !(Array.isArray(p.sources) && p.sources.every((x) => typeof x?.title === 'string' && /^https:\/\//.test(x?.url ?? ''))))
    problem(at, 'sources: { title, url (https) }[]');
  const kinds = (p.steps ?? []).map((st) => st.kind);
  const firstCheck = kinds.indexOf('selfcheck');
  if (kinds.filter((k) => k === 'explain').length < 3) problem(at, 'at least 3 explain pages');
  if (kinds.filter((k) => k === 'selfcheck').length < 3) problem(at, 'at least 3 self-checks');
  if (kinds.at(-1) !== 'recap' || kinds.filter((k) => k === 'recap').length !== 1) problem(at, 'the last step is the one recap');
  if (kinds.some((k, i) => !['explain', 'selfcheck', 'recap'].includes(k) || (k === 'explain' && i > firstCheck && firstCheck >= 0)))
    problem(at, 'explain pages, then self-checks, then the recap');
  const out = [];
  for (const [i, st] of (p.steps ?? []).entries()) {
    const sat = `${at}[${i}] ${st.kind}`;
    if ((st.text ?? '').length > 700) problem(sat, 'text over 700 characters: split it');
    if (st.code !== undefined && (typeof st.code !== 'string' || codeLines(st.code).length > LINE_CAP)) problem(sat, `code: up to ${LINE_CAP} lines`);
    if (st.kind === 'explain') {
      if (!st.title || !st.text) problem(sat, 'explain: title and text');
      const primerRun = st.code ? await stepCodeRuns(sat, st) : undefined;
      out.push({ kind: 'explain', title: st.title, text: st.text, ...(st.code ? { code: st.code } : {}), ...(primerRun ? { run: runInfo(primerRun) } : {}) });
    } else if (st.kind === 'selfcheck') {
      if (!Array.isArray(st.choices) || st.choices.length < 2 || st.choices.length > 4 || !Number.isInteger(st.correct) || st.correct < 0 || st.correct >= st.choices.length)
        problem(sat, 'selfcheck: 2–4 choices and correct index');
      if (!st.reveal) problem(sat, 'selfcheck: reveal text required');
      const prompt = st.code ? `${st.prompt}\n\`\`\`\n${st.code}\n\`\`\`` : st.prompt;
      const r = await verify({ id: `${p.id}-${i}`, type: 'mcq', prompt, choices: st.choices, answerKey: { correct: st.correct }, verify: st.verify }, { snippet: '' }, sat);
      if (r) stepsVerified.push(`primer selfcheck ${i}: ${r.method}`);
      out.push({ kind: 'selfcheck', prompt: st.prompt, ...(st.code ? { code: st.code } : {}), choices: st.choices, correct: st.correct, reveal: st.reveal });
    } else if (st.kind === 'recap') {
      if (!Array.isArray(st.points) || st.points.length < 2 || st.points.length > 6) problem(sat, 'recap: 2–6 points');
      out.push({ kind: 'recap', points: st.points });
    }
  }
  pack.primer = { id: p.id, title: p.title, blurb: p.blurb, minutes: p.minutes, steps: out, ...(p.sources ? { sources: p.sources } : {}) };
} else if (!only) delete pack.primer;

// Correct-answer positions across the track (mcq only): no position should dominate.
const positions = {};
for (const e of entries) for (const q of e.questions ?? []) if (q.type === 'mcq') positions[q.answerKey.correct] = (positions[q.answerKey.correct] ?? 0) + 1;

stopCluster();
if (py) await stopPy();
else if (rs) await stopRust();
else if (native) await stopC();
for (const w of warnings) console.log(`warn  ${w}`);
for (const p of problems) console.log(`FAIL  ${p}`);
const nq = entries.reduce((n, e) => n + (e.questions?.length ?? 0), 0);
console.log(
  `\n${track}${only ? ` (${only})` : ''}: ${entries.length} concepts, ${nq} questions, ${report.length} verified, ` +
    `${stepSources.size} lessons with steps, ${problems.length} problem(s), ${warnings.length} warning(s). mcq correct positions: ${JSON.stringify(positions)}`,
);
if (native)
  console.log(
    `${stats.runs} ${py ? 'runs' : 'compile+run checks'} (${stats.cached} ${py ? 'results' : 'compiles'} from cache): ${py ? 'start-up' : 'compile'} ${(stats.compileMs / 1000).toFixed(1)} s, run ${(stats.runMs / 1000).toFixed(1)} s, ` +
      `${Object.keys(filledKeys).length} filled keys, ${unverified.length} docs-verified (not run), ${Math.round((Date.now() - t0) / 1000)} s total. Toolchain: ${tool.label}`,
  );
if (reverify) {
  if (keyDiffs.length) for (const d of keyDiffs) console.log(`DIFF  ${d.id}: stored ${JSON.stringify(d.was)}, now ${JSON.stringify(d.now)}`);
  else if (!problems.length) console.log(`reverify: all ${Object.keys(filledKeys).length} filled keys recomputed on ${tool.label}; none differ`);
}
if (problems.length) process.exit(1);
if (dryRun) process.exit(0);

// ---- write ----
const order = new Map(pack.concepts.map((c, i) => [c.id, i]));
pack.lessons.sort((a, b) => (order.get(a.conceptId) ?? 1e9) - (order.get(b.conceptId) ?? 1e9));
newQuestions.sort((a, b) => order.get(a.conceptIds[0]) - order.get(b.conceptIds[0]) || a.id.localeCompare(b.id));
pack.questions = [...newQuestions, ...pack.questions.filter((q) => q.stage !== 1)];
writeFileSync(packPath, JSON.stringify(pack, null, 2) + '\n');
if (native) {
  const sorted = Object.fromEntries(Object.entries(filledKeys).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(keysPath, JSON.stringify({ toolchain: tool.label, keys: sorted }, null, 2) + '\n');
  if (unverified.length) writeFileSync(unverifiedPath, JSON.stringify(unverified, null, 2) + '\n');
  else if (existsSync(unverifiedPath)) rmSync(unverifiedPath);
}

const md = [
  `# ${track}: Stage 1 verification`,
  '',
  `Generated by \`node content/tools/build-stage1.mjs ${track}\` from \`content/${track}/src/stage1/*.mjs\`. Every key below was`,
  `checked when the pack was built; the build fails on any mismatch.`,
  ...(react ? ['', `Execution engine: ${reactToolchain.label}, the same transform and React build the learner's browser runs.`] : []),
  ...(native
    ? [
        '',
        py
          ? `Execution engine: ${tool.label}, the runtime the learner's browser runs (emscripten, no threads). Predict-output keys are filled by`
          : rs
            ? `Execution engine: ${tool.label}, native (${rustToolchain.host}), sandboxed; the app shows these recorded runs. Predict-output keys are filled by`
            : `Execution engine: ${tool.label}, the toolchain the learner's browser runs (wasm32: \`sizeof(long)\` is 4). Predict-output keys are filled by`,
        `${py ? 'running the program in fresh instances under three hash seeds' : rs ? 'compiling once and running the program three times' : 'running the program twice'} (src/keys.json); docs-verified checks are listed in UNVERIFIED.json (${unverified.length}).`,
      ]
    : []),
  '',
  `${newQuestions.length} questions over ${entries.length} concepts. mcq correct positions: ${JSON.stringify(positions)}.`,
  '',
  '| Question | Type | Verified by | Result |',
  '|---|---|---|---|',
  ...report.map((r) => `| \`${r.id}\` | ${r.type} | ${r.method} | ${r.detail} |`),
  '',
  '## Lesson steps',
  '',
  ...(stepsVerified.length ? stepsVerified.map((x) => `- ${x}`) : ['None yet.']),
  '',
  '## Verified by reasoning (not executable)',
  '',
  ...(reasoning.length ? reasoning.map((r) => `- \`${r.id}\`: ${r.text}`) : ['None.']),
  '',
  '## Warnings',
  '',
  ...(warnings.length ? warnings.map((w) => `- ${w}`) : ['None.']),
  '',
];
writeFileSync(join(root, track, 'VERIFICATION.stage1.md'), md.join('\n'));
console.log(`wrote ${packPath} and VERIFICATION.stage1.md`);
