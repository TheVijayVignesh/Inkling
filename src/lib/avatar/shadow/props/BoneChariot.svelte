<script lang="ts">
  // Maledictus's mount: a two-wheeled war chariot of bone standing in hell, side-on like Shadow (facing right). No
  // horses: the yoke pole ends in a horned skull with burning eyes, and spectral flame reins run back to the car. The
  // car: a footboard of lashed bones, near and far spoked wheels (the far one behind and darker), a bladed hub, a curved
  // front guard with a horned skull boss, rib-and-femur side rails with spikes and hanging chains, a ragged banner on a
  // bone pole at the back. The scene fills the frame: a red horizon glow, jagged peaks, black rock curving up at the
  // sides, glowing lava cracks, rising embers and ash. Fighting and victory (and attacks: `flare`) make flames leap from
  // the cracks and the wheels spin; at rest the embers dim and a bone seat holds the lounging Shadow. Two layers: `back`
  // (scene, far wheel, car floor, pole) and `front` (near rail, guard, near wheel, foreground rock), so Shadow stands in
  // the car. Still with reduced motion. Scene coordinates; Shadow's feet land on the footboard (y 126).
  import type { MascotPose } from '../../../home/model';
  import { tube, edge, fmt } from './shape';

  let { pose = 'idle', layer = 'back', flare = false }: { pose?: MascotPose; layer?: 'back' | 'front'; flare?: boolean } = $props();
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

  // Wheels: rim ring, eight bone spokes, a hub with a blade. Drawn at 0,0 (they spin about it).
  const SPOKES = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  const wheel = (r: number) => ({
    rim: `M${r} 0 A${r} ${r} 0 1 0 ${-r} 0 A${r} ${r} 0 1 0 ${r} 0 Z M${r - 4} 0 A${r - 4} ${r - 4} 0 1 1 ${-(r - 4)} 0 A${r - 4} ${r - 4} 0 1 1 ${r - 4} 0 Z`,
    spokes: SPOKES.map((a) => femur(Math.cos(a) * 4.6, Math.sin(a) * 4.6, Math.cos(a) * (r - 4.6), Math.sin(a) * (r - 4.6), 1.3)).join(' '),
    studs: Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return `M${fmt(c * r - s * 1.6, s * r + c * 1.6)} L${fmt(c * (r + 2.6), s * (r + 2.6))} L${fmt(c * r + s * 1.6, s * r - c * 1.6)} Z`;
    }).join(' '),
    joints: SPOKES.map((a) => `M${fmt(Math.cos(a) * (r - 2) + 1.2, Math.sin(a) * (r - 2))} a1.2 1.2 0 1 0 0.01 0`).join(' '),
  });
  const NEAR = { x: 66, y: 142, r: 19.5 };
  const FAR = { x: 82, y: 140.5, r: 18.5 };
  const nearWheel = wheel(NEAR.r);
  const farWheel = wheel(FAR.r);

  // The car's near side: five ribs from the footboard up to the top rail, curving forward.
  const NEAR_RIBS = [46, 58, 70, 82, 94].map((x) => rib([[x, 126], [x + 2.5, 114], [x + 2, 102]], 1.9));
  const FAR_RIBS = [50, 62, 74, 86, 98].map((x) => rib([[x, 124], [x + 2.5, 112], [x + 2, 100]], 1.6));
  // The front guard: ribs fanning up from the front of the floor to a curved crest.
  const GUARD = [
    rib([[106, 128], [114, 116], [117, 102], [112, 90]], 2.4),
    rib([[103, 127], [109, 116], [111, 104], [107, 94]], 1.8),
  ];
  const BANNER_POLE = rib([[40, 128], [39, 92], [36, 50]], 2);
  const POLE = rib([[110, 132], [132, 128], [148, 121], [154, 116]], 2.4);
  const CHAIN = (x1: number, x2: number, sag: number) => {
    const n = 7;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const x = x1 + (x2 - x1) * t;
      const y = 101 + 4 * sag * t * (1 - t);
      return { x, y, a: (Math.atan2(4 * sag * (1 - 2 * t), x2 - x1) * 180) / Math.PI, v: i % 2 === 1 };
    });
  };
  const CHAINS = [CHAIN(47, 71, 6), CHAIN(71, 95, 5)];
  const SPIKES = [44, 56, 68, 80, 92, 102].map((x) => `M${x - 1.6} 99 L${x - 3} 91 L${x + 1.6} 98.4 Z`).join(' ');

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
      <linearGradient id="{uid}-blade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f2f5f8" />
        <stop offset="1" stop-color="#6b7480" />
      </linearGradient>
    </defs>
{/snippet}

