<script lang="ts">
  // Default shoe: big round black shoe with a heel and a shine on the toe. Slot-local: centre 0,0, toe toward +x.
  import { INK, W } from '../colors';
  import { SHOE } from '../shapes';
</script>

<rect x="-13" y="0" width="9" height="7" rx="2" fill={INK} />
<ellipse {...SHOE} fill={INK} />
<ellipse cx="8" cy="-3" rx="4.5" ry="2" fill={W} />
<path d="M-10 4 Q2 8 14 4" fill="none" stroke={W} stroke-width="1.2" stroke-linecap="round" opacity="0.55" />
