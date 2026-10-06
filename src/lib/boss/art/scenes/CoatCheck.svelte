<script lang="ts">
  // "The Coat Check": the Attendant's arena. A cloakroom lined with numbered brass hooks, most holding a coat and one conspicuously empty; a counter with a bell and a stack of tickets.
  import { COAT } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(COAT[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="coat-check" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <rect x="0" y="40" width="1200" height="14" fill={c.wood} stroke={c.line} stroke-width="3" />
  {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as i}
    {@const x = 70 + i * 96}
    <rect x={x - 12} y="54" width="24" height="14" fill={c.brass} stroke={c.line} stroke-width="1.8" />
    {#if i !== 6}<path d="M{x} 68 C{x - 30} 78 {x - 34} 150 {x - 28} 176 H{x + 28} C{x + 34} 150 {x + 30} 78 {x} 68 Z" fill={i % 3 === 0 ? c.coatA : i % 3 === 1 ? c.coatB : c.coatC} stroke={c.line} stroke-width="2.5" stroke-linejoin="round" />
    {:else}<path d="M{x} 68 L{x - 22} 84 H{x + 22} Z" fill="none" stroke={c.line} stroke-width="2.5" stroke-linejoin="round" />{/if}
    <circle cx={x} cy="190" r="9" fill={c.tag} stroke={c.line} stroke-width="2" />
  {/each}
  <rect x="0" y="196" width="1200" height="24" fill={c.wood} stroke={c.line} stroke-width="3" />
  <path d="M590 196 v-8 a12 8 0 0 1 24 0 v8 Z" fill={c.brass} stroke={c.line} stroke-width="2" />
  <rect x="800" y="184" width="40" height="12" fill={c.tag} stroke={c.line} stroke-width="2" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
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
