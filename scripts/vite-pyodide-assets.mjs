// Serves the in-browser Python runtime (Pyodide: CPython 3.14 on WebAssembly, ~13.5 MB) straight from node_modules, from the Vite
// dev server and `vite preview`, under /pyodide/<version>/. Nothing is copied into public/ or dist/ and nothing is committed (the
// package is a normal dependency installed by pnpm). A build without the package, or with INKLING_NO_PYODIDE=1, defines
// __INKLING_PYODIDE__ as null and the app keeps the "runtime not installed" stub runner.
//   __INKLING_PYODIDE__ = { version, base: '/pyodide/<version>/' } | null     (read by src/main.ts)
// A hosted static build (`pnpm build:subpath`, `emit: true`) copies the same five files into the build output instead, at
// <vite base>pyodide/<version>/, so Python loads from the app's own origin (the largest file is 9.6 MB).
// Files: what loadPyodide({ indexURL }) asks for. pyodide.mjs (the loader) and pyodide.asm.mjs (the emscripten glue) are imported,
// pyodide.asm.wasm, python_stdlib.zip and pyodide-lock.json are fetched.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FILES = {
  'pyodide.mjs': 'text/javascript',
  'pyodide.asm.mjs': 'text/javascript',
  'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip',
  'pyodide-lock.json': 'application/json',
};

export function pyodideAssets({ root = process.cwd(), emit = false } = {}) {
  const pkgDir = join(root, 'node_modules', 'pyodide');
  let version = null;
  try {
    if (process.env.INKLING_NO_PYODIDE !== '1' && existsSync(join(pkgDir, 'pyodide.asm.wasm'))) {
      version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;
    }
  } catch {
    version = null;
  }
  let base = version ? `/pyodide/${version}/` : null;
  const middleware = (req, res, next) => {
    const url = (req.url ?? '').split('?')[0];
    if (!base || !url.startsWith(base)) return next();
    const name = url.slice(base.length);
    const type = Object.hasOwn(FILES, name) ? FILES[name] : null;
    const file = type ? join(pkgDir, name) : null;
    if (!file || !existsSync(file)) {
      res.statusCode = 404;
      return res.end('not found');
    }
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Length', statSync(file).size);
    // The URL carries the package version, so a cached copy is never stale.
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    createReadStream(file).pipe(res);
  };
  return {
    name: 'inkling-pyodide-assets',
    config: (userConfig) => {
      if (version && emit) base = `${(userConfig.base ?? '/').replace(/\/?$/, '/')}pyodide/${version}/`;
      return { define: { __INKLING_PYODIDE__: JSON.stringify(version ? { version, base } : null) } };
    },
    generateBundle() {
      if (!version || !emit) return;
      for (const name of Object.keys(FILES)) this.emitFile({ type: 'asset', fileName: `pyodide/${version}/${name}`, source: readFileSync(join(pkgDir, name)) });
    },
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}
