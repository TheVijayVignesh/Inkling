<script lang="ts">
  // 3D glasses: a white card frame with one red and one blue lens. Eyes slot-local.
  import { INFO, INK, RED, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-30 -10 H30 V9 Q20 12 4 8 L0 4 L-4 8 Q-20 12 -30 9 Z" fill={W} />
  <rect x="-26" y="-6" width="20" height="12" rx="2" fill={RED} fill-opacity="0.75" />
  <rect x="6" y="-6" width="20" height="12" rx="2" fill={INFO} fill-opacity="0.85" />
</g>
