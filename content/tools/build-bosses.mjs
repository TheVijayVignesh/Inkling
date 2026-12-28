#!/usr/bin/env node
// Build and verify boss sources. Usage: node content/tools/build-bosses.mjs <js|svelte|sql|c|cpp|py|react|rust>
// INKLING_CONTENT_ROOT=<dir> builds from <dir>/<track>/ instead of content/<track>/ (the content vitest uses fixtures).
//
// c / cpp (E9): per boss, content/<track>/bosses/<issue id>/boss.json (replaces verification/verify.mjs):
//   { license: { spdx, holder, file, also?: [{ file, spdx }] },      the upstream licence files must be in the snapshot
//     upstream: { url, parent, fix },                                 repo URL, the buggy (parent) and fixing commit SHAs
//     build: { entries, std?, defines?, library? },                   how the snapshot builds (nativebuild.mjs); the driver is a repo file
//     before: { stdout, exit?, stdin? }, after: { stdout, exit? },    what the driver prints on the snapshot / with referenceDiff applied
//     allowWarnings?: true }                                          third-party code may warn under -Wpedantic (default true)
// The build compiles and runs the snapshot and the snapshot + referenceDiff on the WebAssembly clang (crun.mjs, the learner's
// runner): before must match `before`, after must match `after`, and the two must differ. Evidence goes to verification/log.txt.
// Pure insertions use the preceding pre-fix line as their goldRanges anchor (line 1 at file start).
//
// py: per boss, content/py/bosses/<issue id>/boss.json, the same without `build` and `std`:
//   { license: { spdx, holder, file, also? }, upstream: { url, parent, fix },
//     run: { entry, args? },                                         the driver (a repo file, `driver.py`) run as `python entry args…`
//     before: { stdout, exit?, error?, stderr? }, after: { stdout, exit? },   exit defaults to 0; error: { type, contains? } for a crash
//     allowWarnings?: true }                                         stderr noise from third-party code (default true)
// The snapshot and the snapshot + referenceDiff run on Pyodide (pyrun.mjs, the learner's runtime): before must match `before`,
// after must match `after`, the two must differ. The snapshot is trimmed to 32 files / 256 KB (the console's request caps).
//
// react: per boss, content/react/bosses/<issue id>/boss.json, like py with `mount` in place of `run`:
//   { license, upstream, mount: { entry, actions? },                 the driver (a repo file of Inkling's own, e.g. `inkling-driver.jsx`)
//                                                                      rendered as the console renders it; actions as in reactrun.mjs
//     before: { text? | texts? | output? | error? | warns? }, after: { … },   compared like a react check (verify.mjs)
//     allowWarnings?: true }                                          React warnings from upstream code (default true)
// The snapshot and the snapshot + referenceDiff render in jsdom on React's development build (reactrun.mjs, the same transform
// and React the learner's browser runs): before must match `before`, after must match `after`, and the two must differ.
//
// rust: per boss, content/rust/bosses/<issue id>/boss.json, the same with `runs` instead of `run`:
//   { license, upstream,
//     runs: [{ mode?: 'run' | 'test', example?, bin?, args?, stdin?, profile? }, …],   (content/tools/rustbuild.mjs) the first run
//                                                                    shows the bug: an Inkling driver `examples/driver.rs` (mode run,
//                                                                    example 'driver') or a regression test (mode test, args: [name])
//     before: { stdout?, exit?, panic? }, after: { stdout?, exit? },   exit defaults to 0 (101 with panic); stdout exact when given
//     allowWarnings?: true }                                         upstream code may warn (default true)
// The snapshot (a Cargo project, path dependencies only: builds are offline) and the snapshot + referenceDiff are built and run with
// the pinned native toolchain (rustrun.mjs): before must match `before`, after must match `after`, the two must differ. Every run
// in `runs` made on the snapshot is written to repo.json as `recorded` (the console shows them: Rust does not run in the browser).
// sql: a boss's console starts with the database its code runs against. content/sql/bosses/<issue id>/setup.mjs (optional)
// exports { setup: [repo file paths run in order to build it], generate?({ files }) → { path: sql } }: `generate` writes
// extra files into the repo's files/ (under inkling-setup/, headed as generated; never an upstream file), e.g. the schema
// SQL a snapshot's own plans.js builds. `setup` goes to repo.json; the build runs it on the console's engine and
// requires it to build at least one table. Without setup.mjs the console starts empty.
// A failed build leaves pack.json and repo.json unchanged. Verifiers run sequentially (shared PostgreSQL).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { jsSymbols } from './jsindex.mjs';
import { TRACKS, isNative, isPython, isReact, isRust, usageTracks } from './tracks.mjs';
import { toolchain as reactToolchain } from './reactrun.mjs';
import { buildContentIndex } from '../../scripts/indexing/content-index.mjs';
import { stopC, toolchain } from './crun.mjs';
import { stopPy, toolchain as pyToolchain } from './pyrun.mjs';
import { check } from './verify.mjs';
import { buildProblems, specWithBuild } from './nativebuild.mjs';
import { runProblems, specWithRun } from './pybuild.mjs';
import { runRust, stopRust, toolchain as rustToolchain } from './rustrun.mjs';
import { recordedOf, runsOf, runsProblems, specWithRuns } from './rustbuild.mjs';
import { isRestoreScript } from '../../shared/runner/sqlSplit.js';
import { runSql, stopCluster } from './sqlrun.mjs';

