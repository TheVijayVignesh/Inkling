#!/usr/bin/env node
// Writes the c and cpp packs of the engine tests' fixture content (tests/fixtures/content/c|cpp) by running the real content tools
// (build-stage1, build-stages, publish-content) on the tiny sources in content/tools/fixtures/<track>-root. The e2e fixture app serves
// them (scripts/e2e-fixture-public.mjs copies tests/fixtures/content); the unit tests validate them. Needs the wasm clang (node_modules).
//   node scripts/fixtures/build-c-fixtures.mjs
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { stdinStepEdit } from '../../content/tools/fixtures/boss-fixture.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'inkling-cfix-'));
const pub = join(tmp, 'public');
const run = (script, args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: tmp, INKLING_PUBLIC_ROOT: pub } });
  if (r.status !== 0) {
    console.error(r.stdout + r.stderr);
    process.exit(1);
  }
};
try {
  for (const track of ['c', 'cpp']) {
    cpSync(join('content', 'tools', 'fixtures', `${track}-root`, track), join(tmp, track), { recursive: true });
    if (track === 'c') {
      const steps = join(tmp, 'c', 'src', 'steps', 'basics.mjs');
      writeFileSync(steps, stdinStepEdit(readFileSync(steps, 'utf8')));
    }
    run('content/tools/build-stage1.mjs', [track]);
    if (track === 'c') run('content/tools/build-stages.mjs', [track]);
    run('scripts/publish-content.mjs', [track]);
    const out = join('tests', 'fixtures', 'content', track);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(join(out, 'repos'), { recursive: true });
    cpSync(join(pub, 'content', track, 'pack.json'), join(out, 'pack.json'));
    for (const f of readdirSync(join(pub, 'content', track, 'repos'))) cpSync(join(pub, 'content', track, 'repos', f), join(out, 'repos', f));
    console.log(`wrote ${out}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
