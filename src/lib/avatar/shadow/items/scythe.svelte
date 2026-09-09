<script lang="ts">
  // Scythe: a long black haft with silver bands and a side grip, a great curved blade sweeping forward from the top
  // with a polished edge and a dark back ridge, and a spiked tang. Weapon-local (rig.ts): grip at 0,0, head up (−y).
  import { useMaterials, C } from '../materials';
  let { grip = 'main' }: { grip?: 'main' | 'off' } = $props();
  const m = useMaterials();
</script>

<g data-grip={grip}>
  <path d="M-1.4 -56 L1.4 -56 L1.6 28 L-1.6 28 Z" fill={m('blackLacquer')} stroke="#000" stroke-width="0.4" />
  {#each [-50, -20, 10, 26] as y}
    <rect x="-1.9" y={y} width="3.8" height="1.8" fill={m('steel')} stroke={C.steelDark} stroke-width="0.3" />
  {/each}
  <path d="M1.4 -26 L6 -27 L6.4 -24 L1.4 -23.4 Z" fill={m('leather')} stroke="#1d120a" stroke-width="0.4" />
  <!-- the blade -->
  <path d="M-1 -56 C10 -66 28 -66 40 -54 C42 -51 41 -48 39 -47 C30 -56 16 -58 1.6 -50 Z" fill={m('blade')} stroke={C.steelDark} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M0 -55.4 C10 -63 26 -63.4 37 -53.6" fill="none" stroke="#2a2e36" stroke-width="1.2" />
  <path d="M4 -51.4 C16 -56 28 -54 38.4 -48" fill="none" stroke="#ffffff" stroke-width="0.6" opacity="0.9" />
  <path d="M-1.6 -56 L-4.4 -64 L0.6 -58 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.4" stroke-linejoin="round" />
  <rect x="-2.4" y="-57.6" width="4.8" height="3.4" rx="0.6" fill={m('steel')} stroke={C.steelDark} stroke-width="0.4" />
</g>
