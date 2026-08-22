import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateRepo } from '../../src/lib/content/validate';
import { NavHistory } from '../../src/lib/ide/nav';
import { enclosingSymbols, findDefinition, findReferences, identifierAt } from '../../src/lib/ide/symbols';
import { MAX_MATCHES, searchFiles } from '../../src/lib/ide/search';
import { filterQuick, fuzzyScore, quickItems } from '../../src/lib/ide/quickopen';
import { ancestors, buildTree, visibleRows } from '../../src/lib/ide/tree';
import type { Repo } from '../../src/lib/types';

const repo = validateRepo(JSON.parse(readFileSync('tests/fixtures/content/js/repos/sample-shop.json', 'utf8'))) as Repo;

describe('sample-shop fixture', () => {
  it('is a valid multi-file repo whose ref positions match the source', () => {
    expect(Object.keys(repo.files)).toHaveLength(5);
    for (const [file, fs] of Object.entries(repo.symbolIndex.files)) {
      const lines = repo.files[file].split('\n');
      for (const r of fs.refs) expect(lines[r.line - 1].slice(r.col - 1, r.col - 1 + r.name.length)).toBe(r.name);
    }
  });
});

describe('NavHistory', () => {
  it('goes back and forward, and a new jump clears forward', () => {
    const h = new NavHistory();
    const a = { file: 'a', line: 1 };
    const b = { file: 'b', line: 2 };
    const c = { file: 'c', line: 3 };
    h.push(a); // a -> b
    h.push(b); // b -> c
    expect(h.goBack(c)).toEqual(b);
    expect(h.goBack(b)).toEqual(a);
    expect(h.goBack(a)).toBeNull();
    expect(h.goForward(a)).toEqual(b);
    h.push(b); // jump somewhere new
    expect(h.canForward).toBe(false);
  });
  it('skips duplicate consecutive entries and respects the cap', () => {
    const h = new NavHistory(2);
    h.push({ file: 'a', line: 1 });
    h.push({ file: 'a', line: 1 });
    h.push({ file: 'b', line: 1 });
    h.push({ file: 'c', line: 1 });
    expect(h.goBack({ file: 'd', line: 1 })).toEqual({ file: 'c', line: 1 });
    expect(h.goBack({ file: 'c', line: 1 })).toEqual({ file: 'b', line: 1 });
    expect(h.goBack({ file: 'b', line: 1 })).toBeNull();
  });
});

describe('symbol navigation', () => {
  it('finds the identifier under a cursor', () => {
    const t = 'cart.add(x1)';
    expect(identifierAt(t, 6)?.name).toBe('add');
    expect(identifierAt(t, 4)?.name).toBe('cart'); // just after the word
    expect(identifierAt(t, 8)?.name).toBe('add');
    expect(identifierAt('a + 12', 5)).toBeNull();
  });
  it('resolves an imported name to the defining file', () => {
    expect(findDefinition(repo, 'src/index.js', 'createCart')).toEqual([
      { file: 'src/cart.js', name: 'createCart', kind: 'function', range: [4, 30] },
    ]);
  });
  it('prefers a declaration in the same file', () => {
    expect(findDefinition(repo, 'src/cart.js', 'subtotal')[0]).toMatchObject({ file: 'src/cart.js', range: [17, 23] });
  });
  it('falls back to repo-level defs, and returns nothing for unknown names', () => {
    expect(findDefinition(repo, 'src/index.js', 'BULK_RATE')[0]).toMatchObject({ file: 'src/pricing.js' });
    expect(findDefinition(repo, 'src/index.js', 'nope')).toEqual([]);
  });
  it('finds references across files, excluding declarations and imports', () => {
    const refs = findReferences(repo, 'findItem');
    expect(refs.map((r) => `${r.file}:${r.line}`)).toEqual(['src/cart.js:8']);
    expect(findReferences(repo, 'applyDiscount').map((r) => r.file)).toEqual(['src/cart.js']);
  });
  it('lists enclosing symbols outermost first', () => {
    expect(enclosingSymbols(repo, 'src/cart.js', 9).map((s) => s.name)).toEqual(['createCart', 'add']);
    expect(enclosingSymbols(repo, 'src/cart.js', 1)).toEqual([]);
  });
});

describe('search', () => {
  it('finds every occurrence with 1-based positions, case-insensitive by default', () => {
    const { matches } = searchFiles(repo.files, 'CART');
    expect(matches.length).toBeGreaterThan(3);
    const m = matches.find((x) => x.file === 'src/index.js' && x.line === 7)!;
    expect(m.preview.slice(m.col - 1, m.col - 1 + m.length).toLowerCase()).toBe('cart');
    expect(searchFiles(repo.files, 'CART', { caseSensitive: true }).matches).toEqual([]);
    expect(searchFiles(repo.files, '').matches).toEqual([]);
  });
  it('caps results', () => {
    const r = searchFiles({ 'a.txt': 'x'.repeat(MAX_MATCHES + 10) }, 'x');
    expect(r.matches).toHaveLength(MAX_MATCHES);
    expect(r.truncated).toBe(true);
  });
});

describe('quick-open', () => {
  const items = quickItems(repo);
  it('lists files and top-level symbols', () => {
    expect(items.filter((i) => i.type === 'file')).toHaveLength(5);
    expect(items.some((i) => i.type === 'symbol' && i.label === 'applyDiscount' && i.file === 'src/pricing.js')).toBe(true);
    expect(items.some((i) => i.label === 'subtotal')).toBe(false); // nested
  });
  it('ranks fuzzy matches with the best first', () => {
    expect(fuzzyScore('xyz', 'src/cart.js')).toBeNull();
    expect(filterQuick(items, 'cart')[0]).toMatchObject({ type: 'file', file: 'src/cart.js' });
    expect(filterQuick(items, 'apdis')[0]).toMatchObject({ type: 'symbol', label: 'applyDiscount' });
    expect(filterQuick(items, '').every((i) => i.type === 'file')).toBe(true);
  });
});

describe('file tree', () => {
  const tree = buildTree(['src/b.js', 'README.md', 'src/lib/a.js', 'src/a.js']);
  it('puts folders first, then files, alphabetically', () => {
    expect(tree.map((n) => n.name)).toEqual(['src', 'README.md']);
    expect(tree[0].children.map((n) => n.name)).toEqual(['lib', 'a.js', 'b.js']);
  });
  it('shows only expanded folders, and filters with ancestors expanded', () => {
    expect(visibleRows(tree, new Set()).map((r) => r.node.path)).toEqual(['src', 'README.md']);
    expect(visibleRows(tree, new Set(['src'])).map((r) => r.node.path)).toEqual(['src', 'src/lib', 'src/a.js', 'src/b.js', 'README.md']);
    expect(visibleRows(tree, new Set(), 'lib/A').map((r) => [r.node.path, r.depth])).toEqual([
      ['src', 0],
      ['src/lib', 1],
      ['src/lib/a.js', 2],
    ]);
    expect(ancestors('src/lib/a.js')).toEqual(['src', 'src/lib']);
  });
});
