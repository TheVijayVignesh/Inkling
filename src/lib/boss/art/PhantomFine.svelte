<script lang="ts" module>
  // "The Phantom Fine": an original rubber-hose ghost made of an overdue library date-due card, carrying a rubber
  // date stamp. Every frame is its own pose (body lean, arms, face), not a moved or scaled copy of one drawing.
  type Eyes = 'smug' | 'angry' | 'shut' | 'laugh' | 'wince';
  type Mouth = 'grin' | 'open' | 'o' | 'grimace' | 'laugh' | 'tongue';
  type Extra = 'motion' | 'impact' | 'stars' | 'sweat' | 'ha' | 'stampmark';
  interface Pose {
    tf: string;
    tail: 'a' | 'b';
    eyes: Eyes;
    mouth: Mouth;
    fold?: boolean;
    armL: string;
    gloveL: [number, number, number];
    armR: string;
    /** Right glove holding the stamp: x, y, rotation. */
    stamp: [number, number, number];
    extras?: Extra[];
  }
  const IDLE_ARMS = {
    armL: 'M58 82 C46 88 42 100 48 108',
    gloveL: [48, 110, 170] as [number, number, number],
    armR: 'M122 82 C136 80 142 68 140 58',
    stamp: [140, 56, 8] as [number, number, number],
  };
  export const POSES: Record<string, Pose> = {
    'idle-a': { tf: '', tail: 'a', eyes: 'smug', mouth: 'grin', ...IDLE_ARMS },
    'idle-b': {
      tf: 'translate(0 -3)',
      tail: 'b',
      eyes: 'smug',
      mouth: 'grin',
      armL: 'M58 82 C46 90 44 102 50 110',
      gloveL: [50, 112, 175],
      armR: 'M122 82 C137 82 144 72 142 62',
      stamp: [142, 60, 14],
    },
    'attack-windup': {
      tf: 'rotate(8 90 130)',
      tail: 'b',
      eyes: 'angry',
      mouth: 'grin',
      armL: 'M58 80 C48 70 42 62 44 52',
      gloveL: [44, 50, -20],
      armR: 'M122 78 C134 60 126 38 112 30',
      stamp: [110, 28, -35],
    },
    'attack-slam': {
      tf: 'rotate(-14 90 130) translate(-6 2)',
      tail: 'a',
      eyes: 'angry',
      mouth: 'open',
      armL: 'M58 82 C48 90 46 100 52 106',
      gloveL: [52, 108, 170],
      armR: 'M122 84 C108 108 82 120 58 126',
      stamp: [54, 126, -95],
      extras: ['impact'],
    },
    'attack-recover': { tf: 'translate(-3 0)', tail: 'b', eyes: 'smug', mouth: 'grin', ...IDLE_ARMS, extras: ['motion'] },
    'hurt-hit': {
      tf: 'rotate(16 90 132) translate(10 0)',
      tail: 'a',
      eyes: 'shut',
      mouth: 'o',
      fold: true,
      armL: 'M58 80 C44 70 38 56 42 44',
      gloveL: [42, 40, -10],
      armR: 'M122 82 C138 94 150 98 158 92',
      stamp: [160, 90, 70],
      extras: ['stars'],
    },
    'hurt-recoil': { tf: 'rotate(6 90 132) translate(4 0)', tail: 'b', eyes: 'wince', mouth: 'grimace', fold: true, ...IDLE_ARMS, extras: ['sweat'] },
    'victory-laugh-a': {
      tf: 'rotate(10 90 132)',
      tail: 'a',
      eyes: 'laugh',
      mouth: 'laugh',
      armL: 'M58 86 C52 102 66 110 78 106',
      gloveL: [80, 106, 95],
      armR: 'M122 80 C138 68 140 50 132 38',
      stamp: [130, 34, -20],
      extras: ['ha'],
    },
    'victory-laugh-b': {
      tf: 'rotate(3 90 132) translate(0 -5)',
      tail: 'b',
      eyes: 'laugh',
      mouth: 'laugh',
      armL: 'M58 86 C52 100 66 108 78 104',
      gloveL: [80, 104, 95],
      armR: 'M122 80 C140 72 148 58 144 46',
      stamp: [144, 42, 20],
      extras: ['ha'],
    },
    'victory-taunt': {
      tf: 'rotate(-5 90 132)',
      tail: 'a',
      eyes: 'smug',
      mouth: 'tongue',
      armL: 'M58 80 C44 80 32 76 24 70',
      gloveL: [20, 68, -70],
      armR: IDLE_ARMS.armR,
      stamp: IDLE_ARMS.stamp,
      extras: ['stampmark'],
    },
  };
  /** Frames drawn specially (not from the pose table). */
  export const SPECIAL = ['defeated-crumple', 'defeated-tear', 'defeated-poof', 'defeated-gone'];
  export const FRAMES = [...Object.keys(POSES), ...SPECIAL];
