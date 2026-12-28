// The symbol index for Python files (scripts/indexing/py-index.mjs: Python's own `ast` on Pyodide), merged by scripts/indexing/content-index.mjs.
import { describe, expect, it } from 'vitest';
import { buildContentIndex, innermostAt } from '../../scripts/indexing/content-index.mjs';
import { indexPythonFiles, isPythonFile } from '../../scripts/indexing/py-index.mjs';
import { enclosingSymbols, findDefinition, findReferences } from '../../src/lib/ide/symbols';
import type { Repo, SymbolIndex } from '../../src/lib/types';

const T = 60_000;
const files: Record<string, string> = {
  'app/__init__.py': 'from .core import Engine, run as go\n__all__ = ["Engine", "_secret", "VERSION"]\nVERSION = "1"\n_secret = 2\n',
  'app/core.py': [
    'import os.path',
    'from . import util',
    'from .util import helper, Helper',
    'from .. import outside',
    'from .missing import nothing',
    'import json',
    '',
    'class Engine(Base):',
    '    limit: int = 3',
    '    name = "e"',
    '    dims: tuple',
    '    a, b = 1, 2',
    '    def __init__(self, n):',
    '        self.n = n',
    '',
    '    @property',
    '    def size(self):',
    '        return helper(self.n) + self.limit',
    '',
    '    async def go(self, helper):',
    '        def inner():',
    '            return Engine',
    '        return inner() + helper',
    '',
    '    class Meta:',
    '        def info(self): pass',
    '',
    'def run(x):',
    '    e = Engine(x)',
    '    return e.go() + x',
    '',
    '_hidden = 1',
    'type Alias = int',
    'if True:',
    '    def cond(): pass',
    'try:',
    '    import fast',
    'except ImportError:',
    '    fast = None',
    '',
  ].join('\n'),
  'app/util.py': 'def helper(n):\n    return n * 2  # é\n\nclass Helper: pass\nx = helper(1); y = helper(2)\ns = "é"; z = helper(3)\n',
  'main.py': 'from app import Engine, go\nimport app.core as c\nprint(go(2), Engine, c.run)\n',
  'src/lib/mod.py': 'def deep(): pass\n',
  'other.py': 'import lib.mod\nfrom lib.mod import deep\nimport util\n',
  'util.py': 'def top(): pass\n',
  'bad.py': 'def (:\n',
  'notes.md': '# not python\n',
};
const idx = indexPythonFiles(files);
const sym = (file: string, name: string, parent?: string) => idx[file].symbols.find((s: any) => s.name === name && s.parent === parent);

describe('isPythonFile / indexPythonFiles', () => {
  it('only .py files are indexed; a file with a syntax error gets an empty entry', () => {
    expect(isPythonFile('a/b.py') && !isPythonFile('b.pyc') && !isPythonFile('b.md')).toBe(true);
    expect(Object.keys(idx).sort()).toEqual(['app/__init__.py', 'app/core.py', 'app/util.py', 'bad.py', 'main.py', 'other.py', 'src/lib/mod.py', 'util.py']);
    expect(idx['bad.py']).toEqual({ symbols: [], imports: [], refs: [] });
    expect(indexPythonFiles({ 'a.md': 'x' })).toEqual({});
  }, T);
});

