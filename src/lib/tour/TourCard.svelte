<script lang="ts">
  // The tour's card on the home page, beside "What is this place?": Inky, one button to start from the top, and the
  // chapters, each replayable on its own, with a tick on the ones already watched. It never starts by itself.
  import { InkButton } from '../ui';
  import { CHAPTERS, CORE } from './chapters';
  import Guide from './Guide.svelte';
  import { launchTour } from './launch';
  import { tour } from './tour.svelte';

  let { fresh = false, track = null }: { /** A learner with nothing started: the card leads with "New here?". */ fresh?: boolean; /** The island the tour shows. */ track?: string | null } = $props();
  const seen = $derived(CHAPTERS.filter((c) => tour.isWatched(c.id)).length);
  /** The tour proper is done once its own chapters are watched; the extras are extras. */
  const allDone = $derived(CORE.every((c) => tour.isWatched(c.id)));
  const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  const COUNT = NUMBERS[CORE.length] ?? String(CORE.length);
  const EXTRA = (NUMBERS[CHAPTERS.length - CORE.length] ?? String(CHAPTERS.length - CORE.length)).toLowerCase();

  let card: HTMLElement;
  let who: HTMLElement;
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  /** Start from here: the tour's Inky takes over from the card's, steps out of the card and pokes the button pressed. */
  const start = (e: MouseEvent, chapter?: string) => launchTour(chapter, track, { from: box(who), card: box(card), button: e.currentTarget as HTMLElement });
</script>

<aside class="card" data-testid="tour-card" aria-labelledby="tour-card-h" bind:this={card}>
  <div class="top">
    <span class="who" bind:this={who} style:visibility={tour.active ? 'hidden' : null}><Guide gesture="wave" facing="right" size={120} /></span>
    <div>
      <p class="kicker">{fresh ? 'New here?' : allDone ? 'Seen it all' : 'The tour'}</p>
      <h3 class="display" id="tour-card-h">Let Inky show you round</h3>
    </div>
  </div>
  <p class="line">{COUNT} short chapters, plus {EXTRA} optional extras. Inky walks you to each page and points at things. Watch any of it again whenever you like.</p>
  <InkButton data-testid="tour-start" onclick={(e) => start(e)}>{seen ? 'Start the tour again' : 'Start the tour'}</InkButton>
  <ol class="chapters">
    {#each CHAPTERS as c, i (c.id)}
      {@const done = tour.isWatched(c.id)}
      <li>
        <button type="button" class="ch" data-testid="tour-chapter-{c.id}" data-watched={done} onclick={(e) => start(e, c.id)}>
          <svg viewBox="-8 -9 16 18" width="12" height="14" aria-hidden="true"><path d="M-6 -8 L9 0 L-6 8 Z" fill="currentColor" /></svg>
          <span class="t"><b>{i + 1}. {c.title}{#if c.optional}<i class="opt">optional</i>{/if}</b><small>{c.blurb}</small></span>
          <span class="tick" class:done>{#if done}<span aria-hidden="true">✓</span><span class="visually-hidden">watched</span>{/if}</span>
        </button>
      </li>
    {/each}
  </ol>
</aside>

<style>
  .card {
    display: grid;
    gap: 12px;
    padding: 18px 18px 16px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    rotate: 1deg;
  }
  .top {
    display: flex;
    align-items: flex-end;
    gap: 12px;
  }
  .who {
    flex: none;
    display: block;
  }

  .kicker {
    display: inline-block;
    margin: 0 0 4px;
    padding: 2px 8px;
    font-size: 13px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    rotate: -2deg;
  }
  h3 {
    margin: 0;
    font-size: 30px;
    line-height: 1;
  }
  .line {
    margin: 0;
    font: 400 16px/1.45 var(--font-text);
  }
  .chapters {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ch {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 5px 10px;
    font: inherit;
    text-align: left;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .ch:hover {
    color: var(--on-fill);
    background: var(--info);
  }
  .ch:hover small {
    color: var(--on-fill);
  }
  .t {
    flex: 1;
    display: grid;
    line-height: 1.2;
  }
  .t small {
    font: 400 13px/1.3 var(--font-text);
    color: var(--muted);
  }
  .opt {
    margin-left: 8px;
    padding: 0 6px;
    font: 700 11px/1.5 var(--font-ui);
    font-style: normal;
    vertical-align: 1px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
  }
  .tick {
    flex: none;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    font-size: 14px;
    border: var(--border-thin) solid var(--line);
    border-radius: 50%;
  }
  .tick.done {
    color: var(--on-fill);
    background: var(--read);
  }
</style>
