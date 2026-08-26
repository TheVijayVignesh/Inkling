#!/usr/bin/env node
// Bundles the npm packages a repo needs for its console into content/<track>/vendor/<repoId>.json:
//   { packages: [...], builtins: [...], notices: [{ name, version, license }], modules: { specifier: code } }
// (a module map, scripts/module-map.mjs; notices list every npm package inside the bundle, since minifying drops
// licence headers; all are MIT/ISC/BSD).
// The JS worker links it for imports/requires of those packages; the Svelte frame maps it with an import map.
// Node built-ins are browser stand-ins: buffer@6 and events@3 (npm, approved 2026-10-14, installed in
// $TMPDIR/inkling-m9-shims), readable-stream as `stream`, and small shims in scripts/node-shims/ (path, os, util,
// crypto.randomBytes, fs that fails clearly). async_hooks is deliberately absent: it can't be emulated faithfully.
// Package sources are the installs approved for the M8 boss verification (same versions as the repos' lockfiles);
// publish-content.mjs copies the result. Re-run only when a repo's dependencies change.
//
//   node scripts/vendor-packages.mjs            all configured repos
//   node scripts/vendor-packages.mjs <repoId>   one repo
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { buildModuleMap } from './module-map.mjs';

const T = process.env.TMPDIR ?? tmpdir();
const SHIMS = resolve('scripts/node-shims');
const NPM_SHIMS = join(T, 'inkling-m9-shims', 'node_modules');

const REPOS = {
  'js-boss-multer': { track: 'js', deps: join(T, 'runtime-multer'), packages: ['busboy', 'append-field', 'concat-stream', 'type-is'], node: true },
  'svelte-boss-sonner-178': { track: 'svelte', deps: join(T, 'inkling-m8-sonner-deps'), packages: ['runed'] },
  'svelte-boss-sonner-194': { track: 'svelte', deps: join(T, 'inkling-m8-sonner-deps'), packages: ['runed'] },
  'svelte-boss-bits-2141': { track: 'svelte', deps: join(T, 'inkling-m8-bits-deps'), packages: ['runed', 'svelte-toolbelt', 'tabbable', '@floating-ui/dom', 'esm-env'] },
};
const BUILTINS = ['buffer', 'events', 'stream', 'string_decoder', 'util', 'path', 'os', 'fs', 'crypto'];

const only = process.argv[2];
for (const [id, cfg] of Object.entries(REPOS)) {
  if (only && id !== only) continue;
  if (!existsSync(join(cfg.deps, 'node_modules'))) {
    console.error(`${id}: ${cfg.deps}/node_modules is missing (reinstall the M8 verification deps); skipped`);
    process.exitCode = 1;
    continue;
  }
  const builtins = cfg.node ? BUILTINS : [];
  const alias = cfg.node
    ? {
        buffer: join(NPM_SHIMS, 'buffer/index.js'),
        events: join(NPM_SHIMS, 'events/events.js'),
        stream: join(cfg.deps, 'node_modules/readable-stream/readable-browser.js'),
        util: join(SHIMS, 'util.js'),
        path: join(SHIMS, 'path.js'),
        os: join(SHIMS, 'os.js'),
        fs: join(SHIMS, 'fs.js'),
        crypto: join(SHIMS, 'crypto.js'),
      }
    : {};
  const specs = [...cfg.packages, ...builtins, ...(cfg.node ? ['inkling:node-globals'] : [])];
  // Each entry is a wrapper: CommonJS packages expose module.exports as the default export (and its keys as named
  // exports where the bundler can see them); the Node globals load first.
  const wrapper = {
    name: 'inkling-vendor-entries',
    resolveId: (s) => (s.startsWith('vendor-entry:') ? '\0' + s : null),
    load(idWithNull) {
      if (!idWithNull.startsWith('\0vendor-entry:')) return null;
      const spec = idWithNull.slice('\0vendor-entry:'.length);
      if (spec === 'inkling:node-globals') return `export { default } from ${JSON.stringify(join(SHIMS, 'prelude.js'))};`;
      const pre = cfg.node ? `import ${JSON.stringify(join(SHIMS, 'prelude.js'))};\n` : '';
      return cfg.node
        ? `${pre}import * as m from ${JSON.stringify(spec)};\nexport * from ${JSON.stringify(spec)};\nexport default (m.default ?? m);\n`
        : `export * from ${JSON.stringify(spec)};\n`;
    },
  };
  const modules = await buildModuleMap({
    root: cfg.deps,
    entries: Object.fromEntries(specs.map((s) => [s, `vendor-entry:${s}`])),
    prefix: `@vendor/${id}/`,
    external: [/^svelte($|\/)/],
    alias,
    plugins: [wrapper, ...(cfg.node ? [] : [svelte({ configFile: false, compilerOptions: { css: 'injected' } })])],
    define: cfg.node ? { global: 'globalThis' } : {},
  });
  mkdirSync(join('content', cfg.track, 'vendor'), { recursive: true });
  const notices = modules.packagesUsed.map((dir) => {
    const p = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    // Older packages use `licenses: [{ type }]`; some only ship a LICENSE file (its first line names the licence).
    const file = ['LICENSE', 'LICENSE.md', 'license'].map((n) => join(dir, n)).find(existsSync);
    const fromFile = file && /\b(MIT|ISC|Apache|BSD)\b/.exec(readFileSync(file, 'utf8').split('\n').slice(0, 3).join(' '))?.[1];
    return { name: p.name, version: p.version, license: p.license ?? p.licenses?.[0]?.type ?? fromFile ?? 'see LICENSE' };
  });
  const out = { packages: cfg.packages, builtins, notices, modules };
  writeFileSync(join('content', cfg.track, 'vendor', `${id}.json`), JSON.stringify(out) + '\n');
  console.log(`${id}: ${cfg.packages.join(', ')}${builtins.length ? ` + ${builtins.length} built-ins` : ''}: ${Object.keys(modules).length} modules, ${Math.round(JSON.stringify(out).length / 1024)} KB; ${notices.map((n) => `${n.name}@${n.version} ${n.license}`).join(', ')}`);
}
