// The way in as maths: the camera's single move from the whole map into an island's door, and where the full-screen
// door layer sits at each moment so that its doorway lies exactly on the door drawn on the landmark. The map and the
// door layer each run this from the same start time and the same frame clock, so they move as one. Pure.
import { DOORS, HANDOFF, openingRect, SCENE_DOORS, TRAVEL_EASE } from './doors';
import type { Rect } from './geometry';
import type { Camera, Spot } from './layout';

/** A landmark lifts this far (world units) while its plate is hovered or focused (map.css, .lm.lift). */
export const LIFT = 5;

/** The door of track `id` in world units, on a landmark at spot `s` (lifted while its plate is hot). */
export function doorWorldRect(id: string, s: Spot, lifted = false): Rect {
  const d = SCENE_DOORS[id];
  return { x: s.x + d.x * s.sc, y: s.y + (d.y - 14) * s.sc - (lifted ? LIFT : 0), w: d.w * s.sc, h: d.h * s.sc };
}

export interface Pt2 {
  x: number;
  y: number;
}

/** The camera that lays `door` (world units) exactly on the full-screen doorway of a W x H window; `box` is the map's top-left on screen. */
export function doorCamera(id: string, door: Rect, W: number, H: number, box: Pt2): Camera {
  const o = openingRect(DOORS[id], W, H);
  const s = o.h / door.h;
  return { s, x: door.x - (o.x - box.x) / s, y: door.y - (o.y - box.y) / s };
}

export interface Travel {
  id: string;
  /** Map cameras at the start (the view as clicked) and the end (the door filling the screen). */
  from: Camera;
  to: Camera;
  /** The map's top-left on screen (its camera's origin). */
  box: Pt2;
  /** The door's centre in world units (the point the camera flies into). */
  focus: Pt2;
  /** Window size the end was worked out for. */
  W: number;
  H: number;
  /** performance.now() / rAF time at which the travel starts, and its length in ms (already divided by the pace). */
  t0: number;
  ms: number;
  /** Playback rate of the whole way in (the preview's pace control; 1 normally). */
  pace: number;
}

export function makeTravel(id: string, spot: Spot, from: Camera, box: Pt2, W: number, H: number, opts: { lifted: boolean; t0: number; ms: number; pace: number }): Travel {
  const door = doorWorldRect(id, spot, opts.lifted);
  return { id, from, to: doorCamera(id, door, W, H, box), box, focus: { x: door.x + door.w / 2, y: door.y + door.h / 2 }, W, H, t0: opts.t0, ms: opts.ms, pace: opts.pace };
}

/**
 * The camera at eased progress e (0..1). The scale grows geometrically, so the zoom feels the same speed at every
 * depth (from the whole map down to the door is a 30x to 60x zoom); the door's position on screen slides straight
 * from where it was to where the full-screen doorway is.
 */
export function cameraAt(tr: Travel, e: number): Camera {
  const { from, to, focus: f } = tr;
  if (e <= 0) return from;
  if (e >= 1) return to;
  const s = from.s * Math.pow(to.s / from.s, e);
  const qx = (f.x - from.x) * from.s + ((f.x - to.x) * to.s - (f.x - from.x) * from.s) * e;
  const qy = (f.y - from.y) * from.s + ((f.y - to.y) * to.s - (f.y - from.y) * from.s) * e;
  return { s, x: f.x - qx / s, y: f.y - qy / s };
}

/**
 * Where the full-screen door layer sits for the map camera `cam`: a scale k (1 at the end) about the screen's top-left
 * and an offset in px. A point q of the layer (as laid out at the end) lands at k q + (x, y), on the same world point
 * the map shows there.
 */
export function overlayAt(tr: Travel, cam: Camera): { k: number; x: number; y: number } {
  const k = cam.s / tr.to.s;
  return { k, x: tr.box.x * (1 - k) + (tr.to.x - cam.x) * cam.s, y: tr.box.y * (1 - k) + (tr.to.y - cam.y) * cam.s };
}

/** 0 before a, 1 after b, smooth (smoothstep) between. */
export function ramp(v: number, [a, b]: readonly [number, number]): number {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** A CSS-style cubic Bézier easing (x1, y1, x2, y2), solved for x by Newton's method with a bisection fallback. */
export function bezier([x1, y1, x2, y2]: readonly [number, number, number, number]): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (u: number) => ((ax * u + bx) * u + cx) * u;
  const Y = (u: number) => ((ay * u + by) * u + cy) * u;
  const dX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const d = X(u) - t;
      if (Math.abs(d) < 1e-6) return Y(u);
      const s = dX(u);
      if (Math.abs(s) < 1e-6) break;
      u -= d / s;
    }
    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 40; i++) {
      if (X(u) < t) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return Y(u);
  };
}

export const travelEase = bezier(TRAVEL_EASE);

/** Everything that changes during the travel, at time `now`: progress, the map's camera, the layer and the fades. */
export function travelAt(tr: Travel, now: number) {
  const t = Math.max(0, Math.min(1, (now - tr.t0) / tr.ms));
  const e = travelEase(t);
  const cam = cameraAt(tr, e);
  const o = overlayAt(tr, cam);
  return { t, e, cam, o, door: ramp(o.k, HANDOFF.door), wall: ramp(o.k, HANDOFF.wall), labels: 1 - ramp(e, HANDOFF.labels), cast: 1 - ramp(e, HANDOFF.cast) };
}
