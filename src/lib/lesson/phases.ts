import type { LessonStep } from '../types';

export type Phase = 'learn' | 'see' | 'check';
export const PHASES: Record<Phase, { name: string; color: string }> = {
  learn: { name: 'Learn', color: 'var(--info)' },
  see: { name: 'See it', color: 'var(--reward)' },
  check: { name: 'Check', color: 'var(--boss)' },
};
const CAPTION: Record<LessonStep['kind'], string> = {
  guess: 'Warm-up guess',
  explain: 'How it works',
  watch: 'Watch it run',
  gotcha: 'Watch out',
  recap: 'Recap',
  selfcheck: 'Self-check',
};
export const titleOf = (s: LessonStep) => (s.kind === 'explain' ? s.title : CAPTION[s.kind]);
export const asks = (s: LessonStep | undefined) => s?.kind === 'guess' || s?.kind === 'selfcheck';

/** Which phase each part is in: watch and gotcha (and anything after them) are See it; recap and self-checks Check. */
export function phasesFor(steps: readonly LessonStep[]): Phase[] {
  let seen = false;
  return steps.map((s): Phase => {
    if (s.kind === 'recap' || s.kind === 'selfcheck') return 'check';
    if (s.kind === 'watch' || s.kind === 'gotcha') seen = true;
    return seen ? 'see' : 'learn';
  });
}
