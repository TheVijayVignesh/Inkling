<script lang="ts">
  // Magnifying glass: wood handle in the fist, ink rim, info-tinted lens with a glint. Held slot-local.
  import { INFO, INK, W, WOOD } from '../colors';
</script>

<g stroke={INK} stroke-linejoin="round">
  <rect x="-3" y="-12" width="6" height="22" rx="2.5" fill={WOOD} stroke-width="2" />
  <circle cx="0" cy="-24" r="12" fill={INFO} fill-opacity="0.45" stroke-width="3.5" />
</g>
<path d="M-6 -29 Q-4 -33 1 -33" fill="none" stroke={W} stroke-width="2.2" stroke-linecap="round" />
