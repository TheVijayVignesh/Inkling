<script lang="ts">
  // The strip above the mainland map (about 80 px), in the board's four states: a fresh learner is invited to pick a
  // first island (Python or JavaScript), mid-track shows Continue with today's reviews and daily challenge, a finished
  // track leads with its reviews and the next island on the route, and everything finished celebrates. Driven by the
  // same props as the map.
  import Mascot from '../../ui/Mascot.svelte';
  import { nextIsland, stripState, type LearnerSummary, type MapTrack } from './model';

  let { tracks, currentId = null, summary }: { tracks: MapTrack[]; currentId?: string | null; summary: LearnerSummary } = $props();

  const byId = $derived(new Map(tracks.map((t) => [t.id, t])));
  const state = $derived(stripState(tracks, currentId, summary));
  const cur = $derived(currentId ? byId.get(currentId) : undefined);
  const due = $derived(tracks.filter((t) => t.reviewsDue > 0));
  const dueTotal = $derived(due.reduce((n, t) => n + t.reviewsDue, 0));
  // After a finished track: the next not-started island on its route, or another one where no route leads out.
  const after = $derived(cur ? nextIsland(tracks, cur.id) : null);
  const next = $derived(after?.track);
  const others = $derived(due.filter((t) => t.id !== currentId));
  const live = $derived(tracks.filter((t) => t.available).length);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
</script>

