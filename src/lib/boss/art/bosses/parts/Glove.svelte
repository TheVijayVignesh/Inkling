<script lang="ts">
  // The rubber-hose white glove the comic bosses share (the Phantom Fine's shape), placed and turned in SVG units.
  let { x, y, rot = 0, s = 1.5, fill = '#ffffff' }: { x: number; y: number; rot?: number; s?: number; fill?: string } = $props();
</script>

<g transform="translate({x} {y}) rotate({rot}) scale({s})" stroke="#111111" stroke-width="2.2" stroke-linejoin="round">
  <rect x="-7" y="5" width="14" height="7" rx="3" {fill} />
  <path d="M-9 4 C-12 -6 -6 -12 0 -12 C6 -12 12 -6 9 4 Z" {fill} />
</g>
