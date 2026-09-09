<script lang="ts">
  // Star shades: red star-shaped frames with tinted lenses (the eyes still show through). Eyes slot-local.
  import { INK, RED, W } from '../colors';
  const star = (cx: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 8.5 : 18;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(2 + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(' ');
  };
</script>

<g stroke={RED} stroke-width="3" stroke-linejoin="round">
  <polygon points={star(-15)} fill={INK} fill-opacity="0.6" />
  <polygon points={star(15)} fill={INK} fill-opacity="0.6" />
  <path d="M-4 -2 Q0 -5 4 -2" fill="none" stroke-linecap="round" />
</g>
<path d="M-20 -3 L-16 -7 M10 -3 L14 -7" stroke={W} stroke-width="2" stroke-linecap="round" />
