<script lang="ts">
  // Book: a red hardback with gold page edges and a bookmark ribbon. Held slot-local.
  import { INK, PAPER, RED, REWARD } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <rect x="-11" y="-28" width="22" height="28" rx="2" fill={RED} />
  <rect x="7" y="-26" width="4" height="24" fill={PAPER} stroke-width="1.2" />
  <path d="M-7 -28 V-36 L-4 -33 L-1 -36 V-28" fill={REWARD} stroke-width="1.3" />
  <path d="M-6 -20 H4 M-6 -16 H2" fill="none" stroke={REWARD} stroke-width="1.6" />
</g>
