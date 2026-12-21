// Geometry for the mainland map: the same Catmull-Rom curves the approved board was drawn with (so coasts, roads and
// the river match it exactly), polylines measured by arc length, and point-in-polygon. Pure, no DOM.

export type Pt = readonly [number, number];
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Seg = [Pt, Pt, Pt, Pt];

function seg(p0: Pt, p1: Pt, p2: Pt, p3: Pt): Seg {
  const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
  const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  return [p1, c1, c2, p2];
}

/** Cubic Bézier segments through the points (Catmull-Rom, the board's `cr`). */
export function curve(pts: readonly Pt[], closed: boolean): Seg[] {
  const n = pts.length;
  if (closed) return pts.map((_, i) => seg(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]));
  const q = [pts[0], ...pts, pts[n - 1]];
  const out: Seg[] = [];
  for (let i = 1; i < q.length - 2; i++) out.push(seg(q[i - 1], q[i], q[i + 1], q[i + 2]));
  return out;
}

const r1 = (n: number) => String(Math.round(n * 10) / 10);

/** SVG path data for the curve through the points. */
export function pathD(pts: readonly Pt[], closed = true): string {
  const s = curve(pts, closed);
  let d = `M${r1(s[0][0][0])} ${r1(s[0][0][1])}`;
  for (const [, b, c, e] of s) d += ` C${r1(b[0])} ${r1(b[1])} ${r1(c[0])} ${r1(c[1])} ${r1(e[0])} ${r1(e[1])}`;
  return d + (closed ? ' Z' : '');
}

/** Points along the curve, k per segment (the board's `samples`). */
export function samples(pts: readonly Pt[], closed = true, k = 10): Pt[] {
  const out: Pt[] = [];
  for (const [a, b, c, e] of curve(pts, closed)) {
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const m = 1 - t;
      out.push([
        m ** 3 * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t ** 3 * e[0],
        m ** 3 * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t ** 3 * e[1],
      ]);
    }
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}

export function inside(poly: readonly Pt[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export const inRect = (r: Rect, x: number, y: number, m = 0) => x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;

/** Distance from a point to the nearest of the given points. */
export const nearest = (pts: readonly Pt[], x: number, y: number) => Math.min(...pts.map(([a, b]) => Math.hypot(x - a, y - b)));

/** A path smoothed through its points and measured, for walking along it at a steady speed. */
export interface Track {
  pts: Pt[];
  /** Cumulative length at each point. */
  at: number[];
  length: number;
}

export function track(points: readonly Pt[], smooth = true): Track {
  const pts = points.length > 2 && smooth ? samples(points, false, 8) : [...points];
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, length: at[at.length - 1] };
}

/** Position and heading (radians) at distance d along the track (clamped to its ends). */
export function pointAt(t: Track, d: number): { x: number; y: number; dx: number; dy: number } {
  const { pts, at } = t;
  if (pts.length === 1) return { x: pts[0][0], y: pts[0][1], dx: 1, dy: 0 };
  const dd = Math.max(0, Math.min(t.length, d));
  let lo = 0;
  let hi = at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (at[mid] <= dd) lo = mid;
    else hi = mid;
  }
  const span = at[hi] - at[lo] || 1;
  const f = (dd - at[lo]) / span;
  const [ax, ay] = pts[lo];
  const [bx, by] = pts[hi];
  return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, dx: bx - ax, dy: by - ay };
}

/** A small deterministic hash in [0, 1): visitors pick places and timings from it, so a schedule is repeatable. */
export function hash01(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