{#snippet card()}<svg viewBox="-9 -10 18 18" width="18" height="18" aria-hidden="true"><use href="#hm-card" /></svg>{/snippet}
{#snippet play()}<svg viewBox="-8 -9 16 18" width="14" height="16" aria-hidden="true"><path d="M-6 -8 L9 0 L-6 8 Z" fill="#111" /></svg>{/snippet}
{#snippet dailyChip()}
  {#if summary.daily}
    <a class="chip" href={summary.daily.href} data-testid="strip-daily">
      {summary.daily.done ? 'Daily done' : 'Daily challenge'}
      {#if !summary.daily.done}<span class="tag">+{summary.daily.bonus} XP</span>{/if}
    </a>
  {/if}
{/snippet}

<section class="strip" data-state={state} data-testid="continue-strip" data-tour="strip" aria-label="Continue and today">
  {#if state === 'fresh'}
    <div class="hello">
      <span class="who" aria-hidden="true"><Mascot pose="idle" size={40} scenery={false} /></span>
      <div>
        <h2 class="display">Pick your first island</h2>
        <p>Every island is open. Two good places to start:</p>
      </div>
    </div>
    {#if byId.get('py')?.available}<a class="go" href="#/track?track=py" data-testid="strip-start-py">{@render play()}<span><b class="display">Python</b><small>New to code: the gentlest start</small></span></a>{/if}
    {#if byId.get('js')?.available}<a class="go plain" href="#/track?track=js" data-testid="strip-start-js">{@render play()}<span><b class="display">JavaScript</b><small>For the web; leads to Svelte, React</small></span></a>{/if}
    <span class="aside">or tap any island</span>
  {:else if state === 'mid' && cur && summary.continueTo}
    <a class="go" href={summary.continueTo.href} data-testid="continue-link">
      {@render play()}<span
        ><b class="display">Continue {cur.name}</b><small>Stage {summary.continueTo.stage} · {summary.continueTo.title} · {cur.mastered} of {cur.concepts} concepts mastered</small></span
      >
    </a>
    {#if due.length}
      <a class="chip info" href="#/review?track={due[0].id}" data-testid="strip-reviews">
        {@render card()}
        {#if due.length === 1}{due[0].name} · {plural(due[0].reviewsDue, 'review', 'reviews')} due{:else}{plural(dueTotal, 'review', 'reviews')} due · {due.map((t) => t.name).join(', ')}{/if}
      </a>
    {/if}
    {@render dailyChip()}
  {:else if state === 'review' && cur}
    {#if cur.reviewsDue > 0}
      <a class="go" href="#/review?track={cur.id}" data-testid="continue-link">
        {@render card()}<span><b class="display">Review {cur.name} · {plural(cur.reviewsDue, 'card', 'cards')} due</b><small>You cleared {cur.name}. Reviews keep it fresh.</small></span>
      </a>
    {:else}
      <a class="go" href="#/track?track={next?.id ?? cur.id}" data-testid="continue-link">
        {@render play()}<span><b class="display">{next ? `On to ${next.name}` : `${cur.name} cleared`}</b><small>You cleared {cur.name}.</small></span>
      </a>
    {/if}
    {#if next && cur.reviewsDue > 0}
      <a class="chip" href="#/track?track={next.id}" data-testid="strip-next">{@render play()} {after?.onRoute ? 'Next on the route' : 'Next'}: {next.name}</a>
    {/if}
    {#if others.length}
      <a class="chip info" href="#/review?track={others[0].id}" data-testid="strip-reviews">{@render card()} {others[0].name} · {plural(others[0].reviewsDue, 'review', 'reviews')} due</a>
    {/if}
    {@render dailyChip()}
  {:else}
    <div class="hello">
      <span class="who" aria-hidden="true"><Mascot pose="cheering" size={40} scenery={false} /></span>
      <div>
        <h2 class="display">All {live === 8 ? 'eight' : live} islands cleared</h2>
        <p>Level {summary.level} · {plural(summary.bossesBeaten, 'boss', 'bosses')} beaten · {summary.rankS} at rank S</p>
      </div>
    </div>
    {#if dueTotal}
      <a class="go" href="#/review?track={due[0].id}" data-testid="continue-link">
        {@render card()}<span><b class="display">Review · {dueTotal} due</b><small>{due.map((t) => `${t.name} ${t.reviewsDue}`).join(' · ')}</small></span>
      </a>
    {/if}
    {#if summary.rematchable}
      <a class="chip" href="#/gallery/bosses" data-testid="strip-rematch"
        ><svg viewBox="-16 -25 32 32" width="20" height="20" aria-hidden="true"><use href="#hm-bosshead" /></svg> Rematch for rank S ({plural(summary.rematchable, 'boss', 'bosses')})</a
      >
    {/if}
    {@render dailyChip()}
  {/if}
</section>

<style>
  .strip {
    container: strip / inline-size;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 18px;
    min-height: 84px;
    box-sizing: border-box;
    padding: 12px 14px;
  }
  .hello {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--ink);
  }
  .who {
    flex: none;
    display: block;
    width: 40px;
  }
  h2 {
    margin: 0;
    font-size: 28px;
    line-height: 1;
    font-weight: 400;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .hello p {
    margin: 4px 0 0;
    font-size: 14px;
  }
  .go {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    box-sizing: border-box;
    padding: 6px 22px 6px 16px;
    color: #111;
    background: var(--reward);
    border: 3.5px solid #111;
    box-shadow: 5px 5px 0 #111;
    text-decoration: none;
    transition:
      transform var(--press-ms),
      box-shadow var(--press-ms);
  }
  .go.plain {
    background: var(--panel);
    color: var(--ink);
  }
  .go.plain :global(path) {
    fill: var(--ink);
  }
  .go span {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .go b {
    font-size: 22px;
    line-height: 1;
    font-weight: 400;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .go small {
    font-size: 12.5px;
    line-height: 1.1;
  }
  .go:hover,
  .chip:hover {
    transform: translate(-1px, -1px);
    box-shadow: 6px 6px 0 #111;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 42px;
    box-sizing: border-box;
    padding: 4px 12px;
    color: var(--ink);
    background: var(--panel);
    border: 3px solid #111;
    box-shadow: 3px 3px 0 #111;
    font-size: 14px;
    text-decoration: none;
    transition:
      transform var(--press-ms),
      box-shadow var(--press-ms);
  }
  .chip.info {
    background: var(--info);
    color: #111;
  }
  .tag {
    padding: 1px 7px;
    color: #111;
    background: var(--reward);
    border: 2px solid #111;
    font-size: 12px;
  }
  .aside {
    font-size: 14px;
    color: var(--ink);
  }
  @media (prefers-reduced-motion: reduce) {
    .go,
    .chip {
      transition: none;
    }
    .go:hover,
    .chip:hover {
      transform: none;
    }
  }
  /* Phones: the main button takes the row; chips wrap under it, smaller. */
  @container strip (max-width: 640px) {
    .go {
      flex: 1 1 100%;
      min-height: 54px;
    }
    .go b {
      font-size: 20px;
    }
    .chip {
      min-height: 32px;
      font-size: 13px;
      padding: 2px 8px;
    }
    .hello {
      flex: 1 1 100%;
    }
    .aside {
      display: none;
    }
  }
</style>
