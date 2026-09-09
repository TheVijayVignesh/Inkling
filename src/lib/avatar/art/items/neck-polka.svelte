<script lang="ts">
  // Polka-dot kerchief: the base kerchief in boss red with white dots. Neck slot-local.
  import Kerchief from '../base/Kerchief.svelte';
  import { RED, W } from '../colors';
</script>

<Kerchief fill={RED} />
<g fill={W}>
  <circle cx="-9" cy="5" r="2.2" />
  <circle cx="0" cy="7.5" r="2.2" />
  <circle cx="9" cy="5" r="2.2" />
  <circle cx="-4" cy="12" r="2" />
  <circle cx="4.5" cy="12.5" r="2" />
  <circle cx="0" cy="17.5" r="1.8" />
  <circle cx="-17" cy="3" r="1.6" />
</g>
