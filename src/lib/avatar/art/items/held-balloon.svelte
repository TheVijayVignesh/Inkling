<script lang="ts">
  // Balloon: a red balloon on a string, the knot in the fist. Held slot-local.
  import { INK, RED, W } from '../colors';
</script>

<path d="M0 0 Q-4 -12 0 -22 Q4 -30 0 -36" fill="none" stroke={INK} stroke-width="1.4" />
<path d="M0 -36 C-15 -38 -17 -64 0 -66 C17 -64 15 -38 0 -36 Z" fill={RED} stroke={INK} stroke-width="2.5" />
<path d="M-2 -36 L0 -32 L2 -36 Z" fill={RED} stroke={INK} stroke-width="1.4" />
<path d="M-7 -56 Q-6 -61 -1 -62" fill="none" stroke={W} stroke-width="2.2" stroke-linecap="round" />
