<script lang="ts">
  // Paper crown (earned: Stage 1 cleared): folded paper points, a gold star stamped on the front. Head slot-local.
  import { INK, PAPER, REWARD } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-23 4 L-23 -16 L-12 -5 L0 -24 L12 -5 L23 -16 L23 4 Q0 8 -23 4 Z" fill={PAPER} />
  <path d="M-23 -2 Q0 2 23 -2" fill="none" stroke-width="1.5" />
  <path d="M0 -9 L2 -5 L6.5 -4.5 L3 -1.5 L4 3 L0 0.8 L-4 3 L-3 -1.5 L-6.5 -4.5 L-2 -5 Z" fill={REWARD} stroke-width="1.5" />
  <circle cx="-23" cy="-17" r="2.5" fill={REWARD} stroke-width="1.5" />
  <circle cx="0" cy="-25" r="2.5" fill={REWARD} stroke-width="1.5" />
  <circle cx="23" cy="-17" r="2.5" fill={REWARD} stroke-width="1.5" />
</g>
