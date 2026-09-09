<script lang="ts">
  // Sun Wukong set · gauntlets: gold bracers engraved with cloud scrolls, red silk wrapped at the wrist, gold knuckle
  // guards. Forearm- and hand-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
</script>

{#if part === 'forearm'}
  <path d="M-5 5 L-4.4 18 L4.4 18 L5 5 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-3 9 C-3 7.4 -1 7 -0.4 8.4 C0.2 9.8 2.4 9.4 2.4 7.8 M-2.6 14 C-2.6 12.4 -0.6 12 0 13.4 C0.6 14.8 2.8 14.4 2.8 12.8" fill="none" stroke={C.goldDark} stroke-width="0.55" stroke-linecap="round" />
  <path d="M-5.2 4.2 L5.2 4.2 L5.1 6.2 L-5.1 6.2 Z" fill={m('goldDeep')} />
  <path d="M-4.4 18 L4.4 18 L4 22 L-4 22 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.4" />
  <path d="M-4.2 19.4 L4.2 20.4 M-4 21 L4 21.8" stroke="#ff8a6a" stroke-width="0.4" opacity="0.7" />
  <path d="M3.6 7 L3.2 16.4" stroke={C.goldLight} stroke-width="0.6" stroke-linecap="round" opacity="0.8" />
{:else if part === 'hand'}
  <path d="M-4.6 5.4 C-2 4.4 2 4.4 4.8 5.4 L5.4 9 C2.6 10.6 -2.6 10.6 -5.2 9 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <g fill={m('goldDeep')}><circle cx="-3" cy="7.8" r="0.9" /><circle cx="0" cy="8.4" r="0.9" /><circle cx="3" cy="7.8" r="0.9" /></g>
{/if}
