<script lang="ts">
  // Newsboy cap: puffy eight-panel crown in the theme's info colour, short ink brim to the right. Head slot-local.
  import { INFO, INK } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-2 1 Q18 -3 36 5 Q20 10 -2 5 Z" fill={INK} />
  <path d="M-25 3 C-28 -16 -8 -24 4 -23 C20 -22 30 -12 26 3 Q0 8 -25 3 Z" fill={INFO} />
  <path d="M2 -22 Q-8 -10 -10 4 M2 -22 Q12 -10 12 4" fill="none" stroke-width="1.6" />
  <circle cx="2" cy="-22" r="3" fill={INFO} />
</g>
