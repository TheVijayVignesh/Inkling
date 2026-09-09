<script lang="ts">
  // Round spectacles: gold wire rims around both eyes, a bridge, and glints. Eyes slot-local (eyes at x ±14).
  import { REWARD, W } from '../colors';
</script>

<g fill="none" stroke={REWARD} stroke-width="3.5">
  <ellipse cx="-14" cy="0" rx="13.5" ry="17.5" fill={W} fill-opacity="0.12" />
  <ellipse cx="14" cy="0" rx="13.5" ry="17.5" fill={W} fill-opacity="0.12" />
  <path d="M-2 -4 Q0 -8 2 -4 M-27.5 -3 L-33 -8 M27.5 -3 L33 -8" stroke-linecap="round" />
</g>
<path d="M-21 -9 L-17 -13 M7 -9 L11 -13" stroke={W} stroke-width="2" stroke-linecap="round" opacity="0.9" />
