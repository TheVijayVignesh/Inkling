<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    variant?: 'primary' | 'secondary' | 'danger';
    /** 'sm' is for dense panels (consoles, task lists, toasts): 36px tall instead of 44px. */
    size?: 'md' | 'sm';
    children: Snippet;
  }

  let { variant = 'primary', size = 'md', type = 'button', children, class: cls = '', ...rest }: Props = $props();
</script>

<button {type} class="ink-button {variant} {size} {cls}" {...rest}>
  {@render children()}
</button>

<style>
  .ink-button {
    font: inherit;
    font-family: var(--font-ui);
    font-weight: 700;
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    padding: 8px 14px;
    min-height: 44px;
    cursor: pointer;
    transition:
      transform var(--press-ms) ease-out,
      box-shadow var(--press-ms) ease-out;
  }
  .sm {
    min-height: 36px;
    padding: 4px 10px;
    font-size: 14px;
  }
  .primary,
  .danger {
    color: var(--on-fill);
    box-shadow: var(--shadow-small);
  }
  .primary {
    background: var(--reward);
  }
  .danger {
    background: var(--boss);
  }
  .primary:hover:not(:disabled, [aria-disabled='true']),
  .danger:hover:not(:disabled, [aria-disabled='true']) {
    transform: translate(-1px, -1px);
    box-shadow: 5px 5px 0 var(--line);
  }
  .primary:active:not(:disabled, [aria-disabled='true']),
  .danger:active:not(:disabled, [aria-disabled='true']) {
    transform: translate(4px, 4px);
    box-shadow: 0 0 0 var(--line);
  }
  .secondary {
    color: var(--on-fill);
    background: var(--info);
    border-width: var(--border-thin);
    padding: 6px 12px;
  }
  .secondary.sm {
    padding: 4px 10px;
  }
  .secondary:hover:not(:disabled, [aria-disabled='true']) {
    transform: translate(-1px, -1px);
    box-shadow: 2px 2px 0 var(--line);
  }
  .secondary:active:not(:disabled, [aria-disabled='true']) {
    transform: translate(1px, 1px);
    box-shadow: 0 0 0 var(--line);
  }
  .ink-button:disabled {
    cursor: not-allowed;
    color: var(--ink);
    background: var(--panel);
    box-shadow: none;
    border-style: dashed;
  }
</style>
