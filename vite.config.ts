/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Grading calls go to the local proxy (proxy/server.ts), which holds the API keys; the browser never sees them.
const proxyTarget = process.env.INKLING_PROXY_URL ?? 'http://127.0.0.1:8787';
const api = { '/api': { target: proxyTarget, changeOrigin: true } };

export default defineConfig({
  plugins: [svelte()],
  server: { proxy: api },
  preview: { proxy: api },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
});
