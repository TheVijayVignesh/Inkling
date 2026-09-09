<script lang="ts">
  // Shadow Ninja set · hood: a shaped violet hood that drapes down the back of the neck, a dark-rimmed face opening
  // where Shadow's eyes glow, a separate lower-face mask wrapped across the nose and chin with folds, a black headband
  // with a silver plate, and two long headband tails streaming back. Head-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const HOOD = 'M-12.6 6 C-14 -8 -6 -15.4 1.6 -15.4 C8.6 -15.4 12.8 -10.6 12 -4.6 L9.4 -4.6 C9 -8 6 -9.4 2.6 -8.8 L2 -0.4 L2.6 6 C0 10 -3 12.4 -6.6 13.4 C-9.6 12.4 -11.8 9.6 -12.6 6 Z';
  const OPENING = 'M2.6 -8.8 C6 -9.4 9 -8 9.4 -4.6 L12 -4.6 L12 0.6 L2 0.6 Z';
  const MASK = 'M1.6 -0.6 L11.8 -0.4 C12.6 1 12.4 3 11.4 4.6 C9.6 8.4 6 10.6 1.6 11 C-0.6 9 -0.4 3 1.6 -0.6 Z';
</script>

{#if part === 'head'}
  <!-- headband tails -->
  <path d="M-10 -7 C-17 -7 -23 -3 -31 -5 C-25 -1 -19 -2 -13 -3.6 Z" fill="#141018" stroke="#000" stroke-width="0.4" />
  <path d="M-10 -5.4 C-16 -2 -20 3 -28 4 C-21 6 -16 2 -11.6 -2.4 Z" fill="#141018" stroke="#000" stroke-width="0.4" />
  <!-- drape down the back of the neck -->
  <path d="M-12.4 4 C-13.6 9 -12.6 14 -10 18 L-2 16 C-5 13.6 -8 10 -9 5 Z" fill={m('violet')} stroke="#120820" stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-11 8 C-10.6 11 -9 14 -6.6 16.4" fill="none" stroke="#1f0f36" stroke-width="0.6" />
  <path d={HOOD} fill={m('violet')} stroke="#120820" stroke-width="0.8" stroke-linejoin="round" />
  <!-- hood folds and sheen -->
  <path d="M-10 -8 C-7 -5 -7 0 -10 4 M-4 -13 C-2 -9 -3 -5 -6 -2 M-2 2 C-4 5 -6 8 -8 10.6" fill="none" stroke="#1f0f36" stroke-width="0.6" stroke-linecap="round" />
  <path d="M-9 -9.6 C-6.6 -13 -2 -14.6 2.4 -14.4" fill="none" stroke="#b28be0" stroke-width="0.7" stroke-linecap="round" opacity="0.6" />
  <!-- face opening, dark, with the glowing eyes -->
  <path d={OPENING} fill="#0b0712" />
  <circle cx="7.6" cy="-2.6" r="4" fill={m('eyeGlow')} opacity="0.9" />
  <path d="M4.4 -2.6 L10.6 -3" stroke={C.eye} stroke-width="1" stroke-linecap="round" />
  <!-- lower-face mask, wrapped across the nose and chin -->
  <path d={MASK} fill={m('violet')} stroke="#120820" stroke-width="0.7" stroke-linejoin="round" />
  <path d="M3 1.4 L11.6 1.2 M3.4 4 C6 4.4 9 3.6 11.4 2.6 M2.6 7 C5 7.4 8 6.4 10 5" fill="none" stroke="#1f0f36" stroke-width="0.55" />
  <path d="M2 -0.6 L11.8 -0.4" stroke="#b28be0" stroke-width="0.5" opacity="0.6" />
  <!-- hood rim framing the face -->
  <path d="M2 0.6 L2.6 -8.8 C6 -9.4 9 -8 9.4 -4.6 L12 -4.6" fill="none" stroke="#1f0f36" stroke-width="1.2" stroke-linejoin="round" />
  <!-- headband with a silver plate -->
  <path d="M-12 -8.6 C-5 -11.4 4 -12.2 11 -10 L11.2 -7.2 C4 -9.2 -5 -8.6 -12.2 -5.8 Z" fill="#141018" stroke="#000" stroke-width="0.4" />
  <path d="M3.2 -10.8 L9.8 -10.4 L9.8 -7.6 L3.2 -8 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.4" />
  <path d="M4.4 -9.6 L8.6 -9.2" stroke={C.steelDark} stroke-width="0.4" />
{/if}
