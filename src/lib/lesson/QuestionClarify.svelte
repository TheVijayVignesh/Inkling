<script lang="ts">
  // "Ask the tutor" for one question: paid clarifications count toward the next attempt like hints (score cap).
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  import { hintCap } from '../progress/engine';
  import AskClarify from './AskClarify.svelte';
  import { byok } from '../grading/llm/byok.svelte';
  import { settingsDialog } from '../settings.svelte';
  import { InkButton } from '../ui';

  let { attempt }: { attempt: QuestionAttempt } = $props();
  $effect(() => void attempt.loadClarifications());
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const costEffect = (units: number) => {
    const used = attempt.hintsShown + attempt.assist;
    return `your score on this question would be capped at ${pct(hintCap(used + units))} (now ${pct(hintCap(used))})`;
  };
</script>

{#if byok.isAvailable}
  <AskClarify target={{ kind: 'question', id: attempt.question.id }} history={attempt.clarifications} {costEffect} ondelivered={(c) => attempt.addClarification(c)} />
{:else if !byok.hideSetupPrompts}
  <div class="setup-cta" data-testid="tutor-setup-cta">
    <InkButton variant="secondary" size="sm" onclick={() => settingsDialog.openTo('ai')}>Set up AI tutor…</InkButton>
  </div>
{/if}

<style>
  .setup-cta {
    display: flex;
    align-items: center;
  }
</style>
