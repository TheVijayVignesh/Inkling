#!/usr/bin/env node
// Writes the react pack of the engine tests' fixture content (tests/fixtures/content/react) by running the real content tools
// (build-stage1, build-stages, publish-content) on the tiny sources in content/tools/fixtures/react-root, like
// scripts/fixtures/build-py-fixtures.mjs does for py. The e2e fixture app serves it (scripts/e2e-fixture-public.mjs copies
// tests/fixtures/content); tests/unit/react-fixtures.test.ts validates it. Needs jsdom in content/tools (npm ci there).
//   node scripts/fixtures/build-react-fixtures.mjs
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const tmp = mkdtempSync(join(tmpdir(), 'inkling-reactfix-'));
const pub = join(tmp, 'public');
const run = (script, args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: tmp, INKLING_PUBLIC_ROOT: pub } });
  if (r.status !== 0) {
    console.error(r.stdout + r.stderr);
    process.exit(1);
  }
};
try {
  const track = 'react';
  cpSync(join('content', 'tools', 'fixtures', 'react-root', track), join(tmp, track), { recursive: true });
  run('content/tools/build-stage1.mjs', [track]);
  run('content/tools/build-stages.mjs', [track]);
  run('scripts/publish-content.mjs', [track]);
  const out = join('tests', 'fixtures', 'content', track);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'repos'), { recursive: true });
  cpSync(join(pub, 'content', track, 'pack.json'), join(out, 'pack.json'));
  for (const f of readdirSync(join(pub, 'content', track, 'repos'))) cpSync(join(pub, 'content', track, 'repos', f), join(out, 'repos', f));
  console.log(`wrote ${out}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
