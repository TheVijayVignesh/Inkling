<script lang="ts">
  // Shadow Ninja set · armour: a violet wrapped gi with crossed lapels and folds, a segmented black lacquer chest
  // plate with silver rivets, a diagonal strap, a black sash whose long tails stream from the back, small lacquered
  // shoulder plates on violet cords, wrapped trousers. Torso/limb-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const GI = 'M-12 -38 C-6 -44 6 -44 13.4 -36.6 C15.2 -27 12 -18 9.6 -11 L10.6 -2 L-10.6 -2 L-9 -11 C-12.4 -20 -14.6 -29 -12 -38 Z';
</script>

{#if part === 'back'}
  <path d="M-8 -12 C-16 -10 -22 -4 -32 -6 C-38 -7 -42 -3 -48 -4 C-42 0 -36 -2 -31 -1.6 C-22 0 -16 -6 -8 -8 Z" fill="#141018" stroke="#000" stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-8 -10 C-14 -6 -18 2 -26 6 C-30 8 -32 12 -37 13 C-31 15 -27 12 -24 9 C-18 6 -14 -2 -8 -6 Z" fill="#141018" stroke="#000" stroke-width="0.5" stroke-linejoin="round" />
{:else if part === 'torso'}
  <path d={GI} fill={m('violet')} stroke="#120820" stroke-width="0.8" stroke-linejoin="round" />
  <path d="M-8 -40 L6 -18 M10 -40 L2 -26" fill="none" stroke="#1f0f36" stroke-width="1.2" />
  <path d="M-7.4 -40 L6.4 -18.6" fill="none" stroke="#b28be0" stroke-width="0.4" opacity="0.6" />
  <path d="M-11 -24 C-8 -22 -8 -16 -10 -12 M12 -30 C10 -26 11 -20 9.6 -14" fill="none" stroke="#1f0f36" stroke-width="0.6" />
  <!-- segmented lacquer chest plate -->
  {#each [-36, -31.4, -26.8, -22.2] as y, i}
    <path d="M{-2 + i * 0.6} {y} L{13 - i * 0.6} {y - 0.6} L{12.6 - i * 0.6} {y + 4} L{-1.6 + i * 0.6} {y + 4.4} Z" fill={m('blackLacquer')} stroke="#000" stroke-width="0.5" stroke-linejoin="round" />
    <circle cx={0.6 + i * 0.6} cy={y + 2} r="0.55" fill={m('steel')} />
    <circle cx={11 - i * 0.6} cy={y + 1.6} r="0.55" fill={m('steel')} />
  {/each}
  <!-- diagonal strap with a silver ring -->
  <path d="M-11 -34 L11 -12.4 L9.6 -11 L-11.8 -31.6 Z" fill="#141018" stroke="#000" stroke-width="0.4" />
  <circle cx="-1.6" cy="-23.2" r="1.6" fill="none" stroke={m('steel')} stroke-width="0.8" />
  <!-- sash -->
  <path d="M-10.4 -13.4 L10.6 -13.4 L10.8 -8.4 L-10.6 -8.4 Z" fill="#141018" stroke="#000" stroke-width="0.5" />
  <path d="M-10 -11 L10.4 -11" stroke="#4e2a7d" stroke-width="0.5" />
  <path d="M-10.4 -8.4 L10.6 -8.4 L11 -2 L-11 -2 Z" fill={m('violet')} stroke="#120820" stroke-width="0.6" />
{:else if part === 'upperArm'}
  <path d="M-5.4 6 L-4.2 22 L4.2 22 L5.4 6 Z" fill={m('violet')} stroke="#120820" stroke-width="0.6" />
  <path d="M-5 10 C-2 9 2 11 5 10 M-4.6 15 C-2 14 2 16 4.6 15" fill="none" stroke="#1f0f36" stroke-width="0.6" />
  <path d="M-7 1 L7 1 L6.4 9.6 L-6.4 9.6 Z" fill={m('blackLacquer')} stroke="#000" stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-6.8 4 L6.8 4 M-6.6 7 L6.6 7" stroke={m('violet')} stroke-width="0.8" />
  <path d="M-6 1 C-3 -2 3 -2 6 1" fill="none" stroke="#7b4bb8" stroke-width="1" />
{:else if part === 'thigh'}
  <path d="M-8.4 -3 C-8.8 6 -7 18 -5.4 27 L5.4 27 C7.6 18 9.6 6 8.4 -3 Z" fill={m('violet')} stroke="#120820" stroke-width="0.6" />
  <path d="M-6 4 C-2 8 0 14 -1 22 M5 2 C6 10 4 18 3 26" fill="none" stroke="#1f0f36" stroke-width="0.6" />
{/if}
