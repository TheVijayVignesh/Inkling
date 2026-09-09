<script lang="ts">
  // Halberd: a dark wood haft with steel langets, a long spear point, a broad crescent axe blade in front, a back
  // hook, and a red tassel under the head. Weapon-local (rig.ts): grip at 0,0, head up (−y).
  import { useMaterials, C } from '../materials';
  let { grip = 'main' }: { grip?: 'main' | 'off' } = $props();
  const m = useMaterials();
</script>

<g data-grip={grip}>
  <rect x="-1.4" y="-52" width="2.8" height="80" rx="1" fill={m('wood')} stroke="#2a1608" stroke-width="0.4" />
  <path d="M-1.4 -52 L1.4 -52 L1.4 -38 L-1.4 -38 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.4" />
  <path d="M-1.6 28 L1.6 28 L1 31 L-1 31 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.4" />
  <!-- tassel -->
  <path d="M-1.4 -40 C-4 -38 -5 -33 -4 -28 L-2.6 -32 L-2 -27 L-0.6 -33 Z" fill={m('redSilk')} stroke="#4a0606" stroke-width="0.4" />
  <!-- axe blade, back hook, spear point -->
  <path d="M1.2 -58 C8 -60 14 -56 16 -48 C14.6 -44 12 -42 8 -41.6 C10 -45 10 -50 8 -53 C6 -51 3.6 -50 1.2 -50 Z" fill={m('blade')} stroke={C.steelDark} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M8.6 -57.6 C13 -55 15.4 -51 15.6 -48" fill="none" stroke="#ffffff" stroke-width="0.6" opacity="0.85" />
  <path d="M-1.2 -56 C-5 -56 -8 -58 -10 -62 C-8.4 -58 -6 -53 -1.2 -51.6 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-2.2 -58 L0 -78 L2.2 -58 Z" fill={m('blade')} stroke={C.steelDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M0 -60 V-74" stroke="#6f7a8b" stroke-width="0.5" />
  <rect x="-2" y="-59" width="4" height="2" fill={m('gold')} stroke={C.goldDark} stroke-width="0.3" />
</g>
