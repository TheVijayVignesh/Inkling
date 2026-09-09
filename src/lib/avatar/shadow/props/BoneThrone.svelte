<script lang="ts">
  // The Devil's rest prop: a throne of bones seen side-on like Shadow (facing right). Femur legs and a seat of
  // stacked femurs, a spine for a backrest with ribs curving forward, a bone armrest ending in a skull under Shadow's
  // near hand, and a horned skull crowning the back with embers in its eyes. In the shared 160 × 180 viewBox.
  const BONE = '#e8dcc0';
  const SHADE = '#b9a982';
  const LINE = '#3a2e1e';
  const GAP = '#1a1410';
  /** A bone from (x1,y1) to (x2,y2) with knobbed ends. */
  function femur(x1: number, y1: number, x2: number, y2: number, w = 3.2) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(a) * w;
    const ny = Math.cos(a) * w;
    return {
      shaft: `M${x1 + nx} ${y1 + ny} L${x2 + nx} ${y2 + ny} L${x2 - nx} ${y2 - ny} L${x1 - nx} ${y1 - ny} Z`,
      knobs: [
        [x1 + nx * 0.9, y1 + ny * 0.9],
        [x1 - nx * 0.9, y1 - ny * 0.9],
        [x2 + nx * 0.9, y2 + ny * 0.9],
        [x2 - nx * 0.9, y2 - ny * 0.9],
      ],
      r: w * 0.95,
    };
  }
  const legs = [femur(62, 146, 60, 169), femur(104, 146, 106, 169)];
  const seat = [femur(56, 140, 110, 140), femur(58, 146, 108, 146)];
  const arm = femur(62, 116, 100, 118, 2.6);
  const ribs = [0, 1, 2, 3, 4].map((i) => `M60 ${80 + i * 11} C${72 + i} ${76 + i * 11} ${80 + i} ${84 + i * 11} ${78 + i} ${92 + i * 11}`);
</script>

<g stroke={LINE} stroke-width="0.8" stroke-linejoin="round">
  <!-- ribs behind the spine -->
  {#each ribs as d}
    <path {d} fill="none" stroke={LINE} stroke-width="3.6" stroke-linecap="round" />
    <path {d} fill="none" stroke={SHADE} stroke-width="2.2" stroke-linecap="round" />
  {/each}
  <!-- spine: a stack of vertebrae -->
  {#each Array.from({ length: 13 }, (_, i) => 72 + i * 5.4) as y}
    <path d="M55.4 {y} L64.6 {y - 0.6} L65.4 {y + 3.4} L63 {y + 4.6} L57 {y + 4.6} L54.6 {y + 3.4} Z" fill={BONE} />
    <path d="M64.6 {y + 1} L68 {y + 0.4} L65.2 {y + 3}" fill={SHADE} />
  {/each}
  {#each [...legs, ...seat, arm] as b}
    <path d={b.shaft} fill={BONE} />
    {#each b.knobs as [x, y]}<circle cx={x} cy={y} r={b.r} fill={BONE} />{/each}
  {/each}
  <path d="M60 143 L108 143" stroke={GAP} stroke-width="0.8" />
  <!-- armrest skull, under Shadow's near hand -->
  <path d="M98 112 C98 106 110 105 111 111 C111.6 114 110 116 108 117 L108 121 L101 121 L100.6 117.4 C99 116.6 98 114.6 98 112 Z" fill={BONE} />
  <ellipse cx="104.4" cy="113" rx="1.8" ry="2" fill={GAP} />
  <ellipse cx="108.6" cy="113" rx="1.4" ry="1.8" fill={GAP} />
  <path d="M102 121 L102 118.6 M104 121 L104 118.6 M106 121 L106 118.6" stroke={GAP} stroke-width="0.6" />
  <!-- crowning horned skull with embers in its eyes -->
  <path d="M56 68 C52 62 50 56 52 50 C53 56 56 60 59.6 62 Z M66 68 C70 62 72 56 70 50 C69 56 66 60 62.4 62 Z" fill={SHADE} />
  <path d="M51.6 64 C51.6 56 70.4 56 70.4 64 C70.4 67.4 68.6 69.6 66.6 70.4 L66.6 75 L55.4 75 L55.4 70.4 C53.4 69.6 51.6 67.4 51.6 64 Z" fill={BONE} />
  <ellipse cx="57.4" cy="65" rx="2.4" ry="2.6" fill={GAP} />
  <ellipse cx="64.6" cy="65" rx="2.4" ry="2.6" fill={GAP} />
  <circle cx="57.4" cy="65.4" r="1" fill="#ff4a1c" stroke="none" />
  <circle cx="64.6" cy="65.4" r="1" fill="#ff4a1c" stroke="none" />
  <path d="M61 67.6 L60 70 L62 70 Z" fill={GAP} />
  <path d="M57 75 L57 72.6 M59.6 75 L59.6 72.6 M62.4 75 L62.4 72.6 M65 75 L65 72.6" stroke={GAP} stroke-width="0.6" />
</g>
