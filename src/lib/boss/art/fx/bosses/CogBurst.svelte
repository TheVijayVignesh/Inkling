<script lang="ts">
  // Where the spring lands: it snaps open in a burst of loose gears and a stray watch hand.
  let { size = 84 }: { size?: number } = $props();

  const cog = (r: number, teeth: number) =>
    Array.from({ length: teeth * 2 }, (_, i) => {
      const a = (i * Math.PI) / teeth;
      const rr = i % 2 ? r : r + 4;
      return `${i ? 'L' : 'M'}${(rr * Math.sin(a)).toFixed(1)} ${(-rr * Math.cos(a)).toFixed(1)}`;
    }).join(' ') + ' Z';
</script>

<svg class="fx" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-6 -6 L-30 -38 M6 -6 L34 -30 M8 6 L40 20 M-8 6 L-36 26" stroke="#111111" stroke-width="3.2" stroke-linecap="round" />
  {#each [[0, 0, 14, 10, '#d9a845'], [-30, -30, 8, 7, '#a07a28'], [30, 26, 9, 8, '#d9a845'], [-32, 28, 6, 6, '#8a9499']] as [x, y, r, t, fill]}
    <g transform="translate({x} {y})">
      <path d={cog(Number(r), Number(t))} fill={String(fill)} stroke="#111111" stroke-width="2.4" stroke-linejoin="round" />
      <circle cx="0" cy="0" r={Number(r) * 0.35} fill="#111111" />
    </g>
  {/each}
  <path d="M26 -34 L40 -16" stroke="#2f6f6a" stroke-width="4" stroke-linecap="round" />
</svg>

<style>
  .fx {
    display: block;
    overflow: visible;
    animation: pop 460ms ease-out forwards;
  }
  @keyframes pop {
    0% {
      transform: scale(0.3);
      opacity: 0;
    }
    30% {
      transform: scale(1.15);
      opacity: 1;
    }
    60% {
      transform: scale(1);
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