describe('symbols', () => {
  it('functions, classes, methods with parent, nested defs as functions with parent, ranges with decorators', () => {
    expect(sym('app/core.py', 'Engine')).toMatchObject({ kind: 'class', range: [8, 26], exported: true });
    expect(sym('app/core.py', '__init__', 'Engine')).toMatchObject({ kind: 'method', range: [13, 14], exported: false });
    expect(sym('app/core.py', 'size', 'Engine')).toMatchObject({ kind: 'method', range: [16, 18], exported: true }); // starts at @property
    expect(sym('app/core.py', 'go', 'Engine')).toMatchObject({ kind: 'method', range: [20, 23] }); // async def
    expect(sym('app/core.py', 'inner', 'go')).toMatchObject({ kind: 'function', range: [21, 22], exported: false });
    expect(sym('app/core.py', 'Meta', 'Engine')).toMatchObject({ kind: 'class', range: [25, 26] });
    expect(sym('app/core.py', 'info', 'Meta')).toMatchObject({ kind: 'method' });
    expect(sym('app/core.py', 'run')).toMatchObject({ kind: 'function', range: [28, 30], exported: true });
    expect(sym('app/core.py', 'cond')).toMatchObject({ kind: 'function', range: [35, 35] }); // inside "if"
  }, T);

  it('variables: module assignments, tuple targets, class attributes (annotation-only too), type aliases; not function locals', () => {
    expect(sym('app/core.py', 'limit', 'Engine')).toMatchObject({ kind: 'variable', range: [9, 9] });
    expect(sym('app/core.py', 'name', 'Engine')).toMatchObject({ kind: 'variable' });
    expect(sym('app/core.py', 'dims', 'Engine')).toMatchObject({ kind: 'variable' });
    expect(sym('app/core.py', 'a', 'Engine')).toMatchObject({ kind: 'variable' });
    expect(sym('app/core.py', 'b', 'Engine')).toMatchObject({ kind: 'variable' });
    expect(sym('app/core.py', '_hidden')).toMatchObject({ kind: 'variable', exported: false });
    expect(sym('app/core.py', 'Alias')).toMatchObject({ kind: 'typedef', range: [33, 33] });
    expect(sym('app/core.py', 'fast')).toMatchObject({ kind: 'variable', range: [39, 39] }); // in "except"
    expect(idx['app/core.py'].symbols.filter((s: any) => s.name === 'e' || s.name === 'self')).toEqual([]);
    expect(sym('app/util.py', 'x')).toMatchObject({ kind: 'variable', range: [5, 5] });
    expect(sym('app/util.py', 'y')).toMatchObject({ kind: 'variable', range: [5, 5] });
  }, T);

  it('exported: a public name, or a name listed in __all__ (even with an underscore); false inside functions', () => {
    expect(sym('app/__init__.py', '_secret')).toMatchObject({ exported: true });
    expect(sym('app/__init__.py', 'VERSION')).toMatchObject({ exported: true });
    expect(sym('app/__init__.py', '__all__')).toMatchObject({ exported: false });
    expect(sym('app/util.py', 'Helper')).toMatchObject({ kind: 'class', exported: true });
  }, T);
});

describe('imports', () => {
  const imp = (file: string, source: string) => idx[file].imports.find((i: any) => i.source === source);
  it('relative imports resolve to repo files (module, package __init__, parents); unresolved ones have no resolvedFile', () => {
    expect(imp('app/__init__.py', '.core')).toEqual({ source: '.core', names: ['Engine', 'run', 'go'], resolvedFile: 'app/core.py' });
    expect(imp('app/core.py', '.')).toEqual({ source: '.', names: ['util'], resolvedFile: 'app/__init__.py' });
    expect(imp('app/core.py', '.util')).toEqual({ source: '.util', names: ['helper', 'Helper'], resolvedFile: 'app/util.py' });
    expect(imp('app/core.py', '..')).toEqual({ source: '..', names: ['outside'] });
    expect(imp('app/core.py', '.missing')).toEqual({ source: '.missing', names: ['nothing'] });
  }, T);
  it('absolute imports: package, aliased module, standard library (unresolved), next to the importer, src layout by suffix, try-block imports', () => {
    expect(imp('main.py', 'app')).toEqual({ source: 'app', names: ['Engine', 'go'], resolvedFile: 'app/__init__.py' });
    expect(imp('main.py', 'app.core')).toEqual({ source: 'app.core', names: ['c'], resolvedFile: 'app/core.py' });
    expect(imp('app/core.py', 'os.path')).toEqual({ source: 'os.path', names: ['os'] });
    expect(imp('app/core.py', 'json')).toEqual({ source: 'json', names: ['json'] });
    expect(imp('app/core.py', 'fast')).toEqual({ source: 'fast', names: ['fast'] });
    expect(imp('other.py', 'util')).toEqual({ source: 'util', names: ['util'], resolvedFile: 'util.py' });
    expect(imp('other.py', 'lib.mod')).toEqual({ source: 'lib.mod', names: ['lib', 'deep'], resolvedFile: 'src/lib/mod.py' }); // merged per module
  }, T);
});

