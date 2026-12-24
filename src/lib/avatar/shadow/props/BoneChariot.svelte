<script lang="ts">
  // Maledictus's mount: a demon's war chariot standing in hell, side-on like Shadow (facing right). Redrawn 2026-11-10
  // (the first one was a knee-high crib of thin bones that Shadow towered over, pulled by a skull on a stick).
  // The car: a heavy black-iron hull plated like Maledictus's own armour (molten cracks, rivets, a bone trim along the
  // top), an upper rail of bone ribs with horn spikes, a high prow that ends in a great horned demon skull with burning
  // eyes, a bone floor on an iron axle, and two big spoked wheels (iron rims studded with spikes, bone spokes, a bladed
  // hub; the far one behind and in shade). It is pulled by a nightmare: a horned beast skull on a harness collar at the
  // end of a vertebral yoke pole, its body a streaming mane of hellfire that trails back over the pole. A ragged banner
  // on a bone pole flies at the back. The car rises to Shadow's knees, so Shadow stands in it, not on it.
  // Motion: the wheels roll when it moves (fighting, victory, attacks: `flare`), the fire mane and skull eyes flicker,
  // embers rise; all still with reduced motion. The scene fills the frame: a red horizon glow, jagged peaks, black rock
  // curving up at the sides, glowing lava cracks, flames that leap from them when hot. Two layers: `back` (scene, far
  // wheel, car interior and floor, banner, yoke and steed) and `front` (near hull, rail, prow skull, near wheel,
  // foreground rock). Scene coordinates; Shadow's feet land on the floor (y 126), as before.
  import type { MascotPose } from '../../../home/model';
  import { tube, edge, fmt } from './shape';

  // `scenery={false}` (the boss arena): the chariot alone, with a ground shadow, without its own hell backdrop and ground.
  let { pose = 'idle', layer = 'back', flare = false, scenery = true }: { pose?: MascotPose; layer?: 'back' | 'front'; flare?: boolean; scenery?: boolean } = $props();
  const uid = $props.id();
  const u = (n: string) => `url(#${uid}-${n})`;

  const LINE = '#24170e';
  const GAP = '#120a06';
  const EMBER = '#ff7a1f';
  const HOT = '#ffd27a';
  const hot = $derived(flare || pose === 'fighting' || pose === 'cheering');
  const dim = $derived(pose === 'sleeping');

  /** A straight bone with knobbed ends: shaft and four knuckles. */
  function femur(x1: number, y1: number, x2: number, y2: number, w = 2.6) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(a) * w;
    const ny = Math.cos(a) * w;
    const k = w * 0.95;
    const knob = (x: number, y: number) => `M${fmt(x + nx * 0.8 + k, y + ny * 0.8)} a${k} ${k} 0 1 0 0.01 0 M${fmt(x - nx * 0.8 + k, y - ny * 0.8)} a${k} ${k} 0 1 0 0.01 0`;
    return `M${fmt(x1 + nx * 0.7, y1 + ny * 0.7)} L${fmt(x2 + nx * 0.7, y2 + ny * 0.7)} L${fmt(x2 - nx * 0.7, y2 - ny * 0.7)} L${fmt(x1 - nx * 0.7, y1 - ny * 0.7)} Z ${knob(x1, y1)} ${knob(x2, y2)}`;
  }
  /** A curved bone (a rib) along points, with a highlight down its length. */
  function rib(pts: [number, number][], w = 1.9) {
    const t = tube(pts, pts.map((_, i) => w * (1 - (0.3 * i) / pts.length)), 16);
    return { d: t.d, hi: edge(t.S, (s) => -t.w(s) * 0.45) };
  }

  // Wheels: an iron rim with spikes, ten bone spokes, an iron hub. Drawn at 0,0 (they spin about it).
  const SPOKES = Array.from({ length: 10 }, (_, i) => (i * Math.PI) / 5);
  const wheel = (r: number) => ({
    rim: `M${r} 0 A${r} ${r} 0 1 0 ${-r} 0 A${r} ${r} 0 1 0 ${r} 0 Z M${r - 4.4} 0 A${r - 4.4} ${r - 4.4} 0 1 1 ${-(r - 4.4)} 0 A${r - 4.4} ${r - 4.4} 0 1 1 ${r - 4.4} 0 Z`,
    spokes: SPOKES.map((a) => femur(Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * (r - 5), Math.sin(a) * (r - 5), 1.35)).join(' '),
    spikes: Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6 + 0.26;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return `M${fmt(c * r - s * 2.2, s * r + c * 2.2)} L${fmt(c * (r + 4.2) - s * 0.8, s * (r + 4.2) + c * 0.8)} L${fmt(c * r + s * 2.2, s * r - c * 2.2)} Z`;
    }).join(' '),
    rivets: Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 + Math.PI / 10;
      return `M${fmt(Math.cos(a) * (r - 2.2) + 0.8, Math.sin(a) * (r - 2.2))} a0.8 0.8 0 1 0 0.01 0`;
    }).join(' '),
  });
  const NEAR = { x: 64, y: 144, r: 25 };
  const FAR = { x: 90, y: 142, r: 23.5 };
  const nearWheel = wheel(NEAR.r);
  const farWheel = wheel(FAR.r);

  // The hull's near side: a heavy iron plate from the back of the car to the prow, which sweeps up and forward into a
  // crest where the demon skull sits. Molten seams cross it like the cracks in Maledictus's armour.
  const HULL =
    'M38 108 C56 106 80 105 100 103 C108 102 113 98 116 90 C118 84 118 76 116 70 L130 64 C129 72 129 84 127 96 C126 106 124 116 120 126 C118 131 115 134 110 135 L44 136 C40 135 38 132 37 128 Z';
  const HULL_SHADE = 'M40 124 C60 126 86 126 110 125 C116 124 120 120 122 114 C121 122 119 130 112 134 L44 135 C40 134 39 131 39 128 Z';
  const HULL_LIGHT = 'M40 109.5 C58 107.6 80 106.6 99 104.8 C107 104 111 100.6 114 93';
  const SEAMS = 'M46 112 L52 118 L50 124 L56 130 M70 108 L66 114 L72 120 L69 127 M92 106 L96 113 L92 119 L98 126 M112 98 L108 106 L114 112 L110 120';
  const RIVETS: [number, number][] = [[43, 113], [43, 130], [60, 111], [80, 109.5], [100, 107.5], [60, 131.5], [80, 131.5], [100, 131.5], [118, 104], [117, 122]];
  // The upper rail: bone ribs from the hull up to a top rail at the rider's knee, horn spikes along it.
  const NEAR_RIBS = [44, 56, 68, 80, 92].map((x) => rib([[x, 108], [x + 2, 98], [x + 1, 88]], 2));
  const FAR_RIBS = [48, 60, 72, 84, 96].map((x) => rib([[x, 106], [x + 2, 96], [x + 1, 86.5]], 1.7));
  const SPIKES = [42, 54, 66, 78, 90, 102].map((x) => `M${x - 2} 86.6 C${x - 2.4} 82 ${x - 4.4} 78 ${x - 6} 75.4 C${x - 2} 77 ${x + 0.6} 81 ${x + 2} 86 Z`).join(' ');
  const BANNER_POLE = rib([[38, 132], [37.4, 92], [36, 46]], 2.2);
  // Yoke pole: a column of vertebrae from under the prow out to the steed's collar.
  const VERTEBRAE = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return { x: 124 + t * 26, y: 132 - t * 12 - Math.sin(t * Math.PI) * 2, r: 3.6 - t * 0.7 };
  });
  // The nightmare: a mane of hellfire streaming back from the skull over the pole (three tongues, outer to inner).
  const MANE = [
    { d: 'M150 104 C142 98 132 98 122 92 C128 100 124 104 116 104 C126 110 132 108 138 114 C130 116 126 120 120 120 C132 126 144 122 152 118 Z', fill: 'fire', o: 0.9 },
    { d: 'M150 106 C143 102 136 103 128 99 C132 105 128 108 124 108.4 C132 112 138 111 142 115 C138 118 134 119 130 120 C138 122 146 120 151 117 Z', fill: 'core', o: 0.85 },
    { d: 'M150 108 C146 106 141 106.6 136 105 C138 108.6 136 110.6 134 111 C139 113 143 113 146 115.4 C148 114 150 112 151 111 Z', fill: 'white', o: 0.9 },
  ];
  const CHAIN = (x1: number, y1: number, x2: number, y2: number, sag: number) => {
    const n = 7;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t + 4 * sag * t * (1 - t);
      return { x, y, a: (Math.atan2(y2 - y1 + 4 * sag * (1 - 2 * t), x2 - x1) * 180) / Math.PI, v: i % 2 === 1 };
    });
  };
  // Harness chains from the prow to the steed's collar.
  const TRACES = [CHAIN(124, 100, 148, 116, 3)];

  // Hell: cracks across the ground (outer glow and hot core), flames that leap from them when hot.
  const CRACKS = [
    'M-20 172 L-6 168 L4 172 L18 166 L30 170',
    'M28 178 L44 172 L58 176 L76 170 L90 174 L106 168 L120 172',
    'M112 178 L126 172 L138 175 L154 168 L168 171 L186 166',
    'M-16 140 L-6 146 L2 144 L10 152 L20 156',
    'M184 136 L172 144 L164 142 L156 152 L146 156',
    'M44 172 L42 165 M90 174 L94 166 M138 175 L136 168 M4 172 L2 178',
  ];
  const FLAMES: [number, number, number][] = [[6, 170, 14], [30, 170, 11], [100, 170, 12], [128, 173, 16], [158, 168, 12], [-6, 146, 10], [168, 144, 11]];
  const flame = (x: number, y: number, hgt: number, w = 3.4) =>
    `M${x - w} ${y} C${x - w} ${y - hgt * 0.45} ${x - w * 0.1} ${y - hgt * 0.55} ${x + w * 0.2} ${y - hgt} C${x + w * 0.1} ${y - hgt * 0.6} ${x + w} ${y - hgt * 0.45} ${x + w} ${y} Z`;
  const EMBERS: [number, number, number][] = [[10, 150, 0], [26, 120, 0.4], [50, 100, 1.1], [118, 96, 0.7], [140, 128, 1.5], [152, 104, 0.2], [-4, 110, 1.8], [96, 80, 1.3], [170, 132, 0.9]];
