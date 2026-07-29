<script lang="ts">
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  let { attempt }: { attempt: QuestionAttempt } = $props();
</script>

{#if attempt.question.hints.length}
  <div class="hints">
    {#if attempt.hintsShown}
      <ol aria-label="Hints">
        {#each attempt.question.hints.slice(0, attempt.hintsShown) as h}
          <li class="prose">{h}</li>
        {/each}
      </ol>
    {/if}
    {#if attempt.hintsLeft > 0 && !attempt.result?.correct}
      <button type="button" class="hint-btn" onclick={() => attempt.showHint()}>
        Show hint ({attempt.hintsLeft} left)
      </button>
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
  .hint-btn {
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    padding: 3px 10px;
    cursor: pointer;
  }
</style>
