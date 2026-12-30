<script lang="ts">
  // Lesson prose with `inline code`: text between backticks renders as code. Nothing else is interpreted (no HTML).
  let { text }: { text: string } = $props();
  const parts = $derived(text.split('`').map((t, i) => ({ t, code: i % 2 === 1 })));
</script>

{#each parts as p, i (i)}{#if p.code}<code>{p.t}</code>{:else}{p.t}{/if}{/each}

<style>
  code {
    font-family: var(--font-code);
    font-size: 0.92em;
    /* Set with the background: inherited text can be the always-dark --on-fill (buttons), unreadable on dark mode's code background. */
    color: var(--code-text);
    background: var(--code-background);
    border: 1px solid var(--ink);
    border-radius: 3px;
    padding: 0 3px;
    white-space: pre-wrap;
  }
</style>
