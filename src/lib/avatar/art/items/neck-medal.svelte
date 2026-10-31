<script lang="ts">
  // Medal (Epic: clear Stage 2 in any track): a red and white ribbon with a gold star medal. Neck slot-local.
  import { INK, RED, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2" stroke-linejoin="round">
  <path d="M-16 0 L-4 18 L4 18 L16 0 L8 0 L0 12 L-8 0 Z" fill={RED} />
  <path d="M-12 0 L-2 15 M12 0 L2 15" stroke={W} stroke-width="2" />
  <circle cx="0" cy="26" r="10" fill={REWARD} stroke-width="2.4" />
  <path d="M0 19 L2 24 L7 24.5 L3 27.5 L4.5 32.5 L0 29.8 L-4.5 32.5 L-3 27.5 L-7 24.5 L-2 24 Z" fill={W} stroke-width="1.2" />
</g>
