import type { Plugin } from 'vite';
/** `emit`: copy the runtime into the build output under <base>pyodide/<version>/ (hosted static builds) instead of serving it from node_modules. */
export function pyodideAssets(opts?: { root?: string; emit?: boolean }): Plugin;
