import { describe, expect, it } from 'vitest';
import { locate, parseStack, lineMap, originalLine, type Origins } from '../../src/lib/runner/stack';

// Stacks as the engines print them for code run by worker.js. Repo files are blob modules with `offset` lines of
// generated text above them; the typed code is a module (repo mode: the driver) or the Function constructor's code.
const AGENDA = 'blob:null/37dcbbab-fa58-4c03-8aef-1cec65747984';
const DRIVER = 'blob:null/0388edc5-7470-4d92-b41c-c54c9749c9ef';
const CJS = 'blob:null/11111111-2222-3333-4444-555555555555';
const WORKER = 'blob:null/a2217171-2f13-4ca8-8e50-c5fcecc60c7d';
const origins: Origins = {
  [AGENDA]: ['src/index.js', 0],
  [DRIVER]: [null, 0],
  [CJS]: ['lib/stringify.js', 6],
  'inkling-console.js': [null, 2],
};

const V8 = [
  "TypeError: Cannot read properties of undefined (reading 'start')",
  `    at parseSlot (${AGENDA}:14:22)`,
  `    at Module.outer (${AGENDA}:30:10)`,
  `    at ${DRIVER}:2:7`,
  `    at async ${WORKER}:90:5`,
].join('\n');

const JSC = [
  `parseSlot@${AGENDA}:14:22`,
  `outer@${AGENDA}:30:10`,
  `module code@${DRIVER}:2:7`,
  `@${WORKER}:90:12`,
].join('\n');

describe('parseStack', () => {
  it('reads V8 frames, with and without a function name', () => {
    expect(parseStack(V8)).toEqual([
      { fn: 'parseSlot', url: AGENDA, line: 14, col: 22 },
      { fn: 'outer', url: AGENDA, line: 30, col: 10 },
      { fn: '', url: DRIVER, line: 2, col: 7 },
      { fn: '', url: WORKER, line: 90, col: 5 },
    ]);
  });
  it('reads JavaScriptCore frames, including ones with no location', () => {
    expect(parseStack(JSC + '\nanonymous@\nparse@[native code]')).toEqual([
      { fn: 'parseSlot', url: AGENDA, line: 14, col: 22 },
      { fn: 'outer', url: AGENDA, line: 30, col: 10 },
      { fn: '', url: DRIVER, line: 2, col: 7 },
      { fn: '', url: WORKER, line: 90, col: 12 },
      { fn: '', url: '', line: 0, col: 0 },
      { fn: 'parse', url: '[native code]', line: 0, col: 0 },
    ]);
  });
  it('ignores the header and message lines of a V8 stack', () => {
    expect(parseStack('Error: a@b.c\nmore message\n    at f (x:1:2)')).toEqual([{ fn: 'f', url: 'x', line: 1, col: 2 }]);
  });
  it('tolerates empty and odd input', () => {
    expect(parseStack('')).toEqual([]);
    expect(parseStack('just text')).toEqual([]);
  });
});

