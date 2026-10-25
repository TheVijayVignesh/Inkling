// What the Python console sends (src/lib/ide/consoleSupport.ts): args parsing, and the request over the repo's files.
import { describe, expect, it } from 'vitest';
import { joinArgs, planPyRun, splitArgs } from '../../src/lib/ide/consoleSupport';

describe('splitArgs / joinArgs', () => {
  it('whitespace separates; quotes keep spaces; empty input has no arguments', () => {
    expect(splitArgs('')).toEqual([]);
    expect(splitArgs('  ')).toEqual([]);
    expect(splitArgs('one two  three')).toEqual(['one', 'two', 'three']);
    expect(splitArgs(`a "b c" 'd e' f"g`)).toEqual(['a', 'b c', 'd e', 'f"g']);
  });
  it('joinArgs shows a repo\'s arguments so that splitArgs gives them back', () => {
    for (const args of [[], ['a'], ['a', 'b c'], ['--out', 'x y', "it's"], ['']]) expect(splitArgs(joinArgs(args))).toEqual(args);
    expect(joinArgs(['a', 'b c'])).toBe('a "b c"');
  });
});

describe('planPyRun', () => {
  const repo = { files: { 'main.py': 'from pkg import mod\nmod.go()', 'pkg/__init__.py': '', 'pkg/mod.py': 'def go(): pass', 'README.md': '# r' }, run: { entry: 'main.py', args: ['--fast'] } };
  it('sends every file of the repo (not only .py), the entry and the repo\'s arguments', () => {
    const p = planPyRun(repo);
    expect(p.problem).toBeNull();
    expect(p.entry).toBe('main.py');
    expect(Object.keys(p.request.files).sort()).toEqual(['README.md', 'main.py', 'pkg/__init__.py', 'pkg/mod.py']);
    expect(p.request).toMatchObject({ entry: 'main.py', args: ['--fast'] });
  });
  it('typed arguments replace the repo\'s; an empty list means none', () => {
    expect(planPyRun(repo, {}, { args: ['a', 'b'] }).request.args).toEqual(['a', 'b']);
    expect(planPyRun(repo, {}, { args: [] }).request.args).toBeUndefined();
  });
  it('the learner\'s edited copies go on top and the repo\'s files are never changed', () => {
    const p = planPyRun(repo, { 'pkg/mod.py': 'def go(): print(1)', 'new.py': 'x' });
    expect(p.request.files['pkg/mod.py']).toBe('def go(): print(1)');
    expect(p.request.files['new.py']).toBe('x');
    expect(repo.files['pkg/mod.py']).toBe('def go(): pass');
  });
  it('a lesson has no repo: the snippet is main.py', () => {
    const p = planPyRun({ files: { 'main.py': 'print(1)' } });
    expect(p).toMatchObject({ entry: 'main.py', problem: null });
    expect(p.request.args).toBeUndefined();
  });
  it('says why there is nothing to run: a missing entry, too many files, too large', () => {
    expect(planPyRun({ files: { 'a.py': '' }, run: { entry: 'main.py' } }).problem).toMatch(/not among the files/);
    expect(planPyRun({ files: { 'main.py': '' }, run: { entry: 'README.md' } }).problem).toMatch(/not a \.py/);
    const many = Object.fromEntries(Array.from({ length: 33 }, (_, i) => [i === 0 ? 'main.py' : `f${i}.py`, '']));
    expect(planPyRun({ files: many }).problem).toMatch(/Too many files/);
    expect(planPyRun({ files: { 'main.py': 'x'.repeat(300 * 1024) } }).problem).toMatch(/too large/);
  });
});
