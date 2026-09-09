<script lang="ts">
  // Sun Wukong set · armour: a gold chain-mail shirt under a gold-scaled breastplate with a lion-face boss, a red silk
  // sash knotted at the waist, a tiger-pelt kilt with a ragged hem, cloud-shaped gold pauldrons lined in red silk, a
  // red silk scarf streaming from the back. Torso/limb-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const SHIRT = 'M-12 -38 C-6 -44 6 -44 13.4 -36.6 C15.2 -27 12 -18 9.6 -11 L-9 -11 C-12.4 -20 -14.6 -29 -12 -38 Z';
  const KILT = 'M-11 -9 L11 -9 L13.4 4 L11 2.4 L9.6 6.6 L7 3.6 L5 7.4 L2.6 4 L0 7.6 L-2.6 4 L-5 7.2 L-7.4 3.6 L-9.6 6.4 L-11.6 2.6 L-13 4.4 Z';
</script>

{#if part === 'back'}
  <path d="M-6 -40 C-18 -36 -26 -26 -36 -26 C-42 -26 -46 -20 -52 -22 C-46 -16 -38 -16 -32 -20 C-24 -18 -18 -26 -8 -32 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-8 -36 C-18 -32 -26 -24 -38 -22" fill="none" stroke="#ff8a6a" stroke-width="0.5" opacity="0.7" />
{:else if part === 'torso'}
  <path d={KILT} fill={m('tiger')} stroke="#3a1e08" stroke-width="0.6" stroke-linejoin="round" />
  <path d={SHIRT} fill={m('goldMail')} stroke={C.goldDark} stroke-width="0.8" stroke-linejoin="round" />
  <!-- scaled breastplate -->
  <path d="M-8 -37 C-2 -40 8 -40 12.6 -34 C13.4 -28 11.4 -22 9.4 -18 L-6 -18 C-8.4 -24 -9.4 -31 -8 -37 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" stroke-linejoin="round" />
  {#each [-34, -30, -26, -22] as y}
    <path d="M-7 {y} q2 2.4 4 0 q2 2.4 4 0 q2 2.4 4 0 q2 2.4 4 0 q1.6 2 3 0" fill="none" stroke={C.goldDark} stroke-width="0.45" />
  {/each}
  <!-- lion-face boss -->
  <circle cx="5" cy="-28.4" r="4.4" fill={m('goldDeep')} stroke={C.goldDark} stroke-width="0.5" />
  <path d="M2.4 -30 L4.2 -29.6 M5.8 -29.6 L7.6 -30 M3.6 -27 C4.4 -26 5.6 -26 6.4 -27 M5 -28.6 L5 -27.6" stroke="#4a2c06" stroke-width="0.5" fill="none" />
  <path d="M0.6 -28.4 L-0.6 -30.4 L0.8 -31 M9.4 -28.4 L10.6 -30.4 L9.2 -31" stroke={C.goldDark} stroke-width="0.5" fill="none" />
  <!-- red silk sash with the knot and hanging ends -->
  <path d="M-10 -13.4 L10.6 -13.4 L10.8 -8.4 L-10.2 -8.4 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.5" />
  <path d="M6 -12 C8 -14 11 -13 10.6 -10.6 C10 -8.6 7.6 -8.8 6 -10.4 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.5" />
  <path d="M8 -9 C9 -4 8.4 1 10.4 5 L12.4 4.4 C10.6 0.4 11 -4 10 -9 Z M6.4 -9 C6 -5 4.4 -1 5 3 L7 3 C6.6 -1 8 -5 8.2 -9 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.45" />
  <path d="M-9.4 -11.6 L10.2 -11.6" stroke="#ff8a6a" stroke-width="0.4" opacity="0.6" />
{:else if part === 'upperArm'}
  <path d="M-5.2 8 L-4.2 22 L4.2 22 L5.2 8 Z" fill={m('goldMail')} stroke={C.goldDark} stroke-width="0.5" />
  <!-- cloud-shaped pauldron: three scrolling lobes over red silk -->
  <path d="M-8.6 6 C-9 2 -6 -2 0 -3 C6 -2 9 2 8.6 6 L6 11 L-6 11 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.5" />
  <path d="M-8.4 4 C-9.6 -1 -6 -5 -2 -4 C-1 -7 4 -7.6 5.6 -4 C9 -4 10.4 0 8.4 3.6 C7 6.4 4 6 3.4 4 C2.6 7 -2 7 -2.6 4.4 C-4.4 7 -8 6.6 -8.4 4 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-5.4 0.4 C-5.4 -1.4 -3.4 -2 -2.6 -0.8 M1.6 -1.6 C1.6 -3.4 4 -3.8 4.6 -2 M5.4 1.6 C6.6 0.4 8 1.4 7.4 2.6" fill="none" stroke={C.goldDark} stroke-width="0.5" stroke-linecap="round" />
{:else if part === 'thigh'}
  <path d="M-8.4 -3 L8.4 -3 L8.6 8 L6.4 6 L5 10 L2.6 6.6 L0.4 10.4 L-2 6.8 L-4.4 10 L-6.4 6.4 L-8.6 8.6 Z" fill={m('tiger')} stroke="#3a1e08" stroke-width="0.5" stroke-linejoin="round" />
{/if}
