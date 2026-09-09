<script lang="ts">
  // Long scarf (earned: 7-day streak): red and white bands wrapped round the neck, one long tail with a fringe.
  // Neck slot-local.
  import { INK, RED, W } from '../colors';
  const uid = $props.id();
  const clip = `neck-scarf-${uid}`;
  const TAIL = 'M-12 4 C-20 18 -28 30 -40 36 L-34 46 C-20 38 -10 24 -2 8 Z';
</script>

<defs><clipPath id={clip}><path d={TAIL} /></clipPath></defs>
<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-40 36 l-3 7 M-37 40 l-2 7 M-34 44 l-1 6" fill="none" stroke-width="2" stroke-linecap="round" />
  <path d={TAIL} fill={RED} />
</g>
<g clip-path="url(#{clip})" stroke={W} stroke-width="4">
  <path d="M-30 16 L-14 26 M-38 26 L-22 36" />
</g>
<path d={TAIL} fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-23 -3 Q0 6 23 -3 L23 6 Q0 15 -23 6 Z" fill={RED} />
  <path d="M-9 1.5 L-9 11 M9 1.5 L9 11" stroke={W} stroke-width="4" />
  <path d="M-23 -3 Q0 6 23 -3 L23 6 Q0 15 -23 6 Z" fill="none" />
</g>
