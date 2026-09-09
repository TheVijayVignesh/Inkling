<script lang="ts">
  import type { Snippet } from 'svelte';
  import { settingsDialog } from '../settings.svelte';
  import { devTools } from '../dev.svelte';
  import { progress } from '../progress/progress.svelte';
  import { wardrobe } from '../avatar/wardrobe.svelte';

  interface Props {
    /** Extra content between the nav and the gear (e.g. XP, task title). */
    children?: Snippet;
  }

  let { children }: Props = $props();

  // The Ink Drop count, on every screen: opens the Wardrobe.
  progress.ensure();
  const ready = $derived(progress.tracks.length > 0 && wardrobe.loaded);
</script>

<header class="top-bar">
  <a class="title display" href="#/">Inkling</a>
  <nav aria-label="Main">
    <!-- The Study has no top-level link (M10): lessons, exercises and bosses open it with the right file and question. -->
    {#if import.meta.env.DEV}<a href="#/gallery">Gallery</a>{/if}
  </nav>
  {#if devTools.unlockAll}<span class="dev-flag" data-testid="dev-unlock-flag">Dev: all unlocked</span>{/if}
  <div class="slot">{@render children?.()}</div>
  {#if ready}
    <a class="drops" href="#/wardrobe" data-testid="ink-drops" aria-label="Ink Drops: {wardrobe.balance}. Open the wardrobe">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2 C12 2 5 10 5 15 a7 7 0 0 0 14 0 C19 10 12 2 12 2 Z" fill="currentColor" /></svg>
      <span>{wardrobe.balance}</span>
    </a>
  {/if}
  <button type="button" class="gear" aria-label="Settings" onclick={() => (settingsDialog.open = true)}>
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
        transform="translate(-1 0)"
      />
    </svg>
  </button>
</header>

<style>
  .top-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 16px;
    padding: 6px 12px;
    color: var(--ink);
    background: var(--panel);
    border-bottom: var(--border) solid var(--ink);
    min-height: 56px;
  }
  .title {
    font-size: 28px;
    color: var(--ink);
    text-decoration: none;
    line-height: 1;
  }
  nav {
    display: flex;
    gap: 4px;
  }
  nav a {
    color: var(--ink);
    text-decoration: none;
    padding: 4px 10px;
    border: var(--border-thin) solid transparent;
    border-radius: var(--radius);
  }
  nav a:hover {
    border-color: var(--ink);
  }
  .slot {
    /* Never shrink below its content: on narrow screens it wraps onto its own row instead of overlapping. */
    flex: 1 0 auto;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
  }
  .dev-flag {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    padding: 1px 6px;
  }
  .drops {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 44px;
    padding: 0 12px;
    font-weight: 700;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    text-decoration: none;
  }
  .drops:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .gear {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
  }
</style>
