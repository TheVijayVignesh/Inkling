<script lang="ts">
  // Shadow Ninja set · boots: shins wrapped in criss-crossed violet bandages under a black lacquer shin guard, and
  // split-toe tabi with a silver ankle ring. Shin- and foot-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
</script>

{#if part === 'shin'}
  <path d="M-5.4 2 L-3.8 33.5 L3.8 33.5 L5.4 2 Z" fill={m('violet')} stroke="#120820" stroke-width="0.6" />
  {#each [5, 9.6, 14.2, 18.8, 23.4, 28] as y}
    <path d="M-5 {y} L4.8 {y + 3.4} M-4.8 {y + 3.4} L5 {y}" stroke="#1f0f36" stroke-width="0.6" />
  {/each}
  <path d="M1.6 4 L5.6 3.4 L4.6 26 L1.6 26 Z" fill={m('blackLacquer')} stroke="#000" stroke-width="0.5" stroke-linejoin="round" />
{:else if part === 'foot'}
  <path d="M-5.2 -3.6 L3.2 -4.2 C8 -2.6 12.6 0.6 14 4 L14 6.6 L-6.6 6.6 Q-7.2 1 -5.2 -3.6 Z" fill="#141018" stroke="#000" stroke-width="0.6" stroke-linejoin="round" />
  <path d="M9.6 1 L10.4 6.6" stroke="#3a2a50" stroke-width="0.8" />
  <path d="M-5.6 -3.6 L3.4 -4.2" stroke={m('steel')} stroke-width="1.2" stroke-linecap="round" />
  <path d="M-6.6 5.4 L14 5.4" stroke="#2a2433" stroke-width="1.2" />
{/if}
