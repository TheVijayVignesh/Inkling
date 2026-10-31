<script lang="ts">
  // Gardening gloves: leaf-green with a tan cuff. Hand slot-local.
  import { INK } from '../colors';
  import { GLOVE_CUFF, GLOVE_FINGERS, GLOVE_HAND, GLOVE_THUMB } from '../shapes';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d={GLOVE_CUFF} fill={'#d8b984'} />
  <path d="M-8 7.5 Q0 10 8 7.5" fill="none" stroke-width="1.5" />
  <path d={GLOVE_THUMB} fill={'#6aa84f'} />
  <path d={GLOVE_HAND} fill={'#6aa84f'} />
  <path d={GLOVE_FINGERS} fill="none" stroke-linecap="round" stroke-width="2" />
</g>
