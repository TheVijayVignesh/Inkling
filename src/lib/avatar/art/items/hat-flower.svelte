<script lang="ts">
  // Flower crown: a green band with five flowers in white, red and the theme colours. Head slot-local.
  import { INFO, INK, RED, REWARD, W } from '../colors';
</script>

<path d="M-24 0 Q0 -8 24 0" fill="none" stroke="#3f7a3a" stroke-width="5" stroke-linecap="round" />
<path d="M-24 0 Q0 -8 24 0" fill="none" stroke={INK} stroke-width="1.2" stroke-dasharray="3 5" />
{#each ([[-20, -2, RED], [-10, -6, W], [0, -8, REWARD], [10, -6, INFO], [20, -2, W]] as [number, number, string][]) as [x, y, c]}
  <g transform="translate({x} {y})" stroke={INK} stroke-width="1.4">
    {#each [0, 72, 144, 216, 288] as a}<ellipse cx="0" cy="-4" rx="2.6" ry="4" fill={c} transform="rotate({a})" />{/each}
    <circle r="2.2" fill={c === REWARD ? W : REWARD} />
  </g>
{/each}
