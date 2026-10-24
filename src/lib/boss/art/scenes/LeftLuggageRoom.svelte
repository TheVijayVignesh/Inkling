<script lang="ts">
  // "The Left-Luggage Room": the Comment Clerk's arena. A railway room of tall lockers, every handle tied with a paper tag, a bench and a pigeonhole shelf.
  import { LUGGAGE } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(LUGGAGE[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="left-luggage-room" data-mode={mode}>
  <rect width="1200" height="260" fill={c.wall} />
  <path d="M0 30 H1200" stroke={c.line} stroke-width="3" />
  {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as i}
    <rect x={30 + i * 118} y="44" width="104" height="176" fill={i % 2 ? c.locker : c.lockerB} stroke={c.line} stroke-width="4" />
    <path d="M{30 + i * 118} 132 H{134 + i * 118}" stroke={c.line} stroke-width="3" />
    <path d="M{50 + i * 118} 60 h64 M{50 + i * 118} 68 h64" stroke={c.line} stroke-width="2" opacity="0.5" />
    <circle cx={64 + i * 118} cy="92" r="5" fill={c.brass} stroke={c.line} stroke-width="2" />
    <path d="M{64 + i * 118} 97 C{58 + i * 118} 108 {72 + i * 118} 112 {64 + i * 118} 118" fill="none" stroke={c.string} stroke-width="2" />
    <g transform="translate({64 + i * 118} {126 - (i % 3) * 3}) rotate({(i % 3) * 8 - 8})"><path d="M-9 0 L-6 -9 H6 L9 0 V12 H-9 Z" fill={c.tag} stroke={c.line} stroke-width="2" /><path d="M-5 5 h10" stroke={c.pencil} stroke-width="1.6" /></g>
    <circle cx={112 + i * 118} cy="176" r="5" fill={c.brass} stroke={c.line} stroke-width="2" />
  {/each}
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <rect x="470" y="232" width="260" height="10" rx="3" fill={c.string} stroke={c.line} stroke-width="3" />
  <path d="M120 240 q40 -6 90 0 M880 246 q50 -6 100 0" fill="none" stroke={c.line} stroke-width="3" opacity="0.3" stroke-linecap="round" />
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
