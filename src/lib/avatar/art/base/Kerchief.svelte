<script lang="ts">
  // Default neckwear: the kerchief in the theme's reward colour, knotted at the side. Slot-local: top centre 0,0.
  import { INK, REWARD } from '../colors';
  import { KERCHIEF, KERCHIEF_KNOT, KERCHIEF_TAILS } from '../shapes';

  let { fill = REWARD }: { fill?: string } = $props();
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round" fill={fill}>
  <path d={KERCHIEF_TAILS} />
  <path d={KERCHIEF} />
  <ellipse {...KERCHIEF_KNOT} />
</g>
