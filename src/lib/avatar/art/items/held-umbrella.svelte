<script lang="ts">
  // Umbrella: a little open umbrella in the info colour with a hooked handle. Held slot-local.
  import { INFO, INK, W } from '../colors';
</script>

<path d="M0 6 V-30" stroke={INK} stroke-width="2.4" />
<path d="M0 6 Q0 10 -4 9" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
<path d="M-20 -28 Q0 -54 20 -28 Q15 -32 10 -28 Q5 -32 0 -28 Q-5 -32 -10 -28 Q-15 -32 -20 -28 Z" fill={INFO} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
<path d="M0 -42 V-29 M-10 -28 Q-6 -40 0 -42 Q6 -40 10 -28" fill="none" stroke={INK} stroke-width="1.2" />
<path d="M-13 -36 Q-10 -41 -5 -43" fill="none" stroke={W} stroke-width="1.8" stroke-linecap="round" />
