import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bestStars, checkpointQuestions, starsFor } from '../../src/lib/progress/checkpoint';
import type { ContentPack } from '../../src/lib/types';

const pack = JSON.parse(readFileSync('public/content/js/pack.json', 'utf8')) as ContentPack;

describe('chapter checkpoints', () => {
  it('picks five editor-free Stage 1 checks from the chapter, spread over concepts and kinds', () => {
    const qs = checkpointQuestions(pack, 1);
    expect(qs).toHaveLength(5);
    const ch1 = new Set(pack.concepts.filter((c) => c.chapter === 1).map((c) => c.id));
    expect(qs.every((q) => q.stage === 1 && ch1.has(q.conceptIds[0]))).toBe(true);
    expect(new Set(qs.map((q) => q.conceptIds[0])).size).toBe(5);
    expect(new Set(qs.map((q) => q.type)).size).toBeGreaterThan(1);
  });
  it('stars: 5 → 3, 4 → 2, 3 → 1, less → 0', () => {
    expect([5, 4, 3, 2].map((r) => starsFor(r, 5))).toEqual([3, 2, 1, 0]);
    expect(starsFor(0, 0)).toBe(0);
  });
  it('best stars per chapter for one track', () => {
    const ev = [
      { kind: 'checkpoint', questionId: 'js-checkpoint-1', stars: 1 },
      { kind: 'checkpoint', questionId: 'js-checkpoint-1', stars: 3 },
      { kind: 'checkpoint', questionId: 'sql-checkpoint-1', stars: 2 },
      { kind: 'daily', questionId: 'js-x' },
    ];
    expect(bestStars(ev, 'js')).toEqual({ 1: 3 });
  });
});
