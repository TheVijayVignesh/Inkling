// Runs JavaScript the way Inkling's runner does (src/lib/runner/worker.js), in Node, for verifying answer keys:
// snippets as an async function body with a console formatted by the app's own formatArgs; repo drivers as ES modules
// against the repo's files. Ends once no timers are pending. Output lines are normalized like the graders do.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatArgs } from '../../src/lib/runner/inspect.js';

// Native timers, captured before any run swaps in the tracked ones.
const nativeSetTimeout = globalThis.setTimeout;
const nativeClearTimeout = globalThis.clearTimeout;
const nativeSetInterval = globalThis.setInterval;
const nativeClearInterval = globalThis.clearInterval;

export const normalizeOutput = (text) =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');

export function harness() {
  const lines = [];
  let done = false;
  const describe = (e) => (e instanceof Error ? (e.name || 'Error') + ': ' + e.message : formatArgs([e]));
  const emit = (text) => !done && lines.push(text);
  const log = (...args) => emit(formatArgs(args));
  const console = { log, info: log, debug: log, warn: log, error: log, trace: log, table: log, dir: (v) => emit(formatArgs([v])) };
  const timers = new Set();
  const api = {
    setTimeout: (fn, ms, ...a) => {
      const id = nativeSetTimeout(() => {
        timers.delete(id);
        try {
          fn(...a);
        } catch (e) {
          uncaught(e, 'Uncaught ');
        }
      }, ms);
      timers.add(id);
      return id;
    },
    clearTimeout: (id) => {
      timers.delete(id);
      nativeClearTimeout(id);
    },
    setInterval: (fn, ms, ...a) => {
      const id = nativeSetInterval(() => {
        try {
          fn(...a);
        } catch (e) {
          uncaught(e, 'Uncaught ');
        }
      }, ms);
      timers.add(id);
      return id;
    },
    clearInterval: (id) => {
      timers.delete(id);
      nativeClearInterval(id);
    },
  };
  function uncaught(e, prefix) {
    emit(prefix + describe(e));
    done = true;
    for (const t of timers) (nativeClearTimeout(t), nativeClearInterval(t));
    timers.clear();
  }
  const onRejection = (reason) => uncaught(reason, 'Uncaught (in promise) ');
  async function idle() {
    for (let i = 0; i < 400 && timers.size && !done; i++) await new Promise((r) => nativeSetTimeout(r, 5));
    await new Promise((r) => setImmediate(r));
    await new Promise((r) => nativeSetTimeout(r, 0));
  }
  return { lines, console, api, uncaught, onRejection, idle, finish: () => (done = true) };
}

/** Runs a snippet (async function body, sloppy mode) and returns its normalized output. */
export async function runSnippet(code) {
  const h = harness();
  process.on('unhandledRejection', h.onRejection);
  try {
    const AsyncFunction = (async () => {}).constructor;
    let fn;
    try {
      fn = new AsyncFunction('console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', code);
    } catch (e) {
      h.uncaught(e, '');
      return normalizeOutput(h.lines.join('\n'));
    }
    try {
      await fn(h.console, h.api.setTimeout, h.api.clearTimeout, h.api.setInterval, h.api.clearInterval);
    } catch (e) {
      h.uncaught(e, 'Uncaught ');
    }
    await h.idle();
  } finally {
    process.off('unhandledRejection', h.onRejection);
    h.finish();
  }
  return normalizeOutput(h.lines.join('\n'));
}

/** Runs an ES-module driver at the repo root against the repo's files (relative imports only). */
export async function runDriver(files, driver) {
  const dir = mkdtempSync(join(tmpdir(), 'inkling-run-'));
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    writeFileSync(join(dir, '__driver__.js'), driver);
    const h = harness();
    const saved = { console: globalThis.console, ...Object.fromEntries(Object.keys(h.api).map((k) => [k, globalThis[k]])) };
    process.on('unhandledRejection', h.onRejection);
    globalThis.console = h.console;
    Object.assign(globalThis, h.api);
    try {
      try {
        await import(pathToFileURL(join(dir, '__driver__.js')).href);
      } catch (e) {
        h.uncaught(e, e instanceof SyntaxError ? '' : 'Uncaught ');
      }
      await h.idle();
    } finally {
      Object.assign(globalThis, saved);
      process.off('unhandledRejection', h.onRejection);
      h.finish();
    }
    return normalizeOutput(h.lines.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
