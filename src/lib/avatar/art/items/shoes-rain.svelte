<script lang="ts">
  // Rain boots: tall boots in the reward colour with a black sole. Foot slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <path d="M-12 4 L-12 -14 Q-12 -18 -6 -18 L4 -18 Q8 -18 8 -12 L8 -6 Q16 -6 16 2 L16 4 Z" fill={REWARD} />
  <rect x="-13" y="3" width="30" height="5" rx="2" fill={INK} />
  <path d="M-12 -12 H8" fill="none" stroke-width="1.4" />
</g>
<path d="M-8 -8 V-1" stroke={W} stroke-width="2" stroke-linecap="round" opacity="0.8" />
