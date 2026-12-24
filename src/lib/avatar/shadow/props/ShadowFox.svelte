<script lang="ts">
  // Kagekiri's mount: the Nine-Tailed Shadow Fox, side-on like Shadow (facing right). A huge, slender fox of smoke-dark
  // violet fur with a silver-violet rim light: long snout, tall pointed ears, a glowing violet-white eye, a fluffy chest
  // ruff, slim legs, and nine tapering tails fanned behind like a peacock's, each ending in a pale spirit flame. Shadow
  // crouches on its back like a shinobi, its feet sunk in the fur of the shoulders (a tuft of fur in the front layer).
  // Per pose: poised (idle), low crouch with ears back and tails flared (fighting), rearing on its hind legs with the
  // tails fanned wide (cheering), head turned back to Shadow (thinking), lying curled with its tails wrapped round the
  // sleeping Shadow (sleeping, tails in front). Shadow wisps drift; tails sway. Still with reduced motion. Scene
  // coordinates of the shared 160 × 180 viewBox (ground y 170).
  import type { MascotPose } from '../../../home/model';
  import { tube, band, edge, slice, off, at, rot, fmt } from './shape';

  // `scenery` is unused here (only the chariot carries a backdrop); declared so every mount takes the same props.
  let { pose = 'idle', layer = 'back', flare = false }: { pose?: MascotPose; layer?: 'back' | 'front'; flare?: boolean; scenery?: boolean } = $props();
  const uid = $props.id();
  const u = (n: string) => `url(#${uid}-${n})`;

  const OUT = '#07040c';
  const RIM = '#d9ccff';
  const FUR_L = '#6f52a8';
  const GLOW = '#efe6ff';

  type P = [number, number];
  /** Joint chain from a start point: [length, angle] pairs; angle 0 points down, positive swings forward (+x). */
  function chain(s: P, segs: [number, number][]): P[] {
    const pts: P[] = [s];
    let [x, y] = s;
    for (const [l, a] of segs) {
      const r = (a * Math.PI) / 180;
      x += Math.sin(r) * l;
      y += Math.cos(r) * l;
      pts.push([x, y]);
    }
    return pts;
  }
  interface Pose {
    hip: P;
    /** Body tilt about the hip (negative rears up). */
    tilt: number;
    hind: [number, number][];
    fore: [number, number][];
    /** Far legs: the same chains slightly offset in angle. */
    farHind: [number, number][];
    farFore: [number, number][];
    head: P;
    headRot: number;
    flip: boolean;
    ears: number;
    jaw: number;
    asleep: boolean;
    /** Tail fan: first angle, step, curl, length scale. */
    fan: [number, number, number, number];
    lying?: boolean;
  }
  const POSES: Record<MascotPose, Pose> = {
    idle: {
      hip: [44, 124], tilt: 0,
      hind: [[16, 26], [24, -30], [8, 8]], fore: [[20, -12], [22, 2], [6, 6]],
      farHind: [[16, 14], [24, -38], [8, 2]], farFore: [[20, -2], [22, 10], [6, 12]],
      head: [138, 90], headRot: -4, flip: false, ears: 0, jaw: 0, asleep: false, fan: [226, 12, 16, 1.18],
    },
    fighting: {
      hip: [42, 132], tilt: 5,
      hind: [[16, 46], [24, -52], [8, 4]], fore: [[20, -40], [22, 22], [6, 10]],
      farHind: [[16, 36], [24, -58], [8, 0]], farFore: [[20, -30], [22, 32], [6, 16]],
      head: [142, 110], headRot: 8, flip: false, ears: -42, jaw: 18, asleep: false, fan: [216, 14, 20, 1.26],
    },
    cheering: {
      hip: [46, 128], tilt: -18,
      hind: [[16, 38], [24, -46], [8, 6]], fore: [[20, 40], [20, -70], [6, -40]],
      farHind: [[16, 26], [24, -52], [8, 2]], farFore: [[20, 60], [20, -50], [6, -20]],
      head: [130, 70], headRot: -30, flip: false, ears: -10, jaw: 22, asleep: false, fan: [212, 15, 18, 1.24],
    },
    thinking: {
      hip: [44, 124], tilt: 0,
      hind: [[16, 26], [24, -30], [8, 8]], fore: [[20, -12], [22, 2], [6, 6]],
      farHind: [[16, 14], [24, -38], [8, 2]], farFore: [[20, -2], [22, 10], [6, 12]],
      head: [134, 86], headRot: -14, flip: true, ears: 0, jaw: 0, asleep: false, fan: [228, 11.5, 14, 1.16],
    },
    sleeping: {
      hip: [30, 150], tilt: 0,
      hind: [[22, 80], [20, -100], [7, 90]], fore: [[17, 70], [20, 90], [6, 90]],
      farHind: [[22, 72], [20, -96], [7, 90]], farFore: [[17, 64], [20, 86], [6, 90]],
      head: [140, 155], headRot: 6, flip: false, ears: -20, jaw: 0, asleep: true, fan: [218, 11, 14, 1.05], lying: true,
    },
  };
  /** Attacking: the fox snarls, ears flat. */
  const p = $derived(flare ? { ...POSES[pose], jaw: Math.max(POSES[pose].jaw, 20), ears: -42 } : POSES[pose]);
  /** A body-local point (hip at 0,0) placed in the scene. */
  const place = (q: P): P => rot([p.hip[0] + q[0], p.hip[1] + q[1]], p.hip, p.tilt);

  // Torso in body-local coordinates (hip 0,0; shoulders near 72,6; back line about y −15).
  const TORSO =
    'M-20 -4 C-18 -13 -8 -16 4 -14 C20 -12 40 -10 56 -12 C64 -13 70 -16 76 -19 L84 -10 C88 0 86 10 80 17 C72 21 62 19 52 14 C42 10 30 10 20 12 C14 15 10 20 6 26 C2 30 -8 30 -12 24 C-18 18 -22 8 -20 -4 Z';
  const TORSO_LIGHT = 'M-20 -4 C-18 -12 -10 -16 -2 -15.4 C14 -14.4 28 -10.6 46 -11.4 C58 -12.2 66 -16 73 -19';
  /** Haunch and shoulder masses: lighter fur with a rim, so the legs read as flowing out of the body. */
  const HAUNCH = 'M-16 0 C-16 -10 -6 -13 4 -11 C13 -8 17 2 14 12 C11 20 6 28 0 29 C-8 29 -15 16 -16 0 Z';
  const SHOULDER = 'M62 -6 C70 -10 80 -6 82 4 C83 12 78 20 70 22 C64 18 60 8 62 -6 Z';
  /** Soft scalloped belly fur. */
  const BELLY = 'M60 18 q-3 4 -6 1 q-3 4 -6 0 q-3 3.6 -6 -0.6 q-3 3.4 -6 -1 q-3 3 -6 0 L26 11 C38 9 50 12 60 18 Z';
  const torsoT = $derived(`translate(${p.hip[0]} ${p.hip[1]}) rotate(${p.tilt})`);

  function leg(start: P, segs: [number, number][]) {
    const pts = chain(start, segs);
    const t = tube(pts, [7.4, 4.2, 2.7, 2.3], 18);
    const [x, y] = pts[pts.length - 1];
    const a = segs[segs.length - 1][1];
    // Paw: a compact oval with toe lines, pointing forward along the last segment.
    const paw = `M${fmt(x - 3, y - 1)} C${fmt(x - 3, y + 2.6)} ${fmt(x + 6, y + 3)} ${fmt(x + 7.4, y + 1.2)} C${fmt(x + 7.6, y - 1.4)} ${fmt(x + 3, y - 2.6)} ${fmt(x - 3, y - 1)} Z`;
    return { d: t.d, light: band(t.S, (s) => -t.w(s) * 0.9, (s) => -t.w(s) * 0.35), paw, toes: `M${fmt(x + 2.6, y + 1.8)} l0.6 -1.6 M${fmt(x + 4.6, y + 1.8)} l0.6 -1.6`, a };
  }
  const HIP_A: P = [2, 12];
  const SHOULDER_A: P = [72, 2];
  const legs = $derived({
    farHind: leg(place([HIP_A[0] + 4, HIP_A[1] - 2]), p.farHind),
    farFore: leg(place([SHOULDER_A[0] + 4, SHOULDER_A[1] - 2]), p.farFore),
    hind: leg(place(HIP_A), p.hind),
    fore: leg(place(SHOULDER_A), p.fore),
  });

  // Neck from the shoulders to the head, with a fluffy ruff down its front.
  const neck = $derived.by(() => {
    const base = place([74, -6]);
    const chest = place([82, 6]);
    const mid: P = [(base[0] + p.head[0]) / 2 + (p.flip ? -2 : 2), (base[1] + p.head[1]) / 2 + 2];
    const t = tube([base, mid, p.head], [15, 12.5, 10], 20);
    // Ruff: a soft, scalloped mass of pale fur down the throat (the positive side when the neck runs up and forward).
    const R = t.S.slice(3);
    const outer = R.map((s, i) => off(s, t.w(s) + 2.6 + 1.6 * Math.abs(Math.sin(i * 0.9))));
    const inner = R.map((s) => off(s, t.w(s) * 0.15)).reverse();
    const ruff = `M${outer.map((q) => fmt(...q)).join(' L')} L${inner.map((q) => fmt(...q)).join(' L')} Z`;
    const chestRuff = `M${fmt(chest[0] - 12, chest[1] - 14)} C${fmt(chest[0] + 2, chest[1] - 18)} ${fmt(chest[0] + 11, chest[1] - 8)} ${fmt(chest[0] + 9, chest[1] + 2)} q2 4 -1.6 6 q1.4 4 -3 5 q0 4 -4.6 3.6 q-1 3.4 -5 2 C${fmt(chest[0] - 12, chest[1] + 8)} ${fmt(chest[0] - 16, chest[1] - 4)} ${fmt(chest[0] - 12, chest[1] - 14)} Z`;
    return { d: t.d, rim: edge(t.S, (s) => -t.w(s) * 0.8), ruff, chestRuff };
  });

  // Nine tails from the rump, fanned up behind like a peacock's: each swells, curves in an S and tapers into a pale
  // spirit flame. The outline is scalloped into soft fur tufts. Middle tails are the longest.
  function tailShape(pts: P[], widths: number[]) {
    const t = tube(pts, widths, 56);
    const fluff = (sd: number) => (s: { t: number; u: number }) => {
      const w = t.w(s as never);
      return sd * w * (1 + 0.16 * Math.pow(Math.abs(Math.sin(s.t * Math.PI * 5)), 0.6) * (s.t > 0.15 && s.t < 0.8 ? 1 : 0));
    };
    const d = band(t.S, fluff(-1) as never, fluff(1) as never, true);
    const end = at(t.S, 1);
    const ang = Math.atan2(end.ty, end.tx);
    const n = -Math.sin(ang);
    const m = Math.cos(ang);
    const q = (k: number, side: number): string => fmt(end.x + Math.cos(ang) * k + n * side, end.y + Math.sin(ang) * k + m * side);
    const base = at(t.S, 0.84);
    // Three flame tongues: a tall middle one and two shorter, curling to the sides.
    const flame = `M${fmt(...off(base, -4))} Q${q(4, -6)} ${q(9, -5)} Q${q(6, -2.4)} ${q(13, 0)} Q${q(7, 2)} ${q(9, 5)} Q${q(4, 5.4)} ${fmt(...off(base, 4))} Z`;
    return {
      d,
      rim: edge(slice(t.S, 0.2, 0.62), (s) => -t.w(s) * 0.82),
      shade: band(slice(t.S, 0.04, 0.76), (s) => t.w(s) * 0.12, (s) => t.w(s) * 0.92),
      tip: band(slice(t.S, 0.64, 1), (s) => -t.w(s) * 1.02, (s) => t.w(s) * 1.02),
      core: band(slice(t.S, 0.8, 1), (s) => -t.w(s) * 0.45, (s) => t.w(s) * 0.45),
      flame,
    };
  }
  const tails = $derived.by(() => {
    const [a0, step, curl, len] = p.fan;
    return Array.from({ length: 9 }, (_, i) => {
      const th = a0 + i * step;
      const root = place([-16 + i * 0.9, -6 - i * 0.7]);
      const mid = 1 - Math.abs(i - 4) / 6;
      const L = len * (0.82 + 0.3 * mid);
      // Tips curl outward: left tails to the left, right tails to the right, the middle one in a gentle S.
      const c = curl * ((i - 4) / 4 || 0.35);
      const dir = (a: number, l: number, from: P): P => [from[0] + Math.cos((a * Math.PI) / 180) * l * L, from[1] + Math.sin((a * Math.PI) / 180) * l * L];
      const p1 = dir(th - c * 0.6, 14, root);
      const p2 = dir(th, 22, p1);
      const p3 = dir(th + c * 0.9, 22 + (i % 3) * 2, p2);
      const p4 = dir(th + c * 2, 17, p3);
      return { ...tailShape([root, p1, p2, p3, p4], [3, 8.4, 10, 7.4, 1.6]), root, i };
    });
  });
  /** Tails that wrap round in front of the sleeping Shadow. */
  const WRAP: P[][] = [
    [[22, 156], [40, 172], [72, 176], [104, 172], [124, 162]],
    [[22, 152], [44, 166], [74, 168], [100, 163], [114, 152]],
  ];
  const wraps = WRAP.map((pts) => tailShape(pts, [4, 8.4, 9.4, 6.6, 1.6]));


  // Head-local drawing (skull centre 0,0, facing +x).
  const SKULL =
    'M-10 2 C-11 -6 -5 -11 3 -11 C9 -11 13 -8 17 -5 C22 -3 28 -1 34 1 C36 2 36.6 4 35 5.4 L30 6.2 C24 7.4 18 8 12 9 C4 11 -4 10 -8 7 C-9.6 5.6 -10 4 -10 2 Z';
  const JAW = 'M9 8.2 C17 8.4 24 7.8 30 6.6 C28.4 9 22 11.2 14 11.8 C10 11.8 7.6 10.4 9 8.2 Z';
  const EAR = 'M-3 -8 C-6 -15 -5 -24 0 -31 C5 -24 8 -16 7 -8 Z';
  const EAR_IN = 'M-0.6 -10 C-2 -16 -1.4 -22 0.6 -27 C3.6 -21 4.8 -16 4.6 -10 Z';
  const CHEEK = 'M-8 3 L-15 4 L-10 7.4 L-16 10.4 L-8.6 10.6 L-12 14 C-4 13 2 12 6 10 C0 9 -4 7 -8 3 Z';
  const HEAD_SCALE = 1.25;
  const headT = $derived(`translate(${p.head[0]} ${p.head[1]}) scale(${p.flip ? -HEAD_SCALE : HEAD_SCALE} ${HEAD_SCALE}) rotate(${p.headRot})`);

  /** Drifting shadow wisps. */
  const WISPS = [
    tube([[30, 150], [22, 140], [26, 128], [18, 118]], [0.4, 2.4, 1.8, 0.2], 16).d,
    tube([[70, 160], [64, 152], [70, 146], [64, 138]], [0.4, 1.8, 1.4, 0.2], 16).d,
  ];
  /** Fur tufts over Shadow's feet (front layer): the fur of the back rises round them. */
  const tufts = $derived.by(() => {
    if (p.lying) return '';
    return [24, 36, 48].map((x) => {
      const b = place([x, -12]);
      const t = place([x - 5, -19]);
      const c = place([x + 6, -12.6]);
      return `M${fmt(b[0] - 4, b[1] + 2)} Q${fmt(t[0], t[1] + 2)} ${fmt(t[0] - 2, t[1])} Q${fmt(b[0] + 1, b[1] - 2)} ${fmt(...c)} L${fmt(c[0], c[1] + 3)} Z`;
    }).join(' ');
  });
