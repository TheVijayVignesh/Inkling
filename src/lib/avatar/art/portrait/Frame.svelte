<script lang="ts">
  // Frames (portrait slot "frame"): drawn over the edge of a 160 × 200 portrait, inside a 12-unit margin so the
  // character is never covered. Ink, white and theme tokens only. Static, decorative.
  import { INK, PAPER, RED, REWARD, W, WOOD } from '../colors';

  let { id }: { id: string } = $props();
  const perfs = (n: number, len: number) => Array.from({ length: n }, (_, i) => ((i + 0.5) * len) / n);
  const leaf = 'M0 0 C4 -3 9 -2 11 0 C9 2 4 3 0 0 Z';
</script>

<g data-frame={id} fill="none">
  {#if id === 'frame-comic'}
    <rect x="3" y="3" width="154" height="194" stroke={INK} stroke-width="6" />
    <path d="M3 3 L28 3 L3 28 Z M157 197 L132 197 L157 172 Z" fill={REWARD} stroke={INK} stroke-width="2" />
    <path d="M142 6 l4 8 l9 -3 l-5 8 l8 5 l-9 2 l2 9 l-8 -5 l-5 8 l-1 -9 l-9 1 l6 -7 l-6 -7 l9 1 Z" fill={RED} stroke={INK} stroke-width="1.6" />
  {:else if id === 'frame-stamp'}
    <rect x="4" y="4" width="152" height="192" stroke={W} stroke-width="8" />
    <g fill={INK}>
      {#each perfs(14, 152) as x}<circle cx={4 + x} cy="2" r="3" /><circle cx={4 + x} cy="198" r="3" />{/each}
      {#each perfs(18, 192) as y}<circle cx="2" cy={4 + y} r="3" /><circle cx="158" cy={4 + y} r="3" />{/each}
    </g>
    <rect x="9" y="9" width="142" height="182" stroke={INK} stroke-width="1.5" />
    <text x="146" y="24" font-size="11" font-weight="700" text-anchor="end" fill={INK}>10¢</text>
  {:else if id === 'frame-film'}
    <rect x="0" y="0" width="13" height="200" fill={INK} />
    <rect x="147" y="0" width="13" height="200" fill={INK} />
    <g fill={W}>{#each perfs(12, 200) as y}<rect x="3.5" y={y - 4} width="6" height="8" rx="1.5" /><rect x="150.5" y={y - 4} width="6" height="8" rx="1.5" />{/each}</g>
    <path d="M13 1 H147 M13 199 H147" stroke={INK} stroke-width="2" />
  {:else if id === 'frame-gold'}
    <rect x="5" y="5" width="150" height="190" stroke={REWARD} stroke-width="10" />
    <rect x="1" y="1" width="158" height="198" stroke={INK} stroke-width="2" />
    <rect x="10" y="10" width="140" height="180" stroke={INK} stroke-width="2" />
    <path d="M5 5 h150 v190 h-150 Z" stroke={W} stroke-width="1.2" stroke-dasharray="2 6" opacity="0.8" />
    {#each [[5, 5], [155, 5], [5, 195], [155, 195]] as [x, y]}<circle cx={x} cy={y} r="7" fill={REWARD} stroke={INK} stroke-width="2" /><circle cx={x} cy={y} r="2.5" fill={W} />{/each}
  {:else if id === 'frame-newsprint'}
    <rect x="2" y="2" width="156" height="196" stroke={INK} stroke-width="3" />
    <rect x="2" y="2" width="156" height="28" fill={PAPER} stroke={INK} stroke-width="3" />
    <text x="80" y="22" font-size="15" font-weight="700" text-anchor="middle" fill={INK} font-family="Bangers, 'Comic Neue', sans-serif" letter-spacing="1">THE DAILY INK</text>
    <path d="M8 26 H152" stroke={INK} stroke-width="1" />
    <rect x="2" y="184" width="156" height="14" fill={PAPER} stroke={INK} stroke-width="2" />
    <text x="80" y="194.5" font-size="7.5" font-weight="700" text-anchor="middle" fill={INK}>EVENING EDITION · ONE INK DROP</text>
  {:else if id === 'frame-casefile'}
    <path d="M2 14 H54 L62 4 H110 L118 14 H158 V198 H2 Z" stroke={INK} stroke-width="3" />
    <path d="M2 14 H54 L62 4 H110 L118 14 H158 V22 H2 Z" fill="#e3c27a" stroke={INK} stroke-width="2" />
    <text x="86" y="15" font-size="8" font-weight="700" text-anchor="middle" fill={INK}>CASE No. 404</text>
    <g transform="translate(118 176) rotate(-14)">
      <rect x="-34" y="-10" width="68" height="20" rx="3" stroke={RED} stroke-width="2.5" fill={W} fill-opacity="0.7" />
      <text x="0" y="4.5" font-size="11" font-weight="700" text-anchor="middle" fill={RED}>CASE CLOSED</text>
    </g>
  {:else if id === 'frame-laurel'}
    <rect x="2" y="2" width="156" height="196" stroke={INK} stroke-width="3" />
    {#each [0, 1] as side}
      <g transform={side ? 'translate(160 0) scale(-1 1)' : ''}>
        <path d="M30 186 Q8 140 14 70" stroke={WOOD} stroke-width="2.5" />
        {#each [180, 166, 152, 138, 124, 110, 96, 82] as y, i}
          <g transform="translate({y > 150 ? 22 - (186 - y) * 0.25 : 14 + (y - 70) * 0.07} {y}) rotate({-60 - i * 3})"><path d={leaf} fill={REWARD} stroke={INK} stroke-width="1.2" transform="scale(1.4)" /></g>
          <g transform="translate({y > 150 ? 22 - (186 - y) * 0.25 : 14 + (y - 70) * 0.07} {y}) rotate({-130 + i * 2})"><path d={leaf} fill={REWARD} stroke={INK} stroke-width="1.2" transform="scale(1.2)" /></g>
        {/each}
      </g>
    {/each}
    <path d="M50 186 L80 176 L110 186 L104 196 L80 188 L56 196 Z" fill={RED} stroke={INK} stroke-width="2" />
  {:else if id === 'frame-scroll'}
    <!-- Shadow only: a hanging scroll, wooden rods top and bottom, paper margins, a red seal. -->
    <path d="M6 10 H154 M6 190 H154" stroke={PAPER} stroke-width="12" />
    <path d="M4 4 V196 M156 4 V196" stroke={PAPER} stroke-width="8" />
    <rect x="8" y="16" width="144" height="168" stroke={INK} stroke-width="1.5" />
    {#each [4, 188] as y}
      <rect x="-2" y={y} width="164" height="9" rx="4.5" fill={WOOD} stroke={INK} stroke-width="2" />
      <circle cx="2" cy={y + 4.5} r="5" fill={INK} /><circle cx="158" cy={y + 4.5} r="5" fill={INK} />
    {/each}
    <g transform="translate(140 168)">
      <rect x="-9" y="-9" width="18" height="18" rx="2" fill={RED} stroke={INK} stroke-width="1.5" />
      <path d="M-5 -4 H5 M0 -6 V6 M-5 4 H5" stroke={W} stroke-width="1.6" stroke-linecap="round" />
    </g>
  {:else if id === 'frame-iron'}
    <!-- Shadow only: forged black iron with rivets and a spike at each corner. -->
    <rect x="5" y="5" width="150" height="190" stroke="#2b2b30" stroke-width="10" />
    <rect x="1" y="1" width="158" height="198" stroke={INK} stroke-width="2" />
    <rect x="10" y="10" width="140" height="180" stroke={INK} stroke-width="2" />
    <path d="M5 5 h150 v190 h-150 Z" stroke="#6d6d78" stroke-width="1" stroke-dasharray="1 9" />
    <g fill="#8a8a96" stroke={INK} stroke-width="0.8">{#each [30, 55, 80, 105, 130] as x}<circle cx={x} cy="5" r="1.8" /><circle cx={x} cy="195" r="1.8" />{/each}{#each [40, 70, 100, 130, 160] as y}<circle cx="5" cy={y} r="1.8" /><circle cx="155" cy={y} r="1.8" />{/each}</g>
    {#each [[0, 0, 0], [160, 0, 90], [160, 200, 180], [0, 200, 270]] as [x, y, r]}
      <path d="M0 0 L22 4 L12 12 L4 22 Z" fill="#2b2b30" stroke={INK} stroke-width="1.5" transform="translate({x} {y}) rotate({r})" />
    {/each}
  {/if}
</g>