</script>

{#snippet materials()}
    <defs>
      <!-- Sky: clear at the top (the figure reads on the page), darkening to a blood-red horizon glow. -->
      <linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a0508" stop-opacity="0" />
        <stop offset="0.3" stop-color="#3a0609" stop-opacity="0.22" />
        <stop offset="0.48" stop-color="#9a1414" stop-opacity="0.8" />
        <stop offset="0.66" stop-color="#ff5a24" stop-opacity="0.95" />
        <stop offset="1" stop-color="#ff7a2a" />
      </linearGradient>
      <linearGradient id="{uid}-rock" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a1512" />
        <stop offset="0.12" stop-color="#170908" />
        <stop offset="1" stop-color="#050303" />
      </linearGradient>
      <linearGradient id="{uid}-bone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fbf3dc" />
        <stop offset="0.5" stop-color="#ddcca4" />
        <stop offset="1" stop-color="#9c8a62" />
      </linearGradient>
      <linearGradient id="{uid}-iron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#5a5462" />
        <stop offset="0.4" stop-color="#24212a" />
        <stop offset="1" stop-color="#060508" />
      </linearGradient>
      <linearGradient id="{uid}-banner" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#3a0507" />
        <stop offset="0.6" stop-color="#8e1414" />
        <stop offset="1" stop-color="#c62a1c" />
      </linearGradient>
      <radialGradient id="{uid}-eye">
        <stop offset="0" stop-color="#fff0b0" />
        <stop offset="0.4" stop-color="#ff6a1f" stop-opacity="0.9" />
        <stop offset="1" stop-color="#ff1a00" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="{uid}-flame" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#ffe9a0" />
        <stop offset="0.35" stop-color="#ff8a2a" />
        <stop offset="1" stop-color="#d4161a" stop-opacity="0.2" />
      </linearGradient>
      <linearGradient id="{uid}-horn" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#2a1a14" />
        <stop offset="0.6" stop-color="#6e1a14" />
        <stop offset="1" stop-color="#e0452a" />
      </linearGradient>
      <linearGradient id="{uid}-hull" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stop-color="#4a3a3e" />
        <stop offset="0.25" stop-color="#241a1d" />
        <stop offset="1" stop-color="#0b0708" />
      </linearGradient>
      <linearGradient id="{uid}-fire" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stop-color="#ff8a2a" />
        <stop offset="0.55" stop-color="#e2321a" stop-opacity="0.9" />
        <stop offset="1" stop-color="#8e0f12" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="{uid}-core" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stop-color="#ffe9a0" />
        <stop offset="0.6" stop-color="#ffa03a" stop-opacity="0.8" />
        <stop offset="1" stop-color="#ff6a1f" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="{uid}-blade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f2f5f8" />
        <stop offset="1" stop-color="#6b7480" />
      </linearGradient>
    </defs>
{/snippet}

{#snippet wheelArt(W: ReturnType<typeof wheel>, r: number, far: boolean)}
  <g class="spin" class:on={hot}>
    <path d={W.spokes} fill={far ? '#7f735b' : u('bone')} stroke={LINE} stroke-width="0.6" />
    <path d={W.spikes} fill={far ? '#2a2226' : u('iron')} stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
    <path d={W.rim} fill={far ? '#1c1618' : u('iron')} fill-rule="evenodd" stroke={LINE} stroke-width="1" />
    {#if !far}<path d="M{-(r - 1.6)} -6 A{r - 1.6} {r - 1.6} 0 0 1 -6 {-(r - 1.6)}" fill="none" stroke="#8a7f92" stroke-width="0.8" stroke-linecap="round" opacity="0.8" />{/if}
    <path d={W.rivets} fill={far ? '#5a3a20' : '#c98a3a'} />
    <circle r="7" fill={u('iron')} stroke={LINE} stroke-width="0.9" />
    <circle r="4.2" fill="none" stroke={far ? '#5a1a0c' : EMBER} stroke-width="0.9" opacity="0.9" />
    <circle r="2" fill={far ? '#7a2a10' : HOT} />
  </g>
{/snippet}

{#snippet bones(list: { d: string; hi: string }[], far: boolean)}
  {#each list as b}
    <path d={b.d} fill={far ? '#7f735b' : u('bone')} stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
    {#if !far}<path d={b.hi} fill="none" stroke="#fffaee" stroke-width="0.5" opacity="0.7" />{/if}
  {/each}
{/snippet}

{#if layer === 'back'}
  <g class="chariot" class:hot class:dim data-pose={pose}>
    {@render materials()}

    {#if scenery}
    <!-- red horizon glow and jagged peaks -->
    <rect x="-40" y="-10" width="240" height="200" fill={u('sky')} opacity={dim ? 0.7 : 1} />
    <path d="M-30 128 L-18 108 L-10 116 L0 94 L8 110 L16 102 L26 120 L40 112 L52 124 L132 124 L140 108 L148 116 L158 92 L166 108 L174 100 L184 114 L196 104 L200 130 L-30 130 Z" fill="#1c0507" />
    <path d="M-18 108 L-10 116 L0 94 L8 110 L16 102 L26 120 M140 108 L148 116 L158 92 L166 108 L174 100 L184 114" fill="none" stroke="#ff5a2a" stroke-width="0.7" opacity="0.65" stroke-linejoin="round" />
    <!-- the glowing plain below the peaks: lava streaks and dark rock islands -->
    <g opacity={dim ? 0.6 : 1}>
      <path d="M20 134 L60 133 M90 136 L140 135 M30 146 L52 145 M104 148 L136 147 M60 152 L100 152" stroke="#ffe0a0" stroke-width="0.8" stroke-linecap="round" opacity="0.7" />
      <path d="M8 138 C16 134 30 134 36 138 Z M70 142 C78 139 90 139 96 142 Z M118 140 C126 137 138 137 144 141 Z M34 154 C40 151 50 151 54 154 Z" fill="#3a0d0a" />
    </g>
    <!-- black rock, curving up at the sides -->
    <path d="M-30 112 C-6 124 18 154 52 160 L112 160 C140 156 162 128 192 110 L192 190 L-30 190 Z" fill={u('rock')} />
    <path d="M-30 112 C-6 124 18 154 52 160 L112 160 C140 156 162 128 192 110" fill="none" stroke="#ff4a1c" stroke-width="1" opacity="0.55" />
    <g fill="none" stroke="#2c1210" stroke-width="0.8" opacity="0.9">
      <path d="M-20 128 C-6 136 6 150 24 156 M150 140 C162 132 172 124 186 118 M60 168 L80 166 L96 168 M10 180 L30 178" />
    </g>
    <!-- lava cracks: glow, then the hot core -->
    <g class="cracks" fill="none" stroke-linecap="round" stroke-linejoin="round">
      {#each CRACKS as d}
        <path {d} stroke="#ff2a1a" stroke-width={hot ? 4.4 : 3.4} opacity={dim ? 0.18 : 0.38} />
        <path {d} stroke={hot ? HOT : '#ff8a4a'} stroke-width="1.1" opacity={dim ? 0.55 : 1} />
      {/each}
      <ellipse cx="118" cy="174" rx="7" ry="1.6" fill="#ff5a1f" stroke="none" opacity={dim ? 0.4 : 0.85} />
      <ellipse cx="24" cy="176" rx="5" ry="1.2" fill="#ff5a1f" stroke="none" opacity={dim ? 0.4 : 0.85} />
    </g>
    <!-- red haze over the ground -->
    <ellipse cx="80" cy="166" rx="92" ry="14" fill="#ff2a1a" opacity={dim ? 0.08 : hot ? 0.24 : 0.16} />

    {#if hot}
      <g class="flames">
        {#each FLAMES as [x, y, hgt], i}
          <path d={flame(x, y, hgt)} fill={u('flame')} style="animation-delay: {-i * 0.13}s" />
          <path d={flame(x + 0.4, y, hgt * 0.55, 1.6)} fill={HOT} opacity="0.9" style="animation-delay: {-i * 0.13}s" />
        {/each}
      </g>
    {/if}

    {:else}
      <ellipse cx="80" cy="170" rx="62" ry="4.6" fill="#120a06" opacity="0.3" />
    {/if}

    <!-- ragged banner on a bone pole at the back of the car -->
    {@render bones([BANNER_POLE], false)}
    <path class="banner" d="M37 50 C28 48 18 52 4 48 L8 57 L0 62 L9 68 L2 77 C15 77 26 73 36 77 Z" fill={u('banner')} stroke="#2a0306" stroke-width="0.8" stroke-linejoin="round" />
    <path d="M22 57 C18.6 59.4 18.6 65 22 66 C25.4 67 27.6 63.6 25.4 61.4" fill="none" stroke="#ffb347" stroke-width="1" stroke-linecap="round" opacity="0.9" />
    <path d="M33 46 C31 42 33 39 36 38 C39 39 40 42 38 46 Z" fill={u('bone')} stroke={LINE} stroke-width="0.6" />

    <!-- yoke pole of vertebrae (the steed itself is in the front layer) -->
    {#each VERTEBRAE as v, i (i)}
      <path d="M{fmt(v.x - v.r * 1.3, v.y - v.r * 0.2)} L{fmt(v.x, v.y - v.r * 1.6)} L{fmt(v.x + v.r * 1.3, v.y - v.r * 0.2)} Z" fill={u('bone')} stroke={LINE} stroke-width="0.5" stroke-linejoin="round" />
      <ellipse cx={v.x} cy={v.y} rx={v.r * 1.05} ry={v.r * 0.8} fill={u('bone')} stroke={LINE} stroke-width="0.6" />
    {/each}
    <!-- far wheel, then the car's inside: the far wall (in shade) and the far rail, behind Shadow -->
    <g transform="translate({FAR.x} {FAR.y})">{@render wheelArt(farWheel, FAR.r, true)}</g>
    <path d="M40 106 C60 104 84 103 104 101 C112 100 118 94 120 86 L122 126 L40 128 Z" fill="#140c0d" stroke={LINE} stroke-width="0.6" />
    <path d="M42 112 L104 108 M42 120 L110 117" stroke="#ff5a1f" stroke-width="0.6" opacity="0.35" />
    {@render bones(FAR_RIBS, true)}
    <path d={femur(44, 86, 106, 84, 2.1)} fill="#7f735b" stroke={LINE} stroke-width="0.5" />

    <!-- axle and floor: an iron beam under three lashed bones -->
    <path d="M40 133 L122 133" stroke={LINE} stroke-width="5" stroke-linecap="round" />
    <path d="M40 133 L122 133" stroke="#3a3036" stroke-width="3" stroke-linecap="round" />
    <path d={femur(38, 126.5, 118, 126.5, 2.2)} fill={u('bone')} stroke={LINE} stroke-width="0.6" />
    <path d={femur(40, 130.4, 116, 130.4, 2)} fill={u('bone')} stroke={LINE} stroke-width="0.6" />

    {#if pose === 'sleeping'}
      <!-- a bone seat in the car for the lounging Shadow -->
      <path d={femur(42, 110, 70, 110, 2.4)} fill={u('bone')} stroke={LINE} stroke-width="0.6" />
      <path d="M46 112 L46 125 M66 112 L66 125" stroke={LINE} stroke-width="4" stroke-linecap="round" />
      <path d="M46 112 L46 125 M66 112 L66 125" stroke="#ddcca4" stroke-width="2.4" stroke-linecap="round" />
    {/if}

    <!-- embers rising -->
    <g class="embers" opacity={dim ? 0.35 : 1}>
      {#each EMBERS as [x, y, d]}<circle cx={x} cy={y} r={hot ? 1.4 : 1} fill={d > 1 ? HOT : EMBER} style="animation-delay: {-d}s" />{/each}
    </g>
  </g>
{:else}
  {@render materials()}
  <g class="chariot front" class:hot>
    <!-- harness chains from the prow to the collar -->
    {#each TRACES as C}
      {#each C as l}
        <ellipse cx={l.x} cy={l.y} rx={l.v ? 1 : 2.2} ry={l.v ? 1.6 : 1.2} transform="rotate({l.a.toFixed(1)} {l.x.toFixed(1)} {l.y.toFixed(1)})" fill="none" stroke="#5a5462" stroke-width="1" />
      {/each}
    {/each}
    <!-- upper rail: bone ribs, a top rail at the rider's knee, horn spikes -->
    {@render bones(NEAR_RIBS, false)}
    <path d={SPIKES} fill={u('horn')} stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
    <path d={femur(40, 87.6, 106, 85.6, 2.6)} fill={u('bone')} stroke={LINE} stroke-width="0.7" />
    <!-- the hull: iron plate, shade, molten seams, rivets, a bone trim along the top -->
    <path d={HULL} fill={u('hull')} stroke={LINE} stroke-width="1.2" stroke-linejoin="round" />
    <path d={HULL_SHADE} fill="#050304" opacity="0.6" />
    <g class="seams" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d={SEAMS} stroke="#ff3a1a" stroke-width="2.4" opacity={dim ? 0.15 : 0.35} />
      <path d={SEAMS} stroke={hot ? HOT : '#ff8a3a'} stroke-width="0.9" opacity={dim ? 0.5 : 0.95} />
    </g>
    {#each RIVETS as [x, y] (`${x} ${y}`)}<circle cx={x} cy={y} r="1.3" fill="#6a5a62" stroke={LINE} stroke-width="0.5" />{/each}
    <path d={HULL_LIGHT} fill="none" stroke="#9a8a96" stroke-width="0.9" stroke-linecap="round" opacity="0.75" />
    <path d={femur(38, 107.6, 104, 103.4, 2.3)} fill={u('bone')} stroke={LINE} stroke-width="0.7" />
    <!-- the prow: a great horned demon skull with burning eyes -->
    <g transform="translate(123 76)">
      <path d="M-6 -6 C-14 -10 -18 -20 -14 -30 C-12 -24 -8 -18 -2 -14 Z" fill={u('horn')} stroke={LINE} stroke-width="0.8" stroke-linejoin="round" />
      <path d="M5 -7 C14 -12 19 -22 16 -33 C13 -26 9 -19 3 -15 Z" fill={u('horn')} stroke={LINE} stroke-width="0.8" stroke-linejoin="round" />
      <path d="M-10 -2 C-10 -15 11 -16 12 -2 C12 4 9.6 8 7 9 L7 14 L-5 14 L-5 9 C-8 8 -10 4 -10 -2 Z" fill={u('bone')} stroke={LINE} stroke-width="1" stroke-linejoin="round" />
      <path d="M-7 -8 C-3 -12.6 4 -12.6 8 -9" fill="none" stroke="#fffaee" stroke-width="0.8" opacity="0.8" />
      <path d="M-8 -4 L-1 -1.4 L-2 2 C-5 3 -7.6 1.6 -8 -4 Z M10 -4 L3 -1.4 L4 2 C7 3 9.6 1.6 10 -4 Z" fill={GAP} />
      <circle class="eye" cx="-3.6" cy="0" r="3.4" fill={u('eye')} opacity={dim ? 0.4 : 1} />
      <circle class="eye" cx="5.6" cy="0" r="3.4" fill={u('eye')} opacity={dim ? 0.4 : 1} />
      <circle cx="-3.6" cy="0.2" r="0.9" fill={dim ? '#a8401a' : HOT} /><circle cx="5.6" cy="0.2" r="0.9" fill={dim ? '#a8401a' : HOT} />
      <path d="M0 4 L1 6.6 L2 4 Z" fill={GAP} />
      <path d="M-3.4 14 L-3.4 10.4 M-0.6 14 L-0.6 10 M2.2 14 L2.2 10 M5 14 L5 10.4" stroke={GAP} stroke-width="0.7" />
    </g>
    <!-- the nightmare in front of the prow: its fire mane streams back over the yoke -->
    <g class="mane" transform="translate(-3 2)">
      {#each MANE as f, i (i)}<path d={f.d} fill={f.fill === 'white' ? HOT : u(f.fill)} opacity={f.o} style="animation-delay: {-i * 0.21}s" />{/each}
    </g>
    <g transform="translate(151 113) scale(1.2)">
      <!-- collar: an iron ring round the neck, spiked -->
      <path d="M-9 6 C-10 0 -9 -5 -6 -8 L-3 -6 C-5 -2 -5 2 -4 6 Z" fill={u('iron')} stroke={LINE} stroke-width="0.6" />
      <path d="M-8 -6 L-12 -9 L-7.4 -3.4 Z M-9.4 1 L-14 1 L-9.2 3.4 Z" fill={u('horn')} stroke={LINE} stroke-width="0.4" />
      <!-- beast skull: domed cranium, long muzzle, nasal pit, teeth, a hanging jaw; a long swept horn -->
      <path d="M-3 6 L8 6.4 L13 8 L5 10.6 L-2 9.6 Z" fill="#c9b892" stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
      <path d="M-8 -1 C-8 -9 -1 -11.4 5 -9.6 C9 -8.4 12 -6 15 -4.4 C17 -3.2 17.6 -1 16.4 1 L14 3.4 L11 3.4 L9.6 5.4 L3 6.4 L1 9 L-4 9 L-5 5 C-7 4 -8 2 -8 -1 Z" fill={u('bone')} stroke={LINE} stroke-width="0.7" stroke-linejoin="round" />
      <path d="M-5 -6 C-1 -9.6 6 -9.4 11 -6" fill="none" stroke="#fffaee" stroke-width="0.7" opacity="0.8" />
      <circle class="eye" cx="1.6" cy="-3.6" r="5.4" fill={u('eye')} opacity={dim ? 0.4 : 1} />
      <path d="M-1 -4.6 C0.6 -6 3.6 -5.8 4.4 -3.6 C3 -2 0.4 -2 -1 -4.6 Z" fill={GAP} />
      <circle cx="1.8" cy="-4" r="1" fill={dim ? '#a8401a' : HOT} />
      <path d="M12.6 -2.4 C13.6 -3 14.8 -2.4 14.6 -1.2 C13.8 -0.8 13 -1.2 12.6 -2.4 Z" fill={GAP} />
      <path d="M14.8 -0.4 C17 0.4 18 2 17.4 3.6" fill="none" stroke="#ff8a3a" stroke-width="0.6" opacity={dim ? 0.3 : 0.8} />
      <path d="M10 3.4 L10.4 5.4 M12 3.4 L12.2 5 M8 4.6 L8.2 6.4 M5 5.4 L5.2 7" stroke={GAP} stroke-width="0.5" />
      <path d="M-2 -7.4 C-10 -9 -16 -15 -14 -24 C-13 -27 -10 -28 -8 -26 C-11 -24 -11 -19 -8 -15 C-6 -12 -3 -11 1 -10.4 Z" fill={u('horn')} stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
      <path d="M-4 -9.6 L-6 -11 M-7 -12.6 L-9.4 -13.6 M-9.6 -16.4 L-12 -16.8" stroke={LINE} stroke-width="0.4" opacity="0.7" />
    </g>

    <!-- near wheel on the axle end, bladed hub -->
    <g transform="translate({NEAR.x} {NEAR.y})">
      {@render wheelArt(nearWheel, NEAR.r, false)}
      <path d="M6 -2 L22 -3.6 C27 -2.6 30 0 31 2.6 C25 1.4 17 2 6 2 Z" fill={u('blade')} stroke={LINE} stroke-width="0.6" />
    </g>
    {#if scenery}
    <!-- foreground rock lip with cracks -->
    <path d="M-30 176 C10 172 40 178 80 176 C120 174 150 178 192 172 L192 190 L-30 190 Z" fill="#070404" />
    <path d="M14 178 L26 175 L36 179 M128 177 L140 174 L150 178" fill="none" stroke="#ff8a4a" stroke-width="0.9" stroke-linecap="round" />
    {/if}
  </g>
{/if}

<style>
  .spin.on {
    animation: spin 1.1s linear infinite;
  }
  .embers circle {
    animation: rise 2.6s ease-out infinite;
  }
  .flames path {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    animation: flick 0.45s ease-in-out infinite alternate;
  }
  .banner {
    transform-box: fill-box;
    transform-origin: 100% 0;
    animation: wave 1.8s ease-in-out infinite alternate;
  }
  .mane path {
    transform-box: fill-box;
    transform-origin: 100% 50%;
    animation: blaze 0.9s ease-in-out infinite alternate;
  }
  .eye {
    animation: flicker 1.3s ease-in-out infinite alternate;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @keyframes rise {
    from {
      transform: translateY(0);
      opacity: 1;
    }
    to {
      transform: translateY(-16px);
      opacity: 0;
    }
  }
  @keyframes flick {
    to {
      transform: scale(0.85, 1.18);
    }
  }
  @keyframes wave {
    to {
      transform: skewY(-4deg) scaleX(0.94);
    }
  }
  @keyframes flicker {
    to {
      opacity: 0.55;
    }
  }
  @keyframes blaze {
    to {
      transform: scale(1.08, 0.9);
      opacity: 0.7;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spin.on,
    .embers circle,
    .flames path,
    .banner,
    .mane path,
    .eye {
      animation: none;
    }
  }
</style>
