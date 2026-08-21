<script lang="ts" module>
  // "The Unbound Folio" (marked: table cells are parsed before the references they use exist). A towering open book:
  // leather covers spread like a cloak, a maw of fanned pages edged with paper teeth, spectacles bobbing on coiled
  // springs above the spine, stray eyes blinking in the margins, quill-fingered hands and ribbon bookmarks for tails.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  import Glove from './parts/Glove.svelte';
  import Hose from './parts/Hose.svelte';
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();

  const INK = '#111111';
  const W = '#ffffff';
  const LEATHER = '#6b3f2a';
  const LEATHER_DK = '#4a2a1b';
  const PAGE = '#f8f1de';
  const RULE = '#c9bd9c';
  const GILT = '#d4a537';
  const BLUE = '#25406b';
  const RIBBON = '#a3263a';
  const MAW = '#2a0d14';

  type Eyes = 'peer' | 'wide' | 'shut' | 'smug';
  interface Pose {
    tf: string;
    spread: number;
    maw: number;
    eyes: Eyes;
    specs: string;
    left: { d: string; hand: [number, number, number] };
    right: { d: string; hand: [number, number, number] };
    flutter?: boolean;
    torn?: boolean;
    stamp?: boolean;
  }
  const POSES: Record<string, Pose> = {
    idle: {
      tf: '',
      spread: 50,
      maw: 10,
      eyes: 'peer',
      specs: '',
      left: { d: 'M80 124 C60 134 52 154 58 170', hand: [58, 176, 190] },
      right: { d: 'M180 124 C200 134 208 154 202 170', hand: [202, 176, 170] },
    },
    'attack-windup': {
      tf: 'translate(6 -2) rotate(4 130 222)',
      spread: 64,
      maw: 22,
      eyes: 'wide',
      specs: 'translate(0 -8)',
      flutter: true,
      left: { d: 'M66 124 C46 120 40 100 50 84', hand: [52, 78, -10] },
      right: { d: 'M194 124 C218 112 222 84 210 62', hand: [208, 56, -20] },
    },
    attack: {
      tf: 'translate(-12 2) rotate(-7 130 222)',
      spread: 58,
      maw: 26,
      eyes: 'wide',
      specs: 'translate(-6 2) rotate(-8 130 26)',
      left: { d: 'M72 124 C54 118 40 114 28 114', hand: [24, 114, 250] },
      right: { d: 'M188 124 C206 140 212 160 206 176', hand: [206, 182, 170] },
    },
    hurt: {
      tf: 'translate(10 2) rotate(8 130 222)',
      spread: 40,
      maw: 4,
      eyes: 'shut',
      specs: 'translate(10 -4) rotate(18 130 26)',
      torn: true,
      left: { d: 'M90 124 C70 110 66 88 72 70', hand: [72, 64, -10] },
      right: { d: 'M170 124 C196 124 214 110 220 94', hand: [222, 88, 30] },
    },
    victory: {
      tf: 'translate(0 -4)',
      spread: 66,
      maw: 14,
      eyes: 'smug',
      specs: 'translate(0 -4)',
      stamp: true,
      left: { d: 'M64 124 C46 112 46 92 58 76', hand: [60, 70, 0] },
      right: { d: 'M196 124 C214 134 218 152 210 166', hand: [210, 172, 170] },
    },
  };
  const pose = $derived(POSES[frame]);
</script>

