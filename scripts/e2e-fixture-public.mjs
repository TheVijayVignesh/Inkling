#!/usr/bin/env node
// Builds the public dir for the e2e engine suite: the app's static assets with the stable test-fixture content
// (tests/fixtures/content) in place of the real curriculum. Output: .e2e-fixture-public/ (gitignored).
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const out = '.e2e-fixture-public';
rmSync(out, { recursive: true, force: true });
for (const name of readdirSync('public')) if (name !== 'content') cpSync(join('public', name), join(out, name), { recursive: true });
cpSync(join('tests', 'fixtures', 'content'), join(out, 'content'), { recursive: true });
// Every track the engine suite deep-links is served from the fixture content, the Python pack included (tests/e2e/py.spec.ts).
for (const t of ['c', 'cpp', 'py', 'react', 'rust']) if (!existsSync(join(out, 'content', t, 'pack.json'))) throw new Error(`tests/fixtures/content/${t}/pack.json is missing (node scripts/fixtures/build-${t === 'py' || t === 'react' || t === 'rust' ? t : 'c'}-fixtures.mjs)`);
console.log(`wrote ${out}`);
