<script lang="ts">
  // The default glove pointing: the same cuff and thumb, the hand closed to a fist, the first finger out.
  // Slot-local (rig.ts): palm at 0,0, the finger points up. Worn by the right hand while the tour's guide points.
  import { INK, W } from '../colors';
  import { GLOVE_CUFF, GLOVE_THUMB } from '../shapes';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d={GLOVE_CUFF} fill={W} />
  <path d="M-8 7.5 Q0 10 8 7.5" fill="none" stroke-width="1.5" />
  <path d={GLOVE_THUMB} fill={W} />
  <path d="M-9.5 -6 V-21 a4.2 4.2 0 0 1 8.4 0 V-6 Z" fill={W} />
  <path d="M-10 4 C-13 -3 -11 -10 -5 -10 H4 C11 -10 12.5 -3 10 4 Z" fill={W} />
  <path d="M-1 -9.5 V-3.5 M4.5 -9 V-3.5" fill="none" stroke-linecap="round" stroke-width="2" />
</g>