{#snippet quill(x: number, y: number, rot: number)}
  <!-- A hand whose fingers are three long quills. -->
  <g transform="translate({x} {y}) rotate({rot})">
    {#each [-26, 0, 26] as a}
      <g transform="rotate({a})">
        <path d="M0 -6 C-7 -18 -6 -34 0 -46 C6 -34 7 -18 0 -6 Z" fill={W} stroke={INK} stroke-width="2" stroke-linejoin="round" />
        <path d="M0 -8 V-44 M0 -18 L-4 -22 M0 -28 L4 -32" stroke={INK} stroke-width="1.2" />
        <path d="M0 -44 L0 -50" stroke={BLUE} stroke-width="2.5" stroke-linecap="round" />
      </g>
    {/each}
  </g>
  <Glove {x} {y} rot={rot + 180} s={1.2} />
{/snippet}

{#snippet eye(cx: number, cy: number, r: number, kind: Eyes)}
  {#if kind === 'shut'}
    <path d="M{cx - r} {cy} Q{cx} {cy + r * 0.6} {cx + r} {cy}" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else}
    <circle {cx} {cy} r={r} fill={W} stroke={INK} stroke-width="2" />
    <circle cx={cx - r * 0.35} {cy} r={kind === 'wide' ? r * 0.55 : r * 0.4} fill={INK} />
    {#if kind === 'peer' || kind === 'smug'}
      <path d="M{cx - r - 1} {cy - r * (kind === 'smug' ? 0.15 : 0.45)} L{cx + r + 1} {cy - r * 0.8} L{cx + r + 1} {cy - r - 2} L{cx - r - 1} {cy - r - 2} Z" fill={INK} />
    {/if}
  {/if}
{/snippet}

{#snippet book(p: Pose)}
  {@const w = p.spread}
  <!-- Covers spread like a cloak; page blocks inside; the page maw down the middle. -->
  <path d="M128 60 L128 200 L{128 - w} 188 L{128 - w} 72 Z" fill={LEATHER} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M132 60 L132 200 L{132 + w} 188 L{132 + w} 72 Z" fill={LEATHER} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
  <path d="M{128 - w + 6} 80 L{128 - w + 6} 180 M{132 + w - 6} 80 L{132 + w - 6} 180" stroke={GILT} stroke-width="2.5" />
  <path d="M128 66 L128 194 L{128 - w + 12} 182 L{128 - w + 12} 78 Z" fill={PAGE} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  <path d="M132 66 L132 194 L{132 + w - 12} 182 L{132 + w - 12} 78 Z" fill={PAGE} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
  {#each [96, 112, 128, 144, 160, 176] as y}
    <path d="M{128 - w + 18} {y - 4} L120 {y}" stroke={RULE} stroke-width="1.6" />
    <path d="M140 {y} L{132 + w - 18} {y - 4}" stroke={RULE} stroke-width="1.6" />
  {/each}
  {#if p.flutter}
    <path d="M{128 - w + 14} 70 C{110 - w / 2} 50 {120 - w / 3} 40 118 60 M{132 + w - 14} 70 C{150 + w / 2} 50 {140 + w / 3} 40 142 60" fill={PAGE} stroke={INK} stroke-width="2" />
  {/if}
  <path d="M{130 - p.maw} 84 C{130 - p.maw * 1.4} 120 {130 - p.maw * 1.4} 150 {130 - p.maw} 186 L{130 + p.maw} 186 C{130 + p.maw * 1.4} 150 {130 + p.maw * 1.4} 120 {130 + p.maw} 84 Z" fill={MAW} stroke={INK} stroke-width="2.5" />
  {#each [94, 106, 118, 130, 142, 154, 166, 178] as y, i}
    <path d="M{130 - p.maw * 1.3} {y - 5} L{130 - p.maw * 0.3} {y} L{130 - p.maw * 1.3} {y + 5} Z" fill={W} stroke={INK} stroke-width="1.2" opacity={i % 2 ? 1 : 0.95} />
    <path d="M{130 + p.maw * 1.3} {y + 1} L{130 + p.maw * 0.3} {y + 6} L{130 + p.maw * 1.3} {y + 11} Z" fill={W} stroke={INK} stroke-width="1.2" />
  {/each}
  <!-- Eyes in the margins. -->
  {@render eye(128 - w + 30, 100, 6, p.eyes)}
  {@render eye(132 + w - 28, 120, 5, p.eyes)}
  {@render eye(128 - w + 26, 166, 4.5, p.eyes)}
  {#if p.stamp}
    <g transform="rotate(-10 {132 + w - 30} 158)">
      <circle cx={132 + w - 30} cy="158" r="14" fill="none" stroke={BLUE} stroke-width="3" />
      <text x={132 + w - 30} y="163.5" text-anchor="middle" font-size="15" font-family="Bangers, Impact, sans-serif" fill={BLUE}>[?]</text>
    </g>
  {/if}
  {#if p.torn}
    <path d="M{128 - w} 120 L{128 - w + 10} 126 L{128 - w + 4} 134 L{128 - w + 14} 140" fill="none" stroke={INK} stroke-width="2.5" />
  {/if}
  <rect x="124" y="54" width="12" height="10" rx="2" fill={LEATHER_DK} stroke={INK} stroke-width="2.5" />
{/snippet}

{#snippet specs(p: Pose)}
  <!-- Spectacles bobbing on coiled springs above the spine. -->
  <path d="M126 56 L122 50 L130 46 L122 42 L130 38 L126 34 M134 56 L138 50 L130 46" fill="none" stroke={INK} stroke-width="2" stroke-linejoin="round" />
  <g transform={p.specs}>
    <circle cx="110" cy="24" r="15" fill={W} stroke={INK} stroke-width="3.5" />
    <circle cx="150" cy="24" r="15" fill={W} stroke={INK} stroke-width="3.5" />
    <path d="M125 22 Q130 16 135 22 M95 22 L78 16 M165 22 L182 16" fill="none" stroke={INK} stroke-width="3" />
    {#if p.eyes === 'shut'}
      <path d="M100 26 Q110 30 120 26 M140 26 Q150 30 160 26" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {:else}
      <circle cx="105" cy="24" r={p.eyes === 'wide' ? 7 : 5} fill={INK} />
      <circle cx="145" cy="24" r={p.eyes === 'wide' ? 7 : 5} fill={INK} />
      {#if p.eyes !== 'wide'}<path d="M96 {p.eyes === 'smug' ? 20 : 16} L124 12 M136 12 L164 {p.eyes === 'smug' ? 20 : 16}" stroke={INK} stroke-width="3.5" stroke-linecap="round" />{/if}
    {/if}
  </g>
{/snippet}

<svg class="folio" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <ellipse cx="130" cy="226" rx="90" ry="9" fill={INK} />
  <ellipse cx="130" cy="226" rx="90" ry="9" fill="none" stroke="#efe4c6" stroke-width="2.5" />
  {#if pose}
    <g transform="translate(130 224) scale(1.14) translate(-130 -224)"><g transform={pose.tf}>
      <Hose d="M112 196 C110 208 104 216 98 222" />
      <Hose d="M148 196 C150 208 156 216 162 222" />
      <path d="M84 222 h20 M156 222 h20" stroke={INK} stroke-width="8" stroke-linecap="round" />
      <path d="M126 196 C122 206 126 214 120 226 L126 222 L128 228 M136 196 C140 206 136 214 142 224 L136 222 L134 228" fill="none" stroke={RIBBON} stroke-width="4" stroke-linejoin="round" />
      <Hose d={pose.left.d} />
      <Hose d={pose.right.d} />
      {@render book(pose)}
      {@render specs(pose)}
      {@render quill(pose.left.hand[0], pose.left.hand[1], pose.left.hand[2])}
      {@render quill(pose.right.hand[0], pose.right.hand[1], pose.right.hand[2])}
    </g></g>
    {#if pose.torn}
      <path d="M40 40 l10 4 l-4 8 Z M22 76 l9 -2 l1 8 Z" fill={PAGE} stroke={INK} stroke-width="2" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- Slammed shut and fallen flat; the spectacles cracked beside it; one ribbon still twitching. -->
    <path d="M44 222 L216 222 L210 194 L50 194 Z" fill={LEATHER} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M54 200 H206 M54 206 H206 M54 212 H206" stroke={PAGE} stroke-width="3" />
    <path d="M60 196 L60 220 M200 196 L200 220" stroke={GILT} stroke-width="2.5" />
    <path d="M206 210 C222 212 230 220 240 216" fill="none" stroke={RIBBON} stroke-width="4" />
    <g transform="translate(-34 168) rotate(-12 130 24)">
      <circle cx="110" cy="24" r="15" fill={W} stroke={INK} stroke-width="3.5" />
      <circle cx="150" cy="24" r="15" fill={W} stroke={INK} stroke-width="3.5" />
      <path d="M125 22 Q130 16 135 22" fill="none" stroke={INK} stroke-width="3" />
      <path d="M100 14 L112 26 L104 34 M144 18 L156 30" stroke={INK} stroke-width="2" />
    </g>
    <Hose d="M180 196 C190 180 200 176 210 180" w={7} />
    {@render quill(212, 182, 70)}
  {/if}
</svg>

<style>
  .folio {
    display: block;
    flex: none;
  }
</style>
