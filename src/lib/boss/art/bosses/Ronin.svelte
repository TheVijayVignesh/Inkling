<script lang="ts" module>
  // "The Ronin of the Lost Crest" (Multer: the request loses its context). Drawn more realistically than the other
  // bosses, after the user's reference: a slim masterless samurai with natural proportions, a conical straw hat, a
  // black mask with red slit eyes, a shaded crimson kimono and hakama, black armoured sleeves and gauntlets, one
  // gold-laced shoulder plate, the katana resting on his shoulder (red tassel), a red scabbard at the hip with a
  // claim tag, and a family crest torn from his chest. One quick draw: raise, then the flash.
  export const FRAMES = ['idle', 'attack-windup', 'attack', 'hurt', 'defeated', 'victory'] as const;
</script>

<script lang="ts">
  let { frame = 'idle', size = 220 }: { frame?: string; size?: number } = $props();
  const uid = $props.id();

  const OUT = '#0b0b0f';
  const RED = '#b51d22';
  const RED_DK = '#5e0a0f';
  const RED_LT = '#d8463c';
  const ARMOR = '#1b1b23';
  const ARMOR_LT = '#3c3c4a';
  const GOLD = '#d4a03a';
  const STRAW = '#c8833a';
  const STRAW_DK = '#7e4318';
  const EYE = '#ff4b2b';
  const STEEL = '#e9eef1';
  const TAG = '#e2c38c';

  type P = [number, number];
  type Eyes = 'glow' | 'flare' | 'dim' | 'narrow';
  interface Arm {
    s: P;
    e: P;
    h: P;
  }
  interface Pose {
    tf: string;
    eyes: Eyes;
    hat: number;
    front: Arm;
    back: Arm;
    /** Katana grip (in the front hand) and blade tip. */
    sword: [P, P];
    swordBehind: boolean;
    slash?: boolean;
    hurt?: boolean;
  }
  const ON_HIP: Arm = { s: [158, 78], e: [176, 104], h: [162, 126] };
  const POSES: Record<string, Pose> = {
    idle: { tf: '', eyes: 'glow', hat: 0, front: { s: [106, 78], e: [84, 104], h: [92, 76] }, back: ON_HIP, sword: [[92, 76], [238, 22]], swordBehind: true },
    'attack-windup': {
      tf: 'translate(4 8) rotate(2 130 222)',
      eyes: 'flare',
      hat: 5,
      front: { s: [106, 78], e: [88, 58], h: [98, 32] },
      back: { s: [158, 78], e: [146, 50], h: [110, 30] },
      sword: [[104, 31], [232, -22]],
      swordBehind: true,
    },
    attack: {
      tf: 'translate(-14 6) rotate(-5 130 222)',
      eyes: 'flare',
      hat: -8,
      front: { s: [106, 78], e: [80, 92], h: [52, 98] },
      back: { s: [158, 78], e: [180, 70], h: [198, 52] },
      sword: [[52, 98], [-20, 156]],
      swordBehind: false,
      slash: true,
    },
    hurt: {
      tf: 'translate(12 2) rotate(7 130 222)',
      eyes: 'dim',
      hat: 14,
      front: { s: [106, 78], e: [90, 62], h: [76, 46] },
      back: { s: [158, 78], e: [184, 88], h: [208, 80] },
      sword: [[76, 46], [36, -18]],
      swordBehind: false,
      hurt: true,
    },
    victory: {
      tf: 'translate(0 -3)',
      eyes: 'narrow',
      hat: -3,
      front: { s: [106, 78], e: [94, 100], h: [110, 62] },
      back: ON_HIP,
      sword: [[110, 62], [118, -26]],
      swordBehind: false,
    },
  };
  const pose = $derived(POSES[frame]);

  /** A tapered limb segment from a to b as a closed path. */
  function seg(a: P, b: P, wa: number, wb: number) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const p = (q: P, w: number, s: number) => `${(q[0] + nx * w * s).toFixed(1)} ${(q[1] + ny * w * s).toFixed(1)}`;
    return `M${p(a, wa, 1)} L${p(b, wb, 1)} L${p(b, wb, -1)} L${p(a, wa, -1)} Z`;
  }
  const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const sword = (s: [P, P]) => {
    const [g, t] = s;
    const a = Math.atan2(t[1] - g[1], t[0] - g[0]);
    return { deg: (a * 180) / Math.PI, len: Math.hypot(t[0] - g[0], t[1] - g[1]), pommel: [g[0] - 30 * Math.cos(a), g[1] - 30 * Math.sin(a)] as P };
  };
</script>

