<script lang="ts">
  // Ink-drop pendant: a fine gold chain with a little gold ink drop. Neck slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<path d="M-19 0 Q0 16 19 0" fill="none" stroke={REWARD} stroke-width="2.6" stroke-dasharray="3 1.5" />
<path d="M-19 0 Q0 16 19 0" fill="none" stroke={INK} stroke-width="0.8" />
<path d="M0 10 C0 10 -7 18 -7 23 A7 7 0 0 0 7 23 C7 18 0 10 0 10 Z" fill={REWARD} stroke={INK} stroke-width="2" />
<path d="M-3 20 Q-3 17 -1 15" fill="none" stroke={W} stroke-width="1.5" stroke-linecap="round" />