</script>

{#snippet materials()}
  <defs>
    <linearGradient id="{uid}-fur" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4b3478" />
      <stop offset="0.35" stop-color="#2a1a48" />
      <stop offset="1" stop-color="#0c0716" />
    </linearGradient>
    <linearGradient id="{uid}-leg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a1a48" />
      <stop offset="0.5" stop-color="#140c24" />
      <stop offset="1" stop-color="#07040c" />
    </linearGradient>
    <linearGradient id="{uid}-tail" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3d2866" />
      <stop offset="0.6" stop-color="#1e1236" />
      <stop offset="1" stop-color="#0c0716" />
    </linearGradient>
    <linearGradient id="{uid}-ruff" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8a6cc4" />
      <stop offset="1" stop-color="#3a2462" />
    </linearGradient>
    <linearGradient id="{uid}-spirit" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" />
      <stop offset="0.5" stop-color="#d9c6ff" />
      <stop offset="1" stop-color="#9a6cff" />
    </linearGradient>
    <radialGradient id="{uid}-tipfade" cx="0.5" cy="0.5" r="0.7">
      <stop offset="0" stop-color="#f6efff" />
      <stop offset="0.6" stop-color="#b48cff" />
      <stop offset="1" stop-color="#6a3cc8" />
    </radialGradient>
    <radialGradient id="{uid}-eye">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="0.45" stop-color="#c79bff" stop-opacity="0.6" />
      <stop offset="1" stop-color="#9a5cff" stop-opacity="0" />
    </radialGradient>
    <!-- fur: short soft strokes, a little lighter than the body -->
    <pattern id="{uid}-strands" width="16" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
      <path d="M2 9 q3 -1 5 -4 M9 4 q3 -0.6 5.4 -3 M11 10.4 q2.4 -0.6 4 -2.6" fill="none" stroke="#8a70c8" stroke-width="0.5" opacity="0.4" stroke-linecap="round" />
    </pattern>
  </defs>
{/snippet}

{#snippet tailArt(T: ReturnType<typeof tailShape>)}
  <path d={T.d} fill={u('tail')} stroke={OUT} stroke-width="0.8" stroke-linejoin="round" />
  <path d={T.shade} fill={OUT} opacity="0.4" />
  <path d={T.rim} fill="none" stroke={RIM} stroke-width="0.7" stroke-linecap="round" opacity="0.55" />
  <path class="flame" d={T.flame} fill={u('spirit')} opacity="0.9" />
  <path d={T.tip} fill={u('tipfade')} />
  <path d={T.core} fill={GLOW} opacity="0.9" />
{/snippet}

{#snippet limb(L: ReturnType<typeof leg>, far: boolean)}
  <path d={L.d} fill={far ? '#100a1c' : u('leg')} stroke={OUT} stroke-width="0.8" stroke-linejoin="round" />
  {#if !far}<path d={L.light} fill={FUR_L} opacity="0.35" />{/if}
  <path d={L.paw} fill={far ? '#140c22' : '#1c1230'} stroke={OUT} stroke-width="0.7" />
  {#if !far}<path d={L.toes} stroke={RIM} stroke-width="0.4" opacity="0.6" />{/if}
{/snippet}

{#if layer === 'back'}
  {@render materials()}
  <g class="fox" data-pose={pose} class:flare>
    <!-- ground shadow and violet mist -->
    <ellipse cx="80" cy="171" rx="62" ry="4.6" fill={OUT} opacity="0.35" />
    <ellipse cx="80" cy="170" rx="74" ry="7" fill="#7a4ad6" opacity="0.14" />

    <!-- nine tails, back to front -->
    {#each tails as T (T.i)}
      <g transform="translate({fmt(...T.root)})">
        <g class="sway" style="animation-delay: {-T.i * 0.23}s">
          <g transform="translate({fmt(-T.root[0], -T.root[1])})">
            {@render tailArt(T)}
            {#if T.i % 2}<path d={T.d} fill="#9a7ae0" opacity="0.14" />{/if}
          </g>
        </g>
      </g>
    {/each}

    <g class="wisps" fill="#8a62e0" opacity="0.32">{#each WISPS as d}<path {d} />{/each}</g>

    {@render limb(legs.farHind, true)}
    {@render limb(legs.farFore, true)}
    {@render limb(legs.hind, false)}
    {@render limb(legs.fore, false)}

    <!-- body -->
    <g transform={torsoT}>
      <path d={TORSO} fill={u('fur')} stroke={OUT} stroke-width="1" stroke-linejoin="round" />
      <path d={TORSO} fill={u('strands')} />
      <path d={HAUNCH} fill="#3d2a66" opacity="0.6" />
      <path d="M-14 -4 C-12 -11 -4 -13 4 -10.4" fill="none" stroke={RIM} stroke-width="0.7" opacity="0.6" />
      <path d={SHOULDER} fill="#3d2a66" opacity="0.5" />
      <path d="M-14 16 C-6 22 6 22 12 16" fill="none" stroke={OUT} stroke-width="0.8" opacity="0.6" />
      <path d={TORSO_LIGHT} fill="none" stroke={RIM} stroke-width="1.2" stroke-linecap="round" opacity="0.8" />
      <!-- belly fur fringe -->
      <path d={BELLY} fill="#1a1030" stroke={OUT} stroke-width="0.6" stroke-linejoin="round" />
    </g>

    <!-- neck, ruff and chest -->
    <path d={neck.d} fill={u('fur')} stroke={OUT} stroke-width="0.9" stroke-linejoin="round" />
    <path d={neck.d} fill={u('strands')} />
    <path d={neck.rim} fill="none" stroke={RIM} stroke-width="1" stroke-linecap="round" opacity="0.7" />
    <path d={neck.ruff} fill={u('ruff')} stroke={OUT} stroke-width="0.5" stroke-linejoin="round" />
    <path d={neck.chestRuff} fill={u('ruff')} stroke={OUT} stroke-width="0.6" stroke-linejoin="round" />

    <!-- head -->
    <g transform={headT}>
      <g transform="translate(-6 1) rotate({p.ears} -1 -8)">
        <path d={EAR} fill="#140c22" stroke={OUT} stroke-width="0.6" />
      </g>
      {#if p.jaw > 0}
        <path d="M8 7 L31 4.4 L{fmt(...rot([30, 7], [8, 8], p.jaw))} L{fmt(...rot([10, 10], [8, 8], p.jaw))} Z" fill="#2a0c2a" />
      {/if}
      <g transform="rotate({p.jaw} 8 8)">
        <path d={JAW} fill={u('fur')} stroke={OUT} stroke-width="0.7" />
        {#if p.jaw > 0}<path d="M14 9 L15 7.4 L16 9 Z M20 8.6 L21 6.8 L22 8.4 Z M26 7.8 L27 6.2 L27.8 7.6 Z" fill="#f4eeff" />{/if}
      </g>
      <path d={CHEEK} fill={u('ruff')} stroke={OUT} stroke-width="0.5" stroke-linejoin="round" />
      <path d={SKULL} fill={u('fur')} stroke={OUT} stroke-width="0.9" stroke-linejoin="round" />
      <path d={SKULL} fill={u('strands')} />
      <path d="M-8 -3 C-6 -9 2 -11.4 9 -9.4 C14 -7.6 20 -4 33 0.4" fill="none" stroke={RIM} stroke-width="1" stroke-linecap="round" opacity="0.85" />
      {#if p.jaw > 0}
        <path d="M14 8.4 L15 10 L16 8.2 M22 7.6 L23 9.2 L24 7.4 M28 6.6 L28.8 8.2 L29.6 6.4" fill="#f4eeff" />
      {/if}
      <path d="M12 9 C18 8 24 7.4 30 6.2" fill="none" stroke={OUT} stroke-width="0.7" />
      <ellipse cx="34.6" cy="3.2" rx="1.8" ry="1.4" fill="#05030a" />
      <path d="M33.4 2.4 L34.4 2.2" stroke="#8a7aa8" stroke-width="0.4" />
      <!-- eye: glowing violet-white, closed when asleep -->
      {#if p.asleep}
        <path d="M9.4 -3.6 C12 -2 15.4 -2.2 17.6 -4" fill="none" stroke={RIM} stroke-width="0.9" stroke-linecap="round" />
      {:else}
        <circle cx="13.4" cy="-4.2" r="5.4" fill={u('eye')} />
        <path d="M9 -4 C11 -6.6 15 -7.2 18.2 -5.2 C15.4 -3 11.4 -2.4 9 -4 Z" fill={GLOW} stroke={OUT} stroke-width="0.6" />
        <ellipse cx="14.2" cy="-4.8" rx="0.7" ry="1.6" fill="#5a2aa8" />
        <path d="M8 -5.6 C11 -8 15 -8.6 19 -6.6" fill="none" stroke={OUT} stroke-width="0.9" stroke-linecap="round" />
      {/if}
      <!-- near ear -->
      <g transform="rotate({p.ears} 2 -8)">
        <path d={EAR} fill={u('fur')} stroke={OUT} stroke-width="0.7" />
        <path d={EAR_IN} fill={u('ruff')} />
        <path d="M-1.6 -12 C-2.6 -18 -1.4 -24 0.4 -29" fill="none" stroke={RIM} stroke-width="0.6" opacity="0.8" />
      </g>
    </g>
  </g>
{:else}
  {@render materials()}
  <g class="fox front">
    {#if p.lying}
      {#each wraps as T}{@render tailArt(T)}{/each}
    {:else}
      <path d={tufts} fill={u('fur')} stroke={OUT} stroke-width="0.5" stroke-linejoin="round" />
    {/if}
    <g class="wisps" fill="#a07cf0" opacity="0.28">
      <path d={tube([[40, 168], [52, 162], [66, 166], [80, 160]], [0.3, 2, 1.6, 0.2], 14).d} />
      <path d={tube([[96, 170], [108, 164], [122, 168], [136, 162]], [0.3, 1.8, 1.4, 0.2], 14).d} />
    </g>
  </g>
{/if}

<style>
  .sway {
    animation: sway 2.8s ease-in-out infinite alternate;
  }
  .flare .sway {
    animation-duration: 0.9s;
  }
  .flame {
    transform-box: fill-box;
    transform-origin: 0% 50%;
    animation: lick 0.7s ease-in-out infinite alternate;
  }
  .wisps {
    animation: drift 3.6s ease-in-out infinite alternate;
  }
  @keyframes sway {
    from {
      transform: rotate(-2.5deg);
    }
    to {
      transform: rotate(2.5deg);
    }
  }
  @keyframes lick {
    to {
      transform: scale(1.25, 0.85);
      opacity: 0.6;
    }
  }
  @keyframes drift {
    to {
      transform: translate(-3px, -4px);
      opacity: 0.12;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sway,
    .flame,
    .wisps {
      animation: none;
    }
  }
</style>
