#!/usr/bin/env node
// Publishes an audited track from the content/ staging area into the app's public/content/<track>/:
//   pack.json            the track's pack (concepts, lessons, questions, bosses, repo ids)
//   repos/<id>.json      one bundle per repo: files + the app's symbol index (scripts/js-index.mjs) + summary rubric
// Stale bundles that the pack no longer lists are removed. Fails (writing nothing) when a locate answer, trace step,
// grader span or boss gold location names a symbol the app's index does not have, or a referenced file is missing.
//
//   node scripts/publish-content.mjs js
//
// JavaScript only for now: Svelte and SQL need their own indexers and runners (M9).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildSymbolIndex } from './js-index.mjs';

const track = process.argv[2];
if (track !== 'js') {
  console.error('usage: node scripts/publish-content.mjs js   (Svelte and SQL publish in M9)');
  process.exit(2);
}
const src = join('content', track);
const out = join('public', 'content', track);
const pack = JSON.parse(readFileSync(join(src, 'pack.json'), 'utf8'));
const problems = [];

const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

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
    symbolIndex: buildSymbolIndex(files),
    ...(meta.summaryRubric && { summaryRubric: meta.summaryRubric }),
  };
}

// ---- every reference resolves against what the app will load ----
const hasFile = (repo, file) => typeof bundles[repo]?.files[file] === 'string';
const hasSym = (repo, file, name) => !!bundles[repo]?.symbolIndex.files[file]?.symbols.some((s) => s.name === name);
const lineCount = (repo, file) => bundles[repo].files[file].replace(/\n$/, '').split('\n').length;
const span = (at, repo, s) => {
  if (!hasFile(repo, s.file)) return problems.push(`${at}: ${repo}/${s.file} missing`);
  if (s.name && !hasSym(repo, s.file, s.name)) problems.push(`${at}: ${s.file}:${s.name} is not in the app's symbol index`);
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
  if (q.type === 'click_function') span(q.id, repo, q.answerKey);
  if (q.type === 'ordered_trace') for (const s of q.answerKey.steps) span(q.id, repo, s);
  for (const g of q.graderContext ?? []) span(q.id, repo, g);
}
for (const i of pack.issues) {
  if (!bundles[i.repoId]) {
    problems.push(`${i.id}: repo ${i.repoId} not in the pack`);
    continue;
  }
  for (const f of i.goldFiles) span(i.id, i.repoId, { file: f });
  for (const s of [...i.goldFunctions, ...i.goldTrace, ...i.goldRanges]) span(i.id, i.repoId, s);
  for (const spans of Object.values(i.graderContext ?? {})) for (const s of spans) span(i.id, i.repoId, s);
}

if (problems.length) {
  for (const p of problems) console.error('FAIL ', p);
  console.error(`${problems.length} problem(s); nothing written.`);
  process.exit(1);
}

mkdirSync(join(out, 'repos'), { recursive: true });
writeFileSync(join(out, 'pack.json'), JSON.stringify(pack, null, 2) + '\n');
for (const [id, b] of Object.entries(bundles)) writeFileSync(join(out, 'repos', `${id}.json`), JSON.stringify(b) + '\n');
const stale = readdirSync(join(out, 'repos')).filter((n) => n.endsWith('.json') && !bundles[n.slice(0, -5)]);
for (const n of stale) rmSync(join(out, 'repos', n));
const count = (s) => pack.questions.filter((q) => q.stage === s).length;
console.log(
  `published ${track}: ${pack.concepts.length} concepts, ${pack.lessons.length} lessons, questions S1 ${count(1)} / S2 ${count(2)} / S3 ${count(3)}, ` +
    `${pack.issues.length} bosses, ${pack.repoIds.length} repos${stale.length ? `; removed ${stale.join(', ')}` : ''}`,
);
if (!existsSync(join(out, 'pack.json'))) process.exit(1);
