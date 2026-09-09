<script lang="ts">
  // Longsword: steel blade with a fuller and a polished edge, curved gold guard, leather-wrapped grip, gold pommel with
  // an azure stone. Weapon-local (rig.ts): grip at 0,0, blade up (−y).
  import { useMaterials, C } from '../materials';
  let { grip = 'main' }: { grip?: 'main' | 'off' } = $props();
  const m = useMaterials();
</script>

<g data-grip={grip}>
  <path d="M-2.7 -5 L-2.4 -57 L0 -65 L2.4 -57 L2.7 -5 Z" fill={m('blade')} stroke={C.steelDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M0 -8 V-52" stroke="#6f7a8b" stroke-width="0.9" stroke-linecap="round" />
  <path d="M1.6 -10 L1.4 -55 L0.3 -60" fill="none" stroke="#ffffff" stroke-width="0.5" opacity="0.85" />
  <path d="M-2.7 -5 L2.7 -5 L2.6 -9 L-2.6 -9 Z" fill={m('steel')} opacity="0.9" />
  <rect x="-1.7" y="-3" width="3.4" height="12.5" rx="1" fill={m('leather')} stroke="#1d120a" stroke-width="0.4" />
  <path d="M-1.7 -1 L1.7 0.6 M-1.7 2 L1.7 3.6 M-1.7 5 L1.7 6.6 M-1.7 8 L1.7 9.4" stroke="#1d120a" stroke-width="0.5" />
  <path d="M-10 -2.4 C-6 -4.4 6 -4.4 10 -2.4 L10.6 -4.6 C6 -7 -6 -7 -10.6 -4.6 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <circle cx="-10.6" cy="-3.6" r="1.4" fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" />
  <circle cx="10.6" cy="-3.6" r="1.4" fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" />
  <path d="M0 -7 L1.6 -4.6 L0 -2.6 L-1.6 -4.6 Z" fill={m('azure')} stroke={C.goldDark} stroke-width="0.4" />
  <circle cx="0" cy="11.4" r="2.6" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" />
  <circle cx="0" cy="11.4" r="1.3" fill={m('azure')} />
</g>
