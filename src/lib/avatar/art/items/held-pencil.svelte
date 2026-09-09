<script lang="ts">
  // Pencil: gold body, pink eraser, sharpened wood tip pointing up out of the fist. Held slot-local (grip at 0,0).
  import { INK, PAPER, REWARD, TONGUE, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2" stroke-linejoin="round">
  <rect x="-3.5" y="-24" width="7" height="34" fill={REWARD} />
  <path d="M-3.5 -24 L0 -34 L3.5 -24 Z" fill={PAPER} />
  <path d="M-1.2 -30.5 L0 -34 L1.2 -30.5 Z" fill={INK} stroke-width="1" />
  <rect x="-3.5" y="10" width="7" height="4" fill={W} />
  <rect x="-3.5" y="14" width="7" height="5" rx="2" fill={TONGUE} />
  <path d="M0 -23 V9" fill="none" stroke-width="1" />
</g>
