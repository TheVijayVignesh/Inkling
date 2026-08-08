<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    variant?: 'primary' | 'secondary';
    children: Snippet;
  }

  let { variant = 'primary', type = 'button', children, class: cls = '', ...rest }: Props = $props();
</script>

<button {type} class="ink-button {variant} {cls}" {...rest}>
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
  .primary {
    color: var(--on-fill);
    background: var(--reward);
    box-shadow: var(--shadow-small);
  }
  .primary:active:not(:disabled) {
    transform: translate(4px, 4px);
    box-shadow: 0 0 0 var(--line);
  }
  .secondary {
    color: var(--on-fill);
    background: var(--info);
    border-width: var(--border-thin);
    padding: 6px 12px;
  }
  .secondary:active:not(:disabled) {
    transform: translate(1px, 1px);
  }
  .ink-button:disabled {
    cursor: not-allowed;
    color: var(--ink);
    background: var(--panel);
    box-shadow: none;
    border-style: dashed;
  }
</style>
