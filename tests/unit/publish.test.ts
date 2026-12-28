import { afterEach, beforeEach, expect, it } from 'vitest';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishDirectory } from '../../scripts/publish-directory.mjs';

let root: string;
let live: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'inkling-publish-'));
  live = join(root, 'course');
  publishDirectory(live, (dir) => writeFileSync(join(dir, 'pack'), 'old'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it('keeps the previous pack if copying a required file fails', () => {
  expect(() =>
    publishDirectory(live, (dir) => {
      writeFileSync(join(dir, 'pack'), 'new');
      copyFileSync(join(root, 'missing'), join(dir, 'repo'));
    }),
  ).toThrow();
  expect(readFileSync(join(live, 'pack'), 'utf8')).toBe('old');
  expect(readdirSync(root)).toEqual(['course']);
});

it('restores the previous tree if the staged directory disappears before installation', () => {
  expect(() => publishDirectory(live, rmdirSync)).toThrow();
  expect(readFileSync(join(live, 'pack'), 'utf8')).toBe('old');
});

it('removes stale outputs only after the replacement is complete', () => {
  publishDirectory(live, (dir) => {
    expect(readFileSync(join(live, 'pack'), 'utf8')).toBe('old');
    writeFileSync(join(dir, 'replacement'), 'new');
  });
  expect(readdirSync(live)).toEqual(['replacement']);
});
