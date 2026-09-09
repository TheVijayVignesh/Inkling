<script lang="ts">
  // High tops: red sneaker with a white sole, white toe cap and laces. Foot slot-local.
  import { INK, RED, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <path d="M-13 6 L-12 -13 L1 -13 C2 -5 9 -5 15 -1 Q19 3 16 6 Z" fill={RED} />
  <path d="M-14 6 H17 Q18 9 15 10 H-13 Q-15 9 -14 6 Z" fill={W} />
  <path d="M7 -3 Q14 -2 16 5 L7 5 Z" fill={W} />
  <path d="M-12 -10 H1 M-7 -10 L-3 -6 M-3 -10 L-7 -6 M-7 -5 L-3 -1 M-3 -5 L-7 -1" fill="none" stroke={W} stroke-width="1.5" />
  <circle cx="-8.5" cy="-1" r="3" fill={W} stroke-width="1.2" />
</g>
