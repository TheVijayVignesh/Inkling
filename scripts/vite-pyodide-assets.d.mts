import type { Plugin } from 'vite';
/** `cdn`: load the runtime from the official Pyodide CDN (hosted static builds) instead of serving it from node_modules. */
export function pyodideAssets(opts?: { root?: string; cdn?: boolean }): Plugin;
