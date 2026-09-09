<script lang="ts">
  // Dragon set · gauntlets: azure vambraces with gold rims, a scaled inset and a gold fin; armoured fists with gold
  // knuckles and claw tips. Forearm- and hand-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
</script>

{#if part === 'forearm'}
  <path d="M-4.6 9 L-8.6 11.5 L-4.5 13.5 L-7.6 16.5 L-4.3 18.4 L-6.4 21 L-4 21 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-5 5 L-4.3 21.5 L4.3 21.5 L5 5 Z" fill={m('azure')} stroke={C.azureDark} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M-2.8 8 L-2.4 19 L2.4 19 L2.8 8 Z" fill={m('scalesAzure')} />
  <path d="M-5.2 4.4 L5.2 4.4 L5.1 7 L-5.1 7 Z M-4.5 19.6 L4.5 19.6 L4.4 22 L-4.4 22 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" />
  <path d="M3.4 8 L3 18" stroke="#d8f0ff" stroke-width="0.7" stroke-linecap="round" opacity="0.7" />
{:else if part === 'hand'}
  <path d="M-5 -0.5 L5 -0.5 C7 2 7.4 7 5.2 9.4 C2.6 11.2 -2.6 11.2 -5.2 9.4 C-7 6.5 -6.6 2 -5 -0.5 Z" fill={m('azure')} stroke={C.azureDark} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M-4.6 3 C-1.6 2 1.6 2 4.6 3" fill="none" stroke={m('gold')} stroke-width="1" />
  <g fill={m('gold')} stroke={C.goldDark} stroke-width="0.4">
    <circle cx="-3.4" cy="8.4" r="1.3" /><circle cx="0" cy="9.2" r="1.3" /><circle cx="3.4" cy="8.4" r="1.3" />
  </g>
  <g fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" stroke-linejoin="round">
    <path d="M-4.3 9.4 L-3.6 13.4 L-2.4 9.6 Z" /><path d="M-0.9 10.2 L0 14.4 L0.9 10.2 Z" /><path d="M2.4 9.6 L3.6 13.4 L4.3 9.4 Z" />
  </g>
{/if}
