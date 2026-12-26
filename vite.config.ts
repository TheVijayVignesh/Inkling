/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { clangAssets } from './scripts/vite-clang-assets.mjs';
import { pyodideAssets } from './scripts/vite-pyodide-assets.mjs';

// Grading calls go to the local proxy (proxy/server.ts), which holds the API keys; the browser never sees them.
const proxyTarget = process.env.INKLING_PROXY_URL ?? 'http://127.0.0.1:8797';
const api = { '/api': { target: proxyTarget, changeOrigin: true } };

// Hosted static build (`pnpm build:subpath`): VITE_BASE=/inkling/ serves the app under a sub-path, INKLING_RUNTIMES=cdn loads
// clang from jsDelivr and copies Pyodide into the build instead of serving both from node_modules, and VITE_INKLING_PROXY=off turns off every /api call (no grading
// proxy behind a static host; see src/lib/hosting.ts). Local dev keeps '/', the local runtimes and the proxy.
const cdn = process.env.INKLING_RUNTIMES === 'cdn';

// The e2e engine suite serves the stable fixture content from its own public dir and build (playwright.config.ts).
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  // clangAssets serves the C/C++ toolchain from node_modules (dev and preview); see scripts/vite-clang-assets.mjs.
  // pyodideAssets does the same for the Python runtime (Pyodide); see scripts/vite-pyodide-assets.mjs.
  plugins: [svelte(), clangAssets({ cdn }), pyodideAssets({ emit: cdn })],
  publicDir: process.env.INKLING_PUBLIC_DIR ?? 'public',
  build: { outDir: process.env.INKLING_OUT_DIR ?? 'dist' },
  server: { proxy: api },
  // PGlite loads its WASM and data files relative to its own module; pre-bundling would break those URLs.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  preview: { proxy: api },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
});
