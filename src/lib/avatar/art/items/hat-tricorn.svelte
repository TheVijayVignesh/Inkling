<script lang="ts">
  // Tricorn (Bug Buccaneer set): a black three-cornered hat with gold trim and a white bug emblem. Head slot-local.
  import { INK, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-34 -2 Q-20 -30 0 -24 Q20 -30 34 -2 Q18 -8 0 4 Q-18 -8 -34 -2 Z" fill={INK} />
  <path d="M-34 -2 Q-18 -8 0 4 Q18 -8 34 -2" fill="none" stroke={REWARD} stroke-width="3" />
</g>
<path d="M-28 -6 Q-18 -24 0 -20 Q18 -24 28 -6" fill="none" stroke={W} stroke-width="1.2" opacity="0.5" />
<g transform="translate(0 -10)" stroke={INK} stroke-width="1">
  <ellipse rx="4" ry="5" fill={W} />
  <path d="M-4 -2 L-8 -4 M-4 2 L-8 3 M4 -2 L8 -4 M4 2 L8 3 M-1.5 -5 L-3 -8 M1.5 -5 L3 -8" stroke={W} stroke-width="1.4" stroke-linecap="round" />
  <path d="M0 -5 V5" />
</g>
