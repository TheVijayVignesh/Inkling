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
//   node scripts/publish-content.mjs <js|svelte|sql>      (pnpm content:publish publishes all three)
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { buildSymbolIndex } from './js-index.mjs';
import { buildContentIndex, innermostAt } from './content-index.mjs';
import { TOOLED_TRACKS, usageTracks } from '../content/tools/tracks.mjs';

const track = process.argv[2];
if (!TOOLED_TRACKS.includes(track)) {
  console.error(`usage: node scripts/publish-content.mjs <${usageTracks()}>`);
  process.exit(2);
}
const src = join('content', track);
const out = join('public', 'content', track);
const pack = JSON.parse(readFileSync(join(src, 'pack.json'), 'utf8'));
const problems = [];

const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

// SQL: each Stage 2–3 source lists the files that build its database (`setup`).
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
  };
  if (track === 'sql' && setups[id]) bundles[id].setup = setups[id];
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
