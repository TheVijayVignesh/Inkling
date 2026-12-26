<script lang="ts" module>
  import type { DoorGesture, Gesture } from '../avatar/art/gesture';

  /** The whole play of each mode, in ms (the door's own timing is in the keyframes, as parts of this). */
  export const PLAY = { leave: 1600, arrive: 1200 } as const;

  type Cue = readonly [at: number, gesture: Gesture | DoorGesture, view: 'front' | 'back'];
  /**
   * What Inky is doing from when. Leave: it turns round on the spot (the drawing is swapped for the back view at the
   * turn's narrowest moment), lays a hand on the door and pushes (the leaf starts to move as the hand lands), then
   * walks straight in. Arrive: it walks straight out, then stands.
   */
  const CUES: Record<'leave' | 'arrive', readonly Cue[]> = {
    leave: [
      [0, 'idle', 'front'],
      [150, 'shuffle', 'front'],
      [290, 'shuffle', 'back'],
      [400, 'push', 'back'],
      [940, 'stride', 'back'],
    ],
    arrive: [
      [0, 'stride', 'front'],
      [880, 'idle', 'front'],
    ],
  };
  const cueAt = (mode: 'leave' | 'arrive', ms: number): Cue => CUES[mode].reduce((cue, c) => (c[0] <= ms ? c : cue), CUES[mode][0]);
</script>

<script lang="ts">
  // The way between pages on the tour. `leave`: a door pops up behind Inky; Inky turns its back to the viewer, puts
  // a hand flat on the door and pushes it open (it swings away, onto the dark inside), walks straight in and is lost
  // in the dark; the door shuts and drops away. `arrive`: on the new page the door pops up and opens, Inky walks
  // straight out of the dark toward the viewer, the door shuts and drops away behind it, and Inky is left standing
  // exactly where a Guide of the same size and facing stands. `ondone` is called once, when the door has gone.
  //
  // Drawn in the Guide's box (so the tour layer swaps one for the other in place); the door is taller than the box
  // and overflows it, behind Inky. A plain comic door in the map's hand: board wood, ink outline, hard shadow. Under
  // reduced motion there is no door: `leave` draws nothing, `arrive` draws Inky standing, and `ondone` follows on
  // the next tick. `at` holds the play still at one moment (the poses page's film strips; no `ondone`).
  import Guide from './Guide.svelte';
  import { INK, REWARD, WOOD } from '../avatar/art/colors';

  let {
    mode,
    facing = 'right',
    size = 132,
    ondone,
    at,
  }: {
    mode: 'leave' | 'arrive';
    facing?: 'left' | 'right';
    /** Height in CSS pixels, as the Guide's. */
    size?: number;
    /** Called once, when the door has gone. */
    ondone?: () => void;
    /** Hold the play at this moment (ms) instead of playing it. */
    at?: number;
  } = $props();

  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let still = $state(calm());
  let now = $state(0);
  $effect(() => {
    const m = mode;
    if (at !== undefined) {
      still = false;
      now = at;
      return;
    }
    still = calm();
    now = 0;
    let over = false;
    const done = () => {
      if (over) return;
      over = true;
      ondone?.();
    };
    const timers = still ? [setTimeout(done, 0)] : [...CUES[m].map(([ms]) => setTimeout(() => (now = ms), ms)), setTimeout(done, PLAY[m])];
    return () => timers.forEach(clearTimeout);
  });
  const cue = $derived(cueAt(mode, now));
  const held = $derived(at === undefined ? null : `${-at}ms`);
</script>

<span
  class="doorway {mode}"
  class:left={facing === 'left'}
  class:held={at !== undefined}
  style:width="{(size * 160) / 180}px"
  style:height="{size}px"
  style:--play="{PLAY[mode]}ms"
  style:--at={held}
  data-doorway={mode}
  aria-hidden="true"
