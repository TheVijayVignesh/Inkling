// Runs inside a dedicated Worker created by the opaque-origin sandbox iframe (see sandbox.ts).
// formatArgs is prepended from inspect.js. Messages out: {type:'line', level, text, uncaught?, where?} | {type:'truncated'}
// | {type:'done'}. `where` (uncaught errors) is the raw stack plus `origins`, which sandbox.ts maps back to repo files.
/* global formatArgs */
(() => {
  const post = self.postMessage.bind(self);
  let maxLines = 1000;
  let lines = 0;
  let finished = false;

  // Where a stack's URLs come from: blob URL (or the console code's sourceURL) → [repo path or null for the console
  // code, lines added before its first line]. The Function constructor puts 2 header lines above the console code.
  const CONSOLE = 'inkling-console.js'; // keep in step with CONSOLE_SOURCE in stack.ts
  const origins = {};

  function emit(level, text, uncaught = false, err) {
    if (finished) return;
    if (lines >= maxLines) {
      post({ type: 'truncated' });
      finish();
      return;
    }
    lines++;
    post({ type: 'line', level, text, uncaught, where: err === undefined ? undefined : site(err) });
  }

  // The engine's own location data for an error (V8 `at fn (url:line:col)`, JavaScriptCore `fn@url:line:col` and its
  // non-standard line/sourceURL); sandbox.ts turns it into repo files and lines.
  function site(e) {
    try {
      if (!(e instanceof Error) || typeof e.stack !== 'string') return undefined;
      return { stack: e.stack.slice(0, 4000), line: e.line, sourceURL: e.sourceURL, origins };
    } catch {
      return undefined;
    }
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
    emit('error', prefix + describe(e), true, e);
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
  for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'Worker', 'SharedWorker', 'BroadcastChannel', 'navigator', 'postMessage']) {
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
  // The driver is a module at the repo root, so it imports e.g. './src/cart.js'. Specifiers may leave out '.js' or
  // '/index.js'. CommonJS files (require / module.exports) are wrapped as modules whose default export is
  // module.exports; their relative requires are linked like imports. npm packages bundled for the repo (`vendor`, a
  // module map from scripts/vendor-packages.mjs) link the same way, after the Node globals (Buffer, process) load;
  // any other package fails with a clear error.
  const SPEC = /(\b(?:import|export)\b[^'"`;]*?\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\2/g;
  const REQUIRE = /\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g;
  const isCommonJs = (src) => /\bmodule\.exports\b|\bexports\.[\w$]+\s*=|\brequire\s*\(\s*['"]/.test(src) && !/^\s*(import|export)\s/m.test(src);

  function resolvePath(from, spec) {
    const parts = from.split('/').slice(0, -1);
    for (const seg of spec.split('/')) {
      if (seg === '..') parts.pop();
      else if (seg !== '.' && seg !== '') parts.push(seg);
    }
    return parts.join('/');
  }

  const BARE = /(\b(?:import|export)\b[^'"`;]*?\bfrom\s*|\bimport\s*\(\s*|\bimport\s*(?=['"]))(['"])([^'"./][^'"]*)\2/g;
  const GLOBALS = 'inkling:node-globals';

  function linker(files, vendor) {
    const urls = {};
    const vendorUrls = {};
    const vendorVisiting = new Set();
    const pkg = (spec) => (vendor ? spec.replace(/^node:/, '') : spec);
    const hasPkg = (spec) => !!vendor && Object.prototype.hasOwnProperty.call(vendor, pkg(spec));
    function noPackage(spec) {
      return new Error("Cannot find module '" + spec + "': the console can load this repo's own files" + (vendor ? ' and its bundled packages (' + Object.keys(vendor).filter((k) => !k.startsWith('@') && k !== GLOBALS).join(', ') + ')' : ', not npm packages or Node built-ins'));
    }
    function vendorUrl(spec) {
      const key = pkg(spec);
      if (vendorUrls[key]) return vendorUrls[key];
      if (vendorVisiting.has(key)) throw new Error('Circular package imports are not supported in the console: ' + key);
      vendorVisiting.add(key);
      const src = vendor[key].replace(BARE, (m, pre, q, s) => (hasPkg(s) ? pre + q + vendorUrl(s) + q : m));
      vendorVisiting.delete(key);
      return (vendorUrls[key] = blob(src));
    }
    const globalsImport = () => (vendor && hasPkg(GLOBALS) ? 'import ' + JSON.stringify(vendorUrl(GLOBALS)) + ';\n' : '');
    function linkBare(src) {
      return src.replace(BARE, (m, pre, q, spec) => {
        // Packages this repo doesn't bundle are left as they are: the browser reports them (comments can match too).
        return hasPkg(spec) ? pre + q + vendorUrl(spec) + q : m;
      });
    }
    const visiting = new Set();
    const has = (p) => Object.prototype.hasOwnProperty.call(files, p);
    const find = (path) => [path, path + '.js', path + '.mjs', path + '.cjs', path + '/index.js'].find(has);
    // `own` = [file, head]: a repo file (file null: the console's code) whose source follows `head`, text we added.
    const blob = (src, own) => {
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      if (own) origins[url] = [own[0], own[1].split('\n').length - 1];
      return url;
    };
    function rewrite(src, from) {
      const head = globalsImport();
      return { code: head + linkBare(src.replace(SPEC, (m, pre, q, spec) => pre + q + urlFor(resolvePath(from, spec)) + q)), head };
    }
    function wrapCommonJs(src, from) {
      const deps = [];
      const ids = {};
      src.replace(REQUIRE, (m, q, spec) => {
        if (!(spec in ids) && (spec.startsWith('.') || hasPkg(spec))) {
          ids[spec] = '__req' + deps.length;
          deps.push('import ' + ids[spec] + ' from ' + JSON.stringify(spec.startsWith('.') ? urlFor(resolvePath(from, spec)) : vendorUrl(spec)) + ';');
        }
        return m;
      });
      const table = Object.entries(ids).map(([k, v]) => JSON.stringify(k) + ': ' + v).join(', ');
      const head =
        globalsImport() +
        deps.join('\n') +
        '\nconst __linked = {' + table + '};\n' +
        'const require = (s) => { if (Object.prototype.hasOwnProperty.call(__linked, s)) return __linked[s]; throw new Error(' + JSON.stringify(noPackage('').message) + '.replace("\'\'", "\'" + s + "\'")); };\n' +
        'const module = { exports: {} }; let exports = module.exports;\n';
      return { code: head + src + '\nexport default module.exports;\n', head };
    }
    function ownBlob(src, from, file) {
      const { code, head } = isCommonJs(src) ? wrapCommonJs(src, from) : rewrite(src, from);
      return blob(code, [file, head]);
    }
    function urlFor(path) {
      const real = find(path);
      if (!real) throw new Error("Cannot find module './" + path + "'");
      if (urls[real]) return urls[real];
      if (visiting.has(real)) throw new Error('Circular imports are not supported in the console: ' + real);
      visiting.add(real);
      const src = files[real];
      const url = ownBlob(src, real, real);
      visiting.delete(real);
      return (urls[real] = url);
    }
    // The driver is the console's code: its origin has no file.
    return (driver) => ownBlob(driver, '__driver__.js', null);
  }

  self.onmessage = async (ev) => {
    self.onmessage = null;
    maxLines = ev.data.maxLines;
    if (ev.data.modules) {
      let entry;
      try {
        entry = linker(ev.data.modules, ev.data.vendor)(ev.data.code);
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
      // The sourceURL names this code in stacks (where the engine reports it at all: JavaScriptCore doesn't).
      origins[CONSOLE] = [null, 2];
      fn = new AsyncFunction(ev.data.code + '\n//# sourceURL=' + CONSOLE);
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
