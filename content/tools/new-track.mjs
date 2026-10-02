#!/usr/bin/env node
// Scaffolds an empty native track so build-stage1.mjs can run on it: content/<c|cpp>/pack.json (a valid empty ContentPack),
// src/{stage1,steps,stage2,stage3,bosses}/ and a chapters.mjs stub. Refuses to touch an existing pack.
//   node content/tools/new-track.mjs <c|cpp>
// INKLING_CONTENT_ROOT=<dir> scaffolds under <dir> instead of content/ (the content vitest does).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NATIVE_TRACKS } from './tracks.mjs';

const track = process.argv[2];
if (!NATIVE_TRACKS.includes(track)) {
  console.error(`usage: new-track.mjs <${NATIVE_TRACKS.join('|')}>`);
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
// A cpp chapter can suggest the C track first: needs: { language: 'c', upTo: 3 }.
export const chapters = [];
export const concepts = [];
`,
);
console.log(`scaffolded ${dir}`);
