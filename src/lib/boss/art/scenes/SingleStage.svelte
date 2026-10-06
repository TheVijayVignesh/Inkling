<script lang="ts">
  // "The Single-Trunk Stage": the Conjurer's arena. A theatre stage with plum curtains, footlights and a single steamer trunk centre stage that holds one prop at a time.
  import { STAGE } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(STAGE[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="single-stage" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <path d="M0 0 H1200 V30 H0 Z" fill={c.curtain} stroke={c.line} stroke-width="3" />
  {#each [0, 1, 2, 3, 4, 5] as i}<path d="M{i * 36} 30 q18 20 36 0" fill={c.curtain} stroke={c.line} stroke-width="2.5" />{/each}
  <path d="M0 30 C60 60 70 180 40 220 H0 Z M1200 30 C1140 60 1130 180 1160 220 H1200 Z" fill={c.curtain} stroke={c.line} stroke-width="3.5" />
  {#each [30, 60, 1140, 1170] as x}<path d="M{x} 40 V210" stroke={c.line} stroke-width="1.6" opacity="0.45" />{/each}
  <circle cx="600" cy="20" r="150" fill={c.glow} opacity="0.18" />
  <g transform="translate(530 150)" stroke={c.line} stroke-width="3.5" stroke-linejoin="round"><rect x="0" y="20" width="140" height="50" rx="4" fill={c.trunk} /><path d="M0 20 C0 -14 140 -14 140 20 Z" fill={c.trunk} /><path d="M0 40 H140 M36 20 V70 M104 20 V70" fill="none" stroke-width="2.4" /><rect x="62" y="30" width="16" height="16" fill={c.brass} stroke-width="2.5" /></g>
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as i}<path d="M{i * 100 + 50} 220 q14 -16 28 0 Z" fill={c.glow} stroke={c.line} stroke-width="2" />{/each}
</svg>

<style>
  .scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
