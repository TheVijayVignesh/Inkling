<script lang="ts">
  // Maledictus's mount: a chariot of bone with an ember-lit skull at the end of its pole, standing on hell itself:
  // black ground split by glowing red cracks under a crimson haze, with a ring of embers around the car. Seen
  // side-on like Shadow (facing right). Pose changes: embers flare in victory and dim at rest. Wheel and embers are
  // still with reduced motion. In the shared 160 × 180 viewBox; Shadow stands on the plank.
  import type { MascotPose } from '../../../home/model';
  let { pose = 'idle' }: { pose?: MascotPose } = $props();

  const BONE = '#e8dcc0';
  const SHADE = '#b9a982';
  const LINE = '#3a2e1e';
  const EMBER = '#ff7a1f';
  const RED = '#ff2a1a';
  const SPOKES = Array.from({ length: 8 }, (_, i) => (i * 45 * Math.PI) / 180);
  const CRACKS = [
    'M4 176 L18 171 L24 175 L40 170 L46 174',
    'M52 178 L64 173 L72 177 L88 172 L95 176 L110 171',
    'M104 177 L120 172 L127 176 L142 171 L156 175',
    'M30 173 L33 168 M88 172 L86 166 M126 175 L130 169',
  ];
  const flare = $derived(pose === 'cheering' || pose === 'fighting');
  const dim = $derived(pose === 'sleeping');
</script>

<g class="chariot" data-pose={pose}>
  <!-- hell: crimson haze, black ground, glowing cracks -->
  <ellipse cx="80" cy="172" rx="84" ry="16" fill={RED} opacity={dim ? 0.18 : 0.32} />
  <path d="M0 168 C 30 164, 60 170, 80 167 C 110 164, 135 169, 160 166 L160 180 L0 180 Z" fill="#120707" />
  <g class="cracks" fill="none" stroke={RED} stroke-linecap="round" stroke-linejoin="round" opacity={dim ? 0.55 : 1}>
    {#each CRACKS as d}
      <path {d} stroke-width="3" opacity="0.35" />
      <path {d} stroke-width="1.2" stroke="#ff8a4a" />
    {/each}
  </g>

  <!-- pole with a horned skull and ember eyes -->
  <g stroke={LINE} stroke-width="0.9" stroke-linejoin="round">
    <path d="M112 164 L142 160 L142 163 L112 167 Z" fill={BONE} />
    <circle cx="112" cy="165.5" r="2.4" fill={BONE} />
    <g transform="translate(146 156)">
      <path d="M-6 -4 C -4 -10 6 -10 8 -4 C 9 0 6 4 4 5 L4 8 L-2 8 L-2 5 C -6 3 -7 0 -6 -4 Z" fill={BONE} />
      <path d="M-5 -6 C -10 -12 -10 -16 -6 -18 C -7 -14 -4 -10 -2 -8 Z M7 -6 C 12 -12 12 -16 8 -18 C 9 -14 6 -10 4 -8 Z" fill={SHADE} />
      <circle cx="-1.5" cy="-2" r="1.8" fill={EMBER} stroke="none" />
      <circle cx="4" cy="-2" r="1.8" fill={EMBER} stroke="none" />
      <path d="M-1 4 L-1 7 M1 4 L1 7 M3 4 L3 7" stroke={LINE} stroke-width="0.7" />
    </g>
  </g>

  <!-- wheel -->
  <g class="wheel" transform="translate(74 166)">
    <circle r="12.5" fill="none" stroke={LINE} stroke-width="5" />
    <circle r="12.5" fill="none" stroke={BONE} stroke-width="3" />
    <g stroke={LINE} stroke-width="3.2" stroke-linecap="round">
      {#each SPOKES as a}<line x1="0" y1="0" x2={Math.cos(a) * 11} y2={Math.sin(a) * 11} />{/each}
    </g>
    <g stroke={BONE} stroke-width="1.6" stroke-linecap="round">
      {#each SPOKES as a}<line x1="0" y1="0" x2={Math.cos(a) * 11} y2={Math.sin(a) * 11} />{/each}
    </g>
    <circle r="3.4" fill={SHADE} stroke={LINE} stroke-width="1" />
    <circle r="1.3" fill={EMBER} />
  </g>

  <!-- the car: plank, bone rails, skull finials -->
  <g stroke={LINE} stroke-width="0.9" stroke-linejoin="round">
    <path d="M38 156 L118 156 L116 164 L42 164 Z" fill={BONE} />
    <path d="M42 160 L114 160" stroke={SHADE} stroke-width="1.4" />
    <g fill={BONE}>
      <circle cx="38" cy="160" r="3.6" /><circle cx="118" cy="160" r="3.6" /><circle cx="42" cy="164" r="2.6" /><circle cx="116" cy="164" r="2.6" />
    </g>
    <!-- front rail: a curved bone ending in a skull -->
    <path d="M112 156 C 124 154, 128 142, 120 132" fill="none" stroke={LINE} stroke-width="4.6" stroke-linecap="round" />
    <path d="M112 156 C 124 154, 128 142, 120 132" fill="none" stroke={BONE} stroke-width="2.8" stroke-linecap="round" />
    <g transform="translate(120 129)">
      <path d="M-4 0 C -4 -6 4 -6 4 0 C 4 3 2 4 1 4 L-1 4 C -2 4 -4 3 -4 0 Z" fill={BONE} />
      <circle cx="-1.4" cy="-1" r="1.1" fill={EMBER} stroke="none" /><circle cx="1.6" cy="-1" r="1.1" fill={EMBER} stroke="none" />
    </g>
    <!-- rear rail with a ragged banner -->
    <path d="M44 156 C 36 154, 32 142, 38 128" fill="none" stroke={LINE} stroke-width="4.6" stroke-linecap="round" />
    <path d="M44 156 C 36 154, 32 142, 38 128" fill="none" stroke={BONE} stroke-width="2.8" stroke-linecap="round" />
    <path d="M38 130 L22 134 L27 139 L21 145 L36 142 Z" fill="#5a0f12" />
  </g>

  <!-- embers around the car -->
  <g class="embers" fill={EMBER} opacity={dim ? 0.3 : 0.95}>
    <ellipse cx="78" cy="158" rx="58" ry="9" fill="none" stroke={EMBER} stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round" />
    {#each [[34, 148], [56, 142], [96, 144], [124, 150], [20, 156], [140, 156]] as [x, y]}
      <circle cx={x} cy={y} r={flare ? 1.8 : 1.2} />
    {/each}
    {#if flare}
      {#each [[30, 138], [66, 132], [104, 134], [132, 142]] as [x, y]}
        <path d="M{x} {y} q-2.5 -4 0 -8 q1 3 3.4 2 q-1 3.4 -3.4 6 Z" fill="#ffb347" />
      {/each}
    {/if}
  </g>
</g>

<style>
  .wheel {
    animation: spin 5s linear infinite;
  }
  .embers {
    animation: flicker 1.2s ease-in-out infinite alternate;
  }
  @keyframes spin {
    to {
      transform: translate(74px, 166px) rotate(360deg);
    }
  }
  @keyframes flicker {
    to {
      opacity: 0.6;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .wheel,
    .embers {
      animation: none;
    }
  }
</style>
