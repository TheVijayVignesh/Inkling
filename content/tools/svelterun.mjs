// Verifies Svelte 5 claims for content answer keys, with the app's own Svelte (root node_modules) and jsdom
// (content/tools/node_modules):
//   ssr(files, entry, props)          server-render → normalized HTML (hydration markers removed)
//   mountRun(files, entry, actions)   mount in jsdom, run actions (click / input / call), return text after each step
//   runModule(code)                   run a .svelte.js module (runes allowed) and return its console output
// `files` maps paths ('App.svelte', 'lib/state.svelte.js', 'lib/util.js') to source; relative imports between them work.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compile, compileModule } from 'svelte/compiler';
import { formatArgs } from '../../src/lib/runner/inspect.js';
import { normalizeOutput } from './jsrun.mjs';

const here = dirname(fileURLToPath(import.meta.url));
let seq = 0;

/** Compiles every file into a fresh directory inside the repo (so `svelte` resolves) and returns its path. */
function build(files, generate) {
  const dir = join(here, '.tmp-run', `${process.pid}-${Date.now()}-${seq++}`);
  const rewrite = (code) => code.replace(/(from\s+['"])(\.{1,2}\/[^'"]+?\.svelte)(['"])/g, '$1$2.js$3');
  for (const [path, source] of Object.entries(files)) {
    const out = join(dir, path.endsWith('.svelte') ? `${path}.js` : path);
    mkdirSync(dirname(out), { recursive: true });
    let code = source;
    if (path.endsWith('.svelte')) code = compile(source, { generate, filename: path, dev: false }).js.code;
    else if (/\.svelte\.(js|ts)$/.test(path)) code = compileModule(source, { generate, filename: path, dev: false }).js.code;
    writeFileSync(out, rewrite(code));
  }
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
  return dir;
}
const entryUrl = (dir, entry) => pathToFileURL(join(dir, entry.endsWith('.svelte') ? `${entry}.js` : entry)).href;

export const cleanHtml = (html) =>
  html
    .replace(/<!--[^>]*-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

export async function ssr(files, entry, props = {}) {
  const dir = build(files, 'server');
  try {
    const { render } = await import('svelte/server');
    const mod = await import(entryUrl(dir, entry));
    return cleanHtml(render(mod.default, { props }).body);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

import { execFileSync } from 'node:child_process';

function inChild(req) {
  const file = join(here, '.tmp-run', `req-${process.pid}-${Date.now()}-${seq++}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(req));
  try {
    const out = execFileSync(process.execPath, ['--conditions=browser', join(here, 'svelte-client.mjs'), file], { encoding: 'utf8', maxBuffer: 1 << 24, timeout: 30_000 });
    const r = JSON.parse(out);
    if (!r.ok) throw new Error(r.error);
    return r.result;
  } finally {
    rmSync(file, { force: true });
  }
}

/**
 * Mounts `entry` in jsdom (client build), runs `actions`, and reads the target's text after mounting and after each
 * action. Actions: { click: selector } | { input: selector, value } | { check: selector, checked } | { wait: ms }.
 * Returns { texts: string[], html: string (final), logs: string }.
 */
export async function mountRun(files, entry, options = {}) {
  return inChild({ kind: 'mount', files, entry, options });
}

/** Runs a .svelte.js module that uses runes (it may import other files) and returns its console output. */
export async function runModule(code, files = {}) {
  return inChild({ kind: 'module', code, files });
}
