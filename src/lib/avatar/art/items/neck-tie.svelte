<script lang="ts">
  // Necktie: a red tie with gold diagonal stripes and a neat knot. Neck slot-local.
  import { INK, RED, REWARD } from '../colors';
</script>

<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <path d="M-5 4 L5 4 L9 26 L0 34 L-9 26 Z" fill={RED} />
  <path d="M-6 12 L7 8 M-8 20 L8 15 M-6 28 L7 23" fill="none" stroke={REWARD} stroke-width="2.5" />
  <path d="M-5 4 L5 4 L9 26 L0 34 L-9 26 Z" fill="none" />
  <path d="M-7 -1 L7 -1 L5 6 L-5 6 Z" fill={RED} />
</g>
