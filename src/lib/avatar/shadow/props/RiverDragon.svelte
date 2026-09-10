<script lang="ts">
  // Azure Sovereign's mount: an eastern river dragon, side-on like Shadow (facing right). A thick scaled body coils
  // under Shadow's feet (overlapping scales, pale belly plates, a gold mane of back fins, two clawed legs) and rises at
  // the right into a long neck and a proper dragon head: heavy brow, amber slit eye, flared nostril, long jaws with
  // fangs, branching gold antlers, a flowing mane, beard and long whiskers. The head follows the pose: level when idle,
  // roaring in fights, raised and roaring in victory, lowered and asleep at rest. River mist swirls at the base. Still
  // with reduced motion. In the shared 160 × 180 viewBox; Shadow's feet land on the coil.
  import type { MascotPose } from '../../../home/model';
  let { pose = 'idle' }: { pose?: MascotPose } = $props();
  const uid = $props.id();

  const OUT = '#0b3556';
  const AZ = '#2f8fd6';
  const AZ_L = '#62b6f0';
  const DEEP = '#1c5f9e';
  const BELLY = '#cdeeff';
  const GOLD = '#f0c040';
  const GOLD_D = '#9a6c10';

  const TAIL = 'M8 164 C 4 134, 36 124, 44 152 C 48 168, 54 172, 62 168';
  const COIL = 'M62 168 C 78 164, 84 172, 98 168 C 112 164, 122 166, 130 160';
  const BODY = `${TAIL} ${COIL.replace('M62 168', '')}`;
  /** Neck, head position and rotation, and mouth/eye state per pose. */
  const NECKS: Record<MascotPose, { d: string; at: [number, number]; rot: number; open: boolean; asleep: boolean }> = {
    idle: { d: 'M130 160 C 142 158, 146 146, 140 134', at: [138, 126], rot: -10, open: false, asleep: false },
    fighting: { d: 'M130 160 C 142 158, 150 150, 146 138', at: [144, 130], rot: 0, open: true, asleep: false },
    thinking: { d: 'M130 160 C 142 158, 146 148, 142 138', at: [140, 130], rot: 10, open: false, asleep: false },
    cheering: { d: 'M130 160 C 146 156, 140 128, 128 108', at: [126, 100], rot: -42, open: true, asleep: false },
    sleeping: { d: 'M130 160 C 148 164, 152 172, 136 173', at: [130, 164], rot: 160, open: false, asleep: true },
  };
  const neck = $derived(NECKS[pose]);
  const FINS: [number, number, number][] = [[12, 136, -14], [26, 128, -6], [40, 138, 10], [74, 158, 0], [92, 160, 0], [110, 156, 4], [122, 152, 10]];
</script>

