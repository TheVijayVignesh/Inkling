// The Stage 1 check count: 4 to 8 per concept, keys a–h in order.
import { describe, expect, it } from 'vitest';
import { CHECK_KEYS, MAX_CHECKS, MIN_CHECKS, checkCountProblem } from './checkcap.mjs';

describe('Stage 1 checks per concept', () => {
  it('is a range of 4 to 8 with keys a to h', () => {
    expect([MIN_CHECKS, MAX_CHECKS]).toEqual([4, 8]);
    expect(CHECK_KEYS).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
    expect(CHECK_KEYS).toHaveLength(MAX_CHECKS);
  });

  it.each([4, 5, 6, 7, 8])('accepts %i checks', (n) => {
    expect(checkCountProblem(n)).toBeNull();
  });

  it.each([0, 3, 9, 12, 4.5, Number.NaN])('rejects %s checks', (n) => {
    expect(checkCountProblem(n)).toMatch(/4 to 8 questions/);
  });
});
