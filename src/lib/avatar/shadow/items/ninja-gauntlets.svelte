<script lang="ts">
  // Shadow Ninja set · gauntlets: forearms bound in dark violet wraps (crossed bandage lines) under a black lacquer
  // bracer with silver studs; a lacquered plate over the back of each fist. Forearm- and hand-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
</script>

{#if part === 'forearm'}
  <path d="M-4.8 2 L-3.8 21.6 L3.8 21.6 L4.8 2 Z" fill={m('violet')} stroke="#120820" stroke-width="0.6" />
  {#each [4, 7.4, 10.8, 14.2, 17.6] as y}
    <path d="M-4.6 {y} L4.6 {y + 2.4} M-4.4 {y + 2.4} L4.4 {y}" stroke="#1f0f36" stroke-width="0.6" />
  {/each}
  <path d="M-5.2 6 L-4.6 17 L-1 17 L-1 6 Z" fill={m('blackLacquer')} stroke="#000" stroke-width="0.5" />
  <circle cx="-3" cy="8.6" r="0.55" fill={m('steel')} /><circle cx="-2.8" cy="14.4" r="0.55" fill={m('steel')} />
{:else if part === 'hand'}
  <path d="M-4.6 1 L4.6 1 L5.6 7 C2.6 8.6 -2.6 8.6 -5.4 7 Z" fill={m('blackLacquer')} stroke="#000" stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-4.2 4 L5 4" stroke="#4e2a7d" stroke-width="0.6" />
{/if}
