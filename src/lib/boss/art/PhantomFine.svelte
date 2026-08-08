<script lang="ts" module>
  // "The Phantom Fine": an original eldritch horror in 1930s rubber-hose style. A towering, hunched robe of torn
  // overdue-ledger pages rising from a pool of ink; a crumpled paper mask with six slit-pupilled eyes and a jagged
  // paper-toothed grin; four twisting hose limbs (a giant date stamp, a clawed reaching glove, a trailing scroll of
  // fines, a bare tendril). The silhouette does the work: few frames, each a distinct pose.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  // Fixed colors (never themed).
  const INK = '#111111';
  const PAPER = '#f6ecd2';
  const PAPER_BACK = '#ddcfa9';
  const RULE = '#b9ab86';
  const STAMP = '#5b2a86';
  const RED = '#e63946';
  const WOOD = '#9a6634';
  const W = '#ffffff';
  const MAW = '#2a0d14';
  const HALO = '#efe4c6';

  type Eyes = 'glare' | 'wide' | 'shut' | 'smug' | 'dead';
  type Mouth = 'grin' | 'roar' | 'grimace' | 'gloat' | 'slack';
  interface Arm {
    d: string;
    width?: number;
    end?: { kind: 'glove' | 'claw' | 'stamp'; x: number; y: number; rot: number };
  }
  interface Pose {
    tf: string;
    eyes: Eyes;
    mouth: Mouth;
    arms: Arm[];
    crack?: boolean;
    impact?: boolean;
    mark?: boolean;
  }

  // Shoulders: upper right (184 100), upper left (92 102), lower left (80 150), lower right (194 160).
  const SCROLL_ARM: Arm = { d: 'M82 150 C58 160 50 178 60 194', end: { kind: 'glove', x: 60, y: 197, rot: 180 } };
  const TENDRIL: Arm = { d: 'M192 160 C222 164 238 182 228 198 C222 208 232 214 242 208', width: 7 };
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      eyes: 'glare',
      mouth: 'grin',
      arms: [
        { d: 'M184 100 C212 92 230 70 222 48 C216 32 224 22 234 20', end: { kind: 'stamp', x: 234, y: 18, rot: 18 } },
        { d: 'M92 102 C66 110 52 96 40 110 C30 122 22 126 14 122', end: { kind: 'claw', x: 12, y: 120, rot: -100 } },
        SCROLL_ARM,
        TENDRIL,
      ],
    },
    'attack-windup': {
      tf: 'rotate(5 130 214)',
      eyes: 'wide',
      mouth: 'roar',
      arms: [
        { d: 'M184 100 C206 76 214 48 200 26 C194 14 182 10 172 12', end: { kind: 'stamp', x: 170, y: 10, rot: -60 } },
        { d: 'M92 102 C76 92 70 76 78 60', end: { kind: 'claw', x: 79, y: 56, rot: -15 } },
        SCROLL_ARM,
        TENDRIL,
      ],
    },
    attack: {
      tf: 'rotate(-9 130 214) translate(-10 0)',
      eyes: 'wide',
      mouth: 'roar',
      impact: true,
      arms: [
        { d: 'M184 100 C170 132 120 150 72 160 C52 164 42 172 36 184', end: { kind: 'stamp', x: 34, y: 188, rot: -112 } },
        { d: 'M92 102 C66 96 46 82 24 82', end: { kind: 'claw', x: 20, y: 82, rot: -84 } },
        SCROLL_ARM,
        TENDRIL,
      ],
    },
    hurt: {
      tf: 'rotate(7 130 214) translate(8 0)',
      eyes: 'shut',
      mouth: 'grimace',
      crack: true,
      arms: [
        { d: 'M184 100 C206 98 224 90 236 76', end: { kind: 'stamp', x: 238, y: 72, rot: 120 } },
        { d: 'M92 102 C80 80 76 56 88 36', end: { kind: 'claw', x: 89, y: 32, rot: 12 } },
        SCROLL_ARM,
        TENDRIL,
      ],
    },
    victory: {
      tf: 'translate(0 -6)',
      eyes: 'smug',
      mouth: 'gloat',
      mark: true,
      arms: [
        { d: 'M184 100 C208 80 216 50 206 22', end: { kind: 'stamp', x: 206, y: 17, rot: 0 } },
        { d: 'M92 102 C66 86 52 60 60 34', end: { kind: 'claw', x: 61, y: 30, rot: 4 } },
        SCROLL_ARM,
        TENDRIL,
      ],
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet glove(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot}) scale(1.5)" stroke={INK} stroke-width="2.2" stroke-linejoin="round">
    <rect x="-7" y="5" width="14" height="7" rx="3" fill={W} />
    <path d="M-9 4 C-12 -6 -6 -12 0 -12 C6 -12 12 -6 9 4 Z" fill={W} />
  </g>
{/snippet}

