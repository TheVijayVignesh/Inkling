<script lang="ts">
  // Deerstalker (Case Closed set): a checked cap with a brim front and back and ear flaps tied on top. Head slot-local.
  import { INK, WOOD } from '../colors';
  const uid = $props.id();
</script>

<defs><pattern id="{uid}-check" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#b88a55" /><path d="M0 3 H6 M3 0 V6" stroke={INK} stroke-width="0.8" opacity="0.45" /></pattern></defs>
<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-34 4 Q-24 -2 -18 2 L18 2 Q24 -2 34 4 Q20 9 0 7 Q-20 9 -34 4 Z" fill="#8a6234" />
  <path d="M-21 3 C-24 -14 -10 -24 0 -24 C10 -24 24 -14 21 3 Q0 7 -21 3 Z" fill="url(#{uid}-check)" />
  <path d="M-14 -2 L-18 10 L-10 8 Z" fill="url(#{uid}-check)" />
  <path d="M-4 -22 Q0 -30 6 -24" fill="none" stroke-width="2" />
  <circle cx="0" cy="-24" r="2.5" fill={WOOD} />
</g>
