<script lang="ts">
  // Striped cuffs: the base glove with red bands on the cuff. Hand slot-local.
  import Glove from '../base/Glove.svelte';
  import { INK, RED } from '../colors';
</script>

<Glove />
<path d="M-7.6 5 L7.6 5 L8.2 7 L-8.2 7 Z M-8.8 9 L8.8 9 L9.3 10.6 Q0 13 -9.3 10.6 Z" fill={RED} stroke={INK} stroke-width="1" stroke-linejoin="round" />
