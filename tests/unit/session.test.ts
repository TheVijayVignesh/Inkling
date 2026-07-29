import { describe, expect, it } from 'vitest';
import { loadSession, saveSession } from '../../src/lib/ide/session';

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const files = { 'a.js': '0123456789', 'b.js': 'abc' };

describe('Study session', () => {
  it('round-trips tabs, active tab and cursors per repo', () => {
    const s = mem();
    saveSession('r1', { tabs: ['a.js', 'b.js'], active: 'b.js', cursors: { 'a.js': { anchor: 2, head: 5 } } }, s);
    expect(loadSession('r1', files, s)).toEqual({ tabs: ['a.js', 'b.js'], active: 'b.js', cursors: { 'a.js': { anchor: 2, head: 5 } } });
    expect(loadSession('r2', files, s)).toBeNull();
  });

  it('drops missing files, fixes the active tab and clamps cursors', () => {
    const s = mem();
    saveSession('r1', { tabs: ['gone.js', 'b.js', 'b.js'], active: 'gone.js', cursors: { 'b.js': { anchor: 1, head: 99 }, 'gone.js': { anchor: 0, head: 0 } } }, s);
    expect(loadSession('r1', files, s)).toEqual({ tabs: ['b.js'], active: 'b.js', cursors: { 'b.js': { anchor: 1, head: 3 } } });
  });

  it('returns null for empty, corrupt or unreadable storage', () => {
    const s = mem();
    s.setItem('inkling.study.v1.r1', '{nope');
    expect(loadSession('r1', files, s)).toBeNull();
    saveSession('r1', { tabs: [], active: null, cursors: {} }, s);
    expect(loadSession('r1', files, s)).toBeNull();
    const bad = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); } };
    expect(loadSession('r1', files, bad)).toBeNull();
    expect(() => saveSession('r1', { tabs: ['a.js'], active: 'a.js', cursors: {} }, bad)).not.toThrow();
  });
});
