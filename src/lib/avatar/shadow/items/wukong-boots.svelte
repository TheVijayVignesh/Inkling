<script lang="ts">
  // Sun Wukong set · boots: cloud-stepping boots. Gold greaves trimmed in red, black boots whose toes curl up, and a
  // swirl of cloud at each ankle. Shin- and foot-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
</script>

{#if part === 'shin'}
  <path d="M-5.4 4 L-4 31 L4 31 L5.4 4 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M-5.6 2 L5.6 2 L5.4 5 L-5.4 5 Z M-4.2 28.6 L4.2 28.6 L4.1 31 L-4.1 31 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.4" />
  <path d="M-2 12 C-2 10 0.6 9.6 1 11.4 C1.4 13 -0.6 13.6 -1 12.4 M-1.4 20 C-1.4 18 1.2 17.6 1.6 19.4 C2 21 0 21.6 -0.4 20.4" fill="none" stroke={C.goldDark} stroke-width="0.55" stroke-linecap="round" />
  <path d="M3.8 7 L3 27" stroke={C.goldLight} stroke-width="0.6" stroke-linecap="round" opacity="0.8" />
{:else if part === 'foot'}
  <path d="M-5.2 -3.6 L3.2 -4.2 C8 -2.6 11.6 1 12.6 3.4 C14 2.6 15 0.6 14.4 -1.4 C16.6 0 17 4 14 6.6 L-6.6 6.6 Q-7.2 1 -5.2 -3.6 Z" fill="#17141b" stroke="#000" stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-6.8 5.2 L14.6 5.2 L14 6.8 L-6.8 6.8 Z" fill={m('gold')} />
  <path d="M0 -3.6 C4 -2.6 7 0 8 3" fill="none" stroke={m('gold')} stroke-width="0.7" />
  <!-- cloud at the ankle -->
  <path d="M-9 3 C-11 2 -11 -1 -8.6 -1.2 C-8.4 -3.6 -5 -4 -4.4 -1.8 C-2.6 -2.6 -1 -1 -1.8 0.8 C-0.4 1.6 -1.2 3.6 -3 3.4 Z" fill="#fff6dc" stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-7.6 1 C-7.6 -0.2 -6 -0.4 -5.6 0.6" fill="none" stroke={C.goldDark} stroke-width="0.45" />
{/if}
