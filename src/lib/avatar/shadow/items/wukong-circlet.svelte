<script lang="ts">
  // Sun Wukong set · circlet: the golden headband (no helmet, so Shadow's hair shows), engraved with a cloud scroll,
  // a flame-shaped crest set with a red stone, and two long barred pheasant plumes arching back. Head-local (rig.ts).
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  /** A tapered pheasant plume along a curve from the band: a vane outline, dark bars across it, and the shaft. */
  function plume(dx: number, k: number) {
    const P = [[dx, -7], [dx - 4 * k, -20], [dx - 14 * k, -33], [dx - 34 * k, -42]];
    const at = (t: number) => {
      const u = 1 - t;
      const w = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
      const d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t];
      const x = w.reduce((a, c, i) => a + c * P[i][0], 0);
      const y = w.reduce((a, c, i) => a + c * P[i][1], 0);
      const tx = d.reduce((a, c, i) => a + c * P[i][0], 0);
      const ty = d.reduce((a, c, i) => a + c * P[i][1], 0);
      const n = Math.hypot(tx, ty) || 1;
      return { x, y, nx: -ty / n, ny: tx / n };
    };
    const width = (t: number) => 2.8 * (1 - 0.8 * t) * Math.min(1, t * 8);
    const N = 24;
    const left: string[] = [];
    const right: string[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = at(t);
      const w = width(t);
      left.push(`${(p.x + p.nx * w).toFixed(2)} ${(p.y + p.ny * w).toFixed(2)}`);
      right.push(`${(p.x - p.nx * w).toFixed(2)} ${(p.y - p.ny * w).toFixed(2)}`);
    }
    const vane = `M${left.join(' L')} L${right.reverse().join(' L')} Z`;
    const bars = Array.from({ length: 9 }, (_, i) => {
      const t = 0.16 + i * 0.09;
      const p = at(t);
      const q = at(t + 0.03);
      const w = width(t);
      return `M${p.x + p.nx * w} ${p.y + p.ny * w} L${q.x + q.nx * w} ${q.y + q.ny * w} L${q.x - q.nx * w} ${q.y - q.ny * w} L${p.x - p.nx * w} ${p.y - p.ny * w} Z`;
    }).join(' ');
    const shaft = `M${P[0][0]} ${P[0][1]} C${P[1].join(' ')} ${P[2].join(' ')} ${P[3].join(' ')}`;
    return { vane, bars, shaft };
  }
</script>

{#if part === 'head'}
  <!-- plumes: far one behind, near one in front -->
  {#each [[-3, 0.86, 0.75], [0, 1, 1]] as [dx, k, o]}
    {@const f = plume(dx, k)}
    <g opacity={o}>
      <path d={f.vane} fill="#c27a30" stroke="#3a1e08" stroke-width="0.45" stroke-linejoin="round" />
      <path d={f.bars} fill="#2a1406" />
      <path d={f.shaft} fill="none" stroke="#f5d79a" stroke-width="0.5" />
    </g>
  {/each}
  <!-- the band, wrapping the brow -->
  <path d="M-9.6 -4.2 C-4 -7.6 4 -8.2 9.4 -6.2 L9.6 -3.4 C4 -5.2 -4 -4.8 -9.6 -1.4 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M-8 -3.4 C-6 -5 -4 -5 -3 -4 C-2 -3 -0.4 -4.2 0.4 -5.2 C1.6 -6.4 3.6 -6 4 -5" fill="none" stroke={C.goldDark} stroke-width="0.45" />
  <!-- flame crest with a red stone -->
  <path d="M6.4 -6.4 C6 -9 7.4 -10.6 8.4 -12.6 C8.8 -10.6 10.6 -10 10.4 -7.4 C10.2 -6 8 -5.6 6.4 -6.4 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.45" stroke-linejoin="round" />
  <circle cx="8.6" cy="-7.6" r="1.2" fill="#d1281f" stroke={C.goldDark} stroke-width="0.3" />
  <path d="M-8.6 -3.6 C-3 -6.6 4 -7.2 9 -5.6" fill="none" stroke={C.goldLight} stroke-width="0.4" opacity="0.8" />
{/if}
