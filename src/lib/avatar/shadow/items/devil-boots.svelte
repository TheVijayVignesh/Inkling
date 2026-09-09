<script lang="ts">
  // Devil set · boots: ember-cracked greaves with a forward horn spike at the knee and an iron shin ridge; taloned
  // sabatons with a hoof-like heel and three red claws. Shin- and foot-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const IRON = '#050407';
</script>

{#if part === 'shin'}
  <path d="M-5.6 3 L-4 33.5 L4 33.5 L5.6 3 Z" fill={m('ember')} stroke={IRON} stroke-width="0.8" stroke-linejoin="round" />
  <path d="M4.6 6 L3.4 31" stroke="#2b2328" stroke-width="1.6" stroke-linecap="round" />
  <path d="M-6 -3.6 C-5.4 -8.6 5.4 -8.6 6 -3.6 L5 4.4 C2.4 7 -2.4 7 -5 4.4 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M4 -4 C8 -6 11 -9.6 12.4 -14 C12.6 -9.4 10.6 -4.6 5.6 -0.6 Z" fill={m('horn')} stroke={IRON} stroke-width="0.5" stroke-linejoin="round" />
  <circle cx="0" cy="-1.4" r="1.4" fill="#ff4a1c" />
{:else if part === 'foot'}
  <path d="M-5.2 -3.6 L3.2 -4.2 C8.4 -2.6 12.4 0.6 13.6 4 L13.6 6.6 L-7.4 6.6 L-7.8 2 Q-7.2 -1.4 -5.2 -3.6 Z" fill={m('ember')} stroke={IRON} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M-7.8 2 L-8.6 6.6 L-4 6.6 Z" fill={IRON} />
  <g fill={m('horn')} stroke={IRON} stroke-width="0.4" stroke-linejoin="round">
    <path d="M11.6 2.6 C14.6 2.6 17.4 4 18.8 6.8 L12.6 6.6 Z" />
    <path d="M7.6 4.4 C10 4.6 12 5.4 13.4 6.8 L8 6.8 Z" />
  </g>
  <path d="M-5.6 -3.6 L3.4 -4.2 L3.8 -1.8 L-5.8 -1.2 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.4" />
{/if}
