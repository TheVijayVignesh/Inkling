<script lang="ts">
  // Placeholder art for a boss that has no illustration yet: an ink blot with a question-mark face.
  let { frame = 'idle', size = 120 }: { frame?: string; size?: number } = $props();
  const INK = '#111111';
  const tilt = $derived({ idle: 0, attack: -12, hurt: 14, defeated: 80, victory: -6 }[frame] ?? 0);
</script>

<svg viewBox="0 0 180 180" width={size} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="90" cy="168" rx="30" ry="5" fill="rgb(0 0 0 / 0.16)" />
  <g transform="rotate({tilt} 90 160)">
    <path d="M90 30 C130 30 140 70 136 110 C132 150 112 160 90 160 C68 160 48 150 44 110 C40 70 50 30 90 30 Z" fill={INK} />
    <text x="90" y="112" text-anchor="middle" font-size="56" font-family="Bangers, Impact, sans-serif" fill="#ffffff">
      {frame === 'defeated' ? 'x_x' : frame === 'victory' ? 'HA' : '?'}
    </text>
  </g>
</svg>