describe('locate', () => {
  const expected = [
    { file: 'src/index.js', line: 14, fn: 'parseSlot' },
    { file: 'src/index.js', line: 30, fn: 'outer' },
    { file: null, line: 2, fn: undefined },
  ];
  it('maps a V8 stack to repo files, dropping worker frames', () => {
    expect(locate({ stack: V8, origins })).toEqual(expected);
  });
  it('maps a JavaScriptCore stack the same way', () => {
    expect(locate({ stack: JSC, origins })).toEqual(expected);
  });
  it('subtracts the lines the worker added above a wrapped CommonJS file', () => {
    const stack = `Error: x\n    at normalizeStringifyOptions (${CJS}:179:11)\n    at module.exports [as stringify] (${CJS}:210:21)`;
    expect(locate({ stack, origins })).toEqual([
      { file: 'lib/stringify.js', line: 173, fn: 'normalizeStringifyOptions' },
      { file: 'lib/stringify.js', line: 204, fn: 'stringify' },
    ]);
  });
  it('subtracts the Function constructor header from the console code (V8 sourceURL frames)', () => {
    const stack = `TypeError: x\n    at a (inkling-console.js:5:10)\n    at eval (inkling-console.js:8:1)\n    at ${WORKER}:7:72`;
    expect(locate({ stack, origins })).toEqual([
      { file: null, line: 3, fn: 'a' },
      { file: null, line: 6, fn: undefined },
    ]);
  });
  it('uses the error’s own line for console code JavaScriptCore reports without a location', () => {
    const stack = `a@\nb@\nanonymous@\n@${WORKER}:7:127`;
    expect(locate({ stack, line: 5, origins })).toEqual([{ file: null, line: 3, fn: 'a' }]);
    // A native function that throws (JSON.parse): the error's line is still the console's.
    expect(locate({ stack: `parse@[native code]\nanonymous@\n@${WORKER}:7:127`, line: 4, origins })).toEqual([{ file: null, line: 2, fn: undefined }]);
  });
  it('does not guess a console line when the error came from a repo file', () => {
    expect(locate({ stack: `f@${AGENDA}:3:5\nanonymous@`, line: 3, sourceURL: AGENDA, origins })).toEqual([{ file: 'src/index.js', line: 3, fn: 'f' }]);
  });
  it('keeps at most three frames and folds repeats', () => {
    const deep = Array.from({ length: 6 }, (_, i) => `    at f${i} (${AGENDA}:${10 + i}:1)`).join('\n');
    expect(locate({ stack: 'Error: x\n' + deep, origins }).map((f) => f.line)).toEqual([10, 11, 12]);
    const loop = Array.from({ length: 5 }, () => `    at f (${AGENDA}:10:1)`).join('\n') + `\n    at g (${AGENDA}:20:1)`;
    expect(locate({ stack: 'Error: x\n' + loop, origins }).map((f) => f.line)).toEqual([10, 20]);
  });
  it('returns nothing for syntax errors, unknown URLs or missing data', () => {
    expect(locate({ stack: `SyntaxError: x\n    at new AsyncFunction (<anonymous>)\n    at ${WORKER}:13:31`, origins })).toEqual([]);
    expect(locate({ stack: V8 })).toEqual([]);
    expect(locate({})).toEqual([]);
    expect(locate({ stack: 'constructor@:1:1', origins })).toEqual([]);
  });
  it('drops frames that fall inside the generated header', () => {
    expect(locate({ stack: `Error: x\n    at f (${CJS}:3:1)`, origins })).toEqual([]);
  });
});

describe('lineMap and originalLine', () => {
  // From Svelte's own output for a component: generated line 2 starts at source line 2; line 5 is back at line 1, 6 at line 3.
  const map = lineMap(';AACE,MAAM;;;sCADlC,CAAC;CAEC,GAAG');
  it('reads the original line of each generated position', () => {
    expect(originalLine(map, 2, 1)).toBe(2);
    expect(originalLine(map, 5, 1)).toBe(1);
    expect(originalLine(map, 6, 1)).toBe(3);
  });
  it('picks the segment that covers the column, so one long generated line can span source lines', () => {
    const two = lineMap('AAAA,wCAEA'); // column 0 -> line 1, column 40 -> line 3
    expect(originalLine(two, 1, 1)).toBe(1);
    expect(originalLine(two, 1, 80)).toBe(3);
  });
  it('lets an unmapped line take the line above, and gives 0 where nothing is mapped', () => {
    expect(originalLine(map, 3, 1)).toBe(2);
    expect(originalLine(map, 1, 1)).toBe(0);
    expect(originalLine(map, 99, 1)).toBe(0);
    expect(originalLine(lineMap(''), 1, 1)).toBe(0);
  });
  it('handles negative steps', () => {
    expect(originalLine(lineMap('AAAA;AAEA;AAFA'), 3, 1)).toBe(1);
  });
});

describe('locate with an original-line hook', () => {
  it('maps each frame through it and drops frames it rejects (0)', () => {
    const stack = `Error: x\n    at f (${AGENDA}:14:22)\n    at g (${AGENDA}:30:10)`;
    const original = (_f: string | null, line: number, col: number) => (line === 14 ? line * 100 + col : 0);
    expect(locate({ stack, origins }, original)).toEqual([{ file: 'src/index.js', line: 1422, fn: 'f' }]);
  });
});
