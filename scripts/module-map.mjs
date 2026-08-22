// Bundles ES modules for the sandboxed runners into a "module map": { [specifier]: code }, where every import between
// the bundled modules is a bare specifier (entries keep their own, shared chunks become `${prefix}<chunk>.js`). The
// sandbox links them with an import map (Svelte frames) or blob URLs (the JS worker), so nothing is fetched at run
// time. Uses Vite's build API (Rolldown), already a dependency. Shared by build-svelte-runtime.mjs and vendor-packages.mjs.
import { build } from 'vite';

/**
 * @param {{ root: string, entries: Record<string, string>, prefix: string, external?: (string|RegExp)[],
 *           alias?: Record<string, string>, plugins?: any[], define?: Record<string, string> }} o
 *   entries: specifier → module id to bundle (a bare package id resolved from `root`, or an absolute path)
 * @returns {Promise<Record<string, string>>}   (the npm packages bundled are on the result's `packagesUsed`: dirs)
 */
export async function buildModuleMap({ root, entries, prefix, external = [], alias = {}, plugins = [], define = {} }) {
  const specs = Object.keys(entries);
  const input = Object.fromEntries(specs.map((s, i) => [`e${i}`, entries[s]]));
  const result = await build({
    configFile: false,
    root,
    logLevel: 'warn',
    plugins,
    resolve: { alias, conditions: ['browser', 'module', 'import', 'default'], mainFields: ['browser', 'module', 'main'] },
    define: { 'process.env.NODE_ENV': '"production"', ...define },
    build: {
      write: false,
      minify: true,
      target: 'es2022',
      modulePreload: false,
      copyPublicDir: false,
      rollupOptions: {
        input,
        external,
        preserveEntrySignatures: 'strict',
        output: { format: 'es', entryFileNames: '[name].js', chunkFileNames: 'c-[hash].js' },
      },
    },
  });
  const output = (Array.isArray(result) ? result[0] : result).output.filter((o) => o.type === 'chunk');
  const specFor = (file) => {
    const m = /^e(\d+)\.js$/.exec(file);
    return m ? specs[Number(m[1])] : prefix + file;
  };
  const map = {};
  for (const chunk of output) {
    const code = chunk.code.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])\.\/([\w.-]+\.js)\2/g, (_, pre, q, file) => pre + q + specFor(file) + q);
    map[specFor(chunk.fileName)] = code;
  }
  for (const s of specs) if (!map[s]) throw new Error(`module map: no chunk for ${s}`);
  // Which npm packages ended up in the bundle (for licence notices): node_modules/<name> or node_modules/@scope/<name>.
  const dirs = new Set();
  for (const chunk of output)
    for (const id of chunk.moduleIds ?? Object.keys(chunk.modules ?? {})) {
      const mm = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(id.replace(/\\/g, '/').replace(/^\0/, ''));
      if (mm) dirs.add(mm[1]);
    }
  Object.defineProperty(map, 'packagesUsed', { value: [...dirs].sort(), enumerable: false });
  return map;
}
