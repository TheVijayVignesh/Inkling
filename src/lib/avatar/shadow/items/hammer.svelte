<script lang="ts">
  // War hammer: a leather-wrapped steel haft, a massive steel head with a gold-engraved band, a flat striking face
  // in front, a curved back spike, and a top spike. Weapon-local (rig.ts): grip at 0,0, head up (−y).
  import { useMaterials, C } from '../materials';
  let { grip = 'main' }: { grip?: 'main' | 'off' } = $props();
  const m = useMaterials();
</script>

<g data-grip={grip}>
  <rect x="-1.6" y="-40" width="3.2" height="54" rx="1" fill={m('steel')} stroke={C.steelDark} stroke-width="0.5" />
  <rect x="-2" y="-4" width="4" height="16" rx="1.2" fill={m('leather')} stroke="#1d120a" stroke-width="0.4" />
  <path d="M-2 -1 L2 1 M-2 3 L2 5 M-2 7 L2 9" stroke="#1d120a" stroke-width="0.5" />
  <circle cx="0" cy="15" r="2.2" fill={m('steel')} stroke={C.steelDark} stroke-width="0.5" />
  <!-- head -->
  <path d="M-4 -50 L-14 -46 L-20 -44 L-14 -43 L-4 -40 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-5 -53 L10 -53 L12 -51 L12 -38 L10 -36 L-5 -36 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.7" stroke-linejoin="round" />
  <path d="M12 -51 L14 -50 L14 -39 L12 -38 Z" fill="#8b96a5" stroke={C.steelDark} stroke-width="0.5" />
  <path d="M-5 -47 L12 -47 L12 -42 L-5 -42 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" />
  <path d="M-3 -44.6 C-2 -46 0 -46 0.6 -44.4 C1.2 -43 3.4 -43 4 -44.6 C4.6 -46 6.6 -46 7.4 -44.6 C8 -43.4 9.6 -43.4 10.2 -44.6" fill="none" stroke={C.goldDark} stroke-width="0.45" />
  <path d="M-1.6 -53 L0 -59 L1.6 -53 Z" fill={m('steel')} stroke={C.steelDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-3.6 -51.6 L9.6 -51.6" stroke="#ffffff" stroke-width="0.6" opacity="0.8" />
</g>
