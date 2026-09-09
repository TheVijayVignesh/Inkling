<script lang="ts">
  // Dragon set · helm: a dragon's head worn as a helm, in profile. What makes it read as a dragon: horns that sweep
  // back along the skull line (not up like ears), a webbed frill between them, a flat-topped boxy reptile snout with a
  // raised nostril bump at the tip and plated scutes, a long mouth line running back under the eye, a deep-set slanted
  // eye with a slit pupil under a spiked brow, fangs in a half-open jaw, and a spiked chin. The eye burns amber.
  // Head-local (rig.ts): head centre 0,0, face toward +x.
  import type { Part, Side } from '../rig';
  import { useMaterials, C } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const IVORY = '#f3ead2';
  const TOOTH = '#8c7d5a';
  const uid = $props.id();
  const dragonGlow = `dragon-eye-${uid}`;
  /** Skull and upper jaw: flat skull top, brow bump, flat snout, nostril bump, square front, long mouth line. */
  const SKULL =
    'M-13 -3 C-13 -9 -10 -13 -5 -13.6 L8 -14.2 L12 -16.2 L15.6 -13 L26 -10.6 L28.4 -12 L30.6 -10.4 L33.4 -7.2 L33.6 -3.4 L30 -2.8 L18 -2.4 L7 -1.4 L3 -0.6 L-2 3 L-13 4 Z';
  /** Lower jaw: from the mouth corner forward to a slightly hooked chin, heavy underside back to the hinge. */
  const JAW = 'M3 0.6 L12 0.8 L24 0.6 L31 0.2 L31.8 1.8 L28 3.4 L19 5.6 L10 9.4 L1 11.6 L-7 10.6 L-12 5 L-2 3.6 Z';
</script>

