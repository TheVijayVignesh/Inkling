<script lang="ts">
  // One landmark on the map: its mound and drawing (from the board), its moving parts (sails, beam, banners, pennant,
  // snake). Decorative: the plate's link says it all in text. Lifts a little when its plate is hovered or focused.
  // The progress flag beside it is Flag.svelte, drawn with the plates (unscaled, so its sign stays sharp).
  import type { Spot } from './layout';

  let { spot: s, lift = false, id }: { spot: Spot; lift?: boolean; id?: string } = $props();
  /** A point of the landmark's own drawing (ground line at y = 14), as CSS position. */
  const px = (lx: number, ly: number) => `left:${(lx * s.sc).toFixed(1)}px;top:${(ly * s.sc).toFixed(1)}px`;
</script>

<div class="lm" class:lift style="left:{s.x}px;top:{s.y - 14 * s.sc}px" aria-hidden="true" data-landmark={id}>
  <div class="lm-shadow" style="width:{132 * s.sc}px;height:{24 * s.sc}px;left:{-66 * s.sc}px;top:{2 * s.sc}px"></div>
  <div class="lm-body">
    <svg viewBox="-80 -90 160 122" width={160 * s.sc} height={122 * s.sc} style="left:{-80 * s.sc}px;top:{-90 * s.sc}px">
      {#if s.mound}<ellipse cx="0" cy="14" rx="66" ry="12" fill={s.mound} stroke="#111" stroke-width={2.5 / s.sc} />{/if}
      <use href="#hm-lm-{s.art}" />
    </svg>
    {#if s.art === 'windmill'}
      <div class="part sails" style={px(0, -30)}><svg viewBox="-44 -44 88 88" width={88 * s.sc} height={88 * s.sc} style="left:{-44 * s.sc}px;top:{-44 * s.sc}px"><use href="#hm-m-sails" /></svg></div>
    {:else if s.art === 'lighthouse'}
      <div class="part beam" style={px(0, -43)}><svg viewBox="0 -22 68 44" width={68 * s.sc} height={44 * s.sc} style="left:0;top:{-22 * s.sc}px"><use href="#hm-m-beam" /></svg></div>
      <div class="part glint" style={px(0, -43)}><svg viewBox="-8 -8 16 16" width={16 * s.sc} height={16 * s.sc} style="left:{-8 * s.sc}px;top:{-8 * s.sc}px"><circle r="7" fill="#fff6b0" /></svg></div>
    {:else if s.art === 'castle'}
      {#each [-28, 28] as bx (bx)}
        <div class="part banner" style="{px(bx, -51)};animation-delay:{bx > 0 ? -0.4 : 0}s"><svg viewBox="-1 -1 15 10" width={15 * s.sc} height={10 * s.sc} style="left:{-1 * s.sc}px;top:{-1 * s.sc}px"><use href="#hm-m-banner" /></svg></div>
      {/each}
    {:else if s.art === 'mountain'}
      <div class="part pennant" style={px(-18, -49)}><svg viewBox="-2 -16 14 17" width={14} height={17} style="left:-2px;top:-16px"><use href="#hm-m-pennant" /></svg></div>
    {:else if s.art === 'jungle'}
      <div class="part snake" style={px(0, 14)}><svg viewBox="-42 -12 84 24" width={84 * s.sc} height={24 * s.sc} style="left:{-42 * s.sc}px;top:{-12 * s.sc}px"><g transform="translate(0 -14)"><use href="#hm-m-snake" /></g></svg></div>
    {/if}
  </div>
</div>