>
  {#if still}
    {#if mode === 'arrive'}<Guide gesture="idle" {size} />{/if}
  {:else}
    {#key mode}
      <span class="door" style:width="{size * 0.8}px" style:height="{size * 1.216}px" style:bottom="{(size * 11) / 180}px" style:margin-left="{-size * 0.4}px">
        <svg viewBox="0 0 100 152">
          <rect x="10" y="10" width="86" height="142" rx="3" fill={INK} />
          <rect x="4" y="4" width="86" height="144" rx="3" fill="#6f4722" stroke={INK} stroke-width="4" />
          <rect x="13" y="13" width="68" height="135" fill={INK} />
        </svg>
        <!-- The leaf is its own drawing, so it can swing on its hinge in depth (away from the viewer). -->
        <svg class="leaf" viewBox="13 13 68 135">
          <rect x="13" y="13" width="68" height="135" fill={WOOD} stroke={INK} stroke-width="3" />
          <path d="M22 24 H72 V70 H22 Z M22 82 H72 V138 H22 Z" fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" opacity="0.55" />
          <circle cx="71" cy="78" r="4.5" fill={REWARD} stroke={INK} stroke-width="2.5" />
        </svg>
      </span>
      <span class="inky"><Guide gesture={cue[1]} view={cue[2]} {size} /></span>
    {/key}
  {/if}
</span>

<style>
  .doorway {
    position: relative;
    display: inline-block;
    line-height: 0;
  }
  .left {
    transform: scaleX(-1);
  }
  .door {
    position: absolute;
    left: 50%;
    transform-origin: 50% 100%;
  }
  .door svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .door .leaf {
    left: 13%;
    top: calc(13 / 152 * 100%);
    width: 68%;
    height: calc(135 / 152 * 100%);
    transform-origin: 0 50%;
  }
  .inky {
    position: relative;
    display: inline-block;
    transform-origin: 50% 92%;
  }
  .door,
  .leaf,
  .inky {
    animation: var(--play) linear both;
  }
  /* Held at one moment: every part stopped at the same time into the play. */
  .held .door,
  .held .leaf,
  .held .inky {
    animation-delay: var(--at);
    animation-play-state: paused;
  }
  .leave .door {
    animation-name: door-leave;
  }
  .leave .leaf {
    animation-name: leaf-leave;
  }
  .leave .inky {
    animation-name: walk-in;
  }
  .arrive .door {
    animation-name: door-arrive;
  }
  .arrive .leaf {
    animation-name: leaf-arrive;
  }
  .arrive .inky {
    animation-name: walk-out;
  }
  /* The door pops up out of the ground, stands while Inky goes through, and drops away. */
  @keyframes door-leave {
    0% {
      transform: scaleY(0);
      opacity: 0;
      animation-timing-function: cubic-bezier(0.2, 1.6, 0.4, 1);
    }
    12% {
      transform: scaleY(1);
      opacity: 1;
    }
    91% {
      transform: scaleY(1);
      opacity: 1;
      animation-timing-function: ease-in;
    }
    100% {
      transform: scaleY(0);
      opacity: 0;
    }
  }
  @keyframes door-arrive {
    0% {
      transform: scaleY(0);
      opacity: 0;
      animation-timing-function: cubic-bezier(0.2, 1.6, 0.4, 1);
    }
    16% {
      transform: scaleY(1);
      opacity: 1;
    }
    88% {
      transform: scaleY(1);
      opacity: 1;
      animation-timing-function: ease-in;
    }
    100% {
      transform: scaleY(0);
      opacity: 0;
    }
  }
  /* The leaf swings away from the viewer on its hinge. Leaving, it starts as the hand lands on it (680 ms) and
     eases open under the push; it shuts once Inky is through. */
  @keyframes leaf-leave {
    0%,
    42% {
      transform: perspective(520px) rotateY(0deg);
      animation-timing-function: cubic-bezier(0.25, 0.6, 0.3, 1);
    }
    60% {
      transform: perspective(520px) rotateY(74deg);
    }
    83% {
      transform: perspective(520px) rotateY(74deg);
      animation-timing-function: ease-in;
    }
    91%,
    100% {
      transform: perspective(520px) rotateY(0deg);
    }
  }
  @keyframes leaf-arrive {
    0%,
    18% {
      transform: perspective(520px) rotateY(0deg);
      animation-timing-function: ease-out;
    }
    38% {
      transform: perspective(520px) rotateY(74deg);
    }
    72% {
      transform: perspective(520px) rotateY(74deg);
      animation-timing-function: ease-in;
    }
    86%,
    100% {
      transform: perspective(520px) rotateY(0deg);
    }
  }
  /* Leaving: the turn (the drawing closes to an edge at 290 ms, where the back view takes over, and opens again), a
     lean into the push, then straight in: a little smaller and higher as it goes back, and lost in the dark. */
  @keyframes walk-in {
    0%,
    9.4% {
      transform: none;
      opacity: 1;
      animation-timing-function: ease-in;
    }
    18.1% {
      transform: scaleX(0.06);
      animation-timing-function: ease-out;
    }
    26.9% {
      transform: none;
    }
    42% {
      transform: none;
      animation-timing-function: ease-out;
    }
    52%,
    60% {
      transform: translateY(-1.5%) scale(0.97);
      opacity: 1;
    }
    69% {
      opacity: 1;
    }
    83%,
    100% {
      transform: translateY(-6%) scale(0.74);
      opacity: 0;
    }
  }
  @keyframes walk-out {
    0%,
    36% {
      transform: translateY(-6%) scale(0.74);
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    72%,
    100% {
      transform: none;
      opacity: 1;
    }
  }
</style>
