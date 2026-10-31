<script lang="ts">
  // Spyglass (Bug Buccaneer set): a brass telescope in three sections. Held slot-local.
  import { INFO, INK, REWARD, WOOD } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <rect x="-3.5" y="-12" width="7" height="18" rx="1.5" fill={WOOD} />
  <rect x="-4.5" y="-26" width="9" height="14" rx="1.5" fill={REWARD} />
  <rect x="-5.5" y="-40" width="11" height="14" rx="1.5" fill={REWARD} />
  <ellipse cx="0" cy="-40" rx="5.5" ry="2" fill={INFO} />
  <path d="M-5 -30 H5 M-4 -18 H4" fill="none" stroke-width="1.2" />
</g>
