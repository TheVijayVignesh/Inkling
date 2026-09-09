<script lang="ts">
  // Wukong's Somersault Cloud: a golden-white cloud of scrolling curls (the classic auspicious-cloud shape) under
  // Shadow's feet, with a wisp trailing behind. It bobs gently (not with reduced motion). In the shared viewBox.
  const FILL = '#fff7e0';
  const SHADE = '#f3d68a';
  const GOLD = '#c9952a';
  const curl = (x: number, y: number, r: number) =>
    `M${x - r} ${y} A${r} ${r} 0 1 1 ${x + r * 0.6} ${y + r * 0.8} A${r * 0.55} ${r * 0.55} 0 1 0 ${x - r * 0.1} ${y - r * 0.2}`;
</script>

<g class="cloud">
  <path d="M44 162 C30 162 22 158 12 160 C18 155 28 154 38 156" fill={FILL} stroke={GOLD} stroke-width="0.9" stroke-linejoin="round" />
  <path d="M40 166 C38 158 46 152 54 155 C56 147 68 144 76 150 C82 143 96 144 100 152 C108 148 120 152 120 160 C126 162 126 170 118 171 L46 171 C38 171 36 168 40 166 Z" fill={FILL} stroke={GOLD} stroke-width="1" stroke-linejoin="round" />
  <path d="M46 170 C60 166 104 166 118 170" fill="none" stroke={SHADE} stroke-width="3" opacity="0.8" />
  <g fill="none" stroke={GOLD} stroke-width="1" stroke-linecap="round">
    <path d={curl(54, 160, 4.2)} />
    <path d={curl(76, 156, 5)} />
    <path d={curl(100, 159, 4.6)} />
    <path d={curl(116, 165, 3.2)} />
    <path d={curl(22, 159, 2.4)} />
  </g>
</g>

<style>
  .cloud {
    animation: bob 2.4s ease-in-out infinite alternate;
  }
  @keyframes bob {
    to {
      transform: translateY(-2px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .cloud {
      animation: none;
    }
  }
</style>
