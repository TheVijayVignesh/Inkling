<script lang="ts">
  import type { Snippet } from 'svelte';
  import { settingsDialog } from '../settings.svelte';
  import { devTools } from '../dev.svelte';
  import { progress } from '../progress/progress.svelte';
  import { wardrobe } from '../avatar/wardrobe.svelte';
  import { router, focusPageStart } from '../router.svelte';
  import Icon from './Icon.svelte';

  interface Props {
    /** Extra content between the nav and the gear (e.g. XP, task title). */
    children?: Snippet;
  }

  let { children }: Props = $props();

  // The Ink Drop count, on every screen: opens the Wardrobe.
  progress.ensure();
  const ready = $derived(progress.tracks.length > 0 && wardrobe.loaded);

  // The router is hash-based, so a plain #main link would navigate: the skip link moves focus instead.
  function skip(e: MouseEvent) {
    e.preventDefault();
    focusPageStart({ heading: false, scroll: true });
  }
</script>

<header class="top-bar">
  <a class="skip" href="#/" onclick={skip}>Skip to content</a>
  <a class="title display" href="#/">Inkling</a>
  <nav aria-label="Main">
    <!-- The Study has no top-level link (M10): lessons, exercises and bosses open it with the right file and question. -->
    <a href="#/wardrobe" data-testid="nav-store" aria-current={router.path === '/wardrobe' ? 'page' : undefined}>Wardrobe</a>
    {#if devTools.available && devTools.unlockAll}<a href="#/gallery" aria-current={router.path.startsWith('/gallery') ? 'page' : undefined}>Gallery</a>{/if}
  </nav>
  {#if devTools.unlockAll}<span class="dev-flag" data-testid="dev-unlock-flag">Dev: all unlocked</span>{/if}
  {#if children}<div class="slot">{@render children()}</div>{/if}
  {#if ready}
    <a class="drops" href="#/wardrobe" data-testid="ink-drops" data-tour="drops" title="Ink Drops: 1 for every 10 XP. Spend them in the Market." aria-label="Ink Drops: {wardrobe.balance}. Open the wardrobe">
      <Icon name="drop" size={22} />
      <span>{wardrobe.balance}</span>
    </a>
  {:else}
    <!-- Same size as the real pill, so the header doesn't shift when the balance arrives. -->
    <span class="drops ghost" aria-hidden="true">
      <Icon name="drop" size={22} />
      <span>0</span>
    </span>
  {/if}
  <button type="button" class="gear" data-tour="settings" aria-label="Settings" onclick={() => (settingsDialog.open = true)}>
    <Icon name="gear" size={26} />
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
  nav a[aria-current='page'] {
    color: var(--on-fill);
    background: var(--reward);
    border-color: var(--ink);
  }
  .skip {
    position: absolute;
    left: 8px;
    top: -100px;
    z-index: 100;
    padding: 8px 14px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
  }
  .skip:focus {
    top: 8px;
  }
  .slot {
    /* Wraps inside itself (and onto its own row when it doesn't fit), so nothing is cut off at 320px. */
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px 12px;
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
    min-width: 64px;
    justify-content: center;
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
  .drops.ghost {
    visibility: hidden;
  }
  .drops:hover,
  .gear:hover {
    transform: translate(-1px, -1px);
    box-shadow: 2px 2px 0 var(--line);
  }
  .drops:active,
  .gear:active {
    transform: translate(1px, 1px);
    box-shadow: none;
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
  @media (max-width: 760px) {
    /* Phones: brand, nav and the icons share the first row; the track tabs and stats get their own. */
    .slot {
      order: 10;
      flex-basis: 100%;
      justify-content: flex-start;
    }
    .drops {
      margin-left: auto;
    }
  }
  @media (max-width: 480px) {
    .top-bar {
      gap: 8px;
    }
    .title {
      font-size: 24px;
    }
    nav a {
      padding: 4px 6px;
    }
    .drops {
      min-width: 0;
      padding: 0 8px;
    }
  }
</style>
