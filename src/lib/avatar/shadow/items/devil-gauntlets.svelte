<script lang="ts">
  // Devil set · gauntlets: ember-cracked black vambraces with three back-swept blades, iron cuffs; armoured fists
  // ending in long red-tipped talons. Forearm- and hand-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const IRON = '#050407';
</script>

{#if part === 'forearm'}
  <g fill={m('horn')} stroke={IRON} stroke-width="0.5" stroke-linejoin="round">
    <path d="M-4.6 7 L-11 6 L-4.4 11 Z" /><path d="M-4.4 11.6 L-10 11.6 L-4.2 15.6 Z" /><path d="M-4.2 16 L-8.6 17 L-4 19.6 Z" />
  </g>
  <path d="M-5.2 4.4 L-4.4 21.6 L4.4 21.6 L5.2 4.4 Z" fill={m('ember')} stroke={IRON} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M-5.4 4 L5.4 4 L5.2 7 L-5.2 7 Z M-4.6 19.2 L4.6 19.2 L4.4 22 L-4.4 22 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.4" />
  <path d="M3.6 8 L3.2 18" stroke="#6b5a66" stroke-width="0.6" stroke-linecap="round" />
{:else if part === 'hand'}
  <g fill={m('horn')} stroke={IRON} stroke-width="0.4" stroke-linejoin="round">
    <path d="M-4.6 8.6 C-5.6 11.6 -5 14.6 -3 16.6 C-3.6 13.6 -3 11.4 -2.4 9.4 Z" />
    <path d="M-1.2 9.6 C-1.6 12.8 -0.6 15.6 1.4 17.6 C0.8 14.6 1 12.2 1.2 9.8 Z" />
    <path d="M2.2 9.2 C2.6 12 4 14.4 6 15.8 C4.8 13.2 4.6 11 4.6 8.6 Z" />
  </g>
  <path d="M-5 -0.5 L5 -0.5 C7 2 7.4 7 5.2 9.4 C2.6 11.2 -2.6 11.2 -5.2 9.4 C-7 6.5 -6.6 2 -5 -0.5 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M-4.6 3.4 C-1.6 2.4 1.6 2.4 4.6 3.4 M-4.4 6.6 C-1.4 5.8 1.4 5.8 4.6 6.6" fill="none" stroke="#ff4a1c" stroke-width="0.5" opacity="0.8" />
{/if}
