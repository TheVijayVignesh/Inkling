<script lang="ts">
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  import { InkButton } from '../ui';
  import InlineText from './InlineText.svelte';
  import { tick } from 'svelte';
  let { attempt }: { attempt: QuestionAttempt } = $props();
  let list = $state<HTMLElement>();
  async function show() {
    attempt.showHint();
    // The last hint removes the button that had focus: move to the list.
    if (attempt.hintsLeft === 0) {
      await tick();
      list?.focus();
    }
  }
</script>

{#if attempt.question.hints.length}
  <div class="hints">
    {#if attempt.hintsShown}
      <ol aria-label="Hints" tabindex="-1" bind:this={list}>
        {#each attempt.question.hints.slice(0, attempt.hintsShown) as h}
          <li class="prose"><InlineText text={h} /></li>
        {/each}
      </ol>
    {/if}
    {#if attempt.hintsLeft > 0 && !attempt.result?.correct}
      <InkButton variant="secondary" size="sm" onclick={show}>Show hint ({attempt.hintsLeft} left)</InkButton>
    {/if}
  </div>
{/if}

<style>
  .hints {
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-start;
  }
  ol {
    margin: 0;
    padding-left: 22px;
  }
</style>
