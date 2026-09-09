<script lang="ts">
  // Roller skates: the base shoe on a plate with four gold wheels (two visible). Foot slot-local.
  import Shoe from '../base/Shoe.svelte';
  import { INK, REWARD, W } from '../colors';
</script>

<rect x="-13" y="5" width="28" height="3.5" rx="1.5" fill={W} stroke={INK} stroke-width="1.5" />
<g fill={REWARD} stroke={INK} stroke-width="2">
  <circle cx="-7" cy="11" r="3.6" />
  <circle cx="9" cy="11" r="3.6" />
</g>
<Shoe />
