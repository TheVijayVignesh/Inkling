<script lang="ts">
  // Devil set · armour: black iron cuirass cracked with ember light, sculpted chest and abdomen plates, a spiked
  // gorget, a burning rune disc on the chest, an iron belt with a horned buckle and spiked tassets; huge spiked
  // pauldrons; ember cuisses; a barbed tail from the small of the back. Torso/limb-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const IRON = '#050407';
  const HOT = '#ffb347';
  const CUIRASS = 'M-12 -38 C-6 -44 6 -44 13.4 -36.6 C15.2 -27 12 -18 9.6 -11 L-9 -11 C-12.4 -20 -14.6 -29 -12 -38 Z';
  const plate = (y: number, w: number) => `M${-w} ${y} C${-w} ${y - 6} ${w} ${y - 6} ${w} ${y} L${w * 0.9} ${y + 4} C${w / 2} ${y + 2.4} ${-w / 2} ${y + 2.4} ${-w * 0.9} ${y + 4} Z`;
</script>

{#if part === 'back'}
  <!-- barbed tail: a whip-thin iron-black tail curling down and back, a red spade barb at the tip -->
  <path d="M-8 -9 C-22 -6 -30 6 -27 20 C-25 30 -32 38 -42 34" fill="none" stroke={IRON} stroke-width="3.6" stroke-linecap="round" />
  <path d="M-8 -9 C-22 -6 -30 6 -27 20 C-25 30 -32 38 -42 34" fill="none" stroke="#3a2a30" stroke-width="1.2" stroke-linecap="round" />
  <path d="M-10 -8.4 C-21 -5 -27.6 5 -25.6 18" fill="none" stroke="#ff4a1c" stroke-width="0.5" opacity="0.6" />
  <path d="M-40 33.6 L-46 28.4 L-48.6 36.4 L-41.6 41.6 L-44.6 35.6 Z" fill={m('horn')} stroke={IRON} stroke-width="0.6" stroke-linejoin="round" />
{:else if part === 'torso'}
  <g stroke={IRON} stroke-width="0.8" stroke-linejoin="round">
    <path d="M1 -8 L10.6 -8 L13 7 L9.6 5 L7.4 9.6 L5 5.6 L2 8.6 Z" fill={m('blackLacquer')} />
    <path d="M-9.6 -8 L0 -8 L-1 8.6 L-4 5.6 L-6.4 9.6 L-8.6 5 L-12 7 Z" fill={m('blackLacquer')} />
  </g>
  <path d={CUIRASS} fill={m('ember')} stroke={IRON} stroke-width="0.9" stroke-linejoin="round" />
  <path d={CUIRASS} fill={m('blackLacquer')} opacity="0.3" />
  <!-- sculpted plates: pectoral line and abdominal segments -->
  <path d="M-10 -28 C-4 -24 4 -24 13 -29 M-5 -21 L11 -21.6 M-6.4 -16 L10.2 -16.4 M3 -26 L2.6 -12" fill="none" stroke={IRON} stroke-width="0.7" />
  <path d="M-9.4 -27.4 C-4 -23.6 4 -23.6 12.4 -28.4" fill="none" stroke="#6b5a66" stroke-width="0.4" />
  <circle cx="5" cy="-31" r="4" fill={IRON} stroke="#3a2a30" stroke-width="0.6" />
  <circle cx="5" cy="-31" r="5" fill={m('redGlow')} opacity="0.55" />
  <path d="M5 -34 L6.4 -31 L5 -28 L3.6 -31 Z M2.4 -32.6 L7.6 -29.4 M7.6 -32.6 L2.4 -29.4" fill="none" stroke={HOT} stroke-width="0.6" />
  <!-- spiked gorget -->
  <path d="M-10.4 -40.4 C-4 -46 6 -46 12.4 -39.6 L10.6 -35.6 C5 -39.6 -3 -39.6 -8.8 -36.4 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.6" />
  <path d="M-7.6 -42.6 L-10 -48 L-5 -43.6 Z M-1.4 -44.4 L-2.6 -50.4 L1.4 -44.6 Z M5 -44.4 L5.4 -50.4 L7.4 -43.8 Z" fill={m('horn')} stroke={IRON} stroke-width="0.4" stroke-linejoin="round" />
  <!-- belt with a horned buckle -->
  <path d="M-9.4 -13 L10 -13 L10.2 -8 L-9.6 -8 Z" fill="#1c1a22" stroke={IRON} stroke-width="0.5" />
  <path d="M2.6 -14 L8 -14 L8.4 -7 L2.2 -7 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.5" />
  <path d="M2.4 -13.6 C1 -16 1.6 -18 3 -18.4 C2.8 -16.6 3.4 -15 4.2 -13.8 Z M8.2 -13.6 C9.6 -16 9 -18 7.6 -18.4 C7.8 -16.6 7.2 -15 6.4 -13.8 Z" fill={m('horn')} stroke={IRON} stroke-width="0.35" />
  <circle cx="5.3" cy="-10.5" r="1.1" fill="#ff4a1c" />
{:else if part === 'upperArm'}
  <path d="M-5.4 8 L-4.2 22 L4.2 22 L5.4 8 Z" fill={m('ember')} stroke={IRON} stroke-width="0.6" />
  <g stroke={IRON} stroke-width="0.7" stroke-linejoin="round">
    <path d={plate(10.5, 6.6)} fill={m('blackLacquer')} />
    <path d={plate(6, 7.6)} fill={m('blackLacquer')} />
    <path d={plate(1, 8.8)} fill={m('ember')} />
  </g>
  <path d="M-8 1 C-6 -4 6 -4 8.4 1" fill="none" stroke="#6b5a66" stroke-width="0.5" />
  <g fill={m('horn')} stroke={IRON} stroke-width="0.5" stroke-linejoin="round">
    <path d="M-5 -3 C-7 -8 -6.6 -12 -4.2 -15.4 C-4.2 -11 -3 -7.4 -1.6 -4.6 Z" />
    <path d="M0 -4.6 C-0.6 -10 0.8 -14.4 4.4 -18 C3 -13.4 3.4 -9 4.6 -4.6 Z" />
    <path d="M5.6 -3.4 C6.4 -7 8.6 -9.6 11.4 -11 C9.8 -8 9.4 -5.4 9.4 -2.4 Z" />
  </g>
{:else if part === 'thigh'}
  <path d="M-8.4 -3 C-8.8 6 -7 18 -5.4 27 L5.4 27 C7.6 18 9.6 6 8.4 -3 Z" fill={m('ember')} stroke={IRON} stroke-width="0.7" />
  <path d="M-8.6 6 L8.8 6 M-7.6 16 L8.6 16" stroke={IRON} stroke-width="0.8" />
{/if}
