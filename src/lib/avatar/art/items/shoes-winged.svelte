<script lang="ts">
  // Winged sandals: gold-strapped sandals with little white wings at the heel. Foot slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2" stroke-linejoin="round">
  <path d="M-16 -4 Q-24 -12 -22 -18 Q-17 -12 -12 -12 Q-20 -18 -16 -24 Q-10 -16 -6 -10 Z" fill={W} />
  <path d="M-12 4 Q2 8 16 4 L16 7 Q2 11 -12 7 Z" fill={REWARD} />
  <ellipse cx="2" cy="0" rx="13" ry="6" fill={INK} />
  <path d="M-6 -4 L6 4 M4 -5 L-4 4" fill="none" stroke={REWARD} stroke-width="2.4" />
</g>