{#snippet claw(x: number, y: number, rot: number)}
  <!-- A rubber-hose glove gone wrong: long, pointed fingers. -->
  <g transform="translate({x} {y}) rotate({rot}) scale(1.5)" stroke={INK} stroke-width="2.2" stroke-linejoin="round">
    <rect x="-7" y="6" width="14" height="7" rx="3" fill={W} />
    <path d="M-8 6 L-12 -14 L-5 -2 L-3 -20 L1 -3 L5 -20 L6 -2 L12 -13 L8 6 Z" fill={W} />
  </g>
{/snippet}

{#snippet stamp(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot}) scale(1.9)" stroke={INK} stroke-width="1.8" stroke-linejoin="round">
    <circle cx="0" cy="-17" r="5.5" fill={WOOD} />
    <rect x="-3" y="-13" width="6" height="17" fill={WOOD} />
    <rect x="-13" y="3" width="26" height="8" rx="2" fill={INK} />
    <rect x="-12" y="11" width="24" height="3.5" fill={STAMP} stroke="none" />
  </g>
  {@render glove(x, y, rot)}
{/snippet}

{#snippet arm(a: Arm)}
  <!-- Cream "sticker" outline under each limb so the ink reads on dark stages too. -->
  <path d={a.d} fill="none" stroke={HALO} stroke-width={(a.width ?? 9) + 6} stroke-linecap="round" stroke-linejoin="round" />
  <path d={a.d} fill="none" stroke={INK} stroke-width={a.width ?? 9} stroke-linecap="round" stroke-linejoin="round" />
{/snippet}

{#snippet armEnd(a: Arm)}
  {#if a.end?.kind === 'glove'}{@render glove(a.end.x, a.end.y, a.end.rot)}
  {:else if a.end?.kind === 'claw'}{@render claw(a.end.x, a.end.y, a.end.rot)}
  {:else if a.end?.kind === 'stamp'}{@render stamp(a.end.x, a.end.y, a.end.rot)}{/if}
{/snippet}

{#snippet scroll()}
  <!-- The list of fines, unrolled to the floor. -->
  <path d="M50 200 L72 200 L76 226 L46 226 Z" fill={PAPER} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  <path d="M53 207 H70 M52 213 H71 M51 219 H72" stroke={RULE} stroke-width="1.5" />
{/snippet}

{#snippet pool()}
  <path d="M26 224 C38 204 84 212 130 210 C178 208 224 204 236 224 C204 236 58 236 26 224 Z" fill={INK} />
  <path d="M26 224 C38 204 84 212 130 210 C178 208 224 204 236 224 C204 236 58 236 26 224 Z" fill="none" stroke={HALO} stroke-width="3" />
  <path d="M40 222 C26 214 22 200 34 194 M222 220 C236 212 240 198 230 192" fill="none" stroke={HALO} stroke-width="10" stroke-linecap="round" />
  <path d="M40 222 C26 214 22 200 34 194 M222 220 C236 212 240 198 230 192" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
{/snippet}

{#snippet bodyShape(crack: boolean)}
  <!-- Back sheet, then the hunched robe of ledger pages with a torn hem. -->
  <path d="M80 212 C74 170 78 124 98 94 C112 74 136 66 158 70 C186 76 202 104 200 146 C198 178 200 200 204 212 Z" fill={PAPER_BACK} stroke={INK} stroke-width="3" />
  <path
    d="M70 214 C62 170 64 120 86 88 C100 66 128 56 150 60 C182 66 198 96 196 140 C194 176 196 200 200 214 L188 204 L178 214 L166 202 L154 214 L142 204 L130 214 L118 203 L106 214 L94 204 L82 214 Z"
    fill={PAPER}
    stroke={INK}
    stroke-width="4"
    stroke-linejoin="round"
  />
  <path d="M84 132 H188 M80 146 H190 M78 160 H190 M78 174 H190 M78 188 H192" stroke={RULE} stroke-width="1.6" />
  <!-- Tally of days overdue, scratched into the page. -->
  <path d="M96 140 V156 M102 140 V156 M108 140 V156 M114 140 V156 M92 154 L118 142 M128 166 V182 M134 166 V182 M140 166 V182" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
  <g transform="rotate(-10 160 150)">
    <rect x="138" y="140" width="52" height="16" rx="2" fill="none" stroke={STAMP} stroke-width="2.4" />
    <text x="164" y="152.5" text-anchor="middle" font-size="10" font-family="IBM Plex Mono, monospace" font-weight="700" fill={STAMP}>OVERDUE</text>
  </g>
  <g transform="rotate(8 112 192)">
    <rect x="92" y="184" width="42" height="14" rx="2" fill="none" stroke={RED} stroke-width="2" />
    <text x="113" y="194.5" text-anchor="middle" font-size="8.5" font-family="IBM Plex Mono, monospace" font-weight="700" fill={RED}>PAST DUE</text>
  </g>
  {#if crack}<path d="M120 70 L130 96 L118 118 L134 140 L122 168" fill="none" stroke={INK} stroke-width="3" stroke-linejoin="round" />{/if}
{/snippet}

{#snippet eye(cx: number, cy: number, rx: number, ry: number, kind: Eyes, big = false)}
  {#if kind === 'shut'}
    <path d="M{cx - rx} {cy - ry / 3} L{cx + rx} {cy} L{cx - rx} {cy + ry / 3}" fill="none" stroke={INK} stroke-width={big ? 4 : 2.5} stroke-linecap="round" stroke-linejoin="round" />
  {:else if kind === 'dead'}
    <path d="M{cx - rx * 0.7} {cy - ry * 0.6} L{cx + rx * 0.7} {cy + ry * 0.6} M{cx + rx * 0.7} {cy - ry * 0.6} L{cx - rx * 0.7} {cy + ry * 0.6}" stroke={INK} stroke-width={big ? 4 : 2.5} stroke-linecap="round" />
  {:else}
    <!-- Each eye sits in a hollow ink socket. -->
    <ellipse cx={cx + 1} cy={cy + 1} rx={rx + (big ? 6 : 3.5)} ry={ry + (big ? 6 : 3.5)} fill={INK} />
    <ellipse {cx} {cy} {rx} {ry} fill={W} stroke={INK} stroke-width={big ? 3 : 2} />
    {#if big}<ellipse cx={cx - 2} {cy} rx={rx * 0.62} ry={ry * 0.72} fill={RED} />{/if}
    <ellipse cx={cx - rx * 0.2} {cy} rx={kind === 'wide' ? rx * 0.36 : rx * 0.2} ry={ry * 0.7} fill={INK} />
    {#if kind === 'glare' || kind === 'smug'}
      <!-- Heavy lid slanting down toward the middle of the face. -->
      <path d="M{cx - rx - 2} {cy - ry * (kind === 'smug' ? 0.1 : 0.45)} L{cx + rx + 2} {cy - ry * 0.95} L{cx + rx + 2} {cy - ry - 3} L{cx - rx - 2} {cy - ry - 3} Z" fill={INK} />
    {/if}
  {/if}
{/snippet}

{#snippet head(eyes: Eyes, mouth: Mouth)}
  <path
    d="M62 66 L76 36 L100 46 L114 20 L134 38 L158 26 L162 56 L174 80 L152 102 L120 108 L90 104 L66 94 Z"
    fill={PAPER}
    stroke={INK}
    stroke-width="4"
    stroke-linejoin="round"
  />
  <path d="M80 44 L94 60 M150 36 L140 54 M70 86 L84 80 M160 92 L150 84" stroke={RULE} stroke-width="2" />
  {@render eye(114, 64, 15, 17, eyes, true)}
  {@render eye(86, 58, 8, 9, eyes)}
  {@render eye(142, 50, 9, 10, eyes)}
  {@render eye(128, 32, 5, 6, eyes)}
  {@render eye(96, 82, 5, 5.5, eyes)}
  {@render eye(152, 74, 6, 7, eyes)}
  {#if mouth === 'grin' || mouth === 'gloat'}
    <path d="M74 90 Q118 {mouth === 'gloat' ? 122 : 112} 166 82 Q120 104 74 90 Z" fill={MAW} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M82 93 L88 101 L94 95 L100 104 L107 97 L113 106 L120 98 L126 105 L132 96 L138 101 L145 92 L151 96 L158 87" fill={W} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
  {:else if mouth === 'roar'}
    <path d="M78 88 Q120 134 164 84 Q120 96 78 88 Z" fill={MAW} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M84 90 L90 100 L96 92 L103 102 L110 94 L117 104 L124 95 L131 104 L138 94 L145 101 L152 91 L158 96" fill={W} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
    <path d="M96 118 L102 108 L108 118 L116 110 L122 120 L130 110 L136 118 L144 108" fill={W} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
  {:else if mouth === 'grimace'}
    <path d="M80 92 L92 86 L104 94 L116 86 L128 94 L140 86 L152 92 L160 88 L156 98 L84 100 Z" fill={W} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
    <path d="M92 87 V99 M104 93 V99 M116 87 V99 M128 93 V99 M140 87 V99" stroke={INK} stroke-width="1.5" />
  {:else}
    <path d="M86 96 Q100 90 114 98 T146 94" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
  {/if}
{/snippet}

<svg class="phantom-fine" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  {#if pose}
    {@render pool()}
    {@render scroll()}
    <g transform={pose.tf}>
      {#each pose.arms as a}{@render arm(a)}{/each}
      {@render bodyShape(!!pose.crack)}
      {@render head(pose.eyes, pose.mouth)}
      {#each pose.arms as a}{@render armEnd(a)}{/each}
    </g>
    {#if pose.impact}
      <path d="M24 200 L8 194 M22 212 L4 214 M30 222 L16 232" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
    {/if}
    {#if pose.crack}
      <!-- Two torn flecks of paper, no more. -->
      <rect x="40" y="40" width="10" height="7" fill={PAPER} stroke={INK} stroke-width="2" transform="rotate(-25 45 43)" />
      <rect x="22" y="70" width="8" height="6" fill={PAPER} stroke={INK} stroke-width="2" transform="rotate(20 26 73)" />
    {/if}
    {#if pose.mark}
      <g transform="rotate(-12 36 226)">
        <rect x="4" y="214" width="66" height="22" rx="2" fill={PAPER} stroke={STAMP} stroke-width="3" />
        <text x="37" y="231" text-anchor="middle" font-size="16" font-family="Bangers, Impact, sans-serif" fill={STAMP}>FINED</text>
      </g>
    {/if}
  {:else if frame === 'defeated'}
    {@render pool()}
    <!-- Collapsed into its own ink: pages slumped, mask fallen sideways, limbs limp, stamp dropped. -->
    {@render arm({ d: 'M60 222 C40 210 34 196 56 200 C70 202 74 214 90 210', width: 8 })}
    {@render arm({ d: 'M200 222 C222 214 236 202 222 198 C208 194 206 212 190 210', width: 8 })}
    {@render glove(52, 200, -70)}
    <path
      d="M70 218 C70 196 84 172 112 162 C140 154 176 160 192 180 C200 192 200 206 204 218 L192 212 L180 220 L168 210 L156 220 L144 211 L132 220 L120 210 L108 220 L96 211 L84 220 Z"
      fill={PAPER}
      stroke={INK}
      stroke-width="4"
      stroke-linejoin="round"
    />
    <path d="M96 190 H188 M88 202 H196" stroke={RULE} stroke-width="1.6" />
    <path d="M134 162 L142 182 L132 198 L144 214" fill="none" stroke={INK} stroke-width="3" />
    <g transform="rotate(-28 110 160) translate(-4 70)">
      <path
        d="M62 66 L76 36 L100 46 L114 20 L134 38 L158 26 L162 56 L174 80 L152 102 L120 108 L90 104 L66 94 Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="4"
        stroke-linejoin="round"
      />
      {@render eye(114, 64, 15, 17, 'dead', true)}
      {@render eye(86, 58, 8, 9, 'dead')}
      {@render eye(142, 50, 9, 10, 'dead')}
      {@render eye(128, 32, 5, 6, 'shut')}
      {@render eye(96, 82, 5, 5.5, 'dead')}
      {@render eye(152, 74, 6, 7, 'shut')}
      <path d="M86 96 Q100 90 114 98 T146 94" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
    </g>
    {@render stamp(226, 214, 100)}
  {/if}
</svg>

<style>
  .phantom-fine {
    display: block;
    flex: none;
  }
</style>