{#if part === 'head'}
  <defs>
    <radialGradient id={dragonGlow}>
      <stop offset="0" stop-color="#ffb21f" stop-opacity="0.9" />
      <stop offset="1" stop-color="#ff8a00" stop-opacity="0" />
    </radialGradient>
  </defs>
  <!-- back: webbed frill, two pairs of back-swept horns, cheek horn, neck guard -->
  <path d="M2 -13 C-6 -17 -16 -19.5 -27 -18.6 L-25 -11 L-27 -2.4 C-19 -4.6 -11 -4 -4 -2.4 Z" fill={m('azureDeep')} stroke={C.azureDark} stroke-width="0.6" stroke-linejoin="round" />
  <path d="M-4 -15 C-12 -15.2 -20 -13.4 -25 -11 M-4 -9 C-12 -9 -19 -7.6 -25 -6.4" fill="none" stroke="#3b78c4" stroke-width="0.5" opacity="0.8" />
  <path d="M-12 4 C-12 9 -10 13 -5 15.6 L4 14 L1 11 L-7 10.6 Z" fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.6" stroke-linejoin="round" />
  <g fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round">
    <path d="M6 -13.4 C-3 -18.4 -15 -21.6 -30 -20.6 C-26 -19.8 -24 -18.8 -22.4 -17.6 C-14 -16.6 -6 -13.6 -1 -10.6 Z" />
    <path d="M-2 -9 C-10 -10.4 -19 -9 -29 -3.6 C-19 -6 -10 -5.4 -3 -4 Z" />
    <path d="M-8 5 C-14 5.6 -19 8 -23 12.4 C-17 9.6 -12 9 -6.6 9.2 Z" />
  </g>
  <path d="M4 -13.6 C-4 -17.6 -15 -20.2 -28 -20" fill="none" stroke={C.goldLight} stroke-width="0.6" opacity="0.8" />
  <path d="M-3 -8.6 C-11 -9.6 -19 -8 -27.4 -4" fill="none" stroke={C.goldLight} stroke-width="0.5" opacity="0.7" />
  <!-- dark throat behind the teeth -->
  <path d="M1 -1 L32 -3.2 L31 6 L1 4.4 Z" fill="#2a0d14" />
  <!-- teeth: two long fangs outside the lower jaw, rows between, lower teeth pointing up -->
  <g fill={IVORY} stroke={TOOTH} stroke-width="0.35" stroke-linejoin="round">
    <path d="M27.4 -3 L28.6 4.6 L30 -3 Z" />
    <path d="M12.4 -2.2 L13.4 3.6 L14.6 -2.2 Z" />
    <path d="M16 -2.4 L16.8 0.6 L17.6 -2.4 Z M19.4 -2.6 L20.2 0.4 L21 -2.6 Z M22.8 -2.7 L23.6 0.3 L24.4 -2.7 Z M8.6 -1.8 L9.4 0.8 L10.2 -1.8 Z M31 -3 L31.6 -0.6 L32.2 -3 Z" />
  </g>
  <!-- lower jaw, dropped open about the hinge -->
  <g transform="rotate(9 -2 2)">
    <g fill={IVORY} stroke={TOOTH} stroke-width="0.35" stroke-linejoin="round">
      <path d="M10.4 1 L11.4 -1.6 L12.4 1 Z M18 0.8 L19 -2 L20 0.8 Z M21.6 0.8 L22.6 -2 L23.6 0.8 Z M25 0.6 L26 -2.2 L27 0.6 Z" />
    </g>
    <path d={JAW} fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.9" stroke-linejoin="round" />
    <path d={JAW} fill={m('azureDeep')} opacity="0.45" />
    <!-- underside plates and chin spikes -->
    <path d="M28 3.4 L19 5.6 L10 9.4 L1 11.6" fill="none" stroke={m('gold')} stroke-width="1.1" stroke-linejoin="round" />
    <g fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" stroke-linejoin="round">
      <path d="M26 4 L24.4 8.6 L22.6 4.6 Z M19.6 6 L17.4 10.8 L16 7 Z M12.4 8.6 L9.8 13.4 L8.6 9.8 Z" />
    </g>
  </g>
  <path d={SKULL} fill={m('scalesAzure')} stroke={C.azureDark} stroke-width="0.9" stroke-linejoin="round" />
  <path d={SKULL} fill={m('azure')} opacity="0.3" />
  <!-- plated scutes down the snout and a ridge over the nostril -->
  <g fill={m('gold')} stroke={C.goldDark} stroke-width="0.35" stroke-linejoin="round">
    <path d="M16.6 -12.8 L19.6 -12.1 L18.4 -10.6 Z M20.8 -11.8 L23.6 -11.2 L22.4 -9.8 Z M24.6 -11 L27 -11.4 L26.2 -9.4 Z" />
    <path d="M28 -11.8 L30.6 -10.4 L29 -9.8 Z" />
  </g>
  <path d="M28.2 -8.2 C29.6 -8.8 31 -8.4 31.6 -7.2" fill="none" stroke={C.line} stroke-width="1" stroke-linecap="round" />
  <path d="M16 -9 L32 -6 M12 -6 L30 -4.4" fill="none" stroke={C.azureLight} stroke-width="0.45" opacity="0.55" />
  <path d="M-9 -7 C-8 -11 -4 -13 4 -13.4" fill="none" stroke="#d8f0ff" stroke-width="0.8" stroke-linecap="round" opacity="0.6" />
  <!-- deep-set eye: dark socket, burning slanted eye with a slit pupil, spiked gold brow ridge over it -->
  <path d="M5 -10.6 L15.6 -11.4 L14 -6.6 L6.4 -6.2 Z" fill="#06182f" opacity="0.75" />
  <circle cx="11" cy="-8.4" r="5.4" fill="url(#{dragonGlow})" />
  <path d="M6 -9.8 C9 -10 12.6 -9.4 15.6 -7.6 C12.6 -6.4 9 -6.8 6 -9.8 Z" fill="#ffc531" />
  <path d="M7.4 -9.4 C10 -9.4 12.6 -8.8 14.6 -7.6" fill="none" stroke="#fff3b0" stroke-width="0.6" />
  <ellipse cx="11.2" cy="-8.2" rx="0.5" ry="1.5" fill={C.line} transform="rotate(14 11.2 -8.2)" />
  <path d="M4 -11.8 L11.6 -13.2 L16.6 -12.4 L19 -15.4 L17.8 -9.6 L13 -8.8 L5.6 -9.4 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M5 -11.6 L4 -14.4 L7.4 -12.4 Z M8.6 -12.6 L8.4 -15.6 L11 -13 Z" fill={m('gold')} stroke={C.goldDark} stroke-width="0.4" stroke-linejoin="round" />
  <!-- gold edge along the mouth line -->
  <path d="M33.6 -3.4 L30 -2.8 L18 -2.4 L7 -1.4 L3 -0.6" fill="none" stroke={m('gold')} stroke-width="0.7" stroke-linejoin="round" />
{/if}
