import { describe, expect, it } from 'vitest';
import { clangCommand, fileTree, LINK, trapOf } from '../../src/lib/runner/cWasmSupport';

describe('clangCommand', () => {
  it('C: the build-time engine flags, link limits, entries, -lm', () => {
    const a = clangCommand({ std: 'c17', files: { 'main.c': '', 'util.c': '', 'util.h': '' } });
    expect(a[0]).toBe('clang');
    expect(a).toContain('--target=wasm32-wasip1');
    expect(a).toContain('-std=c17');
    expect(a).toContain('-O0');
    for (const f of ['-g', '-Wall', '-Wextra', '-Wpedantic', '-Wshadow']) expect(a).toContain(f);
    expect(a).not.toContain('-fno-exceptions');
    expect(a).toContain(`-Wl,-z,stack-size=${LINK.stackBytes}`);
    expect(a).toContain(`-Wl,--max-memory=${LINK.maxMemoryBytes}`);
    expect(a.slice(-5)).toEqual(['main.c', 'util.c', '-o', 'a.out', '-lm']);
  });
  it('C++: clang++, -fno-exceptions, defines, explicit entries, no -lm', () => {
    const a = clangCommand({ std: 'c++23', defines: ['N=3'], files: { 'a.cpp': '', 'b.cpp': '' }, entries: ['b.cpp'] });
    expect(a[0]).toBe('clang++');
    expect(a).toContain('-fno-exceptions');
    expect(a).toContain('-DN=3');
    expect(a.slice(-3)).toEqual(['b.cpp', '-o', 'a.out']);
  });
});

describe('fileTree', () => {
  it('nests directories', () => {
    expect(fileTree({ 'main.c': 'm', 'inc/a.h': 'a', 'inc/sub/b.h': 'b' })).toEqual({ 'main.c': 'm', inc: { 'a.h': 'a', sub: { 'b.h': 'b' } } });
  });
});

describe('trapOf', () => {
  it.each([
    ['RuntimeError: unreachable', 'unreachable'],
    ['Unreachable code should not be executed (evaluating x)', 'unreachable'],
    ['memory access out of bounds', 'out of bounds memory access'],
    ['Out of bounds memory access (evaluating x)', 'out of bounds memory access'],
    ['divide by zero', 'integer divide by zero'],
    ['RuntimeError: remainder by zero', 'integer divide by zero'],
    ['RuntimeError: Division by zero (evaluating \'instance.exports._start()\')', 'integer divide by zero'],
    ['RuntimeError: divide result unrepresentable', 'integer overflow'],
    ['RuntimeError: Integer overflow (evaluating \'instance.exports._start()\')', 'integer overflow'],
    ['RuntimeError: null function or function signature mismatch', 'invalid indirect call'],
    ['RuntimeError: call_indirect to a null table entry (evaluating \'x\')', 'invalid indirect call'],
    ['RuntimeError: Out of bounds call_indirect (evaluating \'x\')', 'invalid indirect call'],
    ['RuntimeError: table index is out of bounds', 'invalid indirect call'],
    ['RangeError: Maximum call stack size exceeded', 'stack overflow'],
  ])('%s', (msg, trap) => expect(trapOf(msg)).toBe(trap));
  it('a trap it does not know comes back as its first line', () => expect(trapOf('RuntimeError: something new\nat x')).toBe('RuntimeError: something new'));
  it('nothing for nothing', () => expect(trapOf(null)).toBeUndefined());
});
