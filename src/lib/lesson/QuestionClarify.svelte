<script lang="ts">
  // "Ask the tutor" for one question: paid clarifications count toward the next attempt like hints (score cap).
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  import { hintCap } from '../progress/engine';
  import AskClarify from './AskClarify.svelte';
  import { PROXY } from '../hosting';

  let { attempt }: { attempt: QuestionAttempt } = $props();
  $effect(() => void attempt.loadClarifications());
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const costEffect = (units: number) => {
    const used = attempt.hintsShown + attempt.assist;
    return `your score on this question would be capped at ${pct(hintCap(used + units))} (now ${pct(hintCap(used))})`;
  };
</script>

<!-- The tutor needs the grading proxy; a build without one (src/lib/hosting.ts) leaves it out. -->
{#if PROXY}<AskClarify target={{ kind: 'question', id: attempt.question.id }} history={attempt.clarifications} {costEffect} ondelivered={(c) => attempt.addClarification(c)} />{/if}
