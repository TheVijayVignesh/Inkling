<script lang="ts">
  // Cowboy boots: brown leather, stitched shaft, a heel and a gold spur. Foot slot-local.
  import { INK, REWARD, WOOD } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <path d="M-11 4 L-12 -16 L6 -16 L5 -5 Q14 -5 17 1 L17 5 Z" fill={WOOD} />
  <path d="M-12 -16 L-13 -20 L7 -20 L6 -16" fill={WOOD} />
  <rect x="-12" y="3" width="8" height="5" fill={INK} />
  <path d="M-8 -12 Q-3 -6 2 -12" fill="none" stroke={REWARD} stroke-width="1.4" />
  <circle cx="-15" cy="1" r="3" fill={REWARD} stroke-width="1.4" />
</g>
