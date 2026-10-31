<script lang="ts">
  // Aviator goggles: brass rims, tinted info-colour lenses and a leather strap. Eyes slot-local.
  import { INFO, INK, REWARD, W, WOOD } from '../colors';
</script>

<path d="M-38 -4 H-26 M26 -4 H38" stroke={WOOD} stroke-width="6" stroke-linecap="round" />
<path d="M-38 -4 H-26 M26 -4 H38" stroke={INK} stroke-width="1" />
<g stroke={INK} stroke-width="2.2">
  {#each [-14, 14] as x}<circle cx={x} cy="0" r="14" fill={REWARD} /><circle cx={x} cy="0" r="10" fill={INFO} fill-opacity="0.7" />{/each}
  <path d="M-2 -2 Q0 -6 2 -2" fill="none" stroke={REWARD} stroke-width="4" />
</g>
<path d="M-20 -5 L-16 -8 M8 -5 L12 -8" stroke={W} stroke-width="2" stroke-linecap="round" />
