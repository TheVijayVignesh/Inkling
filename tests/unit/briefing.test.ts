import { describe, expect, it } from 'vitest';
import { briefingSeen, markBriefingSeen } from '../../src/lib/ide/briefing';

const memory = (init: Record<string, string> = {}) => {
  const data = { ...init };
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), data };
};

describe('briefing seen flags', () => {
  it('remembers each repo once', () => {
    const s = memory();
    expect(briefingSeen('a', s)).toBe(false);
    markBriefingSeen('a', s);
    markBriefingSeen('a', s);
    expect(briefingSeen('a', s)).toBe(true);
    expect(briefingSeen('b', s)).toBe(false);
    expect(JSON.parse(s.data['inkling.briefings.seen.v1'])).toEqual(['a']);
  });

  it('treats broken or missing storage as not seen', () => {
    expect(briefingSeen('a', memory({ 'inkling.briefings.seen.v1': '{oops' }))).toBe(false);
    expect(briefingSeen('a', undefined)).toBe(false);
    const throwing = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(() => markBriefingSeen('a', throwing)).not.toThrow();
  });
});
