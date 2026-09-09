<script lang="ts">
  // Dragon set · boots: scaled azure greaves with a gold knee guard (azure gem) and front ridge; armoured sabatons with
  // a gold ankle band and toe claw. Shin- and foot-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
</script>

{#if part === 'shin'}
  <path d="M-5.6 3 L-4 33.5 L4 33.5 L5.6 3 Z" fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.8" stroke-linejoin="round" />
  <path d="M-5.6 3 L-4 33.5 L4 33.5 L5.6 3 Z" fill={m('azure')} opacity="0.25" />
  <path d="M4.6 6 L3.4 31" stroke={m('gold')} stroke-width="1.4" stroke-linecap="round" />
  <path d="M-6.2 -3.4 C-5.6 -8.4 5.6 -8.4 6.2 -3.4 L5.2 4.4 C2.4 7 -2.4 7 -5.2 4.4 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" stroke-linejoin="round" />
  <circle cx="0.4" cy="-1" r="1.8" fill={m('azure')} stroke={C.goldDark} stroke-width="0.4" />
  <path d="M-4.4 -5.6 C-2 -7.2 2 -7.2 4 -5.8" fill="none" stroke={C.goldLight} stroke-width="0.7" opacity="0.8" />
{:else if part === 'foot'}
  <path d="M-5.2 -3.6 L3.2 -4.2 C8.4 -2.6 13.4 1 15 4.4 L15 6.6 L-6.6 6.6 Q-7.2 1 -5.2 -3.6 Z" fill={m('azure')} stroke={C.azureDark} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M4 -2.6 C6 0 6.6 3 6.4 6.4 M8.6 -0.4 C9.8 1.6 10.2 4 10 6.4" fill="none" stroke={C.azureDark} stroke-width="0.6" />
  <path d="M15 4.2 L19.2 6.6 L15 6.6 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" stroke-linejoin="round" />
  <path d="M-5.6 -3.6 L3.4 -4.2 L3.8 -1.8 L-5.8 -1.2 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" />
  <path d="M-6.8 5.4 L15 5.4 L15 6.8 L-6.8 6.8 Z" fill={m('goldDeep')} />
{/if}
