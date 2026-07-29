import { describe, expect, it } from 'vitest';
import { formatArgs, formatValue } from '../../src/lib/runner/inspect.js';

describe('console formatting (Node-like, single line)', () => {
  it('prints top-level strings raw and joins arguments with spaces', () => {
    expect(formatArgs([3, 1])).toBe('3 1');
    expect(formatArgs(['Total:', '$11.46'])).toBe('Total: $11.46');
    expect(formatArgs([])).toBe('');
  });
  it('formats primitives', () => {
    expect(formatArgs([undefined, null, true, -0, 10n, Symbol('s'), NaN])).toBe('undefined null true -0 10n Symbol(s) NaN');
  });
  it('formats arrays, objects, nested strings and holes', () => {
    expect(formatValue([1, 'a', [2, [3, [4]]]])).toBe("[ 1, 'a', [ 2, [ 3, [Array] ] ] ]");
    expect(formatValue({ a: 1, 'b-c': 'x', d: { e: { f: 1 } } })).toBe("{ a: 1, 'b-c': 'x', d: { e: { f: 1 } } }");
    expect(formatValue({ a: { b: { c: { d: 1 } } } })).toBe('{ a: { b: { c: [Object] } } }');
    expect(formatValue([])).toBe('[]');
    expect(formatValue({})).toBe('{}');
    // eslint-disable-next-line no-sparse-arrays
    expect(formatValue([1, , , 4])).toBe('[ 1, <2 empty items>, 4 ]');
    expect(formatValue("it's")).toBe("'it\\'s'");
  });
  it('formats functions, classes, instances, Map, Set, Date, RegExp, Error and cycles', () => {
    class Point {
      constructor(public x = 1) {}
    }
    function named() {}
    expect(formatValue(named)).toBe('[Function: named]');
    expect(formatValue(() => 1)).toBe('[Function (anonymous)]');
    expect(formatValue(Point)).toBe('[class Point]');
    expect(formatValue(new Point())).toBe('Point { x: 1 }');
    expect(formatValue(new Map([['k', 1]]))).toBe("Map(1) { 'k' => 1 }");
    expect(formatValue(new Set([1, 2]))).toBe('Set(2) { 1, 2 }');
    expect(formatValue(new Date(0))).toBe('1970-01-01T00:00:00.000Z');
    expect(formatValue(/a+/g)).toBe('/a+/g');
    expect(formatValue(new TypeError('bad'))).toBe('TypeError: bad');
    const o: Record<string, unknown> = { a: 1 };
    o.self = o;
    expect(formatValue(o)).toBe('{ a: 1, self: [Circular] }');
  });
  it('supports printf-style specifiers', () => {
    expect(formatArgs(['%s has %d items (%i%%)', 'cart', 3.5, 42.9])).toBe('cart has 3.5 items (42%)');
    expect(formatArgs(['%o and %j', { a: 1 }, { b: 2 }])).toBe('{ a: 1 } and {"b":2}');
    expect(formatArgs(['%s', 'a', 'extra'])).toBe('a extra');
    expect(formatArgs(['100%', 'done'])).toBe('100% done');
  });
});
