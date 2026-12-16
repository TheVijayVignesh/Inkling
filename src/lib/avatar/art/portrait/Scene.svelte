<script lang="ts">
  // Scenes (portrait slot "scene"): a backdrop behind either character, in a 160 × 200 box whose floor line is y 182
  // (where the character stands). Fixed colours chosen so the black ink drop and Shadow stay readable in every theme
  // and mode; theme tokens only for accents. Static (no animation), decorative.
  import { INFO, INK, PAPER, RED, REWARD, W, WOOD } from '../colors';

  let { id, uid }: { id: string; uid: string } = $props();
  const rays = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
</script>

<defs>
  <pattern id="{uid}-dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill={INK} opacity="0.12" /></pattern>
</defs>
<g data-scene={id}>
  {#if id === 'scene-burst'}
    <rect width="160" height="200" fill={REWARD} />
    <g transform="translate(80 96)">
      {#each rays as a}<path d="M0 0 L-14 -150 L14 -150 Z" fill={W} opacity="0.55" transform="rotate({a})" />{/each}
    </g>
    <rect width="160" height="200" fill="url(#{uid}-dots)" />
    <rect y="182" width="160" height="18" fill={W} opacity="0.6" />
  {:else if id === 'scene-newsroom'}
    <rect width="160" height="200" fill="#e9e2cf" />
    <rect y="150" width="160" height="50" fill={WOOD} />
    <path d="M0 150 H160" stroke={INK} stroke-width="2" />
    <g stroke={INK} stroke-width="1.5">
      <rect x="10" y="18" width="38" height="48" fill={PAPER} transform="rotate(-4 29 42)" />
      <rect x="114" y="22" width="36" height="44" fill={PAPER} transform="rotate(5 132 44)" />
    </g>
    <g stroke={INK} stroke-width="1.6" opacity="0.6"><path d="M15 26 H40 M15 32 H42 M15 38 H34 M118 30 H144 M118 36 H140 M118 42 H146" transform="rotate(-1 80 34)" /></g>
    <text x="28" y="60" font-size="7" font-weight="700" text-anchor="middle" fill={INK} transform="rotate(-4 29 42)">EXTRA!</text>
    <circle cx="132" cy="58" r="4" fill={RED} stroke={INK} stroke-width="1" />
    <rect x="58" y="10" width="44" height="18" rx="2" fill={W} stroke={INK} stroke-width="1.5" />
    <path d="M80 14 V24 M75 19 H85" stroke={INK} stroke-width="1.4" />
  {:else if id === 'scene-library'}
    <rect width="160" height="200" fill="#d8c3a0" />
    {#each [24, 70, 116] as y}
      <rect x="0" y={y + 36} width="160" height="6" fill={WOOD} stroke={INK} stroke-width="1.5" />
      {#each Array.from({ length: 13 }, (_, i) => i) as i}
        <rect x={4 + i * 12} y={y + 6 + (i % 3) * 3} width="9" height={30 - (i % 3) * 3} fill={[RED, INFO, REWARD, '#4f7a4a', '#7b4b8f'][(i + y) % 5]} stroke={INK} stroke-width="1" />
      {/each}
    {/each}
    <rect y="162" width="160" height="38" fill="#8a5a2f" />
    <path d="M0 162 H160" stroke={INK} stroke-width="2" />
  {:else if id === 'scene-beach'}
    <rect width="160" height="200" fill="#bfe6f5" />
    <circle cx="128" cy="34" r="16" fill={REWARD} stroke={INK} stroke-width="2" />
    <path d="M0 120 Q40 112 80 120 T160 120 V160 H0 Z" fill="#4aa3c8" stroke={INK} stroke-width="2" />
    <path d="M10 134 q8 -4 16 0 M60 140 q8 -4 16 0 M112 132 q8 -4 16 0" fill="none" stroke={W} stroke-width="2" stroke-linecap="round" />
    <path d="M0 156 Q80 146 160 158 V200 H0 Z" fill="#f2d49b" stroke={INK} stroke-width="2" />
    <path d="M26 30 q6 -5 12 0 M36 46 q5 -4 10 0" fill="none" stroke={INK} stroke-width="1.6" stroke-linecap="round" />
  {:else if id === 'scene-night'}
    <rect width="160" height="200" fill="#3f5fae" />
    <circle cx="118" cy="40" r="17" fill="#fdf2b0" stroke={INK} stroke-width="2" />
    <circle cx="126" cy="34" r="15" fill="#3f5fae" />
    <g fill="#fdf2b0">{#each [[24, 30], [52, 56], [86, 22], [20, 96], [140, 90], [70, 84], [104, 120]] as [x, y]}<path d="M{x} {y - 4} L{x + 1.2} {y - 1.2} L{x + 4} {y} L{x + 1.2} {y + 1.2} L{x} {y + 4} L{x - 1.2} {y + 1.2} L{x - 4} {y} L{x - 1.2} {y - 1.2} Z" />{/each}</g>
    <path d="M0 160 Q40 146 80 158 T160 152 V200 H0 Z" fill="#9fb7e6" stroke={INK} stroke-width="2" />
  {:else if id === 'scene-city'}
    <rect width="160" height="200" fill="#f7c9a8" />
    <circle cx="80" cy="96" r="30" fill="#ffe39a" />
    <g stroke={INK} stroke-width="1.6" fill="#b9c4dc">
      <rect x="4" y="80" width="26" height="90" /><rect x="34" y="58" width="22" height="112" /><rect x="104" y="70" width="24" height="100" /><rect x="132" y="92" width="24" height="78" />
      <path d="M60 170 V104 H74 V90 H86 V104 H100 V170 Z" />
    </g>
    <g fill={REWARD} stroke={INK} stroke-width="0.8">
      {#each [[10, 92], [18, 108], [40, 70], [46, 92], [110, 84], [118, 100], [138, 104], [144, 120], [66, 116], [88, 116]] as [x, y]}<rect x={x} y={y} width="5" height="7" />{/each}
    </g>
    <rect y="170" width="160" height="30" fill="#8e95a6" />
    <path d="M0 170 H160 M0 186 H160" stroke={INK} stroke-width="2" stroke-dasharray="0" />
    <path d="M10 186 H30 M50 186 H70 M90 186 H110 M130 186 H150" stroke={W} stroke-width="3" />
  {:else if id === 'scene-circuit'}
    <rect width="160" height="200" fill="#2f7d5a" />
    <g fill="none" stroke="#9ee6b8" stroke-width="2" stroke-linecap="round" opacity="0.8">
      <path d="M0 30 H40 L52 42 H90 M160 54 H120 L108 66 H70 M0 120 H24 L36 108 H60 M160 140 H130 L118 128 H96 M30 0 V20 M130 0 V36" />
    </g>
    <g fill={REWARD} stroke={INK} stroke-width="1.2">
      {#each [[90, 42], [70, 66], [60, 108], [96, 128], [40, 30], [120, 54]] as [x, y]}<circle cx={x} cy={y} r="3.5" />{/each}
    </g>
    <rect x="56" y="12" width="48" height="22" rx="2" fill={INK} />
    <g stroke={INK} stroke-width="2">{#each [60, 68, 76, 84, 92, 100] as x}<path d="M{x} 10 V6 M{x} 34 V38" />{/each}</g>
    <rect y="170" width="160" height="30" fill="#1f5a40" />
    <path d="M0 170 H160" stroke={INK} stroke-width="2" />
  {:else if id === 'scene-lair'}
    <rect width="160" height="200" fill="#c4586a" />
    <path d="M0 0 H160 V60 Q140 40 120 64 Q100 30 80 58 Q60 26 40 62 Q20 36 0 58 Z" fill="#7a2a3c" />
    <ellipse cx="80" cy="190" rx="110" ry="60" fill="#ffb15c" opacity="0.55" />
    <g fill="#7a2a3c" stroke={INK} stroke-width="1.5">
      <path d="M12 182 L22 140 L32 182 Z M128 182 L140 132 L152 182 Z" />
    </g>
    <g transform="translate(80 84)" opacity="0.6">
      <ellipse rx="22" ry="16" fill="#7a2a3c" />
      <path d="M-20 -6 L-34 -16 M-20 6 L-34 12 M20 -6 L34 -16 M20 6 L34 12 M-8 -16 L-14 -28 M8 -16 L14 -28" stroke="#7a2a3c" stroke-width="3" />
      <circle cx="-7" cy="-4" r="3" fill={RED} /><circle cx="7" cy="-4" r="3" fill={RED} />
    </g>
    <rect y="182" width="160" height="18" fill="#7a2a3c" />
    <path d="M0 182 H160" stroke="#ff8a3d" stroke-width="2" />
  {:else if id === 'scene-bamboo'}
    <!-- Shadow only: a pale moonlit grove, light enough behind the black silhouette. -->
    <rect width="160" height="200" fill="#dcecd2" />
    <circle cx="112" cy="40" r="20" fill="#fbf7e4" stroke={INK} stroke-width="1.5" />
    <g stroke={INK} stroke-width="1.5">
      {#each [[10, 7, '#7fb07a'], [34, 5, '#93c08c'], [128, 6, '#7fb07a'], [148, 5, '#93c08c'], [58, 4, '#a9cfa0'], [100, 4, '#a9cfa0']] as [x, w, fill]}
        <rect x={Number(x) - Number(w) / 2} y="-2" width={w} height="186" fill={String(fill)} />
        {#each [30, 70, 110, 150] as y}<path d="M{Number(x) - Number(w) / 2 - 1} {y + (Number(x) % 17)} h{Number(w) + 2}" stroke-width="2" />{/each}
      {/each}
    </g>
    <g fill="#5f9e5a" stroke={INK} stroke-width="1">
      <path d="M12 54 q12 -8 24 -4 q-12 2 -24 4 Z M36 96 q-14 -6 -26 0 q12 2 26 0 Z M130 74 q-14 -8 -26 -2 q12 2 26 2 Z M146 120 q12 -8 14 -2 q-6 2 -14 2 Z" />
    </g>
    <rect y="182" width="160" height="18" fill="#8fb48a" />
    <path d="M0 182 H160" stroke={INK} stroke-width="2" />
  {:else if id === 'scene-rooftops'}
    <!-- Shadow only: curved temple roofs below a big red moon at dusk. -->
    <rect width="160" height="200" fill="#f6c79c" />
    <rect width="160" height="70" fill="#f2a983" />
    <circle cx="80" cy="66" r="34" fill="#e2573f" stroke={INK} stroke-width="2" />
    <g fill="#8a4a52" stroke={INK} stroke-width="1.6" stroke-linejoin="round">
      <path d="M-4 128 Q20 122 30 112 Q40 122 64 126 L58 132 H2 Z" />
      <rect x="10" y="132" width="42" height="50" />
      <path d="M96 118 Q122 112 134 98 Q146 112 168 116 L162 124 H102 Z" />
      <rect x="108" y="124" width="48" height="58" />
      <path d="M106 150 Q126 144 134 136 Q142 144 164 148 L158 154 H110 Z" />
    </g>
    <g fill={REWARD} stroke={INK} stroke-width="1">
      <rect x="22" y="146" width="7" height="10" /><rect x="34" y="146" width="7" height="10" /><rect x="122" y="164" width="7" height="10" /><rect x="138" y="164" width="7" height="10" />
    </g>
    <rect y="182" width="160" height="18" fill="#6b3a44" />
    <path d="M0 182 H160" stroke={INK} stroke-width="2" />
  {/if}
</g>
