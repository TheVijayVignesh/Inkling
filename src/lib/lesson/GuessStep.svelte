<script lang="ts">
  // "Guess first" (M10): one tap before any explanation. Ungraded and never stored as an attempt: a wrong guess is
  // free, and the reveal explains the right answer either way.
  import SnippetView from './SnippetView.svelte';
  import InlineText from './InlineText.svelte';
  import type { Language } from '../types';

  interface Props {
    prompt: string;
    code?: string;
    choices: string[];
    correct: number;
    reveal: string;
    lang: Language;
    /** A guess made earlier (restored), or null. */
    initial?: number | null;
    onguess: (choice: number) => void;
  }
  let { prompt, code, choices, correct, reveal, lang, initial = null, onguess }: Props = $props();
  // svelte-ignore state_referenced_locally
  let picked = $state<number | null>(initial);
  const groupId = $props.id();
</script>

<div class="guess">
  <p class="prose prompt" id="{groupId}-q"><InlineText text={prompt} /></p>
  {#if code}<SnippetView {code} label="Code to guess about" {lang} />{/if}
  <div class="choices" role="group" aria-labelledby="{groupId}-q">
    {#each choices as c, i (i)}
      <button
        type="button"
        class="choice"
        class:right={picked !== null && i === correct}
        class:wrong={picked === i && i !== correct}
        aria-pressed={picked === i}
        disabled={picked !== null}
        onclick={() => {
          picked = i;
          onguess(i);
        }}
      >
        <InlineText text={c} />
        {#if picked !== null && i === correct}<span class="tag">right answer</span>{:else if picked === i}<span class="tag">your guess</span>{/if}
      </button>
    {/each}
  </div>
  {#if picked !== null}
    <p class="verdict" role="status" data-testid="guess-verdict">
      <strong>{picked === correct ? 'You got it!' : 'Not quite, and that’s fine.'}</strong>
      <span class="prose"><InlineText text={reveal} /></span>
    </p>
  {/if}
</div>

<style>
  .guess {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .prompt {
    margin: 0;
    font-size: 17px;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .choice {
    font: inherit;
    font-size: 16px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: 3px 3px 0 var(--line);
    padding: 6px 14px;
    cursor: pointer;
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }
  .choice:disabled {
    cursor: default;
  }
  /* Right and wrong are words plus fill and border style, never color alone. */
  .choice.right {
    background: var(--reward);
    border-width: 3px;
  }
  .choice.wrong {
    background: var(--panel);
    color: var(--ink);
    border-style: dashed;
  }
  .tag {
    font-size: 12px;
    border: 1px solid currentColor;
    border-radius: 3px;
    padding: 0 4px;
  }
  .verdict {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 8px 12px;
  }
</style>
