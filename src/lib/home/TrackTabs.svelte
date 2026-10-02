<script lang="ts">
  // Track switcher for the home page's top bar (M10): one tab per track with its level. A track whose pack is missing
  // (the engine-test build ships only JavaScript) shows as locked. A track that is not `listed` yet (C, C++) has no tab.
  import { progress } from '../progress/progress.svelte';
  import { track, TRACK_LABELS, TRACK_BLURBS } from '../track.svelte';
  import { LISTED_LANGUAGES } from '../types';
</script>

<div class="tabs" role="group" aria-label="Choose a track">
  {#each LISTED_LANGUAGES as l (l)}
    {@const p = progress.packs[l]}
    {@const sn = progress.snapshots[l]}
    {#if p}
      <button
        type="button"
        class="tab"
        class:on={track.current === l}
        aria-pressed={track.current === l}
        data-testid="lang-{l}"
        title="{TRACK_BLURBS[l]} {p.concepts.length} concepts · {p.issues.length} bosses"
        onclick={() => track.set(l)}
      >
        {TRACK_LABELS[l]}{#if sn}<span class="lv"> · LV {sn.xp.level}</span>{/if}
      </button>
    {:else if progress.packs.js}
      <span class="tab locked" data-testid="lang-{l}" title="Not available in this build">
        {TRACK_LABELS[l]}<span class="visually-hidden">Locked: Not available in this build</span>
      </span>
    {/if}
  {/each}
</div>

<style>
  .tabs {
    display: inline-flex;
    /* On phones the strip scrolls sideways instead of widening the page. */
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: thin;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    margin-right: auto;
  }
  .tab {
    font: inherit;
    font-size: 15px;
    color: var(--ink);
    background: var(--panel);
    border: 0;
    border-left: var(--border-thin) solid var(--ink);
    padding: 6px 12px;
    min-height: 40px;
    display: inline-flex;
    align-items: center;
    flex: none;
    white-space: nowrap;
    cursor: pointer;
  }
  .tab:not(.on, .locked):hover {
    color: var(--on-fill);
    background: var(--info);
  }
  /* Inside the scrolling strip an outer outline would be clipped. */
  .tab:focus-visible {
    outline-offset: -4px;
  }
  .tab:first-child {
    border-left: 0;
  }
  .tab.on {
    color: var(--on-fill);
    background: var(--reward);
  }
  .tab.locked {
    background: var(--locked);
    cursor: default;
    text-decoration: line-through;
  }
  .lv {
    font-size: 13px;
  }
</style>
