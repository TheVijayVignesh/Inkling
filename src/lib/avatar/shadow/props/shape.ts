// Drawing helpers for the mounts: a smooth centreline through points (Catmull-Rom), and filled shapes built along it
// (a tapering tube for a dragon's body or a fox's tail, bands on one side for belly plates, points along an edge for
// fins). Everything is computed once per pose (static paths), never per animation frame.

export interface Sample {
  x: number;
  y: number;
  /** Unit tangent. */
  tx: number;
  ty: number;
  /** 0..1 along the line. */
  t: number;
  /** Control-point index (fractional): `lerpAt(widths, s.u)` gives a per-point width. */
  u: number;
}

/** Interpolate per-control-point values at a fractional index. */
export function lerpAt(v: number[], u: number): number {
  const k = Math.max(0, Math.min(v.length - 2, Math.floor(u)));
  const f = Math.max(0, Math.min(1, u - k));
  return v[k] + (v[k + 1] - v[k]) * f;
}

/** Sample a Catmull-Rom spline through `pts` at `n` evenly spaced parameters. */
export function spline(pts: [number, number][], n = 64): Sample[] {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const segs = pts.length - 1;
  const out: Sample[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * segs;
    const k = Math.min(segs - 1, Math.floor(u));
    const s = u - k;
    const [p0, p1, p2, p3] = [P[k], P[k + 1], P[k + 2], P[k + 3]];
    const f = (a: number, b: number, c: number, d: number) =>
      0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (-a + 3 * b - 3 * c + d) * s * s * s);
    const g = (a: number, b: number, c: number, d: number) =>
      0.5 * (-a + c + 2 * (2 * a - 5 * b + 4 * c - d) * s + 3 * (-a + 3 * b - 3 * c + d) * s * s);
    const dx = g(p0[0], p1[0], p2[0], p3[0]);
    const dy = g(p0[1], p1[1], p2[1], p3[1]);
    const l = Math.hypot(dx, dy) || 1;
    out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]), tx: dx / l, ty: dy / l, t: i / n, u });
  }
  return out;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const pt = (x: number, y: number) => `${r1(x)} ${r1(y)}`;

/** Point offset from a sample along its normal (positive = to the right of travel; for travel toward +x, downward). */
export const off = (s: Sample, d: number): [number, number] => [s.x - s.ty * d, s.y + s.tx * d];

/** The samples between two fractions of the line. */
export const slice = (S: Sample[], a: number, b: number) => S.filter((s) => s.t >= a - 1e-9 && s.t <= b + 1e-9);

/**
 * A filled band between two offsets from the centreline (`a(sample)`, `b(sample)`, in units along the normal). A full
 * tube is `band(S, s => -w(s), s => w(s))`. Ends are rounded when `capA`/`capB`.
 */
export function band(S: Sample[], a: (s: Sample) => number, b: (s: Sample) => number, caps = false): string {
  const A = S.map((s) => off(s, a(s)));
  const B = S.map((s) => off(s, b(s))).reverse();
  const cap = (p: [number, number], q: [number, number]) => {
    if (!caps) return `L${pt(...q)}`;
    const r = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    return `A${r1(r)} ${r1(r)} 0 0 1 ${pt(...q)}`;
  };
  return `M${pt(...A[0])} ${A.slice(1).map((p) => `L${pt(...p)}`).join(' ')} ${cap(A[A.length - 1], B[0])} ${B.slice(1)
    .map((p) => `L${pt(...p)}`)
    .join(' ')} ${cap(B[B.length - 1], A[0])} Z`;
}

/** An open polyline along an offset (rim lights, seams). */
export function edge(S: Sample[], d: (s: Sample) => number): string {
  return `M${S.map((s) => pt(...off(s, d(s)))).join(' L')}`;
}

/** The sample nearest to fraction `t`. */
export const at = (S: Sample[], t: number) => S[Math.max(0, Math.min(S.length - 1, Math.round(t * (S.length - 1))))];

/** Angle (degrees) of the tangent at a sample. */
export const angle = (s: Sample) => (Math.atan2(s.ty, s.tx) * 180) / Math.PI;

export const fmt = pt;

/** A tapering tube along a spline through `pts` with a width (half-thickness) per point. */
export function tube(pts: [number, number][], widths: number[], n = 24) {
  const S = spline(pts, n);
  const w = (s: Sample) => lerpAt(widths, s.u);
  return { S, w, d: band(S, (s) => -w(s), w, true) };
}

/** Rotate a point about an origin by `deg`. */
export function rot([x, y]: [number, number], [ox, oy]: [number, number], deg: number): [number, number] {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c];
}
