<script lang="ts" module>
  // "The Knotmonger" (qs: separate comma groups get crushed into one flat list). A greedy accordion chef: a huge
  // leather bellows belly between two boards, noodle limbs, a puffed chef's toque, a curled moustache, oven mitts,
  // and six eyes on curling pasta stalks. He inhales separate bundles and exhales one tangled ball.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const HALO = '#efe4c6';
  const W = '#ffffff';
  const DOUGH = '#f2d49b';
  const LEATHER = '#8c4a2f';
  const LEATHER_LT = '#b0643f';
  const WOOD = '#6b3d22';
  const SAUCE = '#c8442d';
  const MITT = '#d9573c';

  type Eyes = 'look' | 'wide' | 'shut' | 'smug';
  type Mouth = 'grin' | 'puff' | 'roar' | 'wince' | 'smirk';
  interface Limb {
    d: string;
    mitt: [number, number, number];
  }
  interface Pose {
    tf: string;
    sx: number;
    sy: number;
    eyes: Eyes;
    mouth: Mouth;
    droop: boolean;
    toque: string;
    arms: Limb[];
    bundles?: boolean;
    spray?: boolean;
    splash?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      sx: 1,
      sy: 1,
      eyes: 'look',
      mouth: 'grin',
      droop: false,
      toque: '',
      arms: [
        { d: 'M64 128 C44 136 40 156 46 170', mitt: [46, 176, 190] },
        { d: 'M196 128 C216 136 220 156 214 170', mitt: [214, 176, 170] },
      ],
    },
    'attack-windup': {
      tf: 'translate(4 -4)',
      sx: 1.16,
      sy: 1.06,
      eyes: 'wide',
      mouth: 'puff',
      droop: false,
      toque: 'rotate(6 130 40)',
      bundles: true,
      arms: [
        { d: 'M60 120 C40 104 40 80 52 62', mitt: [54, 56, 10] },
        { d: 'M200 120 C220 104 220 80 208 62', mitt: [206, 56, -10] },
      ],
    },
    attack: {
      tf: 'translate(-14 2) rotate(-6 130 222)',
      sx: 0.8,
      sy: 1.04,
      eyes: 'wide',
      mouth: 'roar',
      droop: false,
      toque: 'rotate(-14 130 40)',
      spray: true,
      arms: [
        { d: 'M80 124 C56 116 38 108 20 106', mitt: [16, 106, 250] },
        { d: 'M180 124 C150 136 80 136 34 126', mitt: [28, 126, 260] },
      ],
    },
    hurt: {
      tf: 'translate(10 4) rotate(7 130 222)',
      sx: 1.08,
      sy: 0.86,
      eyes: 'shut',
      mouth: 'wince',
      droop: true,
      toque: 'translate(26 -6) rotate(28 130 40)',
      splash: true,
      arms: [
        { d: 'M62 134 C40 124 30 104 34 86', mitt: [34, 80, -10] },
        { d: 'M198 134 C222 128 234 112 236 96', mitt: [236, 90, 20] },
      ],
    },
    victory: {
      tf: 'translate(0 -4)',
      sx: 1.04,
      sy: 1,
      eyes: 'smug',
      mouth: 'smirk',
      droop: false,
      toque: 'translate(0 -6)',
      arms: [
        { d: 'M64 128 C50 112 62 92 92 84', mitt: [98, 82, 70] },
        { d: 'M196 128 C214 140 206 160 186 164', mitt: [180, 164, 110] },
      ],
    },
  };
  const pose = $derived(POSES[frame]);

  // Six eyes on pasta stalks: [base x, base y, tip x, tip y, size]. Drooping stalks fall to the sides.
  const STALKS: [number, number, number, number, number][] = [
    [112, 54, 72, 30, 9],
    [118, 46, 90, 4, 8],
    [130, 44, 120, -14, 10],
    [142, 46, 158, -2, 7],
    [148, 54, 184, 22, 8],
    [124, 50, 54, 2, 6],
  ];
  const tip = (s: (typeof STALKS)[number], droop: boolean) => (droop ? [s[2] + (s[2] < 130 ? -14 : 14), s[3] + 44] : [s[2], s[3]]);
</script>

