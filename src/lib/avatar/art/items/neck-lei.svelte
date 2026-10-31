<script lang="ts">
  // Flower lei: a garland of bright blossoms around the neck. Neck slot-local.
  import { INFO, INK, RED, REWARD, W } from '../colors';
</script>

{#each ([[-20, 0, RED], [-14, 6, REWARD], [-7, 10, W], [0, 12, INFO], [7, 10, RED], [14, 6, REWARD], [20, 0, W]] as [number, number, string][]) as [x, y, c]}
  <g transform="translate({x} {y})" stroke={INK} stroke-width="1.3">
    {#each [0, 72, 144, 216, 288] as a}<ellipse cx="0" cy="-3.4" rx="2.6" ry="3.6" fill={c} transform="rotate({a})" />{/each}
    <circle r="1.8" fill={c === REWARD ? RED : REWARD} />
  </g>
{/each}
