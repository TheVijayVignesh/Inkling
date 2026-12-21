// The way into a track: the map's camera flies into the door drawn on that island's landmark, the full-screen door
// takes over from it (following the same travel), the track page is opened and laid out behind it, and the door
// opens onto it. The door layer lives above the router (DoorTransition in
// App.svelte), so it survives the route change. Under reduced motion, or when skipped, the page simply opens.
import { DOORS } from './doors';
import type { Travel } from './travel';

export interface DoorVisit {
  id: string;
  href: string;
  /** Increments per visit (keys the transition). */
  n: number;
  /** The map's camera move the door follows (without one, the door simply appears over the page). */
  travel?: Travel;
}

// Raw: the travel inside is shared with the map, which sets its start time on the first moving frame.
let current = $state.raw<DoorVisit | null>(null);
let count = 0;

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const doorway = {
  get current() {
    return current;
  },
  /** Open `href` through the door of track `id`; `instant` (a skip) or reduced motion goes straight there. */
  enter(id: string, href: string, opts: { instant?: boolean; travel?: Travel } = {}) {
    if (opts.instant || reducedMotion() || !DOORS[id]) {
      current = null;
      location.hash = href;
      return;
    }
    current = { id, href, n: ++count, travel: opts.travel };
  },
  finish() {
    current = null;
  },
};
