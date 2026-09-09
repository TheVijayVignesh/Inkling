<script lang="ts">
  // Default glove: white rubber-hose mitten with a rolled cuff. Slot-local (rig.ts): palm at 0,0, fingers up.
  import { INK, W } from '../colors';
  import { GLOVE_CUFF, GLOVE_FINGERS, GLOVE_HAND, GLOVE_THUMB } from '../shapes';

  let { cuff = W }: { cuff?: string } = $props();
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d={GLOVE_CUFF} fill={cuff} />
  <path d="M-8 7.5 Q0 10 8 7.5" fill="none" stroke-width="1.5" />
  <path d={GLOVE_THUMB} fill={W} />
  <path d={GLOVE_HAND} fill={W} />
  <path d={GLOVE_FINGERS} fill="none" stroke-linecap="round" stroke-width="2" />
</g>
