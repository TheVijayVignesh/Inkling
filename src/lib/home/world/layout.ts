// Where things sit on the mainland map and what the camera shows at each screen shape. Pure, so it is unit-tested.
//
// The scene is drawn in world units. Its core is the approved board's map (direction A, 1256 x 648): one mainland
// split by a river, Python and SQL offshore. SAFE (all eight landmarks, plates and badges, and the whole mainland) is
// always on screen; the camera fits SAFE and shows more of the world on whichever sides the screen has room for, so a
// 16:10 laptop shows the board as drawn, 16:9 trims a little top and bottom sea, and 21:9 opens up sea and far
// islets left and right. Nothing is ever stretched.
import type { Rect } from './geometry';

export const CORE: Rect = { x: 0, y: 0, w: 1256, h: 648 };
export const SAFE: Rect = { x: 8, y: 24, w: 1252, h: 612 };
/** Everything drawn. Wide enough for 21:9 at any size (and a little beyond), tall enough for 4:3. */
export const WORLD: Rect = { x: -460, y: -190, w: 2176, h: 1028 };

export type MapArt = 'palms' | 'lighthouse' | 'windmill' | 'library' | 'mountain' | 'castle' | 'volcano' | 'jungle';

export interface Spot {
  /** Ground point of the landmark (world units) and its scale, from the board. */
  x: number;
  y: number;
  sc: number;
  art: MapArt;
  /** Mainland landmarks stand on a grassy mound; the two islands don't. */
  mound: string | null;
  /** Where the mascot stands when this is the learner's track (beside the landmark, facing the middle). */
  mascot: readonly [number, number];
}

export const SPOTS: Readonly<Record<string, Spot>> = {
  js: { x: 186, y: 330, sc: 1.45, art: 'palms', mound: '#58b57e', mascot: [314, 400] },
  svelte: { x: 442, y: 182, sc: 1.3, art: 'lighthouse', mound: '#58b57e', mascot: [530, 186] },
  react: { x: 396, y: 492, sc: 1.35, art: 'windmill', mound: '#58b57e', mascot: [488, 500] },
  c: { x: 728, y: 236, sc: 1.5, art: 'mountain', mound: '#9db760', mascot: [862, 214] },
  cpp: { x: 716, y: 490, sc: 1.4, art: 'castle', mound: '#9db760', mascot: [800, 500] },
  rust: { x: 888, y: 360, sc: 1.4, art: 'volcano', mound: '#9db760', mascot: [972, 368] },
  py: { x: 1140, y: 214, sc: 1.3, art: 'jungle', mound: null, mascot: [1210, 222] },
  sql: { x: 1134, y: 502, sc: 1.3, art: 'library', mound: null, mascot: [1060, 508] },
};

/** Landmark height above its ground line and half-width, in landmark units (the board's LM_H / LM_W). */
export const LM_H: Record<MapArt, number> = { palms: 74, lighthouse: 76, windmill: 84, library: 60, mountain: 64, castle: 65, volcano: 80, jungle: 62 };
export const LM_W: Record<MapArt, number> = { palms: 66, lighthouse: 64, windmill: 44, library: 60, mountain: 62, castle: 40, volcano: 56, jungle: 54 };

/** Plates hang under the landmark: top at ground + 8 x scale, 50 tall, at most PLATE_MAX_W wide (CSS keeps them so). */
export const PLATE_H = 50;
export const PLATE_MAX_W = 232;

export function landmarkRect(id: string, spots: Readonly<Record<string, Spot>> = SPOTS): Rect {
  const s = spots[id];
  const hw = (LM_W[s.art] + 10) * s.sc;
  const top = s.y - LM_H[s.art] * s.sc - 6;
  return { x: s.x - hw, y: top, w: hw * 2, h: s.y + 12 * s.sc - top };
}

export function plateRect(id: string): Rect {
  const s = SPOTS[id];
  return { x: s.x - PLATE_MAX_W / 2, y: s.y + 8 * s.sc, w: PLATE_MAX_W, h: PLATE_H };
}

/** Reviews-due badges sit on the plate's top right; JavaScript's sits further left, off the road to Svelte. */
export const DUE_SHIFT: Readonly<Record<string, number>> = { js: -48 };

/**
 * Badges that would leave the map at the edge of the view go on the plate's other end (found with real progress: the
 * offshore islands' reviews and JavaScript's open boss were cut off on a 16:10 laptop): reviews due at the top left;
 * an open boss at the right end, or (`bossTop`, where the right end is a road) over the plate's top-left corner.
 */
export const BADGE_FLIP: Readonly<{ due: readonly string[]; boss: readonly string[]; bossTop: readonly string[] }> = { due: ['py', 'sql'], boss: [], bossTop: ['js'] };

