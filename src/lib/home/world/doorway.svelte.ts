// Coordinate the one real route and the map that is temporarily retained over it.
// The map owns the frame clock; this module never mounts a second track page or paints a separate door.
import { router } from '../../router.svelte';
import type { ShotFrame } from './shot';
import type { Travel } from './travel';

export interface PlayEntrance {
  ready: Promise<void>;
  active(): boolean;
  paint(frame: ShotFrame): void;
}
export interface DoorVisit {
  id: string;
  href: string;
  from: string;
  n: number;
  travel: Travel;
  wake(): void;
  paint?: (frame: ShotFrame) => void;
}

let current = $state.raw<DoorVisit | null>(null);
let reset = $state(0);
let count = 0;
let phoneReturn: number | null = null;

export const doorway = {
  get current() { return current; },
  get reset() { return reset; },
  enter(id: string, href: string, { instant, travel }: { instant: boolean; travel?: Travel }): PlayEntrance | void {
    if (current) return;
    const from = router.path;
    if (from === '/' && innerWidth < 700) phoneReturn = scrollY;
    if (instant || !travel || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      location.hash = href;
      return;
    }
    let wake!: () => void;
    const ready = new Promise<void>((resolve) => { wake = resolve; });
    const visit: DoorVisit = { id, href, from, n: ++count, travel, wake };
    current = visit;
    location.hash = href;
    return {
      ready,
      active: () => current === visit,
      paint: (frame) => { if (current === visit) visit.paint?.(frame); },
    };
  },
  finish(visit: DoorVisit) {
    if (current !== visit) return;
    current = null;
    visit.wake();
  },
  cancel(visit: DoorVisit) {
    if (current !== visit) return;
    if (router.path === visit.from) reset++;
    this.finish(visit);
  },
  takePhoneReturn() {
    const y = phoneReturn;
    phoneReturn = null;
    return y;
  },
};