<g class="dragon" data-pose={pose}>
  <defs>
    <!-- overlapping scales -->
    <pattern id="{uid}-scales" width="7" height="6" patternUnits="userSpaceOnUse">
      <path d="M0 6 A3.5 3.5 0 0 1 7 6 M-3.5 3 A3.5 3.5 0 0 1 3.5 3 M3.5 3 A3.5 3.5 0 0 1 10.5 3" fill="none" stroke={AZ_L} stroke-width="0.9" />
    </pattern>
  </defs>

  <!-- river mist behind -->
  <g class="mist" fill="#e6f6ff" opacity="0.5">
    <ellipse cx="40" cy="174" rx="30" ry="5" />
    <ellipse cx="100" cy="175" rx="38" ry="4.5" />
    <ellipse cx="138" cy="172" rx="16" ry="4" />
  </g>

  <g class="coil">
    <!-- far legs, behind the body -->
    <g fill="none" stroke={OUT} stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M112 164 L120 172 L132 173" />
    </g>
    <g fill="none" stroke={DEEP} stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M112 164 L120 172 L132 173" />
    </g>

    <!-- body: outline, fill, scales, belly plates -->
    <path d={BODY} fill="none" stroke={OUT} stroke-width="23" stroke-linecap="round" stroke-linejoin="round" />
    <path d={neck.d} fill="none" stroke={OUT} stroke-width="19" stroke-linecap="round" />
    <path d={BODY} fill="none" stroke={AZ} stroke-width="19" stroke-linecap="round" stroke-linejoin="round" />
    <path d={neck.d} fill="none" stroke={AZ} stroke-width="15" stroke-linecap="round" />
    <path d={BODY} fill="none" stroke="url(#{uid}-scales)" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" />
    <path d={neck.d} fill="none" stroke="url(#{uid}-scales)" stroke-width="13" stroke-linecap="round" />
    <path d={BODY} fill="none" stroke={BELLY} stroke-width="4" stroke-linecap="round" stroke-dasharray="3.4 1.6" transform="translate(0 6.5)" />
    <path d={neck.d} fill="none" stroke={BELLY} stroke-width="3.4" stroke-linecap="round" stroke-dasharray="3 1.6" transform="translate(-5 2)" />
    <path d={BODY} fill="none" stroke={DEEP} stroke-width="3" stroke-linecap="round" transform="translate(0 -7)" opacity="0.6" />

    <!-- gold mane of back fins -->
    {#each FINS as [x, y, r]}
      <path d="M{x - 5} {y - 1} C {x - 4} {y - 8}, {x} {y - 14}, {x + 5 + r * 0.2} {y - 15} C {x + 4} {y - 9}, {x + 5} {y - 4}, {x + 6} {y - 1} Z" fill={GOLD} stroke={GOLD_D} stroke-width="0.8" stroke-linejoin="round" />
    {/each}
    <!-- tail tuft -->
    <path d="M8 164 C 0 160, -2 152, 4 146 C 5 152, 9 154, 13 156 C 7 156, 7 160, 10 163 Z" fill={GOLD} stroke={GOLD_D} stroke-width="0.8" stroke-linejoin="round" />

    <!-- near legs gripping the coil: scaled limb, gold claws -->
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M118 162 L126 171 L140 172" stroke={OUT} stroke-width="8.5" />
      <path d="M118 162 L126 171 L140 172" stroke={AZ} stroke-width="5.6" />
      <path d="M30 166 L24 173 L12 174" stroke={OUT} stroke-width="8.5" />
      <path d="M30 166 L24 173 L12 174" stroke={AZ} stroke-width="5.6" />
    </g>
    <g fill={GOLD} stroke={GOLD_D} stroke-width="0.6" stroke-linejoin="round">
      <path d="M139 169 L146 171 L140 173 Z M139 172 L145 175 L139 175 Z M138 167 L143 167 L140 170 Z" />
      <path d="M13 171 L6 173 L12 175 Z M13 174 L7 177 L13 177 Z M14 169 L9 169 L12 172 Z" />
    </g>

    <!-- head -->
    <g transform="translate({neck.at[0]} {neck.at[1]}) rotate({neck.rot})">
      <!-- mane, flowing back -->
      <path d="M-4 -12 C -14 -22 -26 -22 -34 -16 C -26 -14 -22 -10 -20 -4 C -26 -4 -32 0 -34 6 C -26 4 -20 6 -16 10 C -22 12 -24 18 -22 24 C -14 18 -10 14 -6 10 Z" fill={GOLD} stroke={GOLD_D} stroke-width="0.9" stroke-linejoin="round" />
      <path d="M-6 -10 C -14 -16 -22 -16 -28 -13 M-8 -2 C -16 -2 -22 0 -26 4 M-8 6 C -14 8 -18 12 -18 18" fill="none" stroke={GOLD_D} stroke-width="0.7" stroke-linecap="round" />
      <!-- branching antlers -->
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 -16 C -2 -30 -18 -36 -34 -28 M-10 -29 C -14 -38 -22 -42 -30 -40 M-22 -33 C -28 -30 -34 -30 -40 -33" stroke={GOLD_D} stroke-width="4.4" />
        <path d="M6 -16 C -2 -30 -18 -36 -34 -28 M-10 -29 C -14 -38 -22 -42 -30 -40 M-22 -33 C -28 -30 -34 -30 -40 -33" stroke={GOLD} stroke-width="2.6" />
      </g>
      <!-- spiked cheek fin behind the jaw -->
      <path d="M2 2 C -6 -2 -14 -2 -20 2 C -14 3 -12 5 -12 7 C -18 7 -22 10 -22 14 C -14 12 -8 12 -2 10 Z" fill={AZ_L} stroke={OUT} stroke-width="1" stroke-linejoin="round" />
      <!-- beard -->
      <path d="M4 10 C 2 18 6 24 10 28 C 10 22 14 18 16 12 Z" fill={GOLD} stroke={GOLD_D} stroke-width="0.8" stroke-linejoin="round" />

      <!-- lower jaw (opens in fights and victory) -->
      <g transform={neck.open ? 'rotate(20 0 4)' : undefined}>
        <path d="M-2 5 C 10 10 28 9 42 2 L45 4 C 38 12 18 16 2 13 Z" fill={AZ} stroke={OUT} stroke-width="1.4" stroke-linejoin="round" />
        <path d="M4 12 C 18 14 34 10 42 5" fill="none" stroke={BELLY} stroke-width="1.8" stroke-linecap="round" opacity="0.8" />
        <path d="M30 4 L32 -1 L34 3 M38 3 L39 -1 L41 2" fill="#fff" stroke={OUT} stroke-width="0.6" stroke-linejoin="round" />
      </g>
      <!-- mouth interior -->
      {#if neck.open}
        <path d="M0 4 C 14 2 34 0 44 -3 L44 3 C 34 8 14 10 0 8 Z" fill="#7a1d2a" />
        <path d="M18 2 C 24 6 30 6 36 2 C 30 9 22 9 18 2 Z" fill="#e8667a" />
      {/if}
      <!-- skull and long upturned snout -->
      <path d="M-10 -6 C -6 -18 12 -22 26 -15 C 34 -13 42 -15 48 -9 C 52 -5 49 -1 44 -1 C 38 -1 32 1 26 1 C 18 3 8 5 0 5 C -8 4 -13 0 -10 -6 Z" fill={AZ} stroke={OUT} stroke-width="1.5" stroke-linejoin="round" />
      <path d="M-4 -10 C 6 -18 20 -16 28 -11" fill="none" stroke={AZ_L} stroke-width="2" stroke-linecap="round" opacity="0.9" />
      <!-- upper fangs -->
      <path d="M32 1 L34.5 7 L37 1 M40 0 L41.5 5 L43.5 0" fill="#fff" stroke={OUT} stroke-width="0.7" stroke-linejoin="round" />
      <!-- scale hints and brow ridge -->
      <path d="M0 -2 q3 -3 6 0 M6 2 q3 -3 6 0 M-4 2 q3 -3 6 0" fill="none" stroke={AZ_L} stroke-width="0.8" stroke-linecap="round" opacity="0.8" />
      <path d="M2 -9 C 8 -15 18 -14 22 -8 C 16 -9 8 -8 2 -9 Z" fill={DEEP} stroke={OUT} stroke-width="0.9" stroke-linejoin="round" />
      <!-- eye -->
      {#if neck.asleep}
        <path d="M6 -6 q5 3 10 0" fill="none" stroke={OUT} stroke-width="1.8" stroke-linecap="round" />
      {:else}
        <path d="M5 -6 C 9 -11 17 -10 20 -6 C 16 -3 9 -2 5 -6 Z" fill="#ffb21a" stroke={OUT} stroke-width="1" stroke-linejoin="round" />
        <ellipse cx="13" cy="-6.4" rx="1.4" ry="3" fill={OUT} />
        <circle cx="11.6" cy="-7.4" r="0.7" fill="#fff" />
      {/if}
      <!-- flared nostril and snout curl -->
      <path d="M40 -10 C 44 -12 48 -10 48 -6 C 45 -7 42 -7 40 -10 Z" fill={DEEP} stroke={OUT} stroke-width="0.7" stroke-linejoin="round" />
      <circle cx="44" cy="-8" r="1" fill={OUT} />
      <!-- long, flowing whiskers -->
      <g fill="none" stroke-linecap="round">
        <path d="M44 -2 C 54 0 60 8 56 18 C 54 24 46 26 40 24" stroke={GOLD_D} stroke-width="2.4" />
        <path d="M44 -2 C 54 0 60 8 56 18 C 54 24 46 26 40 24" stroke={GOLD} stroke-width="1.3" />
        <path d="M40 0 C 48 6 50 14 44 22 C 42 26 36 28 30 26" stroke={GOLD_D} stroke-width="2" />
        <path d="M40 0 C 48 6 50 14 44 22 C 42 26 36 28 30 26" stroke={GOLD} stroke-width="1.1" />
      </g>
    </g>
  </g>

  <!-- foreground mist and droplets -->
  <g fill="#e6f6ff" opacity="0.8">
    <ellipse cx="66" cy="173" rx="26" ry="3.2" />
    <circle cx="20" cy="148" r="1.4" />
    <circle cx="150" cy="146" r="1.2" />
    <circle cx="112" cy="144" r="1" />
  </g>
</g>

<style>
  .coil {
    animation: sway 2.6s ease-in-out infinite alternate;
  }
  .mist {
    animation: drift 3.2s ease-in-out infinite alternate;
  }
  @keyframes sway {
    to {
      transform: translateY(-1.2px);
    }
  }
  @keyframes drift {
    to {
      transform: translateX(3px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .coil,
    .mist {
      animation: none;
    }
  }
</style>
