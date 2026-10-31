<script lang="ts">
  // Wand (Spellchecker set): a black wand with a white tip and a gold star. Held slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<rect x="-2.5" y="-36" width="5" height="40" rx="2" fill={INK} stroke={W} stroke-width="1.2" />
<rect x="-2.5" y="-36" width="5" height="8" rx="2" fill={W} stroke={INK} stroke-width="1.2" />
<path d="M0 -50 L3 -43 L10 -42 L5 -37 L6.5 -30 L0 -33.5 L-6.5 -30 L-5 -37 L-10 -42 L-3 -43 Z" fill={REWARD} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
<path d="M-14 -50 l1 -3 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1 Z M12 -54 l0.8 -2 l0.8 2 l2 0.8 l-2 0.8 l-0.8 2 l-0.8 -2 l-2 -0.8 Z" fill={REWARD} />
