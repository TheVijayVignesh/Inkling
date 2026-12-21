<script lang="ts">
  // The small progress flag beside a landmark: a bare pole with a "Start" sign before the track is started, a pennant
  // one notch higher per stage cleared, a gold flag with a star at the end. Drawn with the plates (in the unscaled
  // label layer), so its sign is sharp at every size; lifts with its landmark.
  import { LM_W, type Spot } from './layout';
  import { flagView, type MapTrack } from './model';

  let { spot: s, track, lift = false }: { spot: Spot; track: MapTrack; lift?: boolean } = $props();
  const flag = $derived(flagView(track));
</script>

<div class="flag" class:lift style="left:{s.x - (LM_W[s.art] + 6) * s.sc}px;top:{s.y + s.sc}px" aria-hidden="true" data-flag={track.id}>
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
