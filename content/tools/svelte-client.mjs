// (child process, run with --conditions=browser) Verifies Svelte 5 claims for content answer keys, with the app's own Svelte (root node_modules) and jsdom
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

let dom;
async function ensureDom() {
  if (dom) return dom;
  const { JSDOM } = await import('./node_modules/jsdom/lib/api.js');
  dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
  const w = dom.window;
  for (const k of ['window', 'document', 'Node', 'Element', 'HTMLElement', 'Text', 'Comment', 'DocumentFragment', 'Event', 'KeyboardEvent', 'MouseEvent', 'InputEvent', 'CustomEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'MutationObserver'])
    if (!(k in globalThis) || k === 'window' || k === 'document' || k === 'Event' || k === 'CustomEvent') globalThis[k] = k === 'window' ? w : w[k];
  if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });
  return dom;
}

/**
 * Mounts `entry` with `props`, then runs `actions`, reading the target's text after mounting and after each action.
 * Actions: { click: selector } | { input: selector, value } | { check: selector, checked } | { wait: ms }.
 * Returns { texts: string[], html: string (final), logs: string } (console output during the run).
 */
export async function mountRun(files, entry, { props = {}, actions = [] } = {}) {
  await ensureDom();
  const dir = build(files, 'client');
  const logs = [];
  const saved = globalThis.console;
  const log = (...a) => logs.push(formatArgs(a));
  globalThis.console = { ...saved, log, info: log, warn: log, error: log };
  const target = document.createElement('div');
  document.body.appendChild(target);
  try {
    const { mount, unmount, flushSync, tick } = await import('svelte');
    const mod = await import(entryUrl(dir, entry));
    const app = mount(mod.default, { target, props });
    flushSync();
    const text = () => target.textContent.replace(/\s+/g, ' ').trim();
    const texts = [text()];
    for (const a of actions) {
      const el = a.click || a.input || a.check ? target.querySelector(a.click ?? a.input ?? a.check) : null;
      if ((a.click || a.input || a.check) && !el) throw new Error(`no element ${a.click ?? a.input ?? a.check}`);
      if (a.click) el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      if (a.input) {
        el.value = a.value;
        el.dispatchEvent(new window.Event('input', { bubbles: true }));
      }
      if (a.check) {
        el.checked = a.checked;
        el.dispatchEvent(new window.Event('change', { bubbles: true }));
      }
      if (a.wait) await new Promise((r) => setTimeout(r, a.wait));
      await tick();
      flushSync();
      texts.push(text());
    }
    const html = cleanHtml(target.innerHTML);
    unmount(app);
    return { texts, html, logs: normalizeOutput(logs.join('\n')) };
  } finally {
    globalThis.console = saved;
    target.remove();
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Runs a .svelte.js module that uses runes (and may import other files) and returns its console output. */
export async function runModule(code, files = {}) {
  await ensureDom();
  const dir = build({ ...files, 'main.svelte.js': code }, 'client');
  const logs = [];
  const saved = globalThis.console;
  const log = (...a) => logs.push(formatArgs(a));
  globalThis.console = { ...saved, log, info: log, warn: log, error: log };
  try {
    try {
      await import(pathToFileURL(join(dir, 'main.svelte.js')).href);
    } catch (e) {
      logs.push(`Uncaught ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
    }
    await new Promise((r) => setTimeout(r, 0));
    return normalizeOutput(logs.join('\n'));
  } finally {
    globalThis.console = saved;
    rmSync(dir, { recursive: true, force: true });
  }
}

// Child-process entry: node --conditions=browser svelte-client.mjs <request.json>
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { readFileSync } = await import('node:fs');
  const req = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  let result;
  try {
    result = req.kind === 'mount' ? await mountRun(req.files, req.entry, req.options) : await runModule(req.code, req.files);
    process.stdout.write(JSON.stringify({ ok: true, result }));
  } catch (e) {
    process.stdout.write(JSON.stringify({ ok: false, error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) }));
  }
  process.exit(0);
}
