<script lang="ts">
  // Azure Sovereign's mount: a great eastern river dragon, side-on like Shadow (facing right). Its thick, muscular body
  // lies in a coil: the lower loop runs along the river, turns up at the left and comes back as a broad, flat back that
  // Shadow stands on, then rises at the right into the neck and head. Overlapping azure scales with pale rims, cream
  // belly plates on the inside of the coil, a gold dorsal ridge and mane, four-clawed legs gripping the coil, a tapering
  // tail with a gold tuft. The head: heavy brow, angry amber slit eye, long upturned snout with a curl and a flared
  // nostril, fangs and a jaw that really opens, branching antlers, a flowing mane, beard, cheek fins and long whiskers.
  // Per pose the neck and head change (watchful, looking back at Shadow, roaring, roaring at the sky, asleep on the
  // coil). River shimmer and mist below. Drawn in two layers (`back` behind Shadow, `front` over it). Still with reduced
  // motion. Scene coordinates of the shared 160 × 180 viewBox; Shadow's feet land on the flat of the back (y ≈ 137).
  import type { MascotPose } from '../../../home/model';
  import { tube, band, edge, off, slice, rot, fmt, type Sample } from './shape';

  // `scenery` is unused here (only the chariot carries a backdrop); declared so every mount takes the same props.
  let { pose = 'idle', layer = 'back', flare = false }: { pose?: MascotPose; layer?: 'back' | 'front'; flare?: boolean; scenery?: boolean } = $props();
  const uid = $props.id();
  const u = (n: string) => `url(#${uid}-${n})`;

  const OUT = '#071f36';
  const SHADE = '#0b2c58';
  const RIM = '#d6f0ff';
  const BELLY = '#f3e5bf';
  const SEAM = '#9c7c3e';
  const GOLD_D = '#6e4709';
  const MOUTH = '#4a0a14';
  const TOOTH = '#fbf3df';

  interface Head {
    /** Last neck points (after the base of the neck at the right end of the back). */
    neck: [number, number][];
    neckW: number[];
    at: [number, number];
    rot: number;
    /** Faces back toward Shadow. */
    flip: boolean;
    jaw: number;
    asleep: boolean;
    /** Whiskers streaming straight back (rearing). */
    stream: boolean;
    mane: number;
  }
  const HEADS: Record<MascotPose, Head> = {
    idle: { neck: [[134, 143], [140, 131], [137, 120]], neckW: [13, 12, 11], at: [133, 114], rot: -6, flip: false, jaw: 6, asleep: false, stream: false, mane: 1 },
    thinking: { neck: [[136, 143], [148, 132], [151, 118]], neckW: [13, 12, 11], at: [150, 109], rot: -28, flip: true, jaw: 0, asleep: false, stream: false, mane: 0.9 },
    fighting: { neck: [[134, 141], [142, 127], [140, 111]], neckW: [13, 12, 11], at: [137, 104], rot: -16, flip: false, jaw: 26, asleep: false, stream: false, mane: 1.35 },
    cheering: { neck: [[134, 139], [148, 120], [150, 96], [145, 82]], neckW: [13, 12.2, 11.4, 10.6], at: [143, 76], rot: -62, flip: false, jaw: 32, asleep: false, stream: true, mane: 1.45 },
    sleeping: { neck: [[134, 152], [136, 160], [130, 166]], neckW: [13, 12, 11], at: [126, 163], rot: 4, flip: false, jaw: 0, asleep: true, stream: false, mane: 0.8 },
  };

  /** Attacking: the dragon roars with its mane up. */
  const h = $derived(flare ? { ...HEADS[pose], jaw: Math.max(HEADS[pose].jaw, 32), mane: 1.5 } : HEADS[pose]);

  // The body, tail tip to the base of the neck, then the neck for this pose. The tail rises from the river at the
  // left, the body dives under (hidden by the water in front) and surfaces as the broad, flat back Shadow stands on.
  const BODY: [number, number][] = [[10, 103], [2, 117], [-1, 135], [3, 155], [10, 174], [20, 192], [32, 192], [38, 173], [46, 157], [62, 152.5], [90, 153], [112, 152], [126, 148]];
  const BODY_W = [1.6, 4.4, 7.6, 10.4, 12, 13, 13.6, 14.4, 15.4, 16, 16, 15.4, 14.6];
  const body = $derived(tube([...BODY, ...h.neck], [...BODY_W, ...h.neckW], 120));
  /** Gold tuft at the tail tip: flame locks fanned back from it. */
  const TUFT = [
    [[11, 104], [14, 94], [10, 84], [14, 76]],
    [[10, 104], [6, 94], [-2, 88], [-4, 80]],
    [[11, 105], [18, 99], [24, 90], [24, 82]],
    [[9, 106], [2, 104], [-6, 100], [-12, 98]],
  ].map((L) => tube(L as [number, number][], [3.6, 3, 1.8, 0.2], 14).d);
  /** One stretch of the body: outline, scales, shading, belly plates, rim light. */
  function hide(S: Sample[], w: (s: Sample) => number, capA: boolean) {
    const caps = capA;
    return {
      outline: band(S, (s) => -w(s) - 0.9, (s) => w(s) + 0.9, caps),
      fill: band(S, (s) => -w(s), w, caps),
      shade: band(S, (s) => 0.02 * w(s), (s) => 0.5 * w(s)),
      light: band(S, (s) => -0.86 * w(s), (s) => -0.34 * w(s)),
      belly: band(S, (s) => 0.44 * w(s), (s) => 0.97 * w(s)),
      bellyShade: band(S, (s) => 0.78 * w(s), (s) => 0.97 * w(s)),
      seams: S.filter((_, i) => i % 2 === 0)
        .map((s) => `M${fmt(...off(s, 0.46 * w(s)))} L${fmt(...off(s, 0.95 * w(s)))}`)
        .join(' '),
      rim: edge(S, (s) => -0.84 * w(s)),
    };
  }
  const skin = $derived(hide(body.S, body.w, true));

  /** Swept-back fins along the dorsal edge (toward the tail), on stretches [a, b] of the body. */
  function fins(S: Sample[], w: (s: Sample) => number, ranges: [number, number, number][]): string {
    let d = '';
    for (const [a, b, hgt] of ranges) {
      const R = slice(S, a, b);
      for (let i = 0; i + 3 < R.length; i += 3) {
        const s = R[i];
        const e = R[i + 3];
        const b1 = off(s, -w(s) + 1.5);
        const b2 = off(e, -w(e) + 1.5);
        const k = hgt * (0.75 + 0.25 * Math.sin(i));
        const tip = off(s, -w(s) - k);
        const tx = tip[0] - s.tx * k * 0.8;
        const ty = tip[1] - s.ty * k * 0.8;
        const c = off(e, -w(e) - k * 0.35);
        d += `M${fmt(...b1)} Q${fmt(tip[0], tip[1])} ${fmt(tx, ty)} Q${fmt(...c)} ${fmt(...b2)} Z `;
      }
    }
    return d;
  }
  const ridge = $derived(fins(body.S, body.w, [[0.03, 0.3, 6], [0.5, 0.58, 6], [0.58, 0.82, 3]]));
  const mane = $derived(fins(body.S, body.w, [[0.84, 1, 8.5 * h.mane]]));

  // Legs: [shoulder/hip, elbow/knee, wrist/ankle] and the direction the claws grip.
  const LEGS = {
    farFore: { pts: [[128, 156], [142, 166], [154, 162]] as [number, number][], claw: -10 },
    farHind: { pts: [[44, 158], [34, 166], [30, 174]] as [number, number][], claw: 60 },
    nearFore: { pts: [[118, 160], [132, 168], [144, 160]] as [number, number][], claw: -24 },
    nearHind: { pts: [[52, 160], [66, 168], [60, 175]] as [number, number][], claw: 20 },
  };
  function leg(pts: [number, number][], claw: number) {
    const t = tube(pts, [6.4, 5, 3.6], 16);
    const [x, y] = pts[pts.length - 1];
    // Four claws fanned around the grip direction, hooking down over the coil.
    const claws = [-40, -14, 12, 38].map((a, i) => {
      const r = ((claw + a) * Math.PI) / 180;
      const L = i === 0 ? 6 : 8.4;
      const bx = x + Math.cos(r) * 2.6;
      const by = y + Math.sin(r) * 2.6;
      const tx = x + Math.cos(r) * L;
      const ty = y + Math.sin(r) * L;
      const hx = tx + Math.cos(r + 1.6) * 2.4;
      const hy = ty + Math.sin(r + 1.6) * 2.4;
      const nx = -Math.sin(r) * 1.7;
      const ny = Math.cos(r) * 1.7;
      return `M${fmt(bx - nx, by - ny)} Q${fmt(tx - nx * 0.4, ty - ny * 0.4)} ${fmt(hx, hy)} Q${fmt(tx + nx * 0.2, ty + ny * 0.2)} ${fmt(bx + nx, by + ny)} Z`;
    });
    // Gold flame tuft trailing from the elbow/knee.
    const [ex, ey] = pts[1];
    const tuft = `M${fmt(ex - 2, ey - 3)} C${fmt(ex - 8, ey - 2)} ${fmt(ex - 12, ey + 2)} ${fmt(ex - 15, ey + 1)} C${fmt(ex - 11, ey + 4)} ${fmt(ex - 9, ey + 5)} ${fmt(ex - 12, ey + 8)} C${fmt(ex - 6, ey + 7)} ${fmt(ex - 3, ey + 5)} ${fmt(ex + 1, ey + 3)} Z`;
    return { d: t.d, light: band(t.S, (s) => -t.w(s) * 0.8, (s) => -t.w(s) * 0.2), claws: claws.join(' '), x, y, tuft };
  }
  const legs = Object.fromEntries(Object.entries(LEGS).map(([k, v]) => [k, leg(v.pts, v.claw)])) as Record<keyof typeof LEGS, ReturnType<typeof leg>>;

  // Head-local drawing (facing +x, jaw hinge near 0,3), scaled to the body.
  const HEAD_SCALE = 1.05;
  const HINGE: [number, number] = [-4, 3];
  const SKULL =
    'M-12 -1 C-13.5 -9 -7 -15.5 2 -15.5 C8 -15.5 12 -13.5 18 -12.4 C24 -11.4 28 -9.6 32 -9.6 C35.5 -9.6 37.5 -13.6 41.5 -13.6 C45.6 -13.6 48.4 -10 47.6 -6.4 C47.2 -3.4 44.6 -1.6 41.4 -1.4 L30 -0.4 L14 1 L4 2.6 C0 3.6 -7 4.4 -12 -1 Z';
  const JAW = 'M-7 2.2 L6 3.6 L22 3 L38 1.6 C41 1.6 42.4 3 41.6 5 C37 9 25 11.4 13 11.4 C3 11.4 -5 9.6 -9 5.6 Z';
  const mouth = $derived.by(() => {
    const lip = rot([40, 2.4], HINGE, h.jaw);
    const chin = rot([8, 6], HINGE, h.jaw);
    return `M${fmt(...HINGE)} L41 -1.6 L${fmt(...lip)} L${fmt(...chin)} Z`;
  });
  const tongue = $derived.by(() => {
    const a = rot([10, 5], HINGE, h.jaw * 0.7);
    const b = rot([30, 4.4], HINGE, h.jaw * 0.75);
    const c = rot([37, 1.5], HINGE, h.jaw * 0.6);
    return `M${fmt(...a)} Q${fmt(...b)} ${fmt(...c)} L${fmt(c[0] - 1, c[1] + 2.4)} Q${fmt(b[0], b[1] + 3)} ${fmt(a[0], a[1] + 3.4)} Z`;
  });
  const LOCKS: [number, number][][] = [
    [[-4, -12], [-16, -17], [-28, -14], [-40, -19]],
    [[-8, -7], [-20, -9], [-31, -5], [-43, -9]],
    [[-9, -1], [-21, 0], [-33, 5], [-44, 2]],
    [[-8, 4], [-18, 8], [-27, 15], [-38, 16]],
    [[-5, 8], [-12, 14], [-16, 22], [-26, 27]],
  ];
  const locks = $derived(
    LOCKS.map((L) => {
      const [x0, y0] = L[0];
      const pts = L.map(([x, y], i) => [x0 + (x - x0) * (0.85 + 0.15 * h.mane), y0 + (y - y0) * h.mane + (i ? (h.mane - 1) * -4 : 0)] as [number, number]);
      const t = tube(pts, [3.6, 3.2, 2.2, 0.3], 18);
      return { d: t.d, vein: edge(t.S, () => 0) };
    }),
  );
  const ANTLER = [
    tube([[3, -14], [0, -24], [-5, -33], [-13, -40], [-22, -42]], [2.9, 2.5, 2, 1.3, 0.5], 22),
    tube([[0, -24], [6, -30], [7, -37]], [1.6, 1.1, 0.4], 10),
    tube([[-5, -33], [-2, -42], [-5, -48]], [1.4, 1, 0.35], 10),
    tube([[-13, -40], [-14, -48], [-19, -52]], [1.2, 0.9, 0.3], 10),
  ];


  const WHISKER_HANG: [number, number][][] = [
    [[41, -2.5], [49, 4], [45, 14], [31, 20], [15, 21], [1, 28], [-8, 26]],
    [[37, -1.5], [41, 7], [33, 14], [20, 15], [8, 20]],
  ];
  const WHISKER_STREAM: [number, number][][] = [
    [[41, -2.5], [36, -12], [20, -17], [4, -15], [-14, -20], [-30, -16]],
    [[37, -1.5], [30, -6], [16, -8], [2, -5], [-12, -8]],
  ];
  const whiskers = $derived((h.stream ? WHISKER_STREAM : WHISKER_HANG).map((W, i) => tube(W, W.map((_, k) => (i ? 1.1 : 1.35) * (1 - k / W.length) + 0.15), 26).d));
  const BEARD = 'M10 10 C8 16 9 22 12 27 C12.6 22 14.4 19 16.6 16 C15.4 21 16.4 25 19 28 C19.4 22 21 18 23.4 14 C20 13.6 16 12.4 10 10 Z';
  const CHEEK = 'M-5 0 C-11 -3.4 -17 -2.4 -24 -5.2 L-19 0.6 L-27.4 3 L-19 6 L-25.4 11.4 C-16 10.6 -10 8.4 -4.6 6.4 Z';
  const headT = $derived(`translate(${h.at[0]} ${h.at[1]}) scale(${h.flip ? -HEAD_SCALE : HEAD_SCALE} ${HEAD_SCALE}) rotate(${h.rot})`);