/** Space the plate's badges can take: reviews due at its top right, an open boss at its left end (or flipped). */
export function badgeRects(id: string): Rect[] {
  const p = plateRect(id);
  return [
    BADGE_FLIP.due.includes(id) ? { x: p.x - 46, y: p.y - 18, w: 84, h: 26 } : { x: p.x + p.w - 40 + (DUE_SHIFT[id] ?? 0), y: p.y - 18, w: 84, h: 26 },
    BADGE_FLIP.boss.includes(id)
      ? { x: p.x + p.w - 14, y: p.y + 12, w: 118, h: 26 }
      : BADGE_FLIP.bossTop.includes(id)
        ? { x: p.x - 62, y: p.y - 18, w: 118, h: 26 }
        : { x: p.x - 104, y: p.y + 12, w: 118, h: 26 },
  ];
}

/** Areas nothing alive may enter: every plate and badge (and the "Start here" tag over a landmark), with a margin. */
export function keepOut(margin = 4): Rect[] {
  const out: Rect[] = [];
  for (const id of Object.keys(SPOTS)) {
    for (const r of [plateRect(id), ...badgeRects(id)]) out.push({ x: r.x - margin, y: r.y - margin, w: r.w + 2 * margin, h: r.h + 2 * margin });
  }
  return out;
}

export interface Camera {
  /** Screen pixels per world unit. */
  s: number;
  /** World point at the screen's top-left corner. */
  x: number;
  y: number;
}

export type Shape = 'tall' | '16:10' | '16:9' | '21:9' | 'ultrawide';

/** The screen shape a map area of this size reads as (its own aspect, not the monitor's). */
export function shapeOf(vw: number, vh: number): Shape {
  const a = vw / Math.max(1, vh);
  if (a < 1.75) return 'tall';
  if (a < 2.12) return '16:10';
  if (a < 2.45) return '16:9';
  if (a < 3.1) return '21:9';
  return 'ultrawide';
}

/**
 * The camera for a map area vw x vh pixels: SAFE fits and is centred; the rest of the screen shows more world. When the
 * area is so wide (or tall) that it would show past WORLD, the camera zooms in until it doesn't (cropping SAFE a little
 * rather than showing an empty edge).
 */
export function fitCamera(vw: number, vh: number): Camera {
  if (vw <= 0 || vh <= 0) return { s: 1, x: SAFE.x, y: SAFE.y };
  let s = Math.min(vw / SAFE.w, vh / SAFE.h);
  s = Math.max(s, vw / WORLD.w, vh / WORLD.h);
  const w = vw / s;
  const h = vh / s;
  const cx = SAFE.x + SAFE.w / 2;
  const cy = SAFE.y + SAFE.h / 2;
  const x = clamp(cx - w / 2, WORLD.x, WORLD.x + WORLD.w - w);
  const y = clamp(cy - h / 2, WORLD.y, WORLD.y + WORLD.h - h);
  return { s, x, y };
}

/** The world rectangle a camera shows on a vw x vh area. */
export const visibleRect = (c: Camera, vw: number, vh: number): Rect => ({ x: c.x, y: c.y, w: vw / c.s, h: vh / c.s });

/** What the zoom into an island frames: its landmark, plate and badges, with room around them. */
export function focusRect(id: string, pad = 36): Rect {
  const rs = [landmarkRect(id), plateRect(id)];
  const x0 = Math.min(...rs.map((r) => r.x)) - pad;
  const y0 = Math.min(...rs.map((r) => r.y)) - pad;
  const x1 = Math.max(...rs.map((r) => r.x + r.w)) + pad;
  const y1 = Math.max(...rs.map((r) => r.y + r.h)) + pad;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The camera after zooming into an island: its focus rect fills the area (at most 3x the fitted scale), centred. */
export function zoomCamera(vw: number, vh: number, id: string): Camera {
  const base = fitCamera(vw, vh);
  const f = focusRect(id);
  const s = Math.min(vw / f.w, vh / f.h, base.s * 3);
  return { s, x: f.x + f.w / 2 - vw / s / 2, y: f.y + f.h / 2 - vh / s / 2 };
}

/** The camera's offset in screen pixels, snapped to whole device pixels (so text laid over it sits on the pixel grid). */
export const cameraOffset = (c: Camera, dpr = 1): [number, number] => [Math.round(-c.x * c.s * dpr) / dpr, Math.round(-c.y * c.s * dpr) / dpr];

/** CSS transform that puts the world under the camera (transform-origin 0 0). */
export function cameraTransform(c: Camera, dpr = 1): string {
  const [x, y] = cameraOffset(c, dpr);
  return `translate(${x}px, ${y}px) scale(${round(c.s, 4)})`;
}

const clamp = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
