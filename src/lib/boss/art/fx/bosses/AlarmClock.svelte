<script lang="ts">
  // The Snuffer's projectile: a little alarm clock, bells ringing, tumbling through the air.
  let { size = 34 }: { size?: number } = $props();
</script>

<svg viewBox="-24 -26 48 50" width={size * 1.15} height={size * 1.2} aria-hidden="true">
  <path d="M-20 -22 L-24 -26 M20 -22 L24 -26 M-22 -6 L-26 -6" stroke="#111111" stroke-width="2" stroke-linecap="round" />
  <circle cx="-10" cy="-15" r="7" fill="#c9a227" stroke="#111111" stroke-width="2" />
  <circle cx="10" cy="-15" r="7" fill="#c9a227" stroke="#111111" stroke-width="2" />
  <path d="M-10 16 L-14 22 M10 16 L14 22" stroke="#111111" stroke-width="3" stroke-linecap="round" />
  <circle r="16" fill="#ffffff" stroke="#a4161a" stroke-width="4" />
  <circle r="16" fill="none" stroke="#111111" stroke-width="1.5" />
  <path d="M0 0 V-10 M0 0 L8 4" stroke="#111111" stroke-width="2.5" stroke-linecap="round" />
</svg>
