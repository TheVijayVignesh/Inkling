<script lang="ts">
  // One landmark on the map: its mound and drawing (from the board), its moving parts (sails, beam, banners, pennant,
  // snake) and the small progress flag beside it. Decorative: the plate's link says it all in text. Lifts a little
  // when its plate is hovered or focused.
  import { LM_W, type Spot } from './layout';
  import { flagView, type MapTrack } from './model';

  let { spot: s, track, lift = false }: { spot: Spot; track?: MapTrack; lift?: boolean } = $props();
  const flag = $derived(track ? flagView(track) : null);
  /** A point of the landmark's own drawing (ground line at y = 14), as CSS position. */
  const px = (lx: number, ly: number) => `left:${(lx * s.sc).toFixed(1)}px;top:${(ly * s.sc).toFixed(1)}px`;
</script>

<div class="lm" class:lift style="left:{s.x}px;top:{s.y - 14 * s.sc}px" aria-hidden="true">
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
    {#if flag}
      <div class="flag" style={px(-(LM_W[s.art] + 6), 15)}>
        <svg viewBox="-4 -34 34 36" width="34" height="36" style="left:-4px;top:-34px">
          <ellipse cx="0" cy="0" rx="4.5" ry="1.6" fill="#111" opacity=".3" />
          {#if flag.kind === 'pole'}
            <path d="M0 0 V-27" stroke="#111" stroke-width="2.6" stroke-linecap="round" />
            <path d="M0 0 V-27" stroke="#e9d8a6" stroke-width="1" stroke-linecap="round" />
            <path d="M1.5 -20 H25 L28 -16 L25 -12 H1.5 Z" fill="#fbf3dc" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
            <text x="13.5" y="-13.4" text-anchor="middle" font-family="var(--font-ui)" font-weight="700" font-size="7.4" fill="#111">Start</text>
          {:else}
            {#each [0, 1, 2, 3] as k (k)}<path d="M-3 {-8 - k * 6} h2" stroke="#111" stroke-width="1.2" />{/each}
            <path d="M0 0 V-30" stroke="#111" stroke-width="2.6" stroke-linecap="round" />
            <path d="M0 0 V-30" stroke={flag.kind === 'gold' ? '#f2b705' : '#e9d8a6'} stroke-width="1" stroke-linecap="round" />
            {#if flag.kind === 'gold'}
              <path d="M1 -31 L19 -25.5 L1 -20 Z" fill="#f2b705" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
              <path transform="translate(7.5 -25.5) scale(.36)" d="M0 -10 L2.9 -3.6 L9.6 -3.1 L4.5 1.4 L6 8.1 L0 4.6 L-6 8.1 L-4.5 1.4 L-9.6 -3.1 L-2.9 -3.6 Z" fill="#fff" stroke="#111" stroke-width="2.2" stroke-linejoin="round" />
              <circle cx="0" cy="-31.5" r="2" fill="#f2b705" stroke="#111" stroke-width="1" />
            {:else}
              <path d="M1 {-14 - flag.notch * 6} L13 {-10.5 - flag.notch * 6} L1 {-7 - flag.notch * 6} Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
            {/if}
          {/if}
        </svg>
      </div>
    {/if}
  </div>
</div>
