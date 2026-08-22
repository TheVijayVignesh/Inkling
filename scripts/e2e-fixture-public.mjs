#!/usr/bin/env node
// Builds the public dir for the e2e engine suite: the app's static assets with the stable test-fixture content
// (tests/fixtures/content) in place of the real curriculum. Output: .e2e-fixture-public/ (gitignored).
import { cpSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const out = '.e2e-fixture-public';
rmSync(out, { recursive: true, force: true });
for (const name of readdirSync('public')) if (name !== 'content') cpSync(join('public', name), join(out, name), { recursive: true });
cpSync(join('tests', 'fixtures', 'content'), join(out, 'content'), { recursive: true });
console.log(`wrote ${out}`);
