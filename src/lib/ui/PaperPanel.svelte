<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLElement> {
    title?: string;
    /** Heading level for the title, so panels fit the page outline. */
    level?: 1 | 2 | 3 | 4;
    as?: 'section' | 'div' | 'aside' | 'nav';
    /** Content area scrolls instead of growing (for IDE panes). */
    fill?: boolean;
    /** Small offset shadow for tightly packed panes (IDE). */
    compact?: boolean;
    /** Dimmed look for locked content. Text stays ink so contrast holds. */
    locked?: boolean;
    actions?: Snippet;
    children: Snippet;
  }

  let { title, level = 2, as = 'section', fill = false, compact = false, locked = false, actions, children, class: cls = '', ...rest }: Props = $props();
  const headingId = $props.id();
</script>

<svelte:element
  this={as}
  class="paper-panel {cls}"
  class:fill
  class:compact
  class:locked
  aria-labelledby={title ? headingId : undefined}
  {...rest}
>
  {#if title || actions}
    <header>
      {#if title}
        <svelte:element this={`h${level}`} id={headingId} class="display">{title}</svelte:element>
      {/if}
      {#if actions}<div class="actions">{@render actions()}</div>{/if}
    </header>
  {/if}
  <div class="body">{@render children()}</div>
</svelte:element>

<style>
  .paper-panel {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
  .compact {
    box-shadow: var(--shadow-small);
    padding: 10px;
  }
  .locked {
    background: var(--locked);
    border-style: dashed;
    box-shadow: var(--shadow-small);
  }
  .fill {
    height: 100%;
    min-height: 0;
  }
  .fill .body {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  header :global(h1),
  header :global(h2),
  header :global(h3),
  header :global(h4) {
    margin: 0;
    font-size: 20px;
    line-height: 1.1;
    flex: 1;
    min-width: 0;
  }
  .actions {
    display: flex;
    gap: 6px;
  }
</style>
