<script lang="ts">
  // Golden gauntlet mitts (Epic: reach level 10): gold gloves with a white glint. Hand slot-local.
  import { INK, REWARD, W } from '../colors';
  import { GLOVE_CUFF, GLOVE_FINGERS, GLOVE_HAND, GLOVE_THUMB } from '../shapes';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d={GLOVE_CUFF} fill={REWARD} />
  <path d="M-8 7.5 Q0 10 8 7.5" fill="none" stroke-width="1.5" />
  <path d={GLOVE_THUMB} fill={REWARD} />
  <path d={GLOVE_HAND} fill={REWARD} />
  <path d={GLOVE_FINGERS} fill="none" stroke-linecap="round" stroke-width="2" />
</g>
<path d="M-6 -8 Q-5 -12 -1 -13" fill="none" stroke={W} stroke-width="2" stroke-linecap="round" opacity="0.85" />
