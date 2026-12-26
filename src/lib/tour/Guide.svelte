<script lang="ts" module>
  import { walkTime } from '../avatar/art/gesture';

  export type { Aim as GuideAim, Gesture as GuideGesture } from '../avatar/art/gesture';

  /**
   * How long Inky takes to walk `distancePx` at a height of `size` px. Moving the Guide that far in that time, at a
   * steady speed, keeps the planted foot still on the ground (about 153 px a second at 132 px).
   */
  export const walkMs = (distancePx: number, size: number): number => walkTime(distancePx, size);
</script>

<script lang="ts">
  // Inky as the tour's guide: the ink drop walking, talking with its hands, pointing, waving and cheering. The tour
  // layer moves this component across the screen; it only animates the body (a step cycle in place for `walk`).
  // Always Inkling in its plain outfit, whichever character the learner wears. Decorative (aria-hidden): the speech
  // bubble says everything in text.
  //
  // The body is the wardrobe character itself (avatar/art/Character.svelte), posed afresh on every animation frame
  // from gesture.ts; a change of gesture blends from wherever the limbs are. Under reduced motion each gesture is
  // one still drawing. Animation frames stop on their own while the tab is hidden.
  //
  // Nothing is drawn behind Inky (the character's dark-mode spotlight is left out): the tour dims the page, and a
  // black ink drop is kept readable on it by a tight light contour round the silhouette, like a sticker's edge.
  import { untrack } from 'svelte';
  import Character from '../avatar/art/Character.svelte';
  import { STILL_T, blend, frameOf, motionOf, type Aim, type DoorGesture, type Frame, type Gesture } from '../avatar/art/gesture';

  let {
    gesture = 'idle',
    facing = 'right',
    aim = 'level',
    size = 132,
    view = 'front',
  }: {
    /** The tour layer uses the six gestures; the doorway also has its own (a straight walk, a turn, a push). */
    gesture?: Gesture | DoorGesture;
    /** Which way Inky looks; the arm on that side is the one that points and waves. */
    facing?: 'left' | 'right';
    /** Where the pointing arm goes (only for `point`). */
    aim?: Aim;
    /** Height in CSS pixels. */
    size?: number;
    /** Inky seen from behind (the doorway, as it turns to the door). */
    view?: 'front' | 'back';
  } = $props();

  /** How long a change of gesture takes to blend in. */
  const BLEND_MS = 280;
  const ease = (k: number) => k * k * (3 - 2 * k);

  let frame = $state.raw<Frame>(frameOf('idle', 'level', STILL_T.idle));
  let first = true;
  $effect(() => {
    const g = gesture;
    const a = aim;
    const still = frameOf(g, a, STILL_T[g]);
    if (first || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // The first drawing is the gesture's still (so there is a right pose even before a frame runs).
      frame = still;
      if (!first) return;
      first = false;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    }
    const from = untrack(() => frame);
    let t0 = 0;
    let raf = requestAnimationFrame(function tick(now) {
      t0 ||= now;
      const live = frameOf(g, a, now);
      const k = (now - t0) / BLEND_MS;
      frame = k >= 1 ? live : blend(from, live, ease(k));
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  });

  const motion = $derived(motionOf(frame, gesture === 'point'));
</script>

<span class="guide" class:left={facing === 'left'} data-gesture={gesture} data-facing={facing} data-aim={aim} aria-hidden="true" style:--edge="{(size * 3) / 132}px">
  <Character pose={gesture === 'cheer' || gesture === 'jump' ? 'cheering' : 'idle'} size={(size * 160) / 180} {motion} {view} effects={false} spotlight={false} />
</span>

<style>
  .guide {
    display: inline-block;
    line-height: 0;
    /* Turning round: the drawing closes to an edge and opens the other way. */
    transition: transform 160ms ease-in-out;
    /* The contour: the silhouette's own shadow cast a few pixels each way, in a light colour (the panel's white by
       day, the ink's off-white by night, where the panel is dark too). */
    --edge-colour: var(--panel);
    filter: drop-shadow(var(--edge) 0 0 var(--edge-colour)) drop-shadow(calc(var(--edge) * -1) 0 0 var(--edge-colour)) drop-shadow(0 var(--edge) 0 var(--edge-colour))
      drop-shadow(0 calc(var(--edge) * -1) 0 var(--edge-colour));
  }
  :global(:root[data-mode='dark']) .guide {
    --edge-colour: var(--ink);
  }
  .left {
    transform: scaleX(-1);
  }
</style>
