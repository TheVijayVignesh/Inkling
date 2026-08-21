<script lang="ts">
  // A rubber-hose limb: ink stroke over a cream sticker outline so it reads on dark stages; optional inner color.
  let { d, w = 9, inner }: { d: string; w?: number; inner?: string } = $props();
</script>

<path {d} fill="none" stroke="#efe4c6" stroke-width={w + 6} stroke-linecap="round" stroke-linejoin="round" />
<path {d} fill="none" stroke="#111111" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />
{#if inner}<path {d} fill="none" stroke={inner} stroke-width={w - 4.5} stroke-linecap="round" stroke-linejoin="round" />{/if}
