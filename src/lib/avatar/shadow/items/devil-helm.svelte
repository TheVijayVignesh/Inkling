<script lang="ts">
  // Devil set · helm: a black iron skull helm with ember cracks. Two great ringed horns: one rises from the brow and
  // hooks forward, the other sweeps back from the skull, a heavy brow over a deep socket where a red eye burns, a nasal cut, and
  // a fanged jaw plate with fire glowing between the fangs. Head-local (rig.ts): head centre 0,0, face toward +x.
  import type { Part, Side } from '../rig';
  import { useMaterials } from '../materials';
  let { part }: { part: Part; side: Side } = $props();
  const m = useMaterials();
  const IRON = '#050407';
  /** Near horn: thick at the brow, rising and hooking forward. Far horn: from the back of the skull, sweeping back. */
  const HORN = 'M0 -12.4 C-1.6 -20 2 -28.6 11 -33.4 C12.8 -34.2 14.6 -33.6 15 -32.4 C9.6 -28.6 8 -21.6 8.2 -12.8 Z';
  const BACK_HORN = 'M-6.6 -11.6 C-10.4 -19 -14.6 -26 -23 -30.4 C-24.6 -31 -25.6 -30 -25.2 -28.8 C-19.4 -24.4 -16.6 -17.4 -12.6 -7.4 Z';
  const SKULL = 'M-11.5 2 C-12.5 -8.5 -6 -14.5 2 -14.5 C9.5 -14.5 13 -9.5 12.6 -3.4 L13.6 0.6 L12.4 2.6 L13.2 4.4 L11 5.2 L11.6 7.8 L8.8 7.6 L8.6 10 L6 9.4 C3.6 11.6 0 12.6 -3.4 12 C-8 11.2 -11 7 -11.5 2 Z';
</script>

{#if part === 'head'}
  <!-- far horn, behind and in shade -->
  <path d={BACK_HORN} fill={m('horn')} stroke={IRON} stroke-width="0.7" />
  <path d="M-9.4 -12.4 L-6 -14 M-12 -16.8 L-8.6 -18.8 M-15 -21 L-12 -23.4 M-18.6 -24.6 L-16 -27.2" stroke={IRON} stroke-width="0.5" opacity="0.7" />
  <path d={BACK_HORN} fill="#000" opacity="0.25" />
  <!-- fire behind the fangs -->
  <path d="M4.4 2.4 L12.6 2 L11.6 7.6 L4.6 8.2 Z" fill="#ff4a1c" opacity="0.85" />
  <path d={SKULL} fill={m('ember')} stroke={IRON} stroke-width="0.9" stroke-linejoin="round" />
  <path d={SKULL} fill={m('blackLacquer')} opacity="0.35" />
  <!-- crest spines -->
  <path d="M-4 -14 L-6.6 -18.4 L-7.4 -12.6 L-10.6 -15.4 L-10.4 -9.6 L-13.6 -10.8 L-12 -5" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.5" stroke-linejoin="round" />
  <!-- jaw plate fangs over the fire -->
  <g fill="#2b2328" stroke={IRON} stroke-width="0.45" stroke-linejoin="round">
    <path d="M4.6 2.2 L6 6.4 L7.2 2.2 Z M7.8 2 L9 6 L10.2 2 Z M10.6 1.8 L11.6 5 L12.4 1.8 Z" />
    <path d="M5.4 9 L6.4 5.6 L7.6 9 Z M8.4 8.8 L9.4 5.4 L10.4 8.6 Z" />
  </g>
  <path d="M3 0.6 L13.6 0.6" stroke="#ff8a3d" stroke-width="0.5" opacity="0.8" />
  <!-- heavy brow, deep socket and the burning eye -->
  <path d="M2 -5.6 L12.6 -6.4 L12.4 -1.6 L3.6 -1.4 Z" fill={IRON} />
  <circle cx="8.6" cy="-3.4" r="5.2" fill={m('redGlow')} />
  <path d="M4.8 -3 C7 -4.8 10.2 -5 12.4 -4.2 C10.6 -2.2 7.6 -1.6 4.8 -3 Z" fill="#ffd27a" />
  <ellipse cx="9" cy="-3.4" rx="0.5" ry="1.4" fill="#5a0a00" transform="rotate(14 9 -3.4)" />
  <path d="M1 -8.4 L10.6 -9.6 L14.6 -7.6 L12.8 -5.4 L2.6 -5 Z" fill={m('blackLacquer')} stroke={IRON} stroke-width="0.5" stroke-linejoin="round" />
  <path d="M2 -7.8 L11 -8.8" stroke="#ff6b3d" stroke-width="0.4" opacity="0.7" />
  <path d="M12.8 -1.2 L14.2 0.6 L12.4 0.8 Z" fill={IRON} />
  <!-- near horn with growth rings -->
  <path d={HORN} fill={m('horn')} stroke={IRON} stroke-width="0.7" />
  <path d="M-0.6 -16 L8 -16.2 M-0.4 -20.4 L8.2 -19.6 M1 -24.6 L9 -23 M3.6 -28.4 L10.4 -26.4" stroke={IRON} stroke-width="0.5" opacity="0.7" />
  <path d="M1.2 -14 C0.2 -21 3.4 -28 10.6 -32.2" fill="none" stroke="#ff7a4d" stroke-width="0.5" opacity="0.7" />
  <path d="M-8.6 -6 C-8 -10 -4 -13 1 -13.2" fill="none" stroke="#6b5a66" stroke-width="0.8" stroke-linecap="round" opacity="0.7" />
{/if}
