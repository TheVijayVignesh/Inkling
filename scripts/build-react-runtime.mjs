#!/usr/bin/env node
// Bundles the React runtime for the React track's sandbox frame into src/lib/runner/generated/react-runtime.json:
//   { version, versions: { package: version }, modules: { 'react': code, 'react-dom/client': code, … } }
// The React runner (src/lib/runner/react.ts) gives these to the sandbox frame, which maps them with an import map: the frame
// has no network, so the runtime travels with the run (the Svelte track does the same, scripts/build-svelte-runtime.mjs).
// React's DEVELOPMENT build is bundled on purpose: the learner sees React's own warnings (missing keys, a controlled input
// without onChange, a hook called conditionally) and Strict Mode's double calls, as in a real `vite dev` session. The content
// tools run the same development build in Node (content/tools/reactrun.mjs), so keys match what the learner's browser shows.
// Re-run after upgrading react, react-dom or the testing libraries (tests/unit/react-runner.test.ts fails while versions differ).
//
//   node scripts/build-react-runtime.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildModuleMap } from './module-map.mjs';
import { REACT_SPECIFIERS } from '../src/lib/runner/reactCompile.js';

const PACKAGES = ['react', 'react-dom', '@testing-library/react', '@testing-library/dom', '@testing-library/user-event'];
const versionOf = (p) => JSON.parse(readFileSync(`node_modules/${p}/package.json`, 'utf8')).version;

// React and react-dom are CommonJS: bundled as they are, an entry has only a default export, and `import { useState } from 'react'`
// fails in the frame. Each CommonJS entry is wrapped in a module that re-exports every name the package exports in development
// (read here with require, the way Node sees it); ESM packages (the Testing Library) re-export with `export *`.
process.env.NODE_ENV = 'development';
const require = createRequire(import.meta.url);
const CJS = { react: 'react', 'react/jsx-runtime': 'react/jsx-runtime', 'react/jsx-dev-runtime': 'react/jsx-dev-runtime', 'react-dom': 'react-dom', 'react-dom/client': 'react-dom/client', 'react-dom/server': 'react-dom/server.browser' };
const IDENT = /^[A-Za-z_$][\w$]*$/;
const wrapper = {
  name: 'inkling-react-entries',
  resolveId: (id) => (id.startsWith('react-entry:') ? '\0' + id : null),
  load(id) {
    if (!id.startsWith('\0react-entry:')) return null;
    const spec = id.slice('\0react-entry:'.length);
    if (!CJS[spec]) return `export * from ${JSON.stringify(spec)};\n`;
    const names = Object.keys(require(CJS[spec])).filter((n) => IDENT.test(n) && n !== 'default');
    return `import m from ${JSON.stringify(CJS[spec])};\nexport default m;\nexport const { ${names.join(', ')} } = m;\n`;
  },
};
{
  const modules = await buildModuleMap({
    root: process.cwd(),
    // react-dom/server resolves to server.browser (the 'browser' condition): renderToString and the streaming renderers.
    entries: Object.fromEntries(REACT_SPECIFIERS.map((s) => [s, `react-entry:${s}`])),
    plugins: [wrapper],
    prefix: '@react-runtime/',
    define: { 'process.env.NODE_ENV': '"development"' },
  });
  const versions = Object.fromEntries(PACKAGES.map((p) => [p, versionOf(p)]));
  const out = { version: versions.react, versions, modules };
  mkdirSync('src/lib/runner/generated', { recursive: true });
  writeFileSync('src/lib/runner/generated/react-runtime.json', JSON.stringify(out) + '\n');
  const kb = Math.round(JSON.stringify(out).length / 1024);
  console.log(`react ${versions.react}: ${Object.keys(modules).length} modules (${REACT_SPECIFIERS.length} entries), ${kb} KB; ${Object.entries(versions).map(([p, v]) => `${p}@${v}`).join(', ')}`);
}
// react-dom/server.browser (required above for its export names) keeps a channel open: end explicitly.
process.exit(0);
