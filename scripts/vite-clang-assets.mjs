// Serves the in-browser C/C++ toolchain (@yowasp/clang: ~105 MB of wasm + sysroot) straight from node_modules, from the
// Vite dev server and `vite preview`, under /clang/<version>/. Nothing is copied into public/ or dist/ and nothing is
// committed (the package is a normal dependency installed by pnpm). A build without the package, or with
// INKLING_NO_CLANG=1, defines __INKLING_CLANG__ as null and the app keeps the "tools not installed" stub runner.
//   __INKLING_CLANG__ = { version, base: '/clang/<version>/' } | null     (read by src/main.ts)
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FILES = {
  'bundle.js': 'text/javascript',
  'llvm.core.wasm': 'application/wasm',
  'llvm.core2.wasm': 'application/wasm',
  'llvm.core3.wasm': 'application/wasm',
  'llvm.core4.wasm': 'application/wasm',
  'llvm-resources.tar': 'application/x-tar',
};

export function clangAssets({ root = process.cwd() } = {}) {
  const pkgDir = join(root, 'node_modules', '@yowasp', 'clang');
  let version = null;
  try {
    if (process.env.INKLING_NO_CLANG !== '1' && existsSync(join(pkgDir, 'gen', 'llvm.core.wasm'))) {
      version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;
    }
  } catch {
    version = null;
  }
  const base = version ? `/clang/${version}/` : null;
  const middleware = (req, res, next) => {
    const url = (req.url ?? '').split('?')[0];
    if (!base || !url.startsWith(base)) return next();
    const name = url.slice(base.length);
    const type = Object.hasOwn(FILES, name) ? FILES[name] : null;
    const file = type ? join(pkgDir, 'gen', name) : null;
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
    name: 'inkling-clang-assets',
    config: () => ({ define: { __INKLING_CLANG__: JSON.stringify(version ? { version, base } : null) } }),
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}
