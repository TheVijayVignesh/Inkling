<script lang="ts">
  // Bunny slippers: fluffy white slippers with pink-lined ears. Foot slot-local.
  import { INK, TONGUE, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <ellipse cx="2" cy="0" rx="15" ry="8" fill={W} />
  <path d="M6 -6 Q2 -20 8 -22 Q12 -18 10 -6 Z M10 -6 Q12 -19 18 -19 Q20 -14 13 -5 Z" fill={W} />
  <path d="M7 -9 Q6 -17 8 -19" fill="none" stroke={TONGUE} stroke-width="2" />
</g>
<circle cx="13" cy="-1" r="1.4" fill={INK} /><circle cx="17" cy="1" r="1.2" fill={TONGUE} />