{#snippet mitt(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="2.5" stroke-linejoin="round">
    <rect x="-11" y="8" width="22" height="9" rx="3" fill={W} />
    <path d="M-13 9 C-18 -6 -12 -20 0 -20 C12 -20 16 -8 13 9 Z" fill={MITT} />
    <path d="M-13 0 C-22 -2 -24 -12 -16 -14" fill={MITT} />
    <path d="M-6 -14 L-6 6 M2 -18 L2 6 M9 -12 L9 6" stroke="#9c3523" stroke-width="1.6" />
  </g>
{/snippet}

{#snippet noodle(d: string, w = 9)}
  <path {d} fill="none" stroke={HALO} stroke-width={w + 6} stroke-linecap="round" />
  <path {d} fill="none" stroke={INK} stroke-width={w} stroke-linecap="round" />
  <path {d} fill="none" stroke={DOUGH} stroke-width={w - 4.5} stroke-linecap="round" />
{/snippet}

{#snippet bundle(x: number, y: number)}
  <!-- A neat bundle of noodles tied with a red band. -->
  <g transform="translate({x} {y})" stroke={INK} stroke-width="1.6">
    <path d="M-8 -14 C-6 0 -6 6 -8 14 M-3 -15 V15 M2 -15 V15 M7 -14 C5 0 5 6 7 14" fill="none" stroke={DOUGH} stroke-width="3.2" />
    <path d="M-8 -14 C-6 0 -6 6 -8 14 M7 -14 C5 0 5 6 7 14" fill="none" />
    <rect x="-10" y="-3" width="20" height="6" rx="2" fill={SAUCE} />
  </g>
{/snippet}

{#snippet belly(sx: number, sy: number)}
  <!-- The bellows: two wooden boards and pleated leather between them, zigzag sides. -->
  <g transform="translate(130 152) scale({sx} {sy}) translate(-130 -152)">
    <path d="M74 104 L52 120 L74 136 L52 152 L74 168 L52 184 L74 200 L186 200 L208 184 L186 168 L208 152 L186 136 L208 120 L186 104 Z" fill={LEATHER} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M52 120 H208 M52 152 H208 M52 184 H208" stroke={LEATHER_LT} stroke-width="3" />
    <path d="M74 136 H186 M74 168 H186" stroke={INK} stroke-width="2" />
    <rect x="66" y="94" width="128" height="12" rx="3" fill={WOOD} stroke={INK} stroke-width="3" />
    <rect x="66" y="198" width="128" height="12" rx="3" fill={WOOD} stroke={INK} stroke-width="3" />
    <circle cx="80" cy="100" r="2.5" fill={HALO} /><circle cx="180" cy="100" r="2.5" fill={HALO} />
    <circle cx="80" cy="204" r="2.5" fill={HALO} /><circle cx="180" cy="204" r="2.5" fill={HALO} />
  </g>
{/snippet}

{#snippet eyes(kind: Eyes, droop: boolean)}
  {#each STALKS as s}
    {@const [tx, ty] = tip(s, droop)}
    {@render noodle(`M${s[0]} ${s[1]} C${s[0]} ${s[1] - 20} ${tx + (tx < 130 ? 20 : -20)} ${ty + 10} ${tx} ${ty}`, 6)}
    {#if kind === 'shut'}
      <path d="M{tx - s[4]} {ty} L{tx + s[4]} {ty}" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <circle cx={tx} cy={ty} r={s[4] + 2.5} fill={INK} />
      <circle cx={tx} cy={ty} r={s[4]} fill={W} stroke={INK} stroke-width="1.5" />
      <circle cx={tx - s[4] * 0.35} cy={ty} r={kind === 'wide' ? s[4] * 0.5 : s[4] * 0.38} fill={INK} />
      {#if kind === 'smug'}<path d="M{tx - s[4] - 1} {ty - 1} H{tx + s[4] + 1}" stroke={INK} stroke-width="3" />{/if}
    {/if}
  {/each}
{/snippet}

{#snippet head(p: Pose)}
  {@render eyes(p.eyes, p.droop)}
  <!-- Small dough head on the boards, a red neckerchief, curled moustache. -->
  <path d="M102 92 L158 92 L150 104 L110 104 Z" fill={SAUCE} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  <ellipse cx="130" cy="70" rx={p.mouth === 'puff' ? 34 : 28} ry="26" fill={DOUGH} stroke={INK} stroke-width="3.5" />
  {#if p.mouth === 'roar'}
    <ellipse cx="124" cy="84" rx="13" ry="10" fill="#2a0d14" stroke={INK} stroke-width="2.5" />
  {:else if p.mouth === 'wince'}
    <path d="M114 86 L120 82 L126 86 L132 82 L138 86" fill="none" stroke={INK} stroke-width="2.5" />
  {:else if p.mouth === 'puff'}
    <circle cx="124" cy="86" r="3" fill={INK} />
  {:else}
    <path d="M114 84 Q126 {p.mouth === 'smirk' ? 92 : 96} 140 84" fill="#2a0d14" stroke={INK} stroke-width="2.5" />
  {/if}
  <path d="M126 76 C112 70 98 72 92 82 C88 90 96 94 100 88 C104 80 116 80 126 80 C136 80 148 80 152 88 C156 94 164 90 160 82 C154 72 140 70 126 76 Z" fill={INK} />
  <ellipse cx="122" cy="68" rx="5" ry="4" fill={SAUCE} stroke={INK} stroke-width="2" />
  <g transform={p.toque}>
    <!-- The toque: a puffed chef's hat. -->
    <rect x="108" y="36" width="44" height="12" rx="2" fill={W} stroke={INK} stroke-width="3" />
    <path d="M108 38 C92 34 92 12 108 12 C108 -4 130 -8 136 4 C146 -6 168 2 160 18 C172 22 168 40 152 38 Z" fill={W} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M118 36 V20 M130 36 V14 M142 36 V20" stroke="#d6cfc0" stroke-width="2" />
  </g>
{/snippet}

<svg class="knotmonger" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <!-- A drift of flour on the floor. -->
  <ellipse cx="130" cy="226" rx="96" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="96" ry="9" fill="none" stroke={HALO} stroke-width="2.5" />
  {#if pose}
    <g transform={pose.tf}>
      {@render noodle('M104 206 C102 214 98 218 92 222')}
      {@render noodle('M156 206 C158 214 162 218 168 222')}
      <path d="M78 222 h24 M158 222 h24" stroke={INK} stroke-width="8" stroke-linecap="round" />
      {#each pose.arms as a}{@render noodle(a.d, 10)}{/each}
      {@render belly(pose.sx, pose.sy)}
      {@render head(pose)}
      {#each pose.arms as a}{@render mitt(a.mitt[0], a.mitt[1], a.mitt[2])}{/each}
      {#if pose.bundles}{@render bundle(54, 34)}{@render bundle(130, -22)}{@render bundle(206, 34)}{/if}
    </g>
    {#if pose.spray}
      <!-- The bundles come out as one knot. -->
      {@render noodle('M8 112 C-8 96 6 84 16 98 C24 110 4 124 -6 112 C-16 100 -4 82 -16 74', 6)}
      <path d="M-14 136 L-22 140 M-6 150 L-12 158" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {/if}
    {#if pose.splash}
      <circle cx="40" cy="50" r="5" fill={SAUCE} stroke={INK} stroke-width="1.8" />
      <circle cx="24" cy="74" r="3.5" fill={SAUCE} stroke={INK} stroke-width="1.5" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- Wheezed flat: the bellows emptied into a pancake, toque on the floor, eye stalks limp. -->
    {@render noodle('M80 210 C60 216 40 220 20 218', 6)}
    {@render noodle('M110 206 C100 214 84 222 62 226', 6)}
    {@render noodle('M170 206 C190 212 214 218 236 214', 6)}
    <g transform="translate(10 62)">{@render belly(1.2, 0.3)}</g>
    <g transform="translate(-62 128)">
      <ellipse cx="130" cy="70" rx="28" ry="24" fill={DOUGH} stroke={INK} stroke-width="3.5" />
      <path d="M126 76 C112 72 100 76 98 84 M126 76 C140 72 152 76 154 84" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
      <path d="M112 62 L120 68 M120 62 L112 68 M136 62 L144 68 M144 62 L136 68" stroke={INK} stroke-width="2.5" />
      <path d="M116 88 Q126 82 136 88" fill="none" stroke={INK} stroke-width="2.5" />
    </g>
    {#each [20, 236] as x}<circle cx={x} cy="218" r="6" fill={W} stroke={INK} stroke-width="1.8" />{/each}
    <g transform="translate(70 196) rotate(-80 130 24)">
      <rect x="108" y="36" width="44" height="12" rx="2" fill={W} stroke={INK} stroke-width="3" />
      <path d="M108 38 C92 34 92 12 108 12 C108 -4 130 -8 136 4 C146 -6 168 2 160 18 C172 22 168 40 152 38 Z" fill={W} stroke={INK} stroke-width="3" />
    </g>
  {/if}
</svg>

<style>
  .knotmonger {
    display: block;
    flex: none;
  }
</style>
