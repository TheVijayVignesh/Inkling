<script lang="ts">
  // The Tutorial button on a page: starts the tour at the chapter about that page (chapters.ts, chapterForPath), on
  // the page itself. The same button everywhere, in each page's heading area.
  import { router } from '../router.svelte';
  import { chapterForPath } from './chapters';
  import { launchTour } from './launch';

  let { chapter }: { /** The chapter to open; by default the one for the current page. */ chapter?: string } = $props();
  const id = $derived(chapter ?? chapterForPath(router.path, router.query));
</script>

{#if id}
  <button type="button" class="tour-button" data-testid="tour-button" data-chapter={id} onclick={() => launchTour(id)}>
    <span class="q" aria-hidden="true">?</span> Tutorial
  </button>
{/if}

<style>
  .tour-button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 2px 12px 2px 6px;
    font: 700 14px/1 var(--font-ui);
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: 999px;
    box-shadow: 2px 2px 0 var(--line);
    cursor: pointer;
    white-space: nowrap;
  }
  .tour-button:hover {
    transform: translate(-1px, -1px);
    box-shadow: 3px 3px 0 var(--line);
  }
  .tour-button:active {
    transform: translate(1px, 1px);
    box-shadow: none;
  }
  .q {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    font: 400 16px/1 var(--font-display);
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    border-radius: 50%;
  }
</style>
