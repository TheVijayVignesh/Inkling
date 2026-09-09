<script lang="ts">
  // The sleeping pose's default hat: a nightcap in the theme's info colour. Head slot-local: brim centre 0,0.
  import { INFO, INK, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-22 0 C-18 -30 24 -42 52 -6 C36 -18 28 -16 22 -2 Z" fill={INFO} />
  <rect x="-26" y="-6" width="52" height="10" rx="5" fill={W} />
  <circle cx="54" cy="-2" r="6" fill={W} />
</g>
