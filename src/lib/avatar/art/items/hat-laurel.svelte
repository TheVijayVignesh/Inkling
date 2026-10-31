<script lang="ts">
  // Laurel wreath (Epic: beat a boss at rank B or better): gold leaves around the head, tied with a red ribbon. Head slot-local.
  import { INK, RED, REWARD } from '../colors';
</script>

<g stroke={INK} stroke-width="1.3" stroke-linejoin="round">
  {#each [-1, 1] as side}
    <g transform="scale({side} 1)">
      <path d="M3 3 Q18 2 25 -10" fill="none" stroke-width="2" />
      {#each [[8, 2.6, -8], [14, 1, -22], [19, -2.5, -38], [23, -7, -56]] as [x, y, r]}
        <ellipse cx="0" cy="-4" rx="2.6" ry="5.5" fill={REWARD} transform="translate({x} {y}) rotate({r + 40})" />
        <ellipse cx="0" cy="4" rx="2.6" ry="5.5" fill={REWARD} transform="translate({x} {y}) rotate({r - 40})" />
      {/each}
      <ellipse cx="25" cy="-14" rx="2.4" ry="5" fill={REWARD} transform="rotate(20 25 -14)" />
    </g>
  {/each}
  <path d="M-3 3 L-8 11 L-2 8 Z M3 3 L8 11 L2 8 Z" fill={RED} />
  <circle cx="0" cy="3" r="3" fill={RED} />
</g>