{#snippet arm(a: Arm)}
  <!-- Crimson sleeve over the upper arm, black armoured forearm in plates, a gauntleted fist. -->
  <path d={seg(a.s, a.e, 10, 8)} fill={RED} stroke={OUT} stroke-width="1.6" stroke-linejoin="round" />
  <path d={seg(lerp(a.s, a.e, 0.5), a.e, 6, 8)} fill={RED_DK} opacity="0.6" />
  <circle cx={a.e[0]} cy={a.e[1]} r="6.5" fill={ARMOR} stroke={OUT} stroke-width="1.4" />
  <path d={seg(a.e, a.h, 6, 4.8)} fill={ARMOR} stroke={ARMOR_LT} stroke-width="1.8" stroke-linejoin="round" />
  {#each [0.3, 0.55, 0.8] as t}
    {@const q = lerp(a.e, a.h, t)}
    <circle cx={q[0]} cy={q[1]} r="2.2" fill={ARMOR_LT} />
  {/each}
  <ellipse cx={a.h[0]} cy={a.h[1]} rx="6.5" ry="5.5" fill={ARMOR} stroke={ARMOR_LT} stroke-width="1.8" />
  <path d="M{a.h[0] - 4} {a.h[1] - 2} h7" stroke={ARMOR_LT} stroke-width="1.5" stroke-linecap="round" />
{/snippet}

{#snippet katana(s: [P, P])}
  {@const g = sword(s)}
  <g transform="translate({s[0][0]} {s[0][1]}) rotate({g.deg})">
    <path d="M9 -2 C{g.len * 0.5} -4 {g.len * 0.85} -5 {g.len} -7 C{g.len * 0.86} -1 {g.len * 0.5} 2.2 9 2.2 Z" fill={STEEL} stroke={OUT} stroke-width="1.5" stroke-linejoin="round" />
    <path d="M12 0.8 C{g.len * 0.5} -0.4 {g.len * 0.8} -1.6 {g.len - 6} -4" fill="none" stroke="#a9b5bc" stroke-width="1" />
    <path d="M-30 0 L6 0" stroke={OUT} stroke-width="6.5" stroke-linecap="round" />
    <path d="M-26 -2.5 L-23 2.5 M-20 -2.5 L-17 2.5 M-14 -2.5 L-11 2.5 M-8 -2.5 L-5 2.5" stroke={GOLD} stroke-width="1.2" />
    <ellipse cx="7" cy="0" rx="2.5" ry="6.5" fill={GOLD} stroke={OUT} stroke-width="1.4" />
  </g>
  <g transform="translate({g.pommel[0]} {g.pommel[1]})">
    <path d="M0 0 C-2 6 1 12 0 18" fill="none" stroke={RED} stroke-width="2" />
    <path d="M-3.5 17 L0 32 L3.5 17 Z" fill={RED} stroke={OUT} stroke-width="1" stroke-linejoin="round" />
  </g>
{/snippet}

{#snippet hat()}
  <path d="M130 -4 L182 38 C160 46 100 46 78 38 Z" fill="url(#{uid}-straw)" stroke={OUT} stroke-width="1.8" stroke-linejoin="round" />
  <path d="M130 -4 L90 40 M130 -4 L106 43 M130 -4 L122 44 M130 -4 L138 44 M130 -4 L154 43 M130 -4 L170 40" stroke={STRAW_DK} stroke-width="1.1" opacity="0.8" />
  <path d="M92 30 C114 35 146 35 168 30 M104 20 C120 24 140 24 156 20 M114 10 C124 13 136 13 146 10" fill="none" stroke={STRAW_DK} stroke-width="1.1" opacity="0.8" />
  <path d="M78 38 C100 46 160 46 182 38" fill="none" stroke={OUT} stroke-width="2.4" />
  <path d="M88 40 C106 50 112 52 116 54 M172 40 C156 50 150 52 146 54" fill="none" stroke={STRAW_DK} stroke-width="3" />
{/snippet}

{#snippet head(e: Eyes, tilt: number)}
  <!-- Black mask under the hat's shadow: red slit eyes, a grilled mouth guard. -->
  <path d="M117 38 L145 38 L144 58 C140 64 122 64 118 58 Z" fill={ARMOR} stroke={OUT} stroke-width="1.6" stroke-linejoin="round" />
  <path d="M121 54 H141 M122 58 H140 M126 52 V62 M131 52 V63 M136 52 V62" stroke={ARMOR_LT} stroke-width="1.1" />
  {#if e === 'dim'}
    <path d="M121 47 h6 M134 47 h6" stroke="#6b3b33" stroke-width="2" stroke-linecap="round" />
  {:else}
    {@const w = e === 'flare' ? 3 : e === 'narrow' ? 1.6 : 2.2}
    <ellipse cx="130" cy="47" rx="16" ry="7" fill={EYE} opacity={e === 'flare' ? 0.35 : 0.2} />
    <path d="M120 47 L127 46 M133 46 L140 47" stroke={EYE} stroke-width={w} stroke-linecap="round" />
    {#if e === 'flare'}<path d="M112 46 H106 M148 46 H154" stroke={EYE} stroke-width="1.5" stroke-linecap="round" />{/if}
  {/if}
  <g transform="rotate({tilt} 130 36) translate(130 40) scale(0.82) translate(-130 -40)">{@render hat()}</g>
{/snippet}

{#snippet body(p: Pose)}
  <!-- Scabbard behind the robe, the hakama, the laced front panel, the kimono with its torn crest, the shoulder plate. -->
  <path d="M100 130 L240 156" stroke={OUT} stroke-width="8" stroke-linecap="round" />
  <path d="M100 130 L240 156" stroke={RED} stroke-width="5.5" stroke-linecap="round" />
  <path d="M208 150 l3 0.6 M224 153 l3 0.6" stroke={GOLD} stroke-width="5.5" />
  <path d="M236 155 C236 162 238 166 236 172" fill="none" stroke={OUT} stroke-width="1.2" />
  <g transform="rotate(8 236 180)">
    <rect x="230" y="172" width="12" height="16" rx="1.5" fill={TAG} stroke={OUT} stroke-width="1.4" />
    <circle cx="236" cy="175.5" r="1.3" fill={OUT} />
  </g>
  <!-- Black underlayer, then the crimson hakama in shaded pleats. -->
  <path d="M106 128 L156 128 C172 160 184 190 190 216 L72 216 C78 190 90 160 106 128 Z" fill={ARMOR} stroke={OUT} stroke-width="1.6" />
  <path d="M92 190 C88 200 84 208 82 214 M118 192 C116 202 114 210 112 216 M146 192 C148 202 150 210 152 216 M170 190 C174 200 178 208 180 214" fill="none" stroke={ARMOR_LT} stroke-width="1.4" />
  <path d="M104 126 L158 126 C174 150 184 168 190 186 L72 186 C78 168 88 150 104 126 Z" fill="url(#{uid}-robe)" stroke={OUT} stroke-width="1.8" stroke-linejoin="round" />
  <path d="M110 134 C104 156 94 172 86 184 M118 136 C114 158 108 172 104 184 M146 136 C150 158 156 172 160 184 M152 134 C160 156 170 172 178 184" fill="none" stroke={RED_DK} stroke-width="2.2" />
  <path d="M114 140 C108 160 102 172 96 182 M156 140 C162 158 168 170 174 180" fill="none" stroke={RED_LT} stroke-width="1.2" opacity="0.7" />
  <path d="M121 128 L139 128 L141 180 L119 180 Z" fill={ARMOR} stroke={OUT} stroke-width="1.4" />
  {#each [136, 146, 156, 166, 176] as y}<path d="M120.5 {y} H139.5" stroke={GOLD} stroke-width="1.8" />{/each}
  <path d="M110 210 v8 M152 210 v8" stroke={ARMOR} stroke-width="11" stroke-linecap="round" />
  <path d="M102 222 h18 M146 222 h18" stroke={ARMOR} stroke-width="6" stroke-linecap="round" />
  <!-- Kimono torso, crossed collar, folds. -->
  <path d="M100 70 L162 70 L156 122 L106 122 Z" fill="url(#{uid}-robe)" stroke={OUT} stroke-width="1.8" stroke-linejoin="round" />
  <path d="M116 68 L146 116 M148 68 L126 100" fill="none" stroke={ARMOR} stroke-width="3.2" />
  <path d="M108 80 C114 94 112 106 110 118 M152 82 C148 96 150 108 152 118" fill="none" stroke={RED_DK} stroke-width="1.8" />
  <!-- The crest, torn: a ragged wedge gone. -->
  <circle cx="112" cy="96" r="7" fill={ARMOR} stroke={GOLD} stroke-width="1.6" />
  <path d="M112 96 L120 92 L117 90 L121 87 L115 87 L114 82 L112 89 Z" fill={RED} stroke={OUT} stroke-width="1" stroke-linejoin="round" />
  <rect x="104" y="114" width="54" height="5" fill={ARMOR} stroke={OUT} stroke-width="1.2" />
  <rect x="104" y="119" width="54" height="9" fill={RED_DK} stroke={OUT} stroke-width="1.4" />
  <path d="M128 119 l5 9 M133 119 l-5 9" stroke={OUT} stroke-width="1.6" />
  <!-- Sword hilt at the front hip. -->
  <path d="M86 125 L104 129" stroke={OUT} stroke-width="5.5" stroke-linecap="round" />
  <ellipse cx="104" cy="129" rx="2" ry="5" fill={GOLD} stroke={OUT} stroke-width="1.2" transform="rotate(12 104 129)" />
  <!-- Shoulder plate on the far shoulder, gold-laced rows. -->
  <path d="M152 66 L186 72 L180 112 L154 106 Z" fill={ARMOR} stroke={OUT} stroke-width="1.8" stroke-linejoin="round" />
  {#each [76, 86, 96, 106] as y}<path d="M154 {y - 4} L184 {y + 2}" stroke={GOLD} stroke-width="1.7" />{/each}
  <path d="M154 70 L184 76" stroke={ARMOR_LT} stroke-width="1.2" />
  <path d="M98 68 C104 62 114 64 114 72 L110 84 L98 82 Z" fill={ARMOR} stroke={OUT} stroke-width="1.6" stroke-linejoin="round" />
  <path d="M126 62 h10 v8 h-10 Z" fill={ARMOR} />
  {@render head(p.eyes, p.hat)}
{/snippet}

<svg class="ronin" viewBox="-24 -30 304 272" width={(size * 304) / 272} height={size} aria-hidden="true" data-frame={frame}>
  <defs>
    <linearGradient id="{uid}-robe" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8d1219" />
      <stop offset="0.45" stop-color={RED} />
      <stop offset="1" stop-color={RED_DK} />
    </linearGradient>
    <linearGradient id="{uid}-straw" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e3a256" />
      <stop offset="0.6" stop-color={STRAW} />
      <stop offset="1" stop-color={STRAW_DK} />
    </linearGradient>
    <radialGradient id="{uid}-shadow">
      <stop offset="0" stop-color="#000000" stop-opacity="0.75" />
      <stop offset="1" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
  </defs>
  <ellipse cx="132" cy="224" rx="104" ry="11" fill="url(#{uid}-shadow)" />
  {#if pose}
    {#if pose.slash}
      <!-- The quick draw: a thin crescent of light where the blade has just passed. -->
      <path d="M10 -14 C-30 50 -26 150 20 214 C-6 150 -8 50 10 -14 Z" fill="#ffffff" stroke={EYE} stroke-width="2" opacity="0.9" />
      <path d="M-14 40 L-22 36 M-18 120 L-24 122 M-6 184 L-14 190" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8" />
    {/if}
    <g transform={pose.tf}>
      {@render arm(pose.back)}
      {#if pose.swordBehind}{@render katana(pose.sword)}{/if}
      {@render body(pose)}
      {@render arm(pose.front)}
      {#if !pose.swordBehind}{@render katana(pose.sword)}{/if}
    </g>
    {#if pose.hurt}
      <path d="M44 34 l8 -3 M30 62 l7 2 M40 90 l6 -4" stroke={STRAW} stroke-width="2.5" stroke-linecap="round" />
    {/if}
  {:else if frame === 'defeated'}
    <!-- Knelt and spent: head bowed, hat fallen beside him, the blade planted in the ground, the tag blown loose. -->
    {@render katana([[178, 136], [196, 226]])}
    <path d="M78 224 C82 196 96 176 112 170 L158 170 C172 178 184 200 190 224 Z" fill="url(#{uid}-robe)" stroke={OUT} stroke-width="1.8" stroke-linejoin="round" />
    <path d="M104 186 C98 200 94 212 92 222 M164 186 C170 200 174 212 176 222" fill="none" stroke={RED_DK} stroke-width="2.2" />
    <g transform="rotate(-24 132 168)">
      <path d="M104 118 L160 118 L154 170 L110 170 Z" fill="url(#{uid}-robe)" stroke={OUT} stroke-width="1.8" stroke-linejoin="round" />
      <path d="M118 116 L148 164 M150 116 L128 148" fill="none" stroke={ARMOR} stroke-width="3" />
      <path d="M154 114 L186 120 L180 156 L156 152 Z" fill={ARMOR} stroke={OUT} stroke-width="1.6" />
      <path d="M118 88 L146 88 L145 108 C141 114 123 114 119 108 Z" fill={ARMOR} stroke={OUT} stroke-width="1.6" />
      <path d="M121 97 h6 M134 97 h6" stroke="#4a2a25" stroke-width="2" stroke-linecap="round" />
    </g>
    {@render arm({ s: [108, 150], e: [94, 182], h: [92, 214] })}
    <g transform="translate(-70 190) rotate(-18 130 36)">{@render hat()}</g>
    <g transform="rotate(24 226 60)">
      <rect x="220" y="50" width="12" height="16" rx="1.5" fill={TAG} stroke={OUT} stroke-width="1.4" />
      <circle cx="226" cy="53.5" r="1.3" fill={OUT} />
    </g>
  {/if}
</svg>

<style>
  .ronin {
    display: block;
    flex: none;
  }
</style>