</script>

<script lang="ts">
  let { frame = 'idle-a', size = 120 }: { frame?: string; size?: number } = $props();
  const uid = $props.id();

  // Fixed colors (never themed): ink, aged paper, purple stamp ink, wood.
  const INK = '#111111';
  const PAPER = '#fbf3dc';
  const PAPER_SHADE = '#e6d9b5';
  const RULE = '#c9bd9c';
  const STAMP = '#5b2a86';
  const WOOD = '#9a6634';
  const W = '#ffffff';
  const MOUTH = '#5b1420';
  const TONGUE = '#e8667a';
  const TAILS = {
    a: 'L124 128 Q118 140 110 130 Q102 140 94 130 Q86 140 78 130 Q70 140 62 130 Q58 136 56 128',
    b: 'L124 130 Q120 138 114 128 Q106 140 98 128 Q90 140 82 128 Q74 140 66 128 Q60 140 56 130',
  };
  const body = (tail: 'a' | 'b') => `M58 44 Q58 24 90 24 Q122 24 122 44 ${TAILS[tail]} Z`;
  const pose = $derived(POSES[frame]);
</script>

{#snippet glove(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="2.5" stroke-linejoin="round">
    <rect x="-7" y="5" width="14" height="7" rx="3" fill={W} />
    <path d="M-9 4 C-12 -6 -6 -12 0 -12 C6 -12 12 -6 9 4 Z" fill={W} />
    <path d="M-3 -11 V-4 M3 -11 V-4" fill="none" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet stampTool(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="2" stroke-linejoin="round">
    <circle cx="0" cy="-17" r="5.5" fill={WOOD} />
    <rect x="-3" y="-13" width="6" height="17" fill={WOOD} />
    <rect x="-13" y="3" width="26" height="8" rx="2" fill={INK} />
    <rect x="-12" y="11" width="24" height="3.5" fill={STAMP} stroke="none" />
  </g>
{/snippet}

{#snippet eyes(kind: Eyes)}
  {#if kind === 'shut'}
    <path d="M70 42 L84 48 L70 54 M110 42 L96 48 L110 54" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  {:else if kind === 'laugh'}
    <path d="M70 50 Q78 38 86 50 M94 50 Q102 38 110 50" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
  {:else}
    {#if kind !== 'wince'}<ellipse cx="78" cy="48" rx="9" ry="12" fill={W} stroke={INK} stroke-width="2.5" />{/if}
    <ellipse cx="102" cy="48" rx="9" ry="12" fill={W} stroke={INK} stroke-width="2.5" />
    {#if kind !== 'wince'}
      <ellipse cx="75" cy="50" rx="4.5" ry="7" fill={INK} />
      <path d="M75 50 L80 46 L77 42 Z" fill={W} />
    {:else}
      <path d="M70 42 L84 48 L70 54" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
    {/if}
    <ellipse cx="99" cy="50" rx="4.5" ry="7" fill={INK} />
    <path d="M99 50 L104 46 L101 42 Z" fill={W} />
    {#if kind === 'smug'}
      <path d="M68 46 Q78 34 88 46 Q78 40 68 46 Z M92 46 Q102 34 112 46 Q102 40 92 46 Z" fill={INK} />
    {:else if kind === 'angry'}
      <path d="M64 33 L88 41 M116 33 L92 41" stroke={INK} stroke-width="5" stroke-linecap="round" />
    {:else if kind === 'wince'}
      <path d="M94 31 Q103 27 112 32" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
    {/if}
  {/if}
{/snippet}

{#snippet mouth(kind: Mouth)}
  {#if kind === 'grin'}
    <path d="M74 62 Q90 78 106 62 Q90 68 74 62 Z" fill={W} stroke={INK} stroke-width="2" stroke-linejoin="round" />
    <path d="M82 65 V69 M90 66 V72 M98 65 V69" stroke={INK} stroke-width="1.5" />
  {:else if kind === 'open'}
    <ellipse cx="90" cy="67" rx="10" ry="8" fill={MOUTH} stroke={INK} stroke-width="2" />
    <ellipse cx="90" cy="71" rx="5" ry="2.5" fill={TONGUE} />
  {:else if kind === 'o'}
    <ellipse cx="90" cy="67" rx="5" ry="6.5" fill={MOUTH} stroke={INK} stroke-width="2" />
  {:else if kind === 'grimace'}
    <rect x="78" y="61" width="24" height="9" rx="3" fill={W} stroke={INK} stroke-width="2" />
    <path d="M84 61 V70 M90 61 V70 M96 61 V70 M78 65.5 H102" stroke={INK} stroke-width="1.3" />
  {:else if kind === 'laugh'}
    <path d="M72 60 Q90 86 108 60 Z" fill={MOUTH} stroke={INK} stroke-width="2" stroke-linejoin="round" />
    <ellipse cx="90" cy="72" rx="7" ry="3.5" fill={TONGUE} />
  {:else if kind === 'tongue'}
    <path d="M84 65 Q85 77 91 76 Q96 75 95 66" fill={TONGUE} stroke={INK} stroke-width="1.5" />
    <path d="M76 62 Q90 70 104 62" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
  {/if}
{/snippet}

{#snippet paper(tail: 'a' | 'b', fold: boolean)}
  <path d={body(tail)} fill={PAPER} stroke={INK} stroke-width="3" stroke-linejoin="round" />
  {#if fold}<path d="M104 24.5 Q121 25 121.5 42 L106 40 Z" fill={PAPER_SHADE} stroke={INK} stroke-width="2" stroke-linejoin="round" />{/if}
  <path d="M66 98 H114 M66 106 H114 M66 114 H102" stroke={RULE} stroke-width="1.5" />
  <g transform="rotate(-8 90 84)">
    <rect x="68" y="76" width="44" height="16" rx="2" fill="none" stroke={STAMP} stroke-width="2" />
    <text x="90" y="88" text-anchor="middle" font-size="9" font-family="IBM Plex Mono, monospace" font-weight="700" fill={STAMP}>DUE 3·16</text>
  </g>
{/snippet}

{#snippet star(x: number, y: number, s: number)}
  <path
    transform="translate({x} {y}) scale({s})"
    d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z"
    fill={INK}
  />
{/snippet}

{#snippet extra(e: Extra)}
  {#if e === 'motion'}
    <path d="M150 50 H164 M152 62 H170 M150 74 H162" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else if e === 'impact'}
    <path d="M30 116 L18 108 M30 128 L12 128 M32 140 L20 150 M44 146 L42 160" stroke={INK} stroke-width="3" stroke-linecap="round" />
    <text x="8" y="86" font-size="17" font-family="Bangers, Impact, sans-serif" fill={INK} transform="rotate(-12 8 86)">FINED!</text>
  {:else if e === 'stars'}
    {@render star(36, 24, 1)}
    {@render star(150, 30, 0.8)}
    {@render star(160, 54, 0.6)}
  {:else if e === 'sweat'}
    <path d="M136 30 Q132 38 136 42 Q141 38 136 30 Z" fill={W} stroke={INK} stroke-width="2" />
  {:else if e === 'ha'}
    <text x="134" y="22" font-size="16" font-family="Bangers, Impact, sans-serif" fill={INK} transform="rotate(10 134 22)">HA!</text>
    <text x="22" y="34" font-size="13" font-family="Bangers, Impact, sans-serif" fill={INK} transform="rotate(-10 22 34)">HA HA</text>
  {:else if e === 'stampmark'}
    <g transform="rotate(-12 34 132)">
      <rect x="6" y="122" width="56" height="20" rx="2" fill="none" stroke={STAMP} stroke-width="2.5" />
      <text x="34" y="137" text-anchor="middle" font-size="13" font-family="Bangers, Impact, sans-serif" fill={STAMP}>FINED</text>
    </g>
  {/if}
{/snippet}

{#snippet character(p: Pose)}
  <g transform={p.tf}>
    <path d={p.armL} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    <path d={p.armR} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    {@render paper(p.tail, !!p.fold)}
    {@render eyes(p.eyes)}
    {@render mouth(p.mouth)}
    {@render glove(p.gloveL[0], p.gloveL[1], p.gloveL[2])}
    {@render stampTool(p.stamp[0], p.stamp[1], p.stamp[2])}
    {@render glove(p.stamp[0], p.stamp[1], p.stamp[2])}
  </g>
  {#each p.extras ?? [] as e}{@render extra(e)}{/each}
{/snippet}

<svg class="phantom-fine" viewBox="0 0 180 180" width={size} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="90" cy="168" rx={frame === 'defeated-gone' ? 40 : 30} ry="5" fill="rgb(0 0 0 / 0.16)" />
  {#if pose}
    {@render character(pose)}
  {:else if frame === 'defeated-crumple'}
    {@render stampTool(150, 154, 95)}
    <path d="M64 124 C54 132 52 142 56 150" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    <path d="M118 124 C128 134 130 144 126 152" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    <path
      d="M60 110 L70 90 L86 97 L96 84 L112 94 L123 108 L118 126 L124 140 L104 148 L90 142 L74 150 L60 138 L65 124 Z"
      fill={PAPER}
      stroke={INK}
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path d="M70 100 L84 116 M106 98 L98 118 M78 140 L92 128 L110 138" fill="none" stroke={RULE} stroke-width="2" />
    <path d="M78 112 m-5 0 a5 5 0 1 1 5 5 a3 3 0 1 1 -3 -3 M102 112 m-5 0 a5 5 0 1 1 5 5 a3 3 0 1 1 -3 -3" fill="none" stroke={INK} stroke-width="2.2" />
    <path d="M80 130 q3 -3 6 0 t6 0 t6 0" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
    {@render glove(56, 152, 180)}
    {@render glove(126, 154, 180)}
    {@render star(70, 76, 0.9)}
    {@render star(112, 72, 0.7)}
  {:else if frame === 'defeated-tear'}
    <defs>
      <clipPath id="{uid}-l"><path d="M0 0 H92 L86 40 L94 80 L86 120 L92 180 H0 Z" /></clipPath>
      <clipPath id="{uid}-r"><path d="M92 0 H180 V180 H92 L86 120 L94 80 L86 40 Z" /></clipPath>
    </defs>
    {@render stampTool(150, 154, 95)}
    <g transform="rotate(-20 70 150) translate(-14 8)" clip-path="url(#{uid}-l)">
      {@render paper('a', true)}
      <path d="M70 42 L84 48 L70 54" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
      <path d="M74 64 q4 -4 8 0 t8 0" fill="none" stroke={INK} stroke-width="2.5" />
    </g>
    <g transform="rotate(20 110 150) translate(14 8)" clip-path="url(#{uid}-r)">
      {@render paper('a', true)}
      <path d="M110 42 L96 48 L110 54" fill="none" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
      <path d="M90 64 q4 -4 8 0 t8 0" fill="none" stroke={INK} stroke-width="2.5" />
    </g>
    <path d="M88 20 L90 8 M80 22 L74 12 M98 22 L104 12" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else if frame === 'defeated-poof'}
    {@render stampTool(150, 154, 95)}
    <g stroke={INK} stroke-width="3">
      <circle cx="68" cy="102" r="22" fill={W} />
      <circle cx="96" cy="88" r="26" fill={W} />
      <circle cx="120" cy="106" r="22" fill={W} />
      <circle cx="92" cy="120" r="24" fill={W} />
    </g>
    <g fill={W}>
      <circle cx="68" cy="102" r="20" />
      <circle cx="96" cy="88" r="24" />
      <circle cx="120" cy="106" r="20" />
      <circle cx="92" cy="120" r="22" />
    </g>
    <g fill={PAPER} stroke={INK} stroke-width="2">
      <rect x="30" y="64" width="14" height="10" transform="rotate(-25 37 69)" />
      <rect x="142" y="70" width="12" height="9" transform="rotate(30 148 74)" />
      <rect x="50" y="138" width="12" height="8" transform="rotate(15 56 142)" />
      <rect x="128" y="136" width="14" height="9" transform="rotate(-20 135 140)" />
    </g>
    {@render star(40, 40, 1)}
    {@render star(150, 44, 0.9)}
    <text x="72" y="110" font-size="22" font-family="Bangers, Impact, sans-serif" fill={INK}>POOF</text>
  {:else if frame === 'defeated-gone'}
    {@render stampTool(124, 156, 95)}
    <g fill={PAPER} stroke={INK} stroke-width="2">
      <rect x="54" y="158" width="16" height="8" transform="rotate(-8 62 162)" />
      <rect x="76" y="160" width="12" height="7" transform="rotate(12 82 163)" />
      <rect x="94" y="157" width="14" height="8" transform="rotate(-4 101 161)" />
    </g>
    <!-- The little leftover wisp floats off, dazed. -->
    <g transform="translate(70 30) scale(0.42)" opacity="0.85">
      <path d={body('b')} fill={PAPER} stroke={INK} stroke-width="5" />
      <path d="M70 40 L86 56 M86 40 L70 56 M94 40 L110 56 M110 40 L94 56" stroke={INK} stroke-width="5" stroke-linecap="round" />
      <path d="M78 70 q4 -5 8 0 t8 0 t8 0" fill="none" stroke={INK} stroke-width="4" />
    </g>
    <path d="M118 30 q6 -4 12 0 M122 22 q5 -3 10 0" fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" />
  {/if}
</svg>

<style>
  .phantom-fine {
    display: block;
    flex: none;
  }
</style>