</script>

{#snippet hideOf(H: ReturnType<typeof hide>)}
  <path d={H.outline} fill={OUT} />
  <path d={H.fill} fill={u('scales')} />
  <path d={H.light} fill="#7cc6ff" opacity="0.28" />
  <path d={H.shade} fill={SHADE} opacity="0.38" />
  <path d={H.belly} fill={BELLY} />
  <path d={H.bellyShade} fill="#c9a964" opacity="0.55" />
  <path d={H.seams} fill="none" stroke={SEAM} stroke-width="0.7" stroke-linecap="round" />
  <path d={H.rim} fill="none" stroke={RIM} stroke-width="0.9" stroke-linecap="round" opacity="0.7" />
{/snippet}

{#snippet limb(L: ReturnType<typeof leg>, far: boolean)}
  <g>
    <path d={L.tuft} fill={u('gold')} stroke={GOLD_D} stroke-width="0.5" stroke-linejoin="round" />
    <path d={L.d} fill={u('scales')} stroke={OUT} stroke-width="1.1" stroke-linejoin="round" />
    <path d={L.d} fill={SHADE} opacity={far ? 0.55 : 0.28} />
    <path d={L.light} fill="#9fd6ff" opacity={far ? 0.12 : 0.32} />
    <path d={L.claws} fill={far ? '#a89770' : u('claw')} stroke={OUT} stroke-width="0.5" stroke-linejoin="round" />
    {#if far}<path d={L.tuft} fill="#000" opacity="0.35" />{/if}
  </g>
{/snippet}

{#if layer === 'back'}
  <g class="dragon" data-pose={pose} class:flare>
    <defs>
      <!-- Overlapping scales, each with a pale lower rim. -->
      <pattern id="{uid}-scales" width="8" height="6" patternUnits="userSpaceOnUse" patternTransform="scale(0.7)">
        <rect width="8" height="6" fill="#1a5698" />
        <path d="M0 0 a4 4.4 0 0 0 8 0" fill="#2a79c9" stroke="#0b305c" stroke-width="0.6" />
        <path d="M1.4 0.6 a2.6 2.8 0 0 0 5.2 0" fill="none" stroke="#8fd0ff" stroke-width="0.5" opacity="0.75" />
        <path d="M-4 3 a4 4.4 0 0 0 8 0 M4 3 a4 4.4 0 0 0 8 0" fill="#2f84d6" stroke="#0b305c" stroke-width="0.6" />
        <path d="M-2.6 3.6 a2.6 2.8 0 0 0 5.2 0 M5.4 3.6 a2.6 2.8 0 0 0 5.2 0" fill="none" stroke="#a6dcff" stroke-width="0.5" opacity="0.75" />
      </pattern>
      <linearGradient id="{uid}-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff1b8" />
        <stop offset="0.4" stop-color="#eab73c" />
        <stop offset="1" stop-color="#9a6410" />
      </linearGradient>
      <linearGradient id="{uid}-head" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5db0f0" />
        <stop offset="0.45" stop-color="#2a76c6" />
        <stop offset="1" stop-color="#123f78" />
      </linearGradient>
      <pattern id="{uid}-fine" width="5" height="4" patternUnits="userSpaceOnUse" patternTransform="scale(0.55)">
        <path d="M0 0 a2.5 2.6 0 0 0 5 0 M-2.5 2 a2.5 2.6 0 0 0 5 0 M2.5 2 a2.5 2.6 0 0 0 5 0" fill="none" stroke="#0b305c" stroke-width="0.5" />
        <path d="M0.8 0.5 a1.7 1.7 0 0 0 3.4 0" fill="none" stroke="#bfe6ff" stroke-width="0.4" />
      </pattern>
      <linearGradient id="{uid}-antler" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#b9821f" />
        <stop offset="0.5" stop-color="#f2c55a" />
        <stop offset="1" stop-color="#fff4cc" />
      </linearGradient>
      <linearGradient id="{uid}-claw" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff8e4" />
        <stop offset="1" stop-color="#b9a36e" />
      </linearGradient>
      <radialGradient id="{uid}-eye">
        <stop offset="0" stop-color="#ffd25a" stop-opacity="0.95" />
        <stop offset="1" stop-color="#ff8a00" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="{uid}-river" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5fb4ea" stop-opacity="0" />
        <stop offset="0.35" stop-color="#3d8fd0" stop-opacity="0.55" />
        <stop offset="1" stop-color="#1b4f8a" stop-opacity="0.8" />
      </linearGradient>
    </defs>

    <!-- the river under the coil: shimmer and ripples -->
    <ellipse cx="80" cy="177" rx="96" ry="9" fill={u('river')} />
    <g fill="none" stroke="#cdeeff" stroke-linecap="round" opacity="0.7" class="ripples">
      <path d="M-6 175 q8 -2 16 0 M30 178 q10 -2 20 0 M78 176 q9 -2 18 0 M120 178 q10 -2 20 0 M150 175 q6 -1.6 12 0" stroke-width="0.9" />
    </g>
    <!-- mist behind -->
    <g class="mist" fill="#eef9ff" opacity="0.55">
      <ellipse cx="-2" cy="166" rx="14" ry="7" />
      <ellipse cx="166" cy="164" rx="12" ry="8" />
    </g>

    {@render limb(legs.farHind, true)}
    {@render limb(legs.farFore, true)}

    <!-- body and neck -->
    <path d={ridge} fill={u('gold')} stroke={GOLD_D} stroke-width="0.5" stroke-linejoin="round" />
    <path d={mane} fill={u('gold')} stroke={GOLD_D} stroke-width="0.5" stroke-linejoin="round" />
    {@render hideOf(skin)}
    <!-- tail tuft: gold flame locks fanned from the tip -->
    <g class="tuft">
      {#each TUFT as T}<path d={T} fill={u('gold')} stroke={GOLD_D} stroke-width="0.5" stroke-linejoin="round" />{/each}
    </g>

    {@render limb(legs.nearHind, false)}
    {@render limb(legs.nearFore, false)}

    <!-- head -->
    <g transform={headT}>
      <!-- far antler and far whisker behind everything -->
      <g transform="translate(6 1) rotate(-6)">
        {#each ANTLER as A}<path d={A.d} fill="#9a6a1c" stroke={GOLD_D} stroke-width="0.5" />{/each}
      </g>
      <path d={whiskers[1]} fill="#a8741c" stroke={GOLD_D} stroke-width="0.4" />
      <!-- flowing mane -->
      {#each locks as L, i}
        <path d={L.d} fill={i % 2 ? '#2f84d6' : u('gold')} stroke={i % 2 ? OUT : GOLD_D} stroke-width="0.6" stroke-linejoin="round" />
        <path d={L.vein} fill="none" stroke={i % 2 ? '#9fd6ff' : '#fff1b8'} stroke-width="0.5" opacity="0.7" />
      {/each}
      {#each ANTLER as A}<path d={A.d} fill={u('antler')} stroke={GOLD_D} stroke-width="0.6" />{/each}
      <path d={CHEEK} fill="#5fb0ef" stroke={OUT} stroke-width="0.8" stroke-linejoin="round" />
      <path d="M-6 1.6 L-20 0 M-6 3.4 L-21 6.4 M-6 5 L-18 9.6" fill="none" stroke="#1b5799" stroke-width="0.6" />

      <!-- mouth interior, behind the jaws -->
      <path d={mouth} fill={MOUTH} />
      {#if h.jaw > 4}<path d={tongue} fill="#d9546b" stroke="#7a1d2a" stroke-width="0.4" />{/if}

      <!-- lower jaw -->
      <g transform="rotate({h.jaw} {HINGE[0]} {HINGE[1]})">
        <path d={BEARD} fill={u('gold')} stroke={GOLD_D} stroke-width="0.5" stroke-linejoin="round" />
        <path d="M11 4 L12.4 0.6 L13.8 4 Z M18 3.8 L19.2 0.8 L20.4 3.8 Z M25 3.4 L26.2 0.4 L27.4 3.4 Z M31.6 2.8 L33 -1.6 L34.4 2.6 Z" fill={TOOTH} stroke="#8c7d5a" stroke-width="0.3" />
        <path d={JAW} fill={u('head')} stroke={OUT} stroke-width="1" stroke-linejoin="round" />
        <path d={JAW} fill={u('fine')} opacity="0.6" />
        <path d="M-4 8 C6 11 26 10.4 40 4.4 L41.4 5 C37 9 25 11.4 13 11.4 C3 11.4 -5 9.6 -9 5.6 Z" fill={BELLY} stroke={OUT} stroke-width="0.5" />
        <path d="M6 9.6 L7 11.2 M14 10.2 L14.6 11.4 M22 9.6 L22.6 10.8 M30 8 L30.6 9.4" stroke={SEAM} stroke-width="0.5" />
      </g>

      <!-- upper fangs -->
      <path d="M9 1.4 L10 4 L11 1.2 Z M15 0.8 L16.4 6 L17.8 0.6 Z M21 0.4 L22 3.2 L23 0.2 Z M27 -0.2 L28 2.6 L29 -0.3 Z M34.6 -0.6 L36.2 6.4 L37.8 -0.8 Z" fill={TOOTH} stroke="#8c7d5a" stroke-width="0.3" stroke-linejoin="round" />
      <!-- skull and snout -->
      <path d={SKULL} fill={u('head')} stroke={OUT} stroke-width="1.1" stroke-linejoin="round" />
      <path d={SKULL} fill={u('fine')} opacity="0.75" />
      <path d="M-9 -6 C-6 -13 4 -15 12 -13.4 C20 -11.8 28 -9 38 -11.6" fill="none" stroke="#8fd0ff" stroke-width="2.2" stroke-linecap="round" opacity="0.4" />
      <path d="M-10 -1 C-4 3 6 1.6 14 0.4 L30 -0.6 L41 -1.6 L40 0.6 L14 2.6 C4 3.8 -6 4.4 -12 -1 Z" fill={SHADE} opacity="0.5" />
      <!-- snout ridge plates -->
      <path d="M24 -11.2 L27 -12.6 L27.6 -10 Z M29 -10 L31.4 -11.6 L32 -9.4 Z" fill={u('gold')} stroke={GOLD_D} stroke-width="0.3" />
      <!-- snout curl and flared nostril -->
      <path d="M33 -6 C33.6 -10 38.6 -11 40.4 -8 C41.6 -6 39.6 -4.2 38 -5.4 C37 -6.2 37.8 -7.6 38.8 -7.2" fill="none" stroke={GOLD_D} stroke-width="1.6" stroke-linecap="round" />
      <path d="M33 -6 C33.6 -10 38.6 -11 40.4 -8 C41.6 -6 39.6 -4.2 38 -5.4 C37 -6.2 37.8 -7.6 38.8 -7.2" fill="none" stroke="#ffe08a" stroke-width="0.7" stroke-linecap="round" />
      <path d="M41.6 -9.6 C43.6 -11.4 46.6 -10.6 47 -8 C45 -8.6 43.4 -8.4 41.6 -9.6 Z" fill={OUT} />
      <!-- lip line -->
      <path d="M41.4 -1.4 L30 -0.4 L14 1 L4 2.6" fill="none" stroke={OUT} stroke-width="0.9" stroke-linecap="round" />
      <!-- heavy brow ridge with a gold crest -->
      <path d="M1 -13 C8 -17.4 17 -16.4 25.4 -11.2 C21 -9.2 15.6 -8.4 10.6 -9.2 C6.4 -9.8 3 -11 1 -13 Z" fill="#14467f" stroke={OUT} stroke-width="0.8" stroke-linejoin="round" />
      <path d="M2 -13.6 L-3 -19.4 L5.6 -15.6 L4 -21.6 L11 -16.2 L12 -21 L16 -15 Z" fill={u('gold')} stroke={GOLD_D} stroke-width="0.4" stroke-linejoin="round" />
      <!-- eye: angry, amber, slit pupil; closed when asleep -->
      {#if h.asleep}
        <path d="M9.4 -7.6 C13 -5.6 18 -5.8 21.4 -8" fill="none" stroke={OUT} stroke-width="1.4" stroke-linecap="round" />
        <path d="M11 -6.4 L10.4 -4.6 M14.6 -5.8 L14.4 -4 M18 -6.2 L18.4 -4.4" stroke={OUT} stroke-width="0.6" />
      {:else}
        <g transform="translate(16 -7.6) scale(1.25) translate(-16 7.6)">
        <circle cx="16" cy="-7.6" r="6" fill={u('eye')} />
        <path d="M9 -7 C12 -10 18 -10.6 22.6 -8.6 C19 -5.4 13 -4.8 9 -7 Z" fill="#ffb21a" stroke={OUT} stroke-width="0.8" stroke-linejoin="round" />
        <path d="M10.6 -7.4 C13.6 -9 18 -9.2 21 -8.4" fill="none" stroke="#fff3b0" stroke-width="0.5" />
        <ellipse cx="16.4" cy="-7.6" rx="0.8" ry="2.3" fill={OUT} />
        <path d="M8 -9 C12 -11.6 18 -12 24 -9.6" fill="none" stroke={OUT} stroke-width="1.2" stroke-linecap="round" />
        </g>
      {/if}
      <!-- near whisker in front -->
      <path d={whiskers[0]} fill={u('gold')} stroke={GOLD_D} stroke-width="0.45" />
    </g>
  </g>
{:else}
  <!-- foreground: the river surface hides where the body dives; foam rings where it breaks the water, mist, spray -->
  <defs>
    <linearGradient id="{uid}-water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6cc0f2" stop-opacity="0.9" />
      <stop offset="0.5" stop-color="#2f7fc4" stop-opacity="0.9" />
      <stop offset="1" stop-color="#174a86" stop-opacity="0.95" />
    </linearGradient>
  </defs>
  <path d="M-30 175 Q-20 172.6 -10 175 T10 175 T30 175 T50 175 T70 175 T90 175 T110 175 T130 175 T150 175 T170 175 T190 175 L190 190 L-30 190 Z" fill={u('water')} />
  <g class="ripples" fill="none" stroke="#e6f7ff" stroke-linecap="round">
    <path d="M-30 175 Q-20 172.6 -10 175 T10 175 T30 175 T50 175 T70 175 T90 175 T110 175 T130 175 T150 175 T170 175 T190 175" stroke-width="0.9" opacity="0.9" />
    <path d="M-6 180 q8 -1.6 16 0 M40 182 q10 -1.6 20 0 M96 181 q9 -1.6 18 0 M140 183 q10 -1.6 20 0" stroke-width="0.7" opacity="0.6" />
  </g>
  <g fill="#f4fbff" class="mist front">
    <ellipse cx="6" cy="175" rx="15" ry="3.2" opacity="0.9" />
    <ellipse cx="38" cy="175" rx="14" ry="3" opacity="0.9" />
    <ellipse cx="140" cy="175" rx="16" ry="3" opacity="0.85" />
    <ellipse cx="-8" cy="168" rx="10" ry="5" opacity="0.45" />
    <ellipse cx="170" cy="168" rx="12" ry="5" opacity="0.45" />
    <circle cx="20" cy="166" r="1.2" opacity="0.9" />
    <circle cx="50" cy="164" r="1" opacity="0.9" />
    <circle cx="150" cy="164" r="1.1" opacity="0.9" />
  </g>
{/if}

<style>
  .tuft {
    transform-box: fill-box;
    transform-origin: 30% 100%;
    animation: swish 2.4s ease-in-out infinite alternate;
  }
  .mist {
    animation: drift 3.4s ease-in-out infinite alternate;
  }
  .ripples {
    animation: drift 2.2s ease-in-out infinite alternate-reverse;
  }
  @keyframes swish {
    from {
      transform: rotate(-6deg);
    }
    to {
      transform: rotate(6deg);
    }
  }
  @keyframes drift {
    to {
      transform: translateX(3px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tuft,
    .mist,
    .ripples {
      animation: none;
    }
  }
</style>
