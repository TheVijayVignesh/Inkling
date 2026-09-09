<script lang="ts">
  // Twin daggers (one per hand): short curved steel blades with a dark fuller, a small silver guard, a violet-wrapped
  // grip and a ring pommel. Weapon-local (rig.ts): grip at 0,0, blade up (−y).
  import { useMaterials, C } from '../materials';
  let { grip = 'main' }: { grip?: 'main' | 'off' } = $props();
  const m = useMaterials();
</script>

<g data-grip={grip}>
  <path d="M-2 -4 C-2.6 -12 -1.6 -20 2.6 -28 C2.2 -20 2.4 -12 2 -4 Z" fill={m('blade')} stroke={C.steelDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M0 -6 C-0.4 -12 0 -18 1.6 -24" fill="none" stroke="#4a5260" stroke-width="0.6" />
  <path d="M1.6 -6 C1.6 -14 1.8 -20 2.4 -26" fill="none" stroke="#ffffff" stroke-width="0.4" opacity="0.8" />
  <path d="M-4.4 -4.6 L4.4 -4.6 L4 -2.6 L-4 -2.6 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.4" />
  <rect x="-1.4" y="-2.6" width="2.8" height="10" rx="0.8" fill={m('violet')} stroke="#120820" stroke-width="0.4" />
  <path d="M-1.4 0 L1.4 1.4 M-1.4 3 L1.4 4.4 M-1.4 6 L1.4 7.2" stroke="#120820" stroke-width="0.4" />
  <circle cx="0" cy="9.4" r="1.8" fill="none" stroke={m('steel')} stroke-width="0.9" />
</g>