{#snippet wheelArt(W: ReturnType<typeof wheel>, r: number, far: boolean)}
  <g class="spin" class:on={hot}>
    <path d={W.spokes} fill={far ? '#8f8166' : u('bone')} stroke={LINE} stroke-width="0.5" />
    <path d={W.studs} fill={far ? '#7c6f56' : u('bone')} stroke={LINE} stroke-width="0.5" stroke-linejoin="round" />
    <path d={W.rim} fill={far ? '#8f8166' : u('bone')} fill-rule="evenodd" stroke={LINE} stroke-width="0.8" />
    <path d={W.joints} fill={LINE} opacity="0.55" />
    <circle r={r - 2} fill="none" stroke={far ? '#5e5442' : '#fff8e6'} stroke-width="0.5" stroke-dasharray="3 2" opacity="0.6" />
    <circle r="5" fill={u('iron')} stroke={LINE} stroke-width="0.7" />
    <circle r="1.8" fill={far ? '#7a2a10' : EMBER} />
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

    <!-- ragged banner on a bone pole at the back of the car -->
    {@render bones([BANNER_POLE], false)}
    <path class="banner" d="M37 54 C28 52 18 56 6 52 L9 60 L2 64 L10 70 L4 78 C16 78 26 74 36 78 Z" fill={u('banner')} stroke="#2a0306" stroke-width="0.7" stroke-linejoin="round" />
    <path d="M22 60 C19 62 19 67 22 68 C25 69 27 66 25 64" fill="none" stroke="#ffb347" stroke-width="0.9" stroke-linecap="round" opacity="0.85" />
    <path d="M33 50 C31 46 33 43 36 42 C39 43 40 46 38 50 Z" fill={u('bone')} stroke={LINE} stroke-width="0.6" />

    <!-- far wheel and far rail, in shade -->
    <g transform="translate({FAR.x} {FAR.y})">{@render wheelArt(farWheel, FAR.r, true)}</g>
    {@render bones(FAR_RIBS, true)}
    <path d={femur(46, 100, 104, 98, 2)} fill="#7f735b" stroke={LINE} stroke-width="0.5" />

    <!-- yoke pole, spectral flame reins, horned skull with burning eyes -->
    {@render bones([POLE], false)}
    <path class="reins" d="M114 94 C124 86 134 96 142 92 C148 90 152 96 156 102" fill="none" stroke="#ff6a2a" stroke-width="2.2" stroke-linecap="round" opacity="0.45" />
    <path class="reins" d="M114 94 C124 86 134 96 142 92 C148 90 152 96 156 102" fill="none" stroke={HOT} stroke-width="0.8" stroke-linecap="round" stroke-dasharray="3 2" />
    <g transform="translate(155 113)">
      <path d="M0 -7 C-4 -13 -4 -20 1 -25 C0.4 -19 2 -14 5 -10 Z" fill="#8a7d62" stroke={LINE} stroke-width="0.5" stroke-linejoin="round" />
      <!-- beast skull: domed cranium, long muzzle, nasal pit, teeth, a hanging jaw -->
      <path d="M-3 6 L8 6.4 L13 8 L5 10.6 L-2 9.6 Z" fill="#c9b892" stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
      <path d="M-8 -1 C-8 -9 -1 -11.4 5 -9.6 C9 -8.4 12 -6 15 -4.4 C17 -3.2 17.6 -1 16.4 1 L14 3.4 L11 3.4 L9.6 5.4 L3 6.4 L1 9 L-4 9 L-5 5 C-7 4 -8 2 -8 -1 Z" fill={u('bone')} stroke={LINE} stroke-width="0.7" stroke-linejoin="round" />
      <path d="M-5 -6 C-1 -9.6 6 -9.4 11 -6" fill="none" stroke="#fffaee" stroke-width="0.7" opacity="0.8" />
      <circle cx="1.6" cy="-3.6" r="5" fill={u('eye')} opacity={dim ? 0.4 : 1} />
      <path d="M-1 -4.6 C0.6 -6 3.6 -5.8 4.4 -3.6 C3 -2 0.4 -2 -1 -4.6 Z" fill={GAP} />
      <circle cx="1.8" cy="-4" r="1" fill={dim ? '#a8401a' : HOT} />
      <path d="M12.6 -2.4 C13.6 -3 14.8 -2.4 14.6 -1.2 C13.8 -0.8 13 -1.2 12.6 -2.4 Z" fill={GAP} />
      <path d="M10 3.4 L10.4 5.4 M12 3.4 L12.2 5 M8 4.6 L8.2 6.4 M5 5.4 L5.2 7" stroke={GAP} stroke-width="0.5" />
      <path d="M-2 -7.4 C-10 -9 -16 -15 -14 -24 C-13 -27 -10 -28 -8 -26 C-11 -24 -11 -19 -8 -15 C-6 -12 -3 -11 1 -10.4 Z" fill={u('horn')} stroke={LINE} stroke-width="0.6" stroke-linejoin="round" />
      <path d="M-4 -9.6 L-6 -11 M-7 -12.6 L-9.4 -13.6 M-9.6 -16.4 L-12 -16.8" stroke={LINE} stroke-width="0.4" opacity="0.7" />
    </g>

    <!-- footboard: three bones lashed side by side -->
    <path d={femur(38, 126.5, 114, 126.5, 2.2)} fill={u('bone')} stroke={LINE} stroke-width="0.6" />
    <path d={femur(40, 130.6, 112, 130.6, 2)} fill={u('bone')} stroke={LINE} stroke-width="0.6" />
    <path d="M52 124 L52 133 M76 124 L76 133 M100 124 L100 133" stroke="#5a2a14" stroke-width="2" />
    <path d="M52 124 L52 133 M76 124 L76 133 M100 124 L100 133" stroke="#9a5a2a" stroke-width="0.8" stroke-dasharray="1 1" />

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
    <!-- near rail: ribs, top femur with spikes, hanging chains -->
    {@render bones(NEAR_RIBS, false)}
    <path d={SPIKES} fill={u('horn')} stroke={LINE} stroke-width="0.5" stroke-linejoin="round" />
    <path d={femur(42, 101, 104, 99, 2.4)} fill={u('bone')} stroke={LINE} stroke-width="0.6" />
    {#each CHAINS as C}
      {#each C as l}
        <ellipse cx={l.x} cy={l.y} rx={l.v ? 0.9 : 2} ry={l.v ? 1.5 : 1.1} transform="rotate({l.a.toFixed(1)} {l.x.toFixed(1)} {l.y.toFixed(1)})" fill="none" stroke="#4a4552" stroke-width="0.9" />
      {/each}
    {/each}
    <!-- front guard with a horned skull boss -->
    {@render bones(GUARD, false)}
    <g transform="translate(113 108)">
      <path d="M-3 -5 C-8 -9 -9 -15 -5 -19 C-5 -14 -3 -10 0 -8 Z M4 -5 C9 -8 12 -13 10 -18 C9 -14 7 -10 4 -8 Z" fill={u('horn')} stroke={LINE} stroke-width="0.5" />
      <path d="M-5 -1 C-5 -8 6 -8 6 -1 C6 2 5 4 3.6 4.6 L3.6 7.6 L-2.6 7.6 L-2.6 4.6 C-4 4 -5 2 -5 -1 Z" fill={u('bone')} stroke={LINE} stroke-width="0.7" />
      <circle cx="-1.4" cy="-1" r="1.5" fill={GAP} /><circle cx="2.6" cy="-1" r="1.5" fill={GAP} />
      <circle cx="-1.4" cy="-1" r="0.7" fill={EMBER} /><circle cx="2.6" cy="-1" r="0.7" fill={EMBER} />
      <path d="M-1 7.6 L-1 5.6 M0.6 7.6 L0.6 5.6 M2.2 7.6 L2.2 5.6" stroke={GAP} stroke-width="0.5" />
    </g>
    <!-- near wheel, bladed hub -->
    <g transform="translate({NEAR.x} {NEAR.y})">
      {@render wheelArt(nearWheel, NEAR.r, false)}
      <path d="M4 -1.6 L18 -3 C22 -2 24 0 25 2 C20 1 14 1.6 4 1.6 Z" fill={u('blade')} stroke={LINE} stroke-width="0.5" />
    </g>
    <!-- foreground rock lip with cracks -->
    <path d="M-30 176 C10 172 40 178 80 176 C120 174 150 178 192 172 L192 190 L-30 190 Z" fill="#070404" />
    <path d="M14 178 L26 175 L36 179 M128 177 L140 174 L150 178" fill="none" stroke="#ff8a4a" stroke-width="0.9" stroke-linecap="round" />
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
  .reins {
    animation: flicker 0.8s ease-in-out infinite alternate;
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
      opacity: 0.35;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spin.on,
    .embers circle,
    .flames path,
    .banner,
    .reins {
      animation: none;
    }
  }
</style>
