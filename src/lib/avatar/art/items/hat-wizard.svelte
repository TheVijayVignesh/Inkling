<script lang="ts">
  // Wizard hat (Spellchecker set): a tall floppy cone in the info colour with stars and a wide brim. Head slot-local.
  import { INFO, INK, REWARD } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-36 4 Q0 -8 36 4 Q0 12 -36 4 Z" fill={INFO} />
  <path d="M-20 2 C-14 -20 -6 -44 10 -56 C14 -58 22 -52 26 -48 C18 -50 14 -48 12 -40 C10 -24 16 -10 20 2 Q0 6 -20 2 Z" fill={INFO} />
</g>
<g fill={REWARD} stroke={INK} stroke-width="1.2">
  <path d="M-4 -14 l2 -5 l2 5 l5 1 l-5 2 l-2 5 l-2 -5 l-5 -2 Z" />
  <path d="M6 -32 l1.4 -3.5 l1.4 3.5 l3.5 0.7 l-3.5 1.4 l-1.4 3.5 l-1.4 -3.5 l-3.5 -1.4 Z" />
  <circle cx="26" cy="-48" r="3" />
</g>
