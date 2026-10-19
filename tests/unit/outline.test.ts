import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { symbolDepths } from '../../src/lib/ide/outline';
import type { FileSymbols } from '../../src/lib/types';

type Sym = FileSymbols['symbols'][number];
const sym = (name: string, kind: Sym['kind'], line: number, parent?: string): Sym => ({
  name,
  kind,
  range: [line, line + 1],
  exported: false,
  ...(parent ? { parent } : {}),
});

describe('symbolDepths', () => {
  it('indents members under a class and nests deeper levels', () => {
    const syms = [sym('Cart', 'class', 1), sym('add', 'method', 2, 'Cart'), sym('inner', 'variable', 3, 'add')];
    expect(symbolDepths(syms)).toEqual([0, 1, 1]);
    expect(symbolDepths([sym('A', 'namespace', 1), sym('B', 'class', 2, 'A'), sym('f', 'method', 3, 'B')])).toEqual([0, 1, 2]);
  });

  it('terminates on an out-of-class constructor that is its own parent', () => {
    // json.cpp: `Json::Json(...)` and `Json::type()`; the class lives in a header.
    const syms = [sym('Json', 'method', 5, 'Json'), sym('Json', 'method', 9, 'Json'), sym('type', 'method', 14, 'Json')];
    expect(symbolDepths(syms)).toEqual([1, 1, 1]);
  });

  it('prefers the class over a same-named constructor as the parent', () => {
    const syms = [sym('Json', 'class', 1), sym('Json', 'method', 5, 'Json'), sym('type', 'method', 9, 'Json')];
    expect(symbolDepths(syms)).toEqual([0, 1, 1]);
  });

  it('puts methods of a class defined elsewhere one level in', () => {
    expect(symbolDepths([sym('helper', 'function', 1), sym('as_bool', 'method', 3, 'Json')])).toEqual([0, 1]);
  });

  it('terminates on a true 2-cycle', () => {
    const syms = [sym('A', 'class', 1, 'B'), sym('B', 'class', 2, 'A')];
    expect(symbolDepths(syms)).toEqual([2, 2]);
  });
});

describe('real symbol indexes', () => {
  it('every file of every repo of every track gets finite depths and unique outline keys', () => {
    for (const track of readdirSync('public/content')) {
      const dir = `public/content/${track}/repos`;
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir)) {
        const repo = JSON.parse(readFileSync(`${dir}/${name}`, 'utf8'));
        for (const fs of Object.values<FileSymbols>(repo.symbolIndex.files)) {
          const depths = symbolDepths(fs.symbols);
          expect(depths).toHaveLength(fs.symbols.length);
          expect(Math.max(0, ...depths)).toBeLessThanOrEqual(fs.symbols.length);
          // Outline.svelte keys its each-block by name + first line.
          const keys = fs.symbols.map((s) => s.name + s.range[0]);
          expect(new Set(keys).size).toBe(keys.length);
        }
      }
    }
  });
});
