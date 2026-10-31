<script lang="ts">
  // Lantern: a brass lantern with a warm glass and a ring handle. Held slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<path d="M0 2 V-6" stroke={INK} stroke-width="2.4" />
<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <path d="M-8 -6 H8 L6 -10 H-6 Z" fill={REWARD} />
  <rect x="-7" y="-26" width="14" height="16" rx="2" fill="#fff4c2" />
  <path d="M-7 -18 H7 M0 -26 V-10" fill="none" stroke-width="1.2" />
  <path d="M-8 -26 L-6 -31 H6 L8 -26 Z" fill={REWARD} />
  <circle cx="0" cy="-34" r="3" fill="none" />
</g>
<circle cx="0" cy="-18" r="3" fill={REWARD} />
