<script lang="ts">
  // Companions (catalogue slot "companion"): a small friend beside Inkling's left foot, on the same ground line, in the
  // mascot's 160 × 180 viewBox (origin 22,170, drawn about 30 × 34 and scaled 1.5, so about a third of Inkling's height and
  // readable at the 40–96 px sizes used outside the Wardrobe). The character draws it behind its body, so a kicked or
  // hanging limb stays in front. Each reacts to the pose with its eyes: asleep when Inkling rests, happy (and a little
  // hop) when it cheers, alert when it fights; it breathes gently in place (off under reduced motion). Decorative.
  import type { MascotPose } from '../../../home/model';
  import { INFO, INK, PAPER, RED, REWARD, W, WOOD } from '../colors';

  let { id, pose }: { id: string; pose: MascotPose } = $props();
  const mood = $derived(pose === 'sleeping' ? 'sleep' : pose === 'cheering' ? 'happy' : pose === 'fighting' ? 'alert' : 'calm');
  const lift = $derived(mood === 'happy' ? -6 : 0);
</script>

<!-- One eye at (x, y): open dot, happy arc, closed line or alert dot with a brow. -->
{#snippet eye(x: number, y: number, r = 2.2, on = INK)}
  {#if mood === 'sleep'}
    <path d="M{x - r - 0.5} {y} Q{x} {y + r} {x + r + 0.5} {y}" fill="none" stroke={on} stroke-width="1.6" stroke-linecap="round" />
  {:else if mood === 'happy'}
    <path d="M{x - r - 0.5} {y + 0.5} Q{x} {y - r - 0.5} {x + r + 0.5} {y + 0.5}" fill="none" stroke={on} stroke-width="1.6" stroke-linecap="round" />
  {:else}
    <circle cx={x} cy={y} r={r} fill={on} />
    <circle cx={x + r * 0.4} cy={y - r * 0.4} r={r * 0.35} fill={on === INK ? W : INK} />
    {#if mood === 'alert'}<path d="M{x - r - 1} {y - r - 2.5} L{x + r + 1} {y - r - 1}" stroke={on} stroke-width="1.5" stroke-linecap="round" />{/if}
  {/if}
{/snippet}

<g class="companion" data-companion={id} data-mood={mood} transform="translate(22 {170 + lift}) scale(1.5)">
  <ellipse cx="0" cy={-lift} rx="14" ry="2.6" fill={INK} opacity="0.16" />
  <g class="breathe" class:asleep={mood === 'sleep'} stroke={INK} stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    {#if id === 'companion-bookworm'}
      <rect x="-14" y="-12" width="22" height="12" rx="1.5" fill={RED} />
      <path d="M-14 -3 H8 M-12 -12 V0" fill="none" />
      <path d="M-4 -12 C-4 -22 4 -26 8 -22" fill="none" stroke={INFO} stroke-width="7" />
      <path d="M-4 -12 C-4 -22 4 -26 8 -22" fill="none" stroke={INK} stroke-width="1.2" stroke-dasharray="2 3" />
      <circle cx="10" cy="-23" r="6" fill={INFO} />
      <circle cx="10" cy="-23" r="7.5" fill="none" stroke={INK} stroke-width="1.2" />
      {@render eye(12, -24, 1.6)}
      <circle cx="7" cy="-24" r="3" fill="none" stroke={INK} stroke-width="1" /><circle cx="13.5" cy="-24" r="3" fill="none" stroke={INK} stroke-width="1" />
    {:else if id === 'companion-snail'}
      <path d="M-14 0 Q-14 -5 -6 -5 H12 Q16 -5 16 -10 L13 -16 Q12 -10 8 -10 L-4 -10 Z" fill={REWARD} />
      <circle cx="-2" cy="-12" r="10" fill={WOOD} />
      <path d="M-2 -12 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" fill="none" stroke-width="1.4" />
      <path d="M12 -14 L10 -22 M15 -13 L16 -21" fill="none" stroke-width="1.4" />
      {@render eye(10, -23, 1.6)}{@render eye(16, -22, 1.6)}
    {:else if id === 'companion-ladybug'}
      <path d="M-12 0 L-14 4 M-4 0 L-5 4 M4 0 L5 4" fill="none" />
      <ellipse cx="-2" cy="-9" rx="13" ry="10" fill={RED} />
      <path d="M-2 -19 V1" fill="none" />
      <circle cx="-8" cy="-12" r="2.2" fill={INK} stroke="none" /><circle cx="4" cy="-6" r="2.2" fill={INK} stroke="none" /><circle cx="-7" cy="-4" r="1.8" fill={INK} stroke="none" /><circle cx="5" cy="-14" r="1.8" fill={INK} stroke="none" />
      <circle cx="12" cy="-12" r="6" fill={INK} />
      <path d="M13 -18 Q14 -24 18 -25 M16 -16 Q20 -20 22 -19" fill="none" stroke-width="1.3" />
      {@render eye(14, -12, 1.5, W)}
    {:else if id === 'companion-crane'}
      <path d="M-14 -6 L0 -14 L12 -6 L0 -2 Z" fill={PAPER} />
      <path d="M0 -14 L-6 -28 L4 -12 Z" fill={W} />
      <path d="M0 -14 L10 -26 L6 -10 Z" fill={PAPER} />
      <path d="M12 -6 L16 -20 L20 -20 L15 -4 Z" fill={W} />
      <path d="M-14 -6 L-18 -12 L-10 -8" fill={W} />
      <path d="M0 -2 V0" fill="none" />
      {@render eye(16.5, -18, 1.1)}
    {:else if id === 'companion-kitten'}
      <path d="M8 -6 Q20 -6 18 -20" fill="none" stroke-width="3.5" />
      <path d="M8 -6 Q20 -6 18 -20" fill="none" stroke={W} stroke-width="1.5" />
      <ellipse cx="0" cy="-8" rx="11" ry="8" fill={W} />
      <path d="M-11 -18 L-12 -28 L-5 -22 Z M3 -22 L8 -29 L9 -19 Z" fill={W} />
      <circle cx="-2" cy="-19" r="9" fill={W} />
      <path d="M-6 -2 V0 M2 -2 V0" fill="none" stroke-width="2.4" />
      {@render eye(-6, -20, 1.8)}{@render eye(2, -20, 1.8)}
      <path d="M-3.5 -15.5 L-2 -14 L-0.5 -15.5" fill="#e8667a" stroke-width="1" />
      <path d="M-14 -16 H-9 M-14 -13 L-9 -14 M5 -16 H10 M5 -14 L10 -13" fill="none" stroke-width="0.9" />
    {:else if id === 'companion-robot'}
      <rect x="-10" y="-14" width="20" height="14" rx="3" fill={INFO} />
      <rect x="-9" y="-29" width="18" height="13" rx="3" fill={W} />
      <path d="M0 -29 V-33" fill="none" /><circle cx="0" cy="-35" r="2" fill={mood === 'alert' ? RED : REWARD} />
      <rect x="-6" y="-26" width="12" height="6" rx="2" fill={INK} />
      {@render eye(-3, -23, 1.4, W)}{@render eye(3, -23, 1.4, W)}
      <path d="M-10 -10 L-14 -6 M10 -10 L14 {mood === 'happy' ? -16 : -6}" fill="none" stroke-width="2" />
      <circle cx="-5" cy="-7" r="1.6" fill={RED} /><circle cx="0" cy="-7" r="1.6" fill={REWARD} /><circle cx="5" cy="-7" r="1.6" fill={W} />
    {:else if id === 'companion-parrot'}
      <path d="M-4 -2 L-10 6 L-2 2 Z" fill={INFO} />
      <ellipse cx="0" cy="-12" rx="8" ry="11" fill={RED} />
      <path d="M-6 -14 Q-12 -6 -6 0 Q0 -6 -6 -14 Z" fill={REWARD} />
      <circle cx="2" cy="-24" r="7" fill={RED} />
      <path d="M8 -26 Q14 -24 9 -18 Q8 -22 6 -22 Z" fill={W} />
      {@render eye(3, -26, 1.6)}
      <path d="M-3 0 V2 M3 0 V2" fill="none" stroke-width="2" />
    {:else if id === 'companion-owl'}
      <ellipse cx="0" cy="-13" rx="12" ry="13" fill={WOOD} />
      <path d="M-11 -24 L-8 -30 L-4 -25 M11 -24 L8 -30 L4 -25" fill={WOOD} />
      <ellipse cx="0" cy="-8" rx="7" ry="7" fill={PAPER} />
      <circle cx="-5" cy="-18" r="5" fill={W} /><circle cx="5" cy="-18" r="5" fill={W} />
      {@render eye(-5, -18, 2.2)}{@render eye(5, -18, 2.2)}
      <path d="M-1.5 -14 L0 -11 L1.5 -14 Z" fill={REWARD} stroke-width="1" />
      <path d="M-6 0 V2 M6 0 V2" fill="none" stroke-width="2" />
    {:else if id === 'companion-dragonling'}
      <path d="M8 -6 Q22 -4 20 -16 L24 -18 L19 -21" fill="none" stroke={INFO} stroke-width="4" />
      <path d="M8 -6 Q22 -4 20 -16" fill="none" stroke-width="1.2" />
      <path d="M-6 -16 L-18 -26 L-14 -14 L-20 -12 L-8 -10 Z" fill={REWARD} />
      <ellipse cx="0" cy="-8" rx="10" ry="8" fill={INFO} />
      <ellipse cx="2" cy="-6" rx="5" ry="4" fill={PAPER} />
      <circle cx="-2" cy="-20" r="8" fill={INFO} />
      <path d="M-7 -26 L-9 -32 L-4 -27 M2 -27 L3 -33 L5 -26" fill={W} />
      {@render eye(-4, -21, 1.8)}{@render eye(2, -21, 1.8)}
      {#if mood === 'alert'}<path d="M6 -16 q3 -2 6 0 q-3 2 -6 0" fill={RED} stroke="none" />{/if}
      <path d="M-5 -1 V1 M5 -1 V1" fill="none" stroke-width="2.4" />
    {/if}
  </g>
  {#if mood === 'sleep'}<path d="M20 -36 h5 l-5 5 h5" fill="none" stroke={INK} stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />{/if}
</g>

<style>
  /* A slow breath, squashing from the feet (the local origin is the ground point), in the idle loops' timing. */
  .breathe {
    transform-box: view-box;
    transform-origin: 0 0;
    animation: breathe 2.8s ease-in-out infinite alternate;
  }
  .breathe.asleep {
    animation-duration: 4.4s;
  }
  @keyframes breathe {
    to {
      transform: scale(1.03, 0.97);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .breathe {
      animation: none;
    }
  }
</style>
