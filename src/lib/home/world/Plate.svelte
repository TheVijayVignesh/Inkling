<script lang="ts">
  // A landmark's name plate: a real link to the track (or a plain label when the track is missing from the build),
  // with an invisible hit area over the landmark, the four-segment meter and one line of text, the gold stamp once
  // cleared, and small badges for reviews due and an open boss.
  import type { Rect } from './geometry';
  import type { Spot } from './layout';
  import { plateView, trackState, type MapTrack } from './model';

  let {
    track: t,
    spot: s,
    lm: lr,
    here = false,
    start = false,
    dueShift = 0,
    flipDue = false,
    flipBoss = false,
    bossTop = false,
    onchoose,
    onhot,
  }: {
    track: MapTrack;
    spot: Spot;
    /** The landmark's rect (world units): the link covers it too. */
    lm: Rect;
    here?: boolean;
    /** Show a "Start here" tag over the landmark. */
    start?: boolean;
    dueShift?: number;
    /** Reviews due at the plate's top left, an open boss at its right end (at the edge of the map). */
    flipDue?: boolean;
    flipBoss?: boolean;
    /** An open boss over the plate's top-left corner instead (where the right end is a road). */
    bossTop?: boolean;
    onchoose?: (e: MouseEvent) => void;
    onhot?: (on: boolean) => void;
  } = $props();
  const v = $derived(plateView(t));
  const top = $derived(s.y + 8 * s.sc);
</script>

<li class="isle" style="left:{s.x}px;top:{top}px" data-state={trackState(t)}>
  {#snippet body()}
      <span class="hit" style="left:calc(50% + {lr.x - s.x}px);top:{lr.y - top}px;width:{lr.w}px;height:{top - lr.y}px"></span>
      <span class="plate" data-state={v.state}>
        {#if v.state === 'done'}
          <svg class="stamp" viewBox="-14 -14 28 28" width="30" height="30" aria-hidden="true"
            ><circle r="12.5" fill="#f2b705" stroke="#111" stroke-width="2.4" /><circle r="9" fill="none" stroke="#111" stroke-width="1" stroke-dasharray="2 2" /><path
              transform="scale(.62)"
              d="M0 -10 L2.9 -3.6 L9.6 -3.1 L4.5 1.4 L6 8.1 L0 4.6 L-6 8.1 L-4.5 1.4 L-9.6 -3.1 L-2.9 -3.6 Z"
              fill="#fff"
              stroke="#111"
              stroke-width="2.6"
              stroke-linejoin="round"
            /></svg
          >
        {/if}
        <span class="name">{t.name}</span>
        <span class="row">
          <span class="meter" aria-hidden="true">{#each v.segments as g, k (k)}<i data-seg={g}></i>{/each}</span>
          <span class="txt">{v.text}</span>
        </span>
      </span>
      <span class="visually-hidden">{v.detail ? `, ${v.detail}` : ''}{here ? ', you are here' : ''}</span>
      {#if v.due}
        <span class="badge due" class:flip={flipDue} style:margin-left={flipDue ? null : `${dueShift}px`}><svg viewBox="-9 -10 18 18" width="15" height="15" aria-hidden="true"><use href="#hm-card" /></svg>{v.due} due</span>
      {/if}
      {#if v.boss}
        <span class="badge boss" class:flip={flipBoss} class:top={bossTop}><svg viewBox="-16 -25 32 32" width="17" height="17" aria-hidden="true"><use href="#hm-bosshead" /></svg>Boss open</span>
      {/if}
      {#if start && t.available}
        <span class="start" style="top:{lr.y - top - 4}px">Start here</span>
      {/if}
  {/snippet}
  {#if t.available}
    <a
      class="plate-link"
      href="#/track?track={t.id}"
      data-testid="island-{t.id}" data-tour="plate-{t.id}"
      aria-current={here ? 'location' : undefined}
      onclick={(e) => onchoose?.(e)}
      onpointerenter={() => onhot?.(true)}
      onpointerleave={() => onhot?.(false)}
      onfocus={() => onhot?.(true)}
      onblur={() => onhot?.(false)}>{@render body()}</a
    >
  {:else}
    <span class="plate-link" data-testid="island-{t.id}" data-tour="plate-{t.id}">{@render body()}</span>
  {/if}
</li>
