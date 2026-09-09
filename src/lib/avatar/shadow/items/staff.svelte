<script lang="ts">
  // Staff: a red-lacquered iron staff held at its middle, gold-banded at both ends with engraved caps and a faint
  // cloud scroll near each band. Weapon-local (rig.ts): grip at 0,0, one end up (−y).
  import { useMaterials, C } from '../materials';
  let { grip = 'main' }: { grip?: 'main' | 'off' } = $props();
  const m = useMaterials();
</script>

<g data-grip={grip}>
  <rect x="-1.8" y="-50" width="3.6" height="100" rx="1" fill={m('redSilk')} stroke="#3a0505" stroke-width="0.5" />
  <path d="M0.8 -44 V44" stroke="#ff9a7a" stroke-width="0.5" opacity="0.6" />
  {#each [-1, 1] as d}
    <g transform="scale(1 {d})">
      <path d="M-2.4 -55 L2.4 -55 L2.6 -44 L-2.6 -44 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" />
      <path d="M-2.6 -52 L2.6 -52 M-2.6 -47 L2.6 -47" stroke={C.goldDark} stroke-width="0.5" />
      <path d="M-2.4 -55 C-2.4 -57.6 2.4 -57.6 2.4 -55 Z" fill={m('goldDeep')} stroke={C.goldDark} stroke-width="0.4" />
      <path d="M-1 -40 C-1 -41.4 0.8 -41.4 0.8 -40 C0.8 -38.8 -0.6 -38.8 -0.4 -39.6" fill="none" stroke={m('gold')} stroke-width="0.5" />
    </g>
  {/each}
</g>
