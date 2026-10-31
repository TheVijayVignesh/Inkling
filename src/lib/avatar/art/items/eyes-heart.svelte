<script lang="ts">
  // Heart shades: two heart-shaped lenses in boss red on a gold bridge. Eyes slot-local.
  import { INK, RED, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  {#each [-14, 14] as x}
    <path d="M{x} 12 C{x - 18} 0 {x - 12} -16 {x} -7 C{x + 12} -16 {x + 18} 0 {x} 12 Z" fill={RED} fill-opacity="0.85" />
  {/each}
  <path d="M-3 -4 Q0 -8 3 -4" fill="none" stroke={REWARD} stroke-width="3" />
</g>
<path d="M-20 -6 L-17 -9 M8 -6 L11 -9" stroke={W} stroke-width="2" stroke-linecap="round" />
