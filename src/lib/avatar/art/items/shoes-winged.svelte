<script lang="ts">
  // Winged sandals: gold-strapped sandals with a white wing at each ankle, swept up and outward (toward the toe, which
  // points away from the body) so it reads clear of the legs at home size. Foot slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2" stroke-linejoin="round">
  <path d="M-12 4 Q2 8 16 4 L16 7 Q2 11 -12 7 Z" fill={REWARD} />
  <ellipse cx="2" cy="0" rx="13" ry="6" fill={INK} />
  <path d="M-6 -4 L6 4 M4 -5 L-4 4" fill="none" stroke={REWARD} stroke-width="2.4" />
  <path d="M4 -5 Q8 -20 22 -24 Q20 -18 15 -15 Q22 -17 25 -14 Q20 -10 13 -10 Q18 -9 20 -6 Q12 -3 4 -5 Z" fill={W} />
  <path d="M8 -9 Q12 -13 17 -14 M7 -7 Q11 -8 15 -8" fill="none" stroke-width="1.2" />
</g>
