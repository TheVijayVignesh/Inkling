<script lang="ts">
  // Lantern: a brass lantern with a warm glass, carried by its ring. Held slot-local with hold "hang" (art/rig.ts):
  // the ring is the grip point (0,0) and the lantern hangs below it (+y), so it stays upright and swings in any pose.
  // The flame flickers gently (off under reduced motion).
  import { INK, REWARD } from '../colors';
</script>

<path d="M0 3 V6" stroke={INK} stroke-width="2" />
<g stroke={INK} stroke-width="2.2" stroke-linejoin="round">
  <path d="M-8 11 L-6 6 H6 L8 11 Z" fill={REWARD} />
  <rect x="-7" y="11" width="14" height="16" rx="2" fill="#fff4c2" />
  <path d="M-7 19 H7 M0 11 V27" fill="none" stroke-width="1.2" />
  <path d="M-8 27 H8 L6 31 H-6 Z" fill={REWARD} />
  <circle cx="0" cy="0" r="3" fill="none" />
</g>
<circle class="flame" cx="0" cy="19" r="3" fill={REWARD} />

<style>
  .flame {
    transform-box: fill-box;
    transform-origin: 50% 80%;
    animation: flicker 0.9s ease-in-out infinite alternate;
  }
  @keyframes flicker {
    to {
      transform: scale(0.8, 1.15);
      opacity: 0.75;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .flame {
      animation: none;
    }
  }
</style>
