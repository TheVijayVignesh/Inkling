<script lang="ts">
  // Inkling: original mascot in the 1930s rubber-hose style (noodle limbs, white gloves, pie-cut eyes, big shoes).
  // Deliberately distinct from existing characters: ink-drop body with a curled tip, no horns, no bow tie,
  // no white face mask; wears a kerchief in the theme's reward color. Static poses only; decorative (aria-hidden).
  import type { MascotPose } from '../home/model';

  let { pose = 'idle', size = 96 }: { pose?: MascotPose; size?: number } = $props();

  // Always a black ink drop with white gloves, in light and dark mode alike.
  const W = '#ffffff';
  const INK = '#111111';
  const MOUTH = '#5b1420';
  const TONGUE = '#e8667a';
  const BODY = 'M80 20 C80 20 38 64 38 98 A42 42 0 0 0 122 98 C122 64 80 20 80 20 Z';
</script>

{#snippet glove(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot})" stroke={INK} stroke-width="2.5" stroke-linejoin="round">
    <rect x="-7" y="5" width="14" height="7" rx="3" fill={W} />
    <path d="M-9 4 C-12 -6 -6 -12 0 -12 C6 -12 12 -6 9 4 Z" fill={W} />
    <path d="M-3 -11 V-4 M3 -11 V-4" fill="none" stroke-linecap="round" />
  </g>
{/snippet}

{#snippet shoe(x: number, y: number, rot: number)}
  <g transform="translate({x} {y}) rotate({rot})">
    <ellipse rx="13" ry="7" fill={INK} />
    <ellipse cx="-5" cy="-3" rx="4" ry="1.8" fill={W} />
  </g>
{/snippet}

{#snippet pupil(cx: number, cy: number)}
  <ellipse {cx} {cy} rx="6" ry="9.5" fill={INK} />
  <path d="M{cx} {cy} L{cx + 7} {cy - 5} L{cx + 2} {cy - 11} Z" fill={W} />
{/snippet}

{#snippet kerchief()}
  <path d="M60 120 Q80 127 100 120 L83 140 Q80 143 77 140 Z" fill="var(--reward)" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
{/snippet}

{#snippet curl()}
  <path d="M80 24 C82 10 98 6 100 16 C101 24 91 26 91 19" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
{/snippet}

{#snippet limbs(d: string)}
  <path {d} fill="none" stroke={INK} stroke-width="5.5" stroke-linecap="round" />
{/snippet}

<svg
  class="mascot"
  viewBox="0 0 160 180"
  width={size}
  height={(size * 180) / 160}
  aria-hidden="true"
  data-pose={pose}
>
  {#if pose === 'idle'}
    <!-- Waving hello, other hand on hip. -->
    {@render limbs('M72 136 C71 150 68 158 66 163 M88 136 C90 150 94 158 97 163')}
    {@render shoe(60, 166, -4)}
    {@render shoe(103, 166, 4)}
    {@render limbs('M42 104 C24 104 22 120 38 124 M118 102 C134 96 138 78 134 64')}
    {@render curl()}
    <path d={BODY} fill={INK} />
    <ellipse cx="66" cy="82" rx="12" ry="16" fill={W} />
    <ellipse cx="94" cy="82" rx="12" ry="16" fill={W} />
    {@render pupil(68, 85)}
    {@render pupil(96, 85)}
    <path d="M64 104 Q80 120 96 104 Q80 112 64 104 Z" fill={W} />
    {@render kerchief()}
    {@render glove(41, 123, 100)}
    {@render glove(134, 58, 12)}
    <path d="M146 46 Q153 54 148 64 M152 40 Q162 52 155 66" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else if pose === 'fighting'}
    <!-- Boxing stance: wide feet, fists up, brows down, gritted grin. -->
    {@render limbs('M70 136 C64 150 54 158 46 164 M90 136 C96 150 106 158 114 164')}
    {@render shoe(40, 166, -12)}
    {@render shoe(120, 166, 12)}
    {@render limbs('M44 108 C30 112 26 98 34 86 M116 104 C132 106 138 92 130 78')}
    {@render curl()}
    <path d={BODY} fill={INK} />
    <ellipse cx="66" cy="86" rx="12" ry="14" fill={W} />
    <ellipse cx="94" cy="86" rx="12" ry="14" fill={W} />
    {@render pupil(70, 90)}
    {@render pupil(91, 90)}
    <!-- Angled brows cut into the eyes. -->
    <path d="M50 70 L80 82 L80 70 Z M110 70 L80 82 L80 70 Z" fill={INK} />
    <rect x="64" y="104" width="32" height="11" rx="4" fill={W} stroke={INK} stroke-width="1.5" />
    <path d="M72 104 V115 M80 104 V115 M88 104 V115 M64 109.5 H96" stroke={INK} stroke-width="1.5" />
    {@render kerchief()}
    {@render glove(34, 80, -20)}
    {@render glove(130, 72, 20)}
    <path d="M14 70 H24 M10 80 H22 M140 58 H152 M142 68 H156" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else if pose === 'cheering'}
    <!-- Mid-jump, arms thrown up, eyes squeezed shut with joy. -->
    <path d="M58 174 H102 M68 179 H92" stroke={INK} stroke-width="3" stroke-linecap="round" />
    <g transform="translate(0 -8)">
      {@render limbs('M72 136 C64 148 54 150 46 146 M88 136 C96 148 106 150 114 146')}
      {@render shoe(40, 146, -25)}
      {@render shoe(120, 146, 25)}
      {@render limbs('M42 100 C28 86 22 64 28 46 M118 100 C132 86 138 64 132 46')}
      {@render curl()}
      <path d={BODY} fill={INK} />
      <path d="M54 86 Q66 66 78 86" fill="none" stroke={W} stroke-width="5.5" stroke-linecap="round" />
      <path d="M82 86 Q94 66 106 86" fill="none" stroke={W} stroke-width="5.5" stroke-linecap="round" />
      <path d="M60 98 Q80 136 100 98 Q80 106 60 98 Z" fill={MOUTH} stroke={W} stroke-width="2.5" stroke-linejoin="round" />
      <ellipse cx="80" cy="114" rx="8" ry="4.5" fill={TONGUE} />
      {@render kerchief()}
      {@render glove(28, 40, -10)}
      {@render glove(132, 40, 10)}
    </g>
    <g fill={INK}>
      <path d="M12 24 L14 32 L22 34 L14 36 L12 44 L10 36 L2 34 L10 32 Z" />
      <path d="M148 18 L150 26 L158 28 L150 30 L148 38 L146 30 L138 28 L146 26 Z" />
      <path d="M18 92 L19.5 97 L24 98 L19.5 99 L18 104 L16.5 99 L12 98 L16.5 97 Z" />
      <path d="M144 88 L145.5 93 L150 94 L145.5 95 L144 100 L142.5 95 L138 94 L142.5 93 Z" />
    </g>
  {:else if pose === 'thinking'}
    <!-- Hand on chin, one eye squinting, the other rolled up in thought. -->
    {@render limbs('M72 136 C71 150 68 158 66 163 M88 136 C90 150 94 158 97 163')}
    {@render shoe(60, 166, -4)}
    {@render shoe(103, 166, 4)}
    {@render limbs('M42 104 C24 104 22 120 38 124 M118 102 C138 110 126 132 104 120')}
    {@render curl()}
    <path d={BODY} fill={INK} />
    <ellipse cx="66" cy="80" rx="12" ry="17" fill={W} />
    <ellipse cx="94" cy="84" rx="12" ry="14" fill={W} />
    {@render pupil(62, 72)}
    {@render pupil(92, 88)}
    <path d="M80 84 A14 14 0 0 1 108 84 Z" fill={INK} />
    <path d="M56 58 Q66 50 77 55" fill="none" stroke={W} stroke-width="3.5" stroke-linecap="round" />
    <path d="M62 108 q6 -5 12 0 t12 0" fill="none" stroke={W} stroke-width="3" stroke-linecap="round" />
    {@render kerchief()}
    {@render glove(41, 123, 100)}
    {@render glove(100, 116, -70)}
    <path
      d="M126 22 Q126 10 138 10 Q150 10 150 21 Q150 28 142 31 Q138 33 138 39"
      fill="none"
      stroke={INK}
      stroke-width="5"
      stroke-linecap="round"
    />
    <circle cx="138" cy="48" r="3.5" fill={INK} />
  {:else}
    <!-- Dozing on its feet in a nightcap, arms dangling. -->
    <g fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 46 H24 L14 56 H24" />
      <path d="M26 20 H40 L26 34 H40" />
    </g>
    <g transform="rotate(-6 80 166)">
      {@render limbs('M72 136 C71 150 68 158 66 163 M88 136 C90 150 94 158 97 163')}
      {@render shoe(60, 166, -4)}
      {@render shoe(103, 166, 4)}
      {@render limbs('M42 104 C32 116 34 130 32 138 M118 104 C128 116 126 130 128 138')}
      <path d={BODY} fill={INK} />
      <path d="M58 48 C62 18 104 6 132 42 C116 30 108 32 102 46 Z" fill="var(--info)" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
      <rect x="54" y="42" width="52" height="10" rx="5" fill={W} stroke={INK} stroke-width="2.5" transform="rotate(-4 80 47)" />
      <circle cx="134" cy="46" r="6" fill={W} stroke={INK} stroke-width="2.5" />
      <path d="M55 84 Q66 94 77 84" fill="none" stroke={W} stroke-width="4.5" stroke-linecap="round" />
      <path d="M83 84 Q94 94 105 84" fill="none" stroke={W} stroke-width="4.5" stroke-linecap="round" />
      <ellipse cx="80" cy="108" rx="4.5" ry="5.5" fill={MOUTH} stroke={W} stroke-width="2" />
      {@render kerchief()}
      {@render glove(32, 145, 180)}
      {@render glove(128, 145, 180)}
    </g>
  {/if}
</svg>

<style>
  .mascot {
    flex: none;
    display: block;
  }
  /* Dark mode: the black character stands in a halftone spotlight of the reward color, like a night-edition panel. */
  :global(:root[data-mode='dark']) .mascot {
    background:
      radial-gradient(rgb(0 0 0 / 0.18) 20%, transparent 22%) 0 0 / 8px 8px,
      radial-gradient(ellipse 50% 46% at 50% 54%, var(--reward) 98%, transparent 100%);
    border-radius: 50%;
  }
</style>
