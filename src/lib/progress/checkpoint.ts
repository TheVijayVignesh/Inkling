// Chapter checkpoints (M10): five mixed checks from a Stage 1 chapter, answered without the editor, earning 1–3 stars.
// The answers count like any others; the result is stored as a 'checkpoint' event that only records the stars.
import type { ContentPack, Language, Question } from '../types';
import { dailyEligible } from './daily';

export const CHECKPOINT_SIZE = 5;

export const checkpointId = (track: Language, chapter: number) => `${track}-checkpoint-${chapter}`;

/**
 * Round-robin over the chapter's concepts in course order, so the five checks cover as many concepts as possible; from
 * each concept the question of the least-used type so far, so the kinds are mixed.
 */
export function checkpointQuestions(pack: ContentPack, chapter: number): Question[] {
  const concepts = pack.concepts.filter((c) => c.stage === 1 && c.chapter === chapter);
  const pools = concepts.map((c) => pack.questions.filter((q) => q.stage === 1 && q.conceptIds[0] === c.id && dailyEligible(q)));
  const out: Question[] = [];
  const used = (t: string) => out.filter((q) => q.type === t).length;
  while (out.length < CHECKPOINT_SIZE && pools.some((p) => p.length)) {
    for (const p of pools) {
      if (!p.length || out.length >= CHECKPOINT_SIZE) continue;
      const pick = p.reduce((a, b) => (used(b.type) < used(a.type) ? b : a));
      p.splice(p.indexOf(pick), 1);
      out.push(pick);
    }
  }
  return out;
}

/** 5/5 → 3 stars, 4 → 2, 3 → 1, fewer → 0 (scaled when a chapter has fewer than five checks). */
export function starsFor(right: number, of: number): number {
  if (!of) return 0;
  const missed = of - right;
  return missed <= 2 ? 3 - missed : 0;
}

/** Best stars per chapter for a track, from stored events. */
export function bestStars(events: { kind: string; questionId: string; stars?: number }[], track: Language): Record<number, number> {
  const best: Record<number, number> = {};
  const prefix = `${track}-checkpoint-`;
  for (const e of events) {
    if (e.kind !== 'checkpoint' || !e.questionId.startsWith(prefix)) continue;
    const ch = Number(e.questionId.slice(prefix.length));
    best[ch] = Math.max(best[ch] ?? 0, e.stars ?? 0);
  }
  return best;
}
