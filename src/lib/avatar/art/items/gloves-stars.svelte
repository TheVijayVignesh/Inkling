<script lang="ts">
  // Star cuffs: the base glove with an info-colour cuff and a little white star. Hand slot-local.
  import Glove from '../base/Glove.svelte';
  import { INFO, INK, W } from '../colors';
</script>

<Glove cuff={INFO} />
<path d="M0 4.4 L1.3 6.8 L4 7.2 L2 9 L2.5 11.6 L0 10.3 L-2.5 11.6 L-2 9 L-4 7.2 L-1.3 6.8 Z" fill={W} stroke={INK} stroke-width="0.9" stroke-linejoin="round" />
