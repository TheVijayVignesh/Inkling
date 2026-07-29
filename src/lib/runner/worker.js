// Runs inside a dedicated Worker created by the opaque-origin sandbox iframe (see sandbox.ts).
// formatArgs is prepended from inspect.js. Messages out: {type:'line', level, text} | {type:'truncated'} | {type:'done'}.
/* global formatArgs */
(() => {
  const post = self.postMessage.bind(self);
  let maxLines = 1000;
  let lines = 0;
  let finished = false;

  function emit(level, text, uncaught = false) {
    if (finished) return;
    if (lines >= maxLines) {
      post({ type: 'truncated' });
      finish();
      return;
    }
    lines++;
    post({ type: 'line', level, text, uncaught });
  }

  function finish() {
    if (finished) return;
    finished = true;
    post({ type: 'done' });
  }

  function describe(e) {
    return e instanceof Error ? (e.name || 'Error') + ': ' + e.message : formatArgs([e]);
  }

  // An uncaught error ends the run, as it would end a Node process.
  function uncaught(e, prefix) {
    emit('error', prefix + describe(e), true);
    finish();
  }

  const log = (level) => (...args) => emit(level, formatArgs(args));
  const consoleApi = {
    log: log('log'),
    info: log('info'),
    debug: log('debug'),
    warn: log('warn'),
    error: log('error'),
    trace: log('log'),
    dir: (v) => emit('log', formatArgs([v])),
    table: log('log'),
  };

  // Track timers so the run ends once nothing is scheduled.
  const timers = new Set();
  const st = setTimeout;
  const ct = clearTimeout;
  const si = setInterval;
  const ci = clearInterval;
  // End once nothing is scheduled. Two task hops: the browser reports unhandled rejections in a task of its own,
  // which must run before we declare the run over.
  function settleSoon() {
    if (timers.size === 0) st(() => st(() => timers.size === 0 && finish(), 0), 0);
  }
  const api = {
    setTimeout(fn, ms, ...a) {
      const id = st(() => {
        timers.delete(id);
        try {
          if (typeof fn === 'function') fn(...a);
        } catch (e) {
          return uncaught(e, 'Uncaught ');
        }
        settleSoon();
      }, ms);
      timers.add(id);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
      ct(id);
      settleSoon();
    },
    setInterval(fn, ms, ...a) {
      const id = si(() => {
        try {
          fn(...a);
        } catch (e) {
          uncaught(e, 'Uncaught ');
        }
      }, ms);
      timers.add(id);
      return id;
    },
    clearInterval(id) {
      timers.delete(id);
      ci(id);
      settleSoon();
    },
  };

  // Nothing the snippet needs can reach the network, storage or other contexts. (The iframe's CSP and opaque
  // origin already block these; removing them gives a clear error instead of a silent failure.)
  for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'Worker', 'SharedWorker', 'BroadcastChannel', 'navigator']) {
    try {
      Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false });
    } catch {
      /* ignore */
    }
  }
  Object.defineProperty(self, 'console', { value: consoleApi });
  Object.assign(self, api);

  self.addEventListener('unhandledrejection', (ev) => {
    ev.preventDefault();
    uncaught(ev.reason, 'Uncaught (in promise) ');
  });

  // Repo mode: every file becomes a blob module; relative import specifiers are rewritten to those blobs.
  // The driver is a module at the repo root, so it imports e.g. './src/cart.js'.
  const SPEC = /(\b(?:import|export)\b[^'"`;]*?\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\2/g;

  function resolvePath(from, spec) {
    const parts = from.split('/').slice(0, -1);
    for (const seg of spec.split('/')) {
      if (seg === '..') parts.pop();
      else if (seg !== '.' && seg !== '') parts.push(seg);
    }
    return parts.join('/');
  }

  function linker(files) {
    const urls = {};
    const visiting = new Set();
    const blob = (src) => URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    function rewrite(src, from) {
      return src.replace(SPEC, (m, pre, q, spec) => pre + q + urlFor(resolvePath(from, spec)) + q);
    }
    function urlFor(path) {
      if (urls[path]) return urls[path];
      if (!Object.prototype.hasOwnProperty.call(files, path)) throw new Error("Cannot find module './" + path + "'");
      if (visiting.has(path)) throw new Error('Circular imports are not supported: ' + path);
      visiting.add(path);
      const url = blob(rewrite(files[path], path));
      visiting.delete(path);
      return (urls[path] = url);
    }
    return (driver) => blob(rewrite(driver, '__driver__.js'));
  }

  self.onmessage = async (ev) => {
    self.onmessage = null;
    maxLines = ev.data.maxLines;
    if (ev.data.modules) {
      let entry;
      try {
        entry = linker(ev.data.modules)(ev.data.code);
      } catch (e) {
        return uncaught(e, 'Uncaught ');
      }
      try {
        await import(entry);
      } catch (e) {
        return uncaught(e, e instanceof SyntaxError ? '' : 'Uncaught ');
      }
      return settleSoon();
    }
    const AsyncFunction = (async () => {}).constructor;
    let fn;
    try {
      fn = new AsyncFunction(ev.data.code);
    } catch (e) {
      return uncaught(e, '');
    }
    try {
      await fn();
    } catch (e) {
      return uncaught(e, 'Uncaught ');
    }
    settleSoon();
  };
})();
