// The way into a track: after the map's zoom, a door belonging to that island fills the screen, the track page is
// opened and laid out behind it, and the door opens onto it. The door layer lives above the router (DoorTransition in
// App.svelte), so it survives the route change. Under reduced motion, or when skipped, the page simply opens.
import { DOORS } from './doors';

export interface DoorVisit {
  id: string;
  href: string;
  /** Increments per visit (keys the transition). */
  n: number;
}

let current = $state<DoorVisit | null>(null);
let count = 0;

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const doorway = {
  get current() {
    return current;
  },
  /** Open `href` through the door of track `id`; `instant` (a skip) or reduced motion goes straight there. */
  enter(id: string, href: string, opts: { instant?: boolean } = {}) {
    if (opts.instant || reducedMotion() || !DOORS[id]) {
      current = null;
      location.hash = href;
      return;
    }
    current = { id, href, n: ++count };
  },
  finish() {
    current = null;
  },
};
