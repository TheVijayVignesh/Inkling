<script lang="ts">
  // Party hat: a striped paper cone with a pom-pom and an elastic under the chin line. Head slot-local.
  import { INFO, INK, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-15 3 L2 -38 L17 3 Q1 7 -15 3 Z" fill={INFO} />
  <path d="M-10 -9 L12 -12 M-5 -21 L9 -23" fill="none" stroke={REWARD} stroke-width="4" />
  <path d="M-15 3 L2 -38 L17 3 Q1 7 -15 3 Z" fill="none" />
  <circle cx="2" cy="-40" r="5" fill={W} />
</g>
<g fill={REWARD} stroke="none"><circle cx="-6" cy="-3" r="1.6" /><circle cx="8" cy="-28" r="1.4" /><circle cx="6" cy="-4" r="1.6" /></g>