const root = process.env.INKLING_CONTENT_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), '..');
const track = process.argv[2];
if (!TRACKS.includes(track)) {
  console.error(`usage: node content/tools/build-bosses.mjs <${usageTracks(TRACKS)}>`);
  process.exit(2);
}
const dir = join(root, track);
const issueDir = join(dir, 'src', 'bosses');
const repoDir = join(dir, 'repos');
const packPath = join(dir, 'pack.json');
const pack = JSON.parse(readFileSync(packPath, 'utf8'));
const native = isNative(track);
const py = isPython(track);
const react = isReact(track);
const rs = isRust(track);
if (rs && !rustToolchain.ok) (console.error(`rust: ${rustToolchain.problem}`), process.exit(2));
const problems = [];
const fail = (at, message) => problems.push(`${at}: ${message}`);
const safePath = (s) => typeof s === 'string' && s.length > 0 && !s.startsWith('/') && !s.split(/[\\/]/).includes('..');
const lines = (s) => s.replace(/\n$/, '').split('\n');
const walk = (base) => readdirSync(base).flatMap((n) => {
  const p = join(base, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const readJson = (p, at) => {
  try { return JSON.parse(readFileSync(p, 'utf8')); }
  catch (error) { fail(at, `cannot read JSON ${relative(dir, p)}: ${error.message}`); return null; }
};
const sources = existsSync(issueDir) ? readdirSync(issueDir).filter((n) => n.endsWith('.json') && !n.endsWith('.symbols.json')).sort() : [];
const issues = sources.map((n) => readJson(join(issueDir, n), n)).filter(Boolean);
if (issues.length !== 3) fail(track, 'requires exactly 3 boss Issue sources');
const ids = new Set();
for (const issue of issues) {
  if (typeof issue.id !== 'string' || !/^[a-z0-9-]+$/.test(issue.id)) fail('source', 'invalid issue id');
  if (typeof issue.repoId !== 'string' || !new RegExp(`^${track}-boss-[a-z0-9-]+$`).test(issue.repoId)) fail(issue.id, 'invalid boss repo id');
  if (ids.has(issue.id)) fail(issue.id, 'duplicate issue id');
  ids.add(issue.id);
}
const repoIds = [...new Set(issues.map((i) => i.repoId).filter((id) => typeof id === 'string' && /^[a-z0-9-]+$/.test(id)))];
if (repoIds.length !== 3) fail(track, 'requires 3 distinct boss repositories');
const filesByRepo = new Map();
const symbolsByRepo = new Map();
const repoMetadata = new Map();
const bossConfig = new Map(); // issue id -> boss.json (c / cpp)
const KINDS = ['function', 'class', 'method', 'variable', 'component', 'table', 'view', 'cte', 'trigger', 'column', 'struct', 'enum', 'typedef', 'macro', 'namespace', 'template', 'trait'];
if (native || py || react || rs)
  for (const issue of issues) {
    const p = join(dir, 'bosses', issue.id ?? '', 'boss.json');
    if (existsSync(p)) bossConfig.set(issue.id, readJson(p, issue.id));
    else fail(issue.id, `missing bosses/${issue.id}/boss.json (license, upstream, build, before, after)`);
  }

function validRange(files, file, range) {
  return safePath(file) && typeof files[file] === 'string' && Array.isArray(range) && range.length === 2 &&
    range.every(Number.isInteger) && range[0] >= 1 && range[0] <= range[1] && range[1] <= lines(files[file]).length;
}
const GENERATED_HEADER = (issueId) => `-- Generated by content/tools/build-bosses.mjs from content/${track}/bosses/${issueId}/setup.mjs. Not part of the upstream\n-- snapshot: it only builds the console's database. Edit the generator, not this file.\n`;
const setupByRepo = new Map(); // repo id -> setup file paths (sql)
for (const id of repoIds) {
  const folder = join(repoDir, id);
  const source = join(folder, 'files');
  if (!existsSync(source)) { fail(id, 'repo snapshot files directory is missing'); continue; }
  const issueId = issues.find((i) => i.repoId === id)?.id ?? id;
  const setupModule = track === 'sql' ? join(dir, 'bosses', issueId, 'setup.mjs') : null;
  if (setupModule && existsSync(setupModule)) {
    const spec = (await import(pathToFileURL(setupModule).href)).default;
    if (!Array.isArray(spec?.setup) || !spec.setup.length || spec.setup.some((f) => !safePath(f) || !f.endsWith('.sql'))) fail(id, 'setup.mjs: setup must list the .sql repo files that build the database');
    else {
      const upstream = Object.fromEntries(walk(source).filter((p) => !relative(source, p).startsWith('inkling-setup/')).map((p) => [relative(source, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
      // Rewritten whole each build, so a file the generator stops writing does not linger.
      rmSync(join(source, 'inkling-setup'), { recursive: true, force: true });
      for (const [path, text] of Object.entries((await spec.generate?.({ files: upstream })) ?? {})) {
        if (!path.startsWith('inkling-setup/') || !safePath(path)) { fail(id, `setup.mjs: generated file ${path} must be under inkling-setup/`); continue; }
        mkdirSync(dirname(join(source, path)), { recursive: true });
        writeFileSync(join(source, path), GENERATED_HEADER(issueId) + text);
      }
      setupByRepo.set(id, spec.setup);
    }
  }
  const files = Object.fromEntries(walk(source).sort().map((p) => [relative(source, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
  filesByRepo.set(id, files);
  if (!Object.keys(files).some((f) => /^licen[cs]e(?:[.-]|$)/i.test(f.split('/').at(-1)))) fail(id, 'snapshot must preserve upstream LICENSE');
  const symbols = [];
  const hand = [];
  if (!react) for (const [file, sourceText] of Object.entries(files)) if (file.endsWith('.js')) symbols.push(...jsSymbols(file, sourceText));
  const handPaths = [...new Set(issues.filter((i) => i.repoId === id).map((i) => join(issueDir, `${i.id}.symbols.json`)))];
  // Also support a repo-named symbol source when a source Issue id differs from its repo id.
  handPaths.push(join(issueDir, `${id}.symbols.json`));
  for (const p of new Set(handPaths)) if (existsSync(p)) {
    const listed = readJson(p, id);
    if (!Array.isArray(listed)) { fail(id, `${relative(dir, p)} must contain a symbol array`); continue; }
    for (const s of listed) {
      if (typeof s.name !== 'string' || !s.name || !KINDS.includes(s.kind)) fail(id, 'hand symbol requires name and supported kind');
      else if (s.file?.endsWith('.js') && !react) fail(id, `symbol ${s.name}: .js symbols must be generated`);
      else if (!validRange(files, s.file, s.range)) fail(id, `symbol ${s.name}: invalid file/range`);
      else if (!lines(files[s.file])[s.range[0] - 1].includes(s.name.replace(/^<|>$/g, ''))) fail(id, `symbol ${s.name}: first listed line must contain its name`);
      else if (symbols.some((x) => x.file === s.file && x.name === s.name && JSON.stringify(x.range) === JSON.stringify(s.range))) fail(id, `duplicate symbol ${s.file}:${s.name}`);
      else (symbols.push(s), hand.push(s));
    }
  }
  if (native || py || react || rs) {
    // The generated index (scripts/indexing/c-index.mjs, scripts/indexing/py-index.mjs, rs-index.mjs, the TSX indexer for React: the app's rules) plus the hand-listed extras (which win on overlap).
    symbols.length = 0;
    for (const [file, f] of Object.entries(buildContentIndex(files, hand).files)) for (const sym of f.symbols) symbols.push({ file, ...sym });
  }
  symbolsByRepo.set(id, symbols);
  const repo = { id, language: track, sizeTier: 'medium', symbols: native || py || react || rs ? hand : symbols };
  if (setupByRepo.has(id)) {
    const setup = setupByRepo.get(id);
    for (const f of setup) if (typeof files[f] !== 'string') fail(id, `setup file ${f} is not in the snapshot`);
    if (setup.every((f) => typeof files[f] === 'string')) {
      // As the console builds it: the files in order on a fresh database, which must end up with tables.
      const text = setup.map((f) => files[f]).join('\n');
      const r = runSql(`SELECT count(*) FROM information_schema.tables WHERE table_type = 'BASE TABLE' AND table_schema !~ '^(pg_|information_schema$|run_)';`, { setup: (isRestoreScript(text) ? 'SET check_function_bodies = false;\n' : '') + text });
      if (r.error) fail(id, `setup does not build: ${r.error}`);
      else if (!(Number(r.output.split('\n').at(-1)) > 0)) fail(id, `setup builds no tables (count ${r.output.split('\n').at(-1)})`);
      repo.setup = setup;
    }
  }
  if (native) {
    const cfg = issues.filter((i) => i.repoId === id).map((i) => bossConfig.get(i.id)).find(Boolean);
    if (cfg) {
      for (const e of buildProblems(track, cfg.build, files)) fail(id, e);
      for (const f of [cfg.license?.file, ...(cfg.license?.also ?? []).map((x) => x.file)]) if (typeof f !== 'string' || typeof files[f] !== 'string') fail(id, `licence file ${f} is not in the snapshot`);
      if (typeof cfg.license?.spdx !== 'string' || typeof cfg.license?.holder !== 'string') fail(id, 'license: { spdx, holder, file } required');
      if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(cfg.upstream?.url ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.parent ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.fix ?? '')) fail(id, 'upstream: { url (github), parent (40-hex sha), fix (40-hex sha) } required');
      repo.build = cfg.build;
      repo.license = cfg.license;
      repo.origin = cfg.upstream;
    }
  }
  if (py) {
    const cfg = issues.filter((i) => i.repoId === id).map((i) => bossConfig.get(i.id)).find(Boolean);
    if (cfg) {
      for (const e of runProblems(track, cfg.run, files)) fail(id, e);
      for (const k of ['build', 'std', 'defines']) if (k in cfg) fail(id, `boss.json: ${k} is for C and C++; a Python boss has run: { entry, args? }`);
      for (const f of [cfg.license?.file, ...(cfg.license?.also ?? []).map((x) => x.file)]) if (typeof f !== 'string' || typeof files[f] !== 'string') fail(id, `licence file ${f} is not in the snapshot`);
      if (typeof cfg.license?.spdx !== 'string' || typeof cfg.license?.holder !== 'string') fail(id, 'license: { spdx, holder, file } required');
      if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(cfg.upstream?.url ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.parent ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.fix ?? '')) fail(id, 'upstream: { url (github), parent (40-hex sha), fix (40-hex sha) } required');
      repo.run = cfg.run;
      repo.license = cfg.license;
      repo.origin = cfg.upstream;
    }
  }
  if (react) {
    const cfg = issues.filter((i) => i.repoId === id).map((i) => bossConfig.get(i.id)).find(Boolean);
    if (cfg) {
      if (!safePath(cfg.mount?.entry) || typeof files[cfg.mount.entry] !== 'string') fail(id, 'boss.json: mount: { entry } must name a repo file (the driver)');
      for (const k of ['build', 'std', 'run']) if (k in cfg) fail(id, `boss.json: ${k} is for other tracks; a React boss has mount: { entry, actions? }`);
      for (const f of [cfg.license?.file, ...(cfg.license?.also ?? []).map((x) => x.file)]) if (typeof f !== 'string' || typeof files[f] !== 'string') fail(id, `licence file ${f} is not in the snapshot`);
      if (typeof cfg.license?.spdx !== 'string' || typeof cfg.license?.holder !== 'string') fail(id, 'license: { spdx, holder, file } required');
      if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(cfg.upstream?.url ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.parent ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.fix ?? '')) fail(id, 'upstream: { url (github), parent (40-hex sha), fix (40-hex sha) } required');
      repo.license = cfg.license;
      repo.origin = cfg.upstream;
    }
  }
  if (rs) {
    const cfg = issues.filter((i) => i.repoId === id).map((i) => bossConfig.get(i.id)).find(Boolean);
    if (cfg) {
      for (const e of runsProblems(track, cfg.runs, files)) fail(id, e);
      if (!Array.isArray(cfg.runs) || !cfg.runs.length) fail(id, 'boss.json: runs [{ mode, example?, args? }] required (the first run shows the bug)');
      for (const k of ['build', 'std', 'defines', 'run']) if (k in cfg) fail(id, `boss.json: ${k} is not a Rust field; a Rust boss has runs: [{ mode, example?, args? }]`);
      for (const f of [cfg.license?.file, ...(cfg.license?.also ?? []).map((x) => x.file)]) if (typeof f !== 'string' || typeof files[f] !== 'string') fail(id, `licence file ${f} is not in the snapshot`);
      if (typeof cfg.license?.spdx !== 'string' || typeof cfg.license?.holder !== 'string') fail(id, 'license: { spdx, holder, file } required');
      if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(cfg.upstream?.url ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.parent ?? '') || !/^[0-9a-f]{40}$/.test(cfg.upstream?.fix ?? '')) fail(id, 'upstream: { url (github), parent (40-hex sha), fix (40-hex sha) } required');
      repo.runs = runsOf(cfg.runs);
      repo.license = cfg.license;
      repo.origin = cfg.upstream;
    }
  }
  if (existsSync(join(folder, 'repo.json'))) {
    const existing = readJson(join(folder, 'repo.json'), id);
    if (existing?.summaryRubric) repo.summaryRubric = existing.summaryRubric;
  }
  repoMetadata.set(id, repo);
}

// Recover exactly the pre-fix removed lines, or the preceding anchor for an insertion-only block.
function patchLocations(diff) {
  const changed = new Map();
  let file, oldLine, removed = [], added = false, anchor;
  const flush = () => {
    if (file && (removed.length || added)) {
      const set = changed.get(file) ?? new Set();
      for (const n of removed.length ? removed : [Math.max(1, anchor)]) set.add(n);
      changed.set(file, set);
    }
    removed = []; added = false; anchor = undefined;
  };
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) { flush(); file = undefined; oldLine = undefined; }
    else if (line.startsWith('--- a/')) { file = line.slice(6); }
    else if (line.startsWith('+++ ') && !line.startsWith('+++ b/')) { fail('patch', 'referenceDiff must modify existing snapshot files'); }
    else if (line.startsWith('@@ ')) {
      flush(); const match = /^@@ -(\d+)(?:,\d+)? \+\d+(?:,\d+)? @@/.exec(line);
      if (!match) fail('patch', 'invalid hunk header'); else oldLine = Number(match[1]);
    } else if (oldLine !== undefined) {
      if (line.startsWith('-')) { anchor ??= oldLine - 1; removed.push(oldLine++); }
      else if (line.startsWith('+')) { anchor ??= oldLine - 1; added = true; }
      else if (line.startsWith(' ')) { flush(); oldLine++; }
      else if (!line.startsWith('\\')) { flush(); oldLine = undefined; }
    }
  }
  flush(); return changed;
}
const regexEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const issue of issues) {
  const at = issue.id;
  if (!/^[a-z0-9-]+$/.test(at ?? '') || !filesByRepo.has(issue.repoId)) continue;
  const files = filesByRepo.get(issue.repoId);
  const symbols = symbolsByRepo.get(issue.repoId);
  const hasSymbol = (loc) => symbols.some((s) => s.file === loc?.file && s.name === loc?.name);
  for (const f of ['title', 'text', 'tracePrompt']) if (typeof issue[f] !== 'string' || !issue[f].trim()) fail(at, `${f} is required`);
  if (issue.art !== undefined && !/^[a-z0-9-]+$/.test(issue.art)) fail(at, 'art must be an artwork id (src/lib/boss/art)');
  if (!Array.isArray(issue.hints) || issue.hints.length !== 3 || issue.hints.some((h) => typeof h !== 'string' || !h.trim()) || new Set(issue.hints).size !== 3) fail(at, 'requires 3 distinct progressive hints');
  if (!Array.isArray(issue.goldTrace) || issue.goldTrace.length < 4 || issue.goldTrace.length > 9) fail(at, 'goldTrace requires 4–9 steps');
  for (const [field, min, max] of [['rootCauseRubric', 3, 4], ['fixRubric', 2, 3], ['regressionRubric', 2, 3]]) {
    const rubric = issue[field];
    if (!Array.isArray(rubric) || rubric.length < min || rubric.length > max || rubric.some((r) => !r.id || typeof r.point !== 'string' || !r.point.trim() || ![1, 2, 3].includes(r.weight)) || new Set(rubric.map((r) => r.id)).size !== rubric.length) fail(at, `${field} requires ${min}–${max} distinct points with weights 1–3`);
  }
  for (const field of ['goldFiles', 'goldRanges', 'goldFunctions']) if (!Array.isArray(issue[field]) || !issue[field].length) fail(at, `${field} must be nonempty`);
  for (const file of issue.goldFiles ?? []) if (!safePath(file) || typeof files[file] !== 'string') fail(at, `missing gold file ${file}`);
  for (const loc of issue.goldRanges ?? []) if (!validRange(files, loc.file, loc.range)) fail(at, `invalid gold range ${loc.file}:${loc.range}`);
  for (const loc of issue.goldFunctions ?? []) if (!hasSymbol(loc)) fail(at, `gold function is not indexed: ${loc.file}:${loc.name}`);
  for (const step of issue.goldTrace ?? []) {
    if (!safePath(step.file) || typeof files[step.file] !== 'string') fail(at, `missing trace file ${step.file}`);
    else if (step.name && !hasSymbol(step)) fail(at, `trace step is not indexed: ${step.file}:${step.name}`);
  }
  // (+) The file the fight opens on, when the language's entry rule (src/lib/ide/entry.ts) would pick a poor one. Never a gold file.
  if (issue.entry !== undefined) {
    if (!safePath(issue.entry) || typeof files[issue.entry] !== 'string') fail(at, `entry is not a repo file: ${issue.entry}`);
    else if ((issue.goldFiles ?? []).includes(issue.entry)) fail(at, `entry must not be a gold file: ${issue.entry}`);
  }
  for (const [phase, spans] of Object.entries(issue.graderContext ?? {})) {
    if (!['rootCause', 'fix', 'regressionTest'].includes(phase) || !Array.isArray(spans)) { fail(at, `invalid graderContext phase ${phase}`); continue; }
    for (const span of spans) {
      if (!safePath(span.file) || typeof files[span.file] !== 'string' || (span.range && !validRange(files, span.file, span.range)) || (span.name && !hasSymbol(span))) fail(at, `invalid graderContext ${span.file}`);
    }
  }
  const told = [issue.title, issue.text, issue.tracePrompt, ...(issue.hints ?? [])].join(' ').toLowerCase();
  if (/https?:\/\/github\.com/.test(told)) fail(at, 'learner-facing text must not include upstream URLs');
  for (const g of issue.goldFunctions ?? []) if (new RegExp(`\\b${regexEscape(g.name.toLowerCase())}\\b`).test(told)) fail(at, `learner text reveals gold function ${g.name}`);
  for (const f of issue.goldFiles ?? []) if (told.includes(f.split('/').at(-1).toLowerCase())) fail(at, `learner text reveals gold file ${f}`);
  const bossDir = join(dir, 'bosses', at);
  for (const field of native || py || react || rs ? ['SOURCE.md', 'upstream.diff', 'art-brief.md'] : ['SOURCE.md', 'upstream.diff', 'art-brief.md', 'verification/verify.mjs']) if (!existsSync(join(bossDir, field))) fail(at, `missing ${field}`);
  if (existsSync(join(bossDir, 'art-brief.md')) && readFileSync(join(bossDir, 'art-brief.md'), 'utf8').trim().split(/\s+/).length > 150) fail(at, 'art brief exceeds 150 words');
  if (existsSync(join(bossDir, 'upstream.diff')) && !readFileSync(join(bossDir, 'upstream.diff'), 'utf8').includes('diff --git ')) fail(at, 'upstream.diff must be a full git diff');
  if (typeof issue.referenceDiff !== 'string' || !issue.referenceDiff.trim()) fail(at, 'referenceDiff is required');
  else {
    const changed = patchLocations(issue.referenceDiff);
    if (changed.size < 1 || changed.size > 3) fail(at, 'fix must be localized to 1–3 files');
    for (const file of changed.keys()) if (!safePath(file) || typeof files[file] !== 'string' || /(?:^|\/)(?:tests?|fixtures?|\.changeset)(?:\/|$)/i.test(file)) fail(at, `referenceDiff must contain only fixing snapshot source hunks: ${file}`);
    const golden = new Map();
    for (const loc of issue.goldRanges ?? []) if (validRange(files, loc.file, loc.range)) {
      const set = golden.get(loc.file) ?? new Set();
      for (let n = loc.range[0]; n <= loc.range[1]; n++) set.add(n);
      golden.set(loc.file, set);
    }
    const normalize = (map) => JSON.stringify([...map].sort(([a], [b]) => a.localeCompare(b)).map(([f, ns]) => [f, [...ns].sort((a, b) => a - b)]));
    // Gold may be wider than the fix hunks (pure insertions are anchored to a blank/neighbouring line, so the real buggy lines
    // are also pinnable), but must cover every changed pre-fix line or insertion anchor.
    const uncovered = [...changed].flatMap(([f, ns]) => [...ns].filter((n) => !golden.get(f)?.has(n)).map((n) => `${f}:${n}`));
    if (uncovered.length) fail(at, `goldRanges must cover every changed pre-fix line/insertion anchor: ${normalize(changed)} (uncovered ${uncovered.join(', ')})`);
    if (JSON.stringify([...(issue.goldFiles ?? [])].sort()) !== JSON.stringify([...changed.keys()].sort())) fail(at, 'goldFiles must match the files containing fixing hunks');
    for (const loc of issue.goldFunctions ?? []) {
      const symbol = symbols.find((s) => s.file === loc.file && s.name === loc.name);
      if (symbol && ![...(changed.get(loc.file) ?? [])].some((n) => symbol.range[0] <= n && n <= symbol.range[1])) fail(at, `gold function must contain a changed line/anchor: ${loc.file}:${loc.name}`);
    }
    const temp = mkdtempSync(join(tmpdir(), 'inkling-boss-patch-'));
    try {
      for (const [file, sourceText] of Object.entries(files)) {
        const out = join(temp, file); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, sourceText);
      }
      const apply = spawnSync('git', ['apply', '--check'], { cwd: temp, input: issue.referenceDiff, encoding: 'utf8' });
      if (apply.status !== 0) fail(at, `referenceDiff does not apply cleanly: ${(apply.stderr || apply.error?.message || 'nonzero exit').trim()}`);
    } finally { rmSync(temp, { recursive: true, force: true }); }
  }
  if (react && bossConfig.get(at) && Array.isArray(issue.goldFiles) && typeof issue.referenceDiff === 'string' && !problems.some((p) => p.startsWith(`${at}:`))) {
    // Render the buggy snapshot's driver, then the snapshot with the reference diff applied, as the learner's console would.
    const cfg = bossConfig.get(at);
    const temp = mkdtempSync(join(tmpdir(), 'inkling-boss-fix-'));
    try {
      for (const [file, sourceText] of Object.entries(files)) {
        const out = join(temp, file); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, sourceText);
      }
      const apply = spawnSync('git', ['apply'], { cwd: temp, input: issue.referenceDiff, encoding: 'utf8' });
      if (apply.status !== 0) fail(at, `referenceDiff does not apply: ${(apply.stderr || 'nonzero exit').trim()}`);
      else {
        const fixed = Object.fromEntries(walk(temp).sort().map((p) => [relative(temp, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
        const log = [`${at}  (${cfg.license.spdx}, ${cfg.license.holder}; ${cfg.upstream.url} ${cfg.upstream.parent.slice(0, 7)} -> ${cfg.upstream.fix.slice(0, 7)})`, `engine: ${reactToolchain.label}`, `mount: ${JSON.stringify(cfg.mount)}`];
        const seen = {};
        for (const [label, code, want] of [['before', files, cfg.before], ['after', fixed, cfg.after]]) {
          if (!want || typeof want !== 'object' || !['text', 'texts', 'output', 'error', 'warns'].some((k) => k in want)) { fail(at, `${label}: { text | texts | output | error | warns } required`); continue; }
          const r = await check(track, { files: code, entry: cfg.mount.entry, actions: cfg.mount.actions ?? [], allowWarnings: cfg.allowWarnings !== false, ...want });
          if (!r.ok) fail(at, `${label}: ${r.why}`);
          seen[label] = JSON.stringify([r.got.texts, r.got.output, r.got.error ?? null]);
          log.push('', `--- ${label} (${r.got.error ?? 'no uncaught error'}; ${r.got.warnings?.length ?? 0} warning(s)) ---`, `texts: ${JSON.stringify(r.got.texts)}`, `console: ${r.got.logs ?? ''}`);
        }
        if (seen.before && seen.before === seen.after) fail(at, 'the driver shows the same before and after the fix: it does not show the bug');
        if (!problems.some((p) => p.startsWith(`${at}:`))) {
          mkdirSync(join(bossDir, 'verification'), { recursive: true });
          writeFileSync(join(bossDir, 'verification', 'log.txt'), log.join('\n') + '\n');
        }
      }
    } finally { rmSync(temp, { recursive: true, force: true }); }
  }
  if ((native || py || rs) && bossConfig.get(at) && Array.isArray(issue.goldFiles) && typeof issue.referenceDiff === 'string' && !problems.some((p) => p.startsWith(`${at}:`))) {
    // Compile and run the buggy snapshot, then the snapshot with the reference diff applied, on the learner's engine.
    const cfg = bossConfig.get(at);
    const temp = mkdtempSync(join(tmpdir(), 'inkling-boss-fix-'));
    try {
      for (const [file, sourceText] of Object.entries(files)) {
        const out = join(temp, file); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, sourceText);
      }
      const apply = spawnSync('git', ['apply'], { cwd: temp, input: issue.referenceDiff, encoding: 'utf8' });
      if (apply.status !== 0) fail(at, `referenceDiff does not apply: ${(apply.stderr || 'nonzero exit').trim()}`);
      else {
        const fixed = Object.fromEntries(walk(temp).sort().map((p) => [relative(temp, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
        const log = [`${at}  (${cfg.license.spdx}, ${cfg.license.holder}; ${cfg.upstream.url} ${cfg.upstream.parent.slice(0, 7)} -> ${cfg.upstream.fix.slice(0, 7)})`, `engine: ${py ? pyToolchain.label : rs ? rustToolchain.label : toolchain.label}`, py ? `run: ${JSON.stringify(cfg.run)}` : rs ? `runs: ${JSON.stringify(cfg.runs)}` : `build: ${JSON.stringify(cfg.build)}`];
        const warn = cfg.allowWarnings !== false;
        const runs = {};
        for (const [label, code, want] of [['before', files, cfg.before], ['after', fixed, cfg.after]]) {
          const expect = { output: want?.stdout ?? '', exit: want?.exit ?? (py && want?.error ? 1 : 0), ...(cfg.before?.stdin !== undefined && { stdin: cfg.before.stdin }), allowWarnings: warn };
          const rsExpect = { ...(want?.stdout !== undefined && { output: want.stdout }), exit: want?.exit ?? (want?.panic !== undefined ? 101 : 0), ...(want?.panic !== undefined && { panic: want.panic }), allowWarnings: warn };
          const r = await check(track, rs ? specWithRuns(runsOf(cfg.runs)[0], code, rsExpect) : py ? specWithRun(cfg.run, code, { ...expect, ...(want?.error && { error: want.error }), ...(want?.stderr && { stderr: want.stderr }) }) : specWithBuild(track, cfg.build, code, expect));
          if (!r.ok) fail(at, `${label}: ${r.why}`);
          runs[label] = r.got.native;
          log.push('', `--- ${label} (exit ${r.got.native?.exitCode}, ${py ? (r.got.native?.errorType ?? 'no uncaught exception') : `${r.got.native?.warnings?.length ?? 0} warning(s)`}) ---`, (r.got.native?.stdout ?? '').trimEnd());
          if ((py || rs) && r.got.native?.stderr) log.push(`--- ${label} stderr ---`, r.got.native.stderr.trimEnd());
        }
        const norm = (x) => (x?.stdout ?? '').trim().replace(/[ \t]+/g, ' ');
        if (runs.before && runs.after && norm(runs.before) === norm(runs.after) && runs.before.exitCode === runs.after.exitCode) fail(at, 'the driver prints the same before and after the fix: it does not show the bug');
        if (rs && runs.before && repoMetadata.has(issue.repoId)) {
          // The console's recorded runs: every declared run on the buggy snapshot (the first is the `before` run just made).
          const declared = runsOf(cfg.runs);
          const recorded = [recordedOf(declared[0], runs.before)];
          for (const run of declared.slice(1)) {
            const { mode, args, stdin, bin, example, profile } = run;
            recorded.push(recordedOf(run, await runRust({ files, mode, args, stdin, bin, example, profile })));
          }
          repoMetadata.get(issue.repoId).recorded = recorded;
        }
        if (!problems.some((p) => p.startsWith(`${at}:`))) {
          mkdirSync(join(bossDir, 'verification'), { recursive: true });
          writeFileSync(join(bossDir, 'verification', 'log.txt'), log.join('\n') + '\n');
        }
      }
    } finally { rmSync(temp, { recursive: true, force: true }); }
  }
  if (!native && !py && !react && !rs && existsSync(join(bossDir, 'verification', 'verify.mjs'))) {
    const verify = spawnSync(process.execPath, [join(bossDir, 'verification', 'verify.mjs')], { cwd: root, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 << 20 });
    if (verify.status !== 0) fail(at, `verification failed: ${(verify.stderr || verify.stdout || verify.error?.message || 'nonzero exit').trim()}`);
    else {
      if (!verify.stdout.trim()) fail(at, 'verification must emit its before/after and trace evidence');
      writeFileSync(join(bossDir, 'verification', 'log.txt'), verify.stdout);
    }
  }
}
if (native) await stopC();
if (py) await stopPy();
if (rs) await stopRust();
if (track === 'sql') stopCluster();
if (problems.length) {
  console.error(`${track}: ${problems.length} boss build problem(s)`);
  for (const p of problems) console.error(`- ${p}`);
  process.exit(1);
}
// Replace current source bosses and discard legacy issues whose snapshot folders have been removed.
const replacingRepos = new Set(repoIds);
pack.issues = [...pack.issues.filter((i) => !ids.has(i.id) && !replacingRepos.has(i.repoId) && existsSync(join(repoDir, i.repoId, 'files'))), ...issues];
pack.repoIds = [...new Set([...pack.repoIds.filter((id) => !id.includes('-boss-') || existsSync(join(repoDir, id, 'files'))), ...repoIds])];
if (pack.issues.length !== 3) { console.error(`${track}: retained unexpected legacy boss issues; remove obsolete snapshots/sources first`); process.exit(1); }
for (const [id, metadata] of repoMetadata) writeFileSync(join(repoDir, id, 'repo.json'), `${JSON.stringify(metadata, null, 2)}\n`);
writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
console.log(`${track}: built ${issues.length} bosses across ${repoIds.length} repos; all snapshots, references, diffs, and verifications passed.`);
