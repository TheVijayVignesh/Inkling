// Verifies React track claims for content answer keys, with the app's own transform (src/lib/runner/reactCompile.js), React's
// development build from the root node_modules and jsdom (content/tools/node_modules). Each run is a fresh child process
// (content/tools/react-client.mjs), so nothing (module state, timers, the DOM) leaks from one check into the next.
//   mountRun(files, entry, { props, actions, placeholders })  → { texts, text, html, lines, output, logs, warnings, error }
//   ssr(files, entry, props)                                  → normalized HTML from react-dom/server renderToString
// `files` maps paths ('App.jsx', 'components/Row.tsx', 'lib/format.js') to source; relative imports between them work.
// Actions (each is wrapped in act(), then the run settles): { click: sel } | { input: sel, value } | { select: sel, value }
// | { check: sel, checked } | { submit: sel } | { key: sel, value: 'Enter' } | { focus: sel } | { blur: sel } | { wait: ms }.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
let seq = 0;

export const toolchain = (() => {
  const v = (p) => JSON.parse(readFileSync(join(here, '..', '..', 'node_modules', p, 'package.json'), 'utf8')).version;
  const react = v('react');
  return { react, label: `react@${react} (development build) + sucrase@${v('sucrase')} on jsdom` };
})();

function inChild(req) {
  const file = join(here, '.tmp-run', `react-req-${process.pid}-${Date.now()}-${seq++}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(req));
  try {
    const out = execFileSync(process.execPath, [join(here, 'react-client.mjs'), file], {
      encoding: 'utf8',
      maxBuffer: 1 << 24,
      timeout: 30_000,
      env: { ...process.env, NODE_ENV: 'development' },
    });
    const r = JSON.parse(out);
    if (!r.ok) throw new Error(r.error);
    return r.result;
  } finally {
    rmSync(file, { force: true });
  }
}

export async function mountRun(files, entry, options = {}) {
  return inChild({ kind: 'mount', files, entry, options });
}

export async function ssr(files, entry, props = {}) {
  return inChild({ kind: 'ssr', files, entry, props });
}

export { cleanHtml } from './react-client.mjs';
