#!/usr/bin/env node
// Publishes an audited track from the content/ staging area into the app's public/content/<track>/:
//   pack.json            the track's pack (concepts, lessons, questions, bosses, repo ids)
//   repos/<id>.json      one bundle per repo: files + the app's symbol index + summary rubric, and for the console:
//                        SQL `setup` (the files a Stage 2–3 source runs first), TypeScript files `transpiled` to JS
//                        (Svelte), `packages` the console can load from vendor/<id>.json (scripts/vendor-packages.mjs)
//   vendor/<id>.json     copied from content/<track>/vendor/ (npm packages and Node stand-ins for the console)
// Symbol index: JS repos use scripts/js-index.mjs (unchanged since M8); Svelte and SQL use scripts/content-index.mjs,
// which merges the hand-listed symbols of each repo.json. Stale bundles that the pack no longer lists are removed.
// Fails (writing nothing) when a locate answer, trace step, grader span or boss gold location names a symbol the
// app's index does not have, a named answer can't be picked in The Study (no line where it is the innermost symbol),
// or a referenced file is missing.
//
// C and C++ (E9): the same, plus
//   repo.build           { entries, std?, defines?, library? } copied from repo.json (the console's "Build and run"); required
//   expectedOutput       on each predict_output question, from content/<track>/src/keys.json (the build-filled outputs); the pack
//                        keeps answerKey null, the browser grades against a real run and falls back to this recorded output
//   symbolIndex          from scripts/c-index.mjs through buildContentIndex, hand-listed repo.json symbols winning
//   step stdin           already on the steps in pack.json (build-stage1 copies verify.stdin onto explain/watch/gotcha steps)
// Python (py): the same, with
//   repo.run             { entry, args? } copied from repo.json (the console's "Run"); required, entry must be a .py file of the repo
//   expectedOutput       as above, from content/py/src/keys.json (filled by build-stage1.mjs py)
//   symbolIndex          from scripts/py-index.mjs (Python's ast on Pyodide; the first call loads Pyodide, about 2 s)
// React (react): like Svelte, with the symbol index for .jsx/.tsx from scripts/content-index.mjs (TypeScript's parser in TSX mode).
// No `transpiled` files: the browser transforms .ts/.tsx itself with sucrase. predict_output keys stay null (the browser renders
// the component and grades against its console output, as for JS).
//   node scripts/publish-content.mjs <js|svelte|sql|c|cpp|py|react|rust>      (pnpm content:publish publishes all eight)
//
// Rust (rust): the same, with
//   repo.recorded        [{ command, toolchain, exit, stdin?, stdout?, stderr?, compiler?, diagnostics? }] copied from repo.json: the
//                        runs build-stages / build-bosses made with cargo (natively, offline); the console shows them; required
//   expectedOutput       as above, from content/rust/src/keys.json (filled by build-stage1.mjs rust); Rust never runs in the
//                        browser, so this recorded output is what the question is graded against
//   symbolIndex          from scripts/rs-index.mjs (the Lezer Rust grammar) through buildContentIndex
// INKLING_CONTENT_ROOT=<dir> reads <dir>/<track>/ and INKLING_PUBLIC_ROOT=<dir> writes <dir>/content/<track>/ (tests).
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { buildSymbolIndex } from './js-index.mjs';
import { buildContentIndex, innermostAt } from './content-index.mjs';
import { TRACKS, hasRuntime, isNative, isPython, isRust, usageTracks } from '../content/tools/tracks.mjs';

const track = process.argv[2];
if (!TRACKS.includes(track)) {
  console.error(`usage: node scripts/publish-content.mjs <${usageTracks(TRACKS)}>`);
  process.exit(2);
}
const native = isNative(track);
const py = isPython(track);
const rs = isRust(track);
const src = process.env.INKLING_CONTENT_ROOT ? join(process.env.INKLING_CONTENT_ROOT, track) : join('content', track);
const out = join(process.env.INKLING_PUBLIC_ROOT ?? 'public', 'content', track);
const pack = JSON.parse(readFileSync(join(src, 'pack.json'), 'utf8'));
const problems = [];
if (!pack.concepts.length && !pack.repoIds.length) {
  // A freshly scaffolded track (new-track.mjs) has nothing to publish yet: leave public/content alone (and exit 0 for `pnpm content:publish`).
  console.log(`${track}: the staging pack has no concepts or repos yet; nothing published`);
  process.exit(0);
}

