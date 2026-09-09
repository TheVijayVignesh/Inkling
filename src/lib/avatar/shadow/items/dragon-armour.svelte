<script lang="ts">
  // Dragon set · armour: azure scale cuirass with a gold collar, a dragon-eye medallion, gold belt and scaled tassets;
  // layered pauldrons and scale sleeves on the upper arms; scaled cuisses on the thighs; folded dragon wings on the
  // back. Torso/limb-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const CUIRASS = 'M-11.5 -38 C-6 -43.5 6 -43.5 12.8 -36 C14.4 -27 11.6 -18 9.4 -11 L-8.8 -11 C-11.8 -20 -14 -29 -11.5 -38 Z';
  const plate = (y: number, w: number) => `M${-w} ${y} C${-w} ${y - 6} ${w} ${y - 6} ${w} ${y} L${w} ${y + 4} C${w / 2} ${y + 2} ${-w / 2} ${y + 2} ${-w} ${y + 4} Z`;
</script>

{#if part === 'back'}
  <!-- Half-spread dragon wings behind the shoulders: gold finger bones ending in claws, a scalloped membrane whose
       trailing edge comes to points between the fingers, veins in the membrane, a hooked thumb claw at the wrist. -->
  <g stroke-linejoin="round">
    <path d="M4 -37 L-2 -66 L-14 -79 Q-11 -67 -15 -55 Q-7 -50 -3 -38 Z" fill={m('membrane')} stroke={C.azureDark} stroke-width="0.7" />
    <path d="M4 -37 L-2 -66 L-14 -79" fill="none" stroke={m('gold')} stroke-width="1.6" stroke-linecap="round" />
    <path d="M-5 -34 L-18 -66 L-47 -75 Q-39 -64 -52 -50 Q-41 -42 -44 -25 Q-34 -25 -27 -14 Q-17 -20 -7 -16 Z" fill={m('membrane')} stroke={C.azureDark} stroke-width="0.8" />
    <path d="M-18 -66 Q-30 -60 -46 -58 M-18 -66 Q-30 -50 -42 -40 M-18 -66 Q-28 -38 -36 -22 M-18 -66 Q-18 -40 -16 -18" fill="none" stroke="#0a2448" stroke-width="0.5" opacity="0.65" />
    <path d="M-5 -34 L-18 -66 L-47 -75" fill="none" stroke={m('gold')} stroke-width="2" stroke-linecap="round" />
    <path d="M-18 -66 L-52 -50 M-18 -66 L-44 -25 M-18 -66 L-27 -14" fill="none" stroke={m('gold')} stroke-width="1.2" stroke-linecap="round" />
    <g fill={m('gold')} stroke={C.goldDark} stroke-width="0.4">
      <path d="M-18 -66 C-19 -72 -16 -76 -12 -77 C-15 -74 -15.5 -70 -15.6 -66.5 Z" />
      <path d="M-47 -75 L-53 -78 L-47.6 -72.6 Z M-52 -50 L-57 -50 L-52 -47.8 Z M-44 -25 L-48 -21.6 L-43 -23.2 Z" />
    </g>
  </g>
{:else if part === 'torso'}
  <path d="M1 -8 L10.5 -8 L12.5 8 C8.5 9.5 5 9.5 2 9 Z" fill={m('azureDeep')} stroke={m('gold')} stroke-width="1" stroke-linejoin="round" />
  <path d="M-9.5 -8 L0 -8 L-1 9 C-4 9.5 -7.5 9 -11.5 8 Z" fill={m('azureDeep')} stroke={m('gold')} stroke-width="1" stroke-linejoin="round" />
  <path d="M3 -4 L11 -4 M2.6 0 L11.5 0 M2.3 4 L12 4 M-8.8 -4 L-0.4 -4 M-9.7 0 L-0.8 0 M-10.4 4 L-1 4" stroke={C.azureLight} stroke-width="0.5" opacity="0.6" />
  <path d={CUIRASS} fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.9" stroke-linejoin="round" />
  <path d={CUIRASS} fill={m('azure')} opacity="0.3" />
  <path d="M10 -34 C11.5 -27 10 -20 8 -14" fill="none" stroke="#d8f0ff" stroke-width="1.1" stroke-linecap="round" opacity="0.6" />
  <path d="M-10 -40.5 C-4 -46 6 -46 12 -39.5 L10 -35.5 C4.5 -39.5 -3 -39.5 -8.5 -36.5 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-6 -40 L-5 -37.5 M-1 -41.6 L-0.6 -38.9 M4 -41.6 L3.8 -38.8 M8 -40.2 L7 -37.6" stroke={C.goldDark} stroke-width="0.5" />
  <!-- gold filigree scrolls from the medallion -->
  <path d="M0.4 -27 C-3 -27 -5 -30 -3.6 -32.4 C-2.4 -34.2 0.4 -33 -0.4 -31.2 M0.6 -25 C-3.6 -23 -4.6 -19.4 -2 -18 C0 -17 1.2 -19.2 -0.4 -20" fill="none" stroke={m('gold')} stroke-width="0.8" stroke-linecap="round" />
  <path d="M9.4 -27 C11.6 -28 12.4 -31 11 -33" fill="none" stroke={m('gold')} stroke-width="0.8" stroke-linecap="round" />
  <circle cx="5" cy="-27" r="4.6" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" />
  <circle cx="5" cy="-27" r="4" fill="none" stroke={C.goldLight} stroke-width="0.4" stroke-dasharray="0.8 0.8" />
  <circle cx="5" cy="-27" r="3" fill={m('azure')} stroke={C.goldDark} stroke-width="0.4" />
  <ellipse cx="5" cy="-27" rx="0.8" ry="2.4" fill="#ffe28a" />
  <path d="M-9 -13 L9.8 -13 L10 -8 L-9.4 -8 Z" fill={m('goldDeep')} stroke={C.goldDark} stroke-width="0.5" />
  <rect x="2.4" y="-13.6" width="5.6" height="6.2" rx="1" fill={m('gold')} stroke={C.goldDark} stroke-width="0.6" />
  <circle cx="5.2" cy="-10.5" r="1.3" fill={m('azure')} />
{:else if part === 'upperArm'}
  <path d="M-5.2 8 L-4.2 22 L4.2 22 L5.2 8 Z" fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.6" />
  <path d={plate(10, 6.4)} fill={m('azure')} stroke={m('gold')} stroke-width="0.9" stroke-linejoin="round" />
  <path d={plate(5.5, 7.2)} fill={m('azure')} stroke={m('gold')} stroke-width="0.9" stroke-linejoin="round" />
  <path d={plate(1, 8)} fill={m('azure')} stroke={m('gold')} stroke-width="1" stroke-linejoin="round" />
  <path d="M-2.5 -4.6 L-0.5 -11 L1 -4.8 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-5 -1.5 C-3 -4 2 -4.2 4.5 -2" fill="none" stroke="#d8f0ff" stroke-width="0.8" stroke-linecap="round" opacity="0.7" />
{:else if part === 'thigh'}
  <path d="M-8.4 -3 C-8.8 6 -7 18 -5.4 27 L5.4 27 C7.6 18 9.6 6 8.4 -3 Z" fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.7" />
  <path d="M-8.4 -3 C-8.8 6 -7 18 -5.4 27 L5.4 27 C7.6 18 9.6 6 8.4 -3 Z" fill={m('azure')} opacity="0.22" />
  <path d="M-8.6 6 L8.8 6 L8.6 8.4 L-8.4 8.4 Z M-5.6 25 L5.6 25 L5.4 27 L-5.4 27 Z" fill={m('goldDeep')} />
{/if}
