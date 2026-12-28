// Builds a test-fixture repo bundle (files + precomputed SymbolIndex) from tests/fixtures/repos/<id>/ into the
// engine tests' fixture pack (tests/fixtures/content/js). The real curriculum is published by publish-content.mjs.
// Interim tool: uses the TypeScript compiler's JS parser. The M8 ingestion CLI (tree-sitter) replaces it.
// Usage: node scripts/fixtures/build-fixture-repo.mjs <id> <sizeTier>
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildSymbolIndex } from '../indexing/js-index.mjs';

const [id, sizeTier = 'small'] = process.argv.slice(2);
if (!id) throw new Error('usage: build-fixture-repo.mjs <id> [sizeTier]');
const root = join('tests/fixtures/repos', id);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = {};
for (const p of walk(root).sort()) files[relative(root, p).split('\\').join('/')] = readFileSync(p, 'utf8');

const index = buildSymbolIndex(files);

const bundle = { id, language: 'js', sizeTier, files, symbolIndex: index };
const out = `tests/fixtures/content/js/repos/${id}.json`;
writeFileSync(out, JSON.stringify(bundle, null, 2) + '\n');
console.log(`wrote ${out}: ${Object.keys(files).length} files, ${Object.keys(index.defs).length} top-level defs`);
