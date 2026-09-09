<script lang="ts">
  // Two-tone spats: the base shoe with a white spat over the instep, buttoned on the side. Foot slot-local.
  import Shoe from '../base/Shoe.svelte';
  import { INK, W } from '../colors';
</script>

<Shoe />
<path d="M-12 -2 C-12 -12 2 -13 6 -5 L6 1 Q-3 3 -12 1 Z" fill={W} stroke={INK} stroke-width="2" stroke-linejoin="round" />
<g fill={INK}>
  <circle cx="-7" cy="-4" r="1.3" />
  <circle cx="-2" cy="-5" r="1.3" />
  <circle cx="3" cy="-3" r="1.3" />
</g>