describe('refs', () => {
  const refs = (file: string, name: string) => idx[file].refs.filter((r: any) => r.name === name).map((r: any) => [r.line, r.col]);
  it('Name loads and Attribute loads of indexed names, with 1-based columns; declaring tokens are not references', () => {
    expect(refs('app/core.py', 'helper')).toEqual([[18, 16]]); // line 20's parameter `helper` hides it inside go()
    expect(refs('app/core.py', 'limit')).toEqual([[18, 38]]); // self.limit
    expect(refs('app/core.py', 'Engine')).toEqual([[22, 20], [29, 9]]);
    expect(refs('app/core.py', 'inner')).toEqual([[23, 16]]);
    expect(refs('app/core.py', 'go')).toEqual([[30, 14]]); // e.go()
    expect(refs('app/core.py', 'Base')).toEqual([]); // an undefined name is no symbol
    expect(refs('main.py', 'go')).toEqual([[3, 7]]);
    expect(refs('main.py', 'run')).toEqual([[3, 24]]); // c.run: the attribute names an indexed symbol
  }, T);
  it('parameters and locals hide a repo symbol of the same name; columns count characters, not bytes', () => {
    expect(refs('app/core.py', 'x')).toEqual([]); // `x` is a parameter of run()
    expect(refs('app/util.py', 'helper')).toEqual([[5, 5], [5, 20], [6, 14]]);
    expect(refs('app/util.py', 'z')).toEqual([]);
  }, T);
});

describe('buildContentIndex with Python files', () => {
  const index = buildContentIndex(files, []) as unknown as SymbolIndex;
  it('defs lists the top-level symbols only (no methods); non-Python files are untouched', () => {
    expect(index.defs.Engine).toEqual([{ file: 'app/core.py', range: [8, 26] }]);
    expect(index.defs.run).toEqual([{ file: 'app/core.py', range: [28, 30] }]);
    expect(index.defs.size).toBeUndefined();
    expect(index.defs.inner).toBeUndefined();
    expect(index.files['notes.md']).toBeUndefined();
  }, T);
  it('hand-listed symbols still win over generated ones', () => {
    const hand = buildContentIndex(files, [{ file: 'app/core.py', name: 'run', kind: 'method', range: [28, 30], parent: 'Engine', exported: true }]) as unknown as SymbolIndex;
    const run = hand.files['app/core.py'].symbols.filter((s) => s.name === 'run');
    expect(run).toEqual([{ name: 'run', kind: 'method', range: [28, 30], exported: true, parent: 'Engine' }]);
  }, T);
  it('innermostAt names the method (or nested function) at a line, as The Study does; class bodies fall back to the class', () => {
    expect(innermostAt(index, 'app/core.py', 18)).toBe('size');
    expect(innermostAt(index, 'app/core.py', 16)).toBe('size'); // the decorator line
    expect(innermostAt(index, 'app/core.py', 22)).toBe('inner');
    expect(innermostAt(index, 'app/core.py', 23)).toBe('go');
    expect(innermostAt(index, 'app/core.py', 26)).toBe('info');
    expect(innermostAt(index, 'app/core.py', 12)).toBe('Engine'); // class attribute line
    expect(innermostAt(index, 'app/core.py', 29)).toBe('run');
    expect(innermostAt(index, 'app/core.py', 7)).toBeUndefined();
  }, T);
  it('the app side agrees: enclosingSymbols, findDefinition (local, imported) and findReferences', () => {
    const repo = { id: 'py-r', language: 'py', sizeTier: 'small', files, symbolIndex: index } as unknown as Repo;
    expect(enclosingSymbols(repo, 'app/core.py', 22).map((s) => s.name)).toEqual(['Engine', 'go', 'inner']);
    expect(enclosingSymbols(repo, 'app/core.py', 18).at(-1)?.name).toBe('size');
    expect(findDefinition(repo, 'app/core.py', 'helper')).toEqual([{ file: 'app/util.py', name: 'helper', kind: 'function', range: [1, 2] }]);
    expect(findDefinition(repo, 'main.py', 'Engine')[0]).toMatchObject({ file: 'app/core.py', kind: 'class' });
    expect(findReferences(repo, 'Engine').map((r) => `${r.file}:${r.line}`)).toEqual(['app/core.py:22', 'app/core.py:29', 'main.py:3']);
  }, T);
});
