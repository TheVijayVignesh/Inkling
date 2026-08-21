import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { copy } from '../svelte/repos/svelte-boss-assets/files/packages/kit/src/utils/filesystem.js';

const root = mkdtempSync(path.join(tmpdir(), 'inkling-svelte-assets-'));
try {
  const server = path.join(root, 'server', '_app/immutable/assets');
  const client = path.join(root, 'client', '_app/immutable/assets');
  mkdirSync(server, { recursive: true });
  mkdirSync(client, { recursive: true });
  writeFileSync(path.join(server, '_layout.server.css'), 'server');
  writeFileSync(path.join(server, 'logo.svg'), 'asset');
  writeFileSync(path.join(client, '_layout.client.css'), 'client');

  const buggyOutput = path.join(root, 'buggy');
  copy(server, buggyOutput);
  assert.deepEqual(readdirSync(buggyOutput).sort(), ['_layout.server.css', 'logo.svg']);

  const fixedOutput = path.join(root, 'fixed');
  const assetsPath = '_app/immutable/assets';
  const serverStylesheets = new Set([`${assetsPath}/_layout.server.css`]);
  copy(server, fixedOutput, {
    filter: (basename) => !serverStylesheets.has(`${assetsPath}/${basename}`)
  });
  assert.deepEqual(readdirSync(fixedOutput), ['logo.svg']);
  assert.equal(readFileSync(path.join(fixedOutput, 'logo.svg'), 'utf8'), 'asset');
  console.log('Pre-fix copy includes the server stylesheet; the upstream filter excludes it and retains the non-CSS asset.');
} finally {
  rmSync(root, { recursive: true, force: true });
}
