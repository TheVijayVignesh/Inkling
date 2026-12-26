// Where Inky and its speech bubble go for a stop: beside the thing being shown, never on top of it. Pure geometry in
// window pixels; TourLayer.svelte measures the boxes and moves things.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Placement {
  /** The lit box round the thing being shown (null: nothing to show, the whole page dims). */
  spot: Box | null;
  /** Inky's box. */
  guide: Box;
  bubble: Box;
  /** Which way Inky faces (toward the thing) and where its arm goes. */
  facing: 'left' | 'right';
  aim: 'up' | 'level' | 'down';
}

const M = 10;
const GAP = 14;
const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const inside = (b: Box, vw: number, vh: number) => b.x >= M - 0.5 && b.y >= M - 0.5 && b.x + b.w <= vw - M + 0.5 && b.y + b.h <= vh - M + 0.5;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(Math.max(lo, hi), v));

function aimAt(guide: Box, spot: Box | null): Pick<Placement, 'facing' | 'aim'> {
  if (!spot) return { facing: 'right', aim: 'level' };
  const dx = spot.x + spot.w / 2 - (guide.x + guide.w / 2);
  const dy = spot.y + spot.h / 2 - (guide.y + guide.h * 0.45);
  return { facing: dx < 0 ? 'left' : 'right', aim: dy < -guide.h * 0.45 ? 'up' : dy > guide.h * 0.45 ? 'down' : 'level' };
}

/**
 * Place Inky (g wide and tall) and the bubble (b) for `anchor` in a vw x vh window. On a phone the bubble docks to
 * the foot of the window and Inky stands on it, on the side away from the thing. Otherwise Inky stands right of the
 * thing, else left, below or above, with the bubble on its far side; a thing too big to stand beside (the map)
 * gets Inky in its lower left corner.
 */
export function place(anchor: Box | null, vw: number, vh: number, g: { w: number; h: number }, b: { w: number; h: number }, phone = false): Placement {
  const spot = anchor ? { x: Math.max(4, anchor.x - 8), y: Math.max(4, anchor.y - 8), w: 0, h: 0 } : null;
  if (spot && anchor) {
    spot.w = Math.min(vw - 4, anchor.x + anchor.w + 8) - spot.x;
    spot.h = Math.min(vh - 4, anchor.y + anchor.h + 8) - spot.y;
  }
  const done = (guide: Box, bubble: Box): Placement => ({ spot, guide, bubble, ...aimAt(guide, spot) });

  if (phone) {
    const bubble = { x: M, y: vh - b.h - M, w: vw - 2 * M, h: b.h };
    const left = !spot || spot.x + spot.w / 2 > vw / 2;
    return done({ x: left ? M + 4 : vw - g.w - M - 4, y: bubble.y - g.h + 6, w: g.w, h: g.h }, bubble);
  }
  if (!spot) {
    const x = (vw - g.w - GAP - b.w) / 2;
    const y = (vh - Math.max(g.h, b.h)) / 2;
    return done({ x, y: y + Math.max(0, b.h - g.h), w: g.w, h: g.h }, { x: x + g.w + GAP, y, w: b.w, h: b.h });
  }

  const cy = spot.y + spot.h / 2;
  const cx = spot.x + spot.w / 2;
  const tries: [Box, Box][] = [];
  // Beside it: Inky next to the thing, the bubble beyond Inky, or over or under Inky when the edge is close.
  for (const dir of [1, -1]) {
    const gx = dir > 0 ? spot.x + spot.w + GAP : spot.x - GAP - g.w;
    const gy = clamp(cy - g.h / 2, M, vh - g.h - M);
    const guide = { x: gx, y: gy, w: g.w, h: g.h };
    const bx = dir > 0 ? gx + g.w + GAP : gx - GAP - b.w;
    tries.push([guide, { x: bx, y: clamp(gy + g.h - b.h, M, vh - b.h - M), w: b.w, h: b.h }]);
    const over = dir > 0 ? Math.max(gx - 20, spot.x + spot.w + GAP) : Math.min(gx + g.w + 20, spot.x - GAP) - b.w;
    tries.push([guide, { x: clamp(over, M, vw - b.w - M), y: gy - GAP - b.h, w: b.w, h: b.h }]);
    tries.push([guide, { x: clamp(over, M, vw - b.w - M), y: gy + g.h + GAP, w: b.w, h: b.h }]);
  }
  // Under or over it: Inky and the bubble side by side.
  for (const dir of [1, -1]) {
    const row = Math.max(g.h, b.h);
    const top = dir > 0 ? spot.y + spot.h + GAP : spot.y - GAP - row;
    const x = clamp(cx - (g.w + GAP + b.w) / 2, M, vw - (g.w + GAP + b.w) - M);
    tries.push([{ x, y: top + row - g.h, w: g.w, h: g.h }, { x: x + g.w + GAP, y: top + row - b.h, w: b.w, h: b.h }]);
  }
  for (const [guide, bubble] of tries) {
    if (inside(guide, vw, vh) && inside(bubble, vw, vh) && !hit(guide, spot) && !hit(bubble, spot) && !hit(guide, bubble)) return done(guide, bubble);
  }
  // Too big to stand beside: in its lower left corner, the bubble to Inky's right.
  const guide = { x: clamp(spot.x + 20, M, vw - g.w - GAP - b.w - M), y: clamp(spot.y + spot.h - g.h - 16, M, vh - g.h - M), w: g.w, h: g.h };
  return done(guide, { x: guide.x + g.w + GAP, y: clamp(guide.y + g.h - b.h, M, vh - b.h - M), w: b.w, h: b.h });
}