// C, C++, Python and Rust: the filled predict_output outputs become Question.expectedOutput (the pack on disk keeps answerKey null).
if (hasRuntime(track)) {
  const keysPath = join(src, 'src', 'keys.json');
  const keys = existsSync(keysPath) ? JSON.parse(readFileSync(keysPath, 'utf8')).keys ?? {} : {};
  const ids = new Set(pack.questions.map((q) => q.id));
  for (const id of Object.keys(keys)) if (!ids.has(id)) problems.push(`keys.json: ${id} is not a question of the pack (stale key; rebuild stage 1)`);
  pack.questions = pack.questions.map((q) => {
    if (q.type !== 'predict_output') return q;
    if (typeof keys[q.id]?.output !== 'string') {
      problems.push(`${q.id}: predict_output without a filled key in src/keys.json (run build-stage1.mjs ${track})`);
      return q;
    }
    return { ...q, answerKey: null, expectedOutput: keys[q.id].output };
  });
}

const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

// SQL: each Stage 2–3 source lists the files that build its database (`setup`); a boss lists them in its repo.json
// (content/tools/build-bosses.mjs).
const setups = {};
for (const st of ['stage2', 'stage3']) {
  const dir = join(src, 'src', st);
  if (!existsSync(dir)) continue;
  for (const n of readdirSync(dir).filter((x) => x.endsWith('.mjs'))) {
    const m = (await import(pathToFileURL(join(dir, n)).href)).default;
    if (m.setup?.length) setups[m.id] = m.setup;
  }
}
const vendorDir = join(src, 'vendor');
const transpile = (code, file) =>
  ts.transpileModule(code, { fileName: file, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: false } }).outputText;

