<script lang="ts">
  // Level-ups, mastery and achievements. A polite live region; each toast can be dismissed and leaves on its own.
  import { fly } from 'svelte/transition';
  import { progress } from './progress.svelte';
</script>

<div class="toasts" role="status" aria-live="polite" data-testid="toasts">
  {#each progress.toasts as t (t.id)}
    <div class="toast" transition:fly={{ x: 40, duration: 450 }}>
      <span class="star" aria-hidden="true">★</span>
      <span class="text">{t.text}</span>
      <button type="button" aria-label="Dismiss: {t.text}" onclick={() => progress.dismiss(t.id)}>×</button>
    </div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    top: 68px;
    right: 16px;
    z-index: 50;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    pointer-events: none;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: min(360px, calc(100vw - 32px));
    padding: 8px 8px 8px 12px;
    background: var(--reward);
    color: var(--on-fill);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 16px;
  }
  .star {
    font-size: 20px;
  }
  .text {
    flex: 1;
  }
  button {
    font: inherit;
    width: 32px;
    height: 32px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
  }
</style>
