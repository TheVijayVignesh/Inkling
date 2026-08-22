#!/usr/bin/env node
// Bundles the Svelte runtime (every browser subpath of the installed `svelte` package) into
// src/lib/runner/generated/svelte-runtime.json: { version, modules: { 'svelte/internal/client': code, … } }. The
// Svelte runner (src/lib/runner/svelte.ts) gives these to the sandbox frame, which maps them with an import map:
// the frame has no network, so the runtime travels with the run. Re-run after upgrading svelte
// (tests/unit/svelte-runner.test.ts fails while the versions differ).
//
//   node scripts/build-svelte-runtime.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildModuleMap } from './module-map.mjs';

const pkg = JSON.parse(readFileSync('node_modules/svelte/package.json', 'utf8'));
// Server, compiler and type-only entries never run in the browser frame.
const skip = new Set(['.', './package.json', './compiler', './internal', './internal/server', './server', './elements', './action']);
const subpaths = ['svelte', ...Object.keys(pkg.exports).filter((k) => !skip.has(k)).map((k) => 'svelte' + k.slice(1))];
const modules = await buildModuleMap({
  root: process.cwd(),
  entries: Object.fromEntries(subpaths.map((s) => [s, s])),
  prefix: '@svelte-runtime/',
});
mkdirSync('src/lib/runner/generated', { recursive: true });
const out = { version: pkg.version, modules };
writeFileSync('src/lib/runner/generated/svelte-runtime.json', JSON.stringify(out) + '\n');
const kb = Math.round(JSON.stringify(out).length / 1024);
console.log(`svelte ${pkg.version}: ${Object.keys(modules).length} modules (${subpaths.length} entries), ${kb} KB`);
