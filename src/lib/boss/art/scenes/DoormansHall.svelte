<script lang="ts">
  // "The Doorman's Hall": the Nesting Butler's arena. A run of arches, each smaller than the last, with a hook rail and a carpet runner.
  import { HALL } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(HALL[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="doormans-hall" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  {#each [0, 1, 2, 3, 4] as i}
    {@const w = 250 - i * 42}
    {@const h = 200 - i * 34}
    <path d="M{150 - w / 2 + i * 8} {222 - i * 4} V{222 - h * 0.7 - i * 4} q{w / 2} -{h * 0.5} {w} 0 V{222 - i * 4} Z" fill={i % 2 ? c.arch : c.archB} stroke={c.line} stroke-width={5 - i * 0.6} transform="translate({i * 150} 0)" />
  {/each}
  {#each [0, 1, 2, 3, 4, 5, 6, 7] as i}<path d="M{790 + i * 52} 96 v10 q0 7 6 5" fill="none" stroke={c.hook} stroke-width="3.4" stroke-linecap="round" />{/each}
  <path d="M780 94 H1200" stroke={c.brass} stroke-width="5" stroke-linecap="round" />
  {#each [0, 2, 3, 6] as i}<path d="M{790 + i * 52 - 12} 150 L{790 + i * 52 + 2} 108 L{790 + i * 52 + 16} 150 Z" fill={c.coat} stroke={c.line} stroke-width="2.6" stroke-linejoin="round" />{/each}
  <path d="M0 222 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <path d="M60 232 H1140 V252 H60 Z" fill={c.carpet} stroke={c.line} stroke-width="3" />
  <path d="M60 242 H1140" stroke={c.brass} stroke-width="2" stroke-dasharray="10 8" />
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
