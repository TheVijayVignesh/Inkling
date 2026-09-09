<script lang="ts">
  // Boxing gloves: big red mitts with a white laced cuff and a shine. Hand slot-local. Cosmetic only.
  import { INK, RED, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <rect x="-10" y="4" width="20" height="10" rx="3" fill={W} />
  <path d="M-5 6 L5 12 M5 6 L-5 12" fill="none" stroke-width="1.4" />
  <path d="M9 -4 C17 -8 20 2 13 6 L9 6 Z" fill={RED} />
  <path d="M-12 6 C-17 -8 -9 -17 1 -17 C11 -17 16 -8 11 6 Z" fill={RED} />
</g>
<path d="M-8 -6 Q-6 -12 0 -13" fill="none" stroke={W} stroke-width="2.2" stroke-linecap="round" opacity="0.85" />
