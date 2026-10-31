<script lang="ts">
  // Top hat: tall black silk with a red band and a white sheen so it reads on the ink drop. Head slot-local.
  import { INK, RED, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-30 4 Q0 -4 30 4 Q0 10 -30 4 Z" fill={INK} />
  <path d="M-18 2 L-20 -38 Q0 -42 20 -38 L18 2 Q0 5 -18 2 Z" fill={INK} />
  <path d="M-19 -6 Q0 -2 19 -6 L18.6 -14 Q0 -10 -19.4 -14 Z" fill={RED} />
</g>
<path d="M-28 4 Q0 -2 28 4 M-20 -38 Q0 -41 20 -38 M-17 -34 L-16 -18 M14 -36 L13.5 -18" fill="none" stroke={W} stroke-width="1.6" stroke-linecap="round" opacity="0.75" />