const bundles = {};
for (const id of pack.repoIds) {
  const dir = join(src, 'repos', id);
  const meta = JSON.parse(readFileSync(join(dir, 'repo.json'), 'utf8'));
  const fdir = join(dir, 'files');
  const files = Object.fromEntries(walk(fdir).sort().map((p) => [relative(fdir, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
  bundles[id] = {
    id,
    language: track,
    sizeTier: meta.sizeTier,
    files,
    symbolIndex: track === 'js' ? buildSymbolIndex(files) : buildContentIndex(files, meta.symbols ?? []),
    ...(meta.summaryRubric && { summaryRubric: meta.summaryRubric }),
    ...(native && meta.build && { build: meta.build }),
    ...(py && meta.run && { run: meta.run }),
    ...(rs && meta.recorded && { recorded: meta.recorded }),
  };
  if (native && !meta.build) problems.push(`${id}: repo.json has no build { entries, std?, defines?, library? } (re-run build-stages / build-bosses)`);
  if (rs && !(Array.isArray(meta.recorded) && meta.recorded.length)) problems.push(`${id}: repo.json has no recorded runs (re-run build-stages / build-bosses rust)`);
  if (py && !meta.run) problems.push(`${id}: repo.json has no run { entry, args? } (re-run build-stages / build-bosses)`);
  if (py && meta.run && !(typeof meta.run.entry === 'string' && meta.run.entry.endsWith('.py') && typeof files[meta.run.entry] === 'string')) problems.push(`${id}: run.entry ${meta.run.entry} is not a .py file of the repo`);
  if (native && meta.build) for (const e of meta.build.entries ?? []) if (typeof files[e] !== 'string') problems.push(`${id}: build entry ${e} is not a repo file`);
  if (track === 'sql' && (setups[id] ?? meta.setup)) bundles[id].setup = setups[id] ?? meta.setup;
  const tsFiles = Object.keys(files).filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'));
  if (track === 'svelte' && tsFiles.length) bundles[id].transpiled = Object.fromEntries(tsFiles.map((f) => [f, transpile(files[f], f)]));
  if (existsSync(join(vendorDir, `${id}.json`))) {
    const v = JSON.parse(readFileSync(join(vendorDir, `${id}.json`), 'utf8'));
    bundles[id].packages = [...v.packages, ...v.builtins];
  }
}

// ---- every reference resolves against what the app will load ----
const hasFile = (repo, file) => typeof bundles[repo]?.files[file] === 'string';
const hasSym = (repo, file, name) => !!bundles[repo]?.symbolIndex.files[file]?.symbols.some((s) => s.name === name);
const lineCount = (repo, file) => bundles[repo].files[file].replace(/\n$/, '').split('\n').length;
const span = (at, repo, s) => {
  if (!hasFile(repo, s.file)) return problems.push(`${at}: ${repo}/${s.file} missing`);
  if (s.name && !hasSym(repo, s.file, s.name)) problems.push(`${at}: ${s.file}:${s.name} is not in the app's symbol index`);
  else if (s.name && s.pick) {
    // The Study names a step or a clicked function by the innermost symbol at the cursor: some line must give this one.
    const sym = bundles[repo].symbolIndex.files[s.file].symbols.filter((x) => x.name === s.name);
    const ok = sym.some((x) => Array.from({ length: x.range[1] - x.range[0] + 1 }, (_, k) => x.range[0] + k).some((l) => innermostAt(bundles[repo].symbolIndex, s.file, l) === s.name));
    if (!ok) problems.push(`${at}: ${s.file}:${s.name} can't be picked in The Study (never the innermost symbol)`);
  }
  if (s.range && (s.range[0] < 1 || s.range[1] > lineCount(repo, s.file))) problems.push(`${at}: ${s.file} range ${s.range} outside the file`);
};
for (const q of pack.questions) {
  if (!q.codeRef) continue;
  const repo = q.codeRef.repoId;
  if (!bundles[repo]) {
    problems.push(`${q.id}: repo ${repo} not in the pack`);
    continue;
  }
  span(q.id, repo, q.codeRef);
  if (q.type === 'click_line') span(q.id, repo, q.answerKey);
  if (q.type === 'click_function') span(q.id, repo, { ...q.answerKey, pick: true });
  if (q.type === 'ordered_trace') for (const s of q.answerKey.steps) span(q.id, repo, { ...s, pick: true });
  for (const g of q.graderContext ?? []) span(q.id, repo, g);
}
for (const i of pack.issues) {
  if (!bundles[i.repoId]) {
    problems.push(`${i.id}: repo ${i.repoId} not in the pack`);
    continue;
  }
  for (const f of i.goldFiles) span(i.id, i.repoId, { file: f });
  for (const s of [...i.goldFunctions, ...i.goldTrace]) span(i.id, i.repoId, { ...s, pick: true });
  for (const s of i.goldRanges) span(i.id, i.repoId, s);
  for (const spans of Object.values(i.graderContext ?? {})) for (const s of spans) span(i.id, i.repoId, s);
}
for (const [id, b] of Object.entries(pack.briefings ?? {})) {
  if (!bundles[id]) problems.push(`briefing ${id}: repo not in the pack`);
  else for (const f of b.files) span(`briefing ${id}`, id, { file: f.path });
}

if (problems.length) {
  for (const p of problems) console.error('FAIL ', p);
  console.error(`${problems.length} problem(s); nothing written.`);
  process.exit(1);
}

mkdirSync(join(out, 'repos'), { recursive: true });
writeFileSync(join(out, 'pack.json'), JSON.stringify(pack, null, 2) + '\n');
for (const [id, b] of Object.entries(bundles)) writeFileSync(join(out, 'repos', `${id}.json`), JSON.stringify(b) + '\n');
rmSync(join(out, 'vendor'), { recursive: true, force: true });
for (const [id, b] of Object.entries(bundles))
  if (b.packages) {
    mkdirSync(join(out, 'vendor'), { recursive: true });
    copyFileSync(join(vendorDir, `${id}.json`), join(out, 'vendor', `${id}.json`));
  }
const stale = readdirSync(join(out, 'repos')).filter((n) => n.endsWith('.json') && !bundles[n.slice(0, -5)]);
for (const n of stale) rmSync(join(out, 'repos', n));
const count = (s) => pack.questions.filter((q) => q.stage === s).length;
console.log(
  `published ${track}: ${pack.concepts.length} concepts, ${pack.lessons.length} lessons, questions S1 ${count(1)} / S2 ${count(2)} / S3 ${count(3)}, ` +
    `${pack.issues.length} bosses, ${pack.repoIds.length} repos${stale.length ? `; removed ${stale.join(', ')}` : ''}`,
);
if (!existsSync(join(out, 'pack.json'))) process.exit(1);
