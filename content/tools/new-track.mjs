#!/usr/bin/env node
// Scaffolds an empty runtime track (c, cpp, py, rust) so build-stage1.mjs can run on it: content/<track>/pack.json (a valid empty
// ContentPack), src/{stage1,steps,stage2,stage3,bosses}/ and a chapters.mjs stub (py and rust also get src/keys.json: the filled
// predict-output keys, starting empty with the toolchain label). Refuses to touch an existing pack.
//   node content/tools/new-track.mjs <c|cpp|py|rust>
// INKLING_CONTENT_ROOT=<dir> scaffolds under <dir> instead of content/ (the content vitest does).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRACKS, hasRuntime, isPython, isRust } from './tracks.mjs';
import { toolchain as pyToolchain } from './pyrun.mjs';
import { toolchain as rustToolchain } from './rustrun.mjs';

const track = process.argv[2];
const SCAFFOLDED = TRACKS.filter(hasRuntime);
if (!SCAFFOLDED.includes(track)) {
  console.error(`usage: new-track.mjs <${SCAFFOLDED.join('|')}>`);
  process.exit(2);
}
const root = process.env.INKLING_CONTENT_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, track);
if (existsSync(join(dir, 'pack.json'))) {
  console.error(`${join(dir, 'pack.json')} exists: nothing written`);
  process.exit(1);
}
for (const d of ['stage1', 'steps', 'stage2', 'stage3', 'bosses']) mkdirSync(join(dir, 'src', d), { recursive: true });
mkdirSync(join(dir, 'repos'), { recursive: true });
writeFileSync(join(dir, 'pack.json'), JSON.stringify({ language: track, concepts: [], lessons: [], questions: [], issues: [], repoIds: [] }, null, 2) + '\n');
writeFileSync(
  join(dir, 'src', 'chapters.mjs'),
  `// Chapters and the Stage 1 concept order of the ${track} track (see content/js/src/chapters.mjs for the shape).
// A new concept: { id: '${track}-name', chapter: 0, title: 'Title', new: true, lesson: { mentalModel, snippet, gotcha } }.
${isPython(track) ? "// Python: examples run on Pyodide (CPython 3.14); fence ```python; code <= 14 lines per part." : isRust(track) ? "// Rust: examples are compiled and run at build time with the pinned rustc (edition 2024); fence ```rust; code <= 18 lines per part." : "// A cpp chapter can suggest the C track first: needs: { language: 'c', upTo: 3 }."}
export const chapters = [];
export const concepts = [];
`,
);
if (isPython(track) || isRust(track)) writeFileSync(join(dir, 'src', 'keys.json'), JSON.stringify({ toolchain: (isRust(track) ? rustToolchain : pyToolchain).label, keys: {} }, null, 2) + '\n');
console.log(`scaffolded ${dir}`);
