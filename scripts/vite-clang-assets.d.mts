import type { Plugin } from 'vite';
/** `cdn`: load the toolchain from jsDelivr (hosted static builds) instead of serving it from node_modules. */
export function clangAssets(opts?: { root?: string; cdn?: boolean }): Plugin;
