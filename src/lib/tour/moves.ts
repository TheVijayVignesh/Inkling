// How Inky gets from one stop to the next on the same page: a small set of cartoon moves, chosen by which way the
// next stop lies and how far. Pure: TourLayer.svelte plays them. (Between pages inside a chapter Inky dashes off one
// edge of the window and in from the other; between chapters it takes the door.)

/**
 * walk: a few steps sideways. dash: a wind-up, a zip across and a skid. hop and leap: a crouch and one arc through
 * the air, up to a higher place (a hop also serves for a short step down and across). drip: Inky is an ink drop, so
 * straight down it falls like one and splats. ledge: across first, a beat hanging in the air, then the drip.
 */
export type Move = 'none' | 'walk' | 'dash' | 'hop' | 'leap' | 'drip' | 'ledge';

/** As far as Inky walks; further than this sideways is a dash. */
export const WALK_MAX = 280;
/** A climb or drop a walk takes in its stride. */
const STEP_UP = 60;
/** A hop turns into a leap from here. */
const HOP_MAX = 200;
/** Straight down, give or take this much sideways, is a drip. */
const DRIP_ACROSS = 120;

/** The move for a stop `dx` to the right and `dy` below where Inky stands (window pixels, y down). */
export function chooseMove(dx: number, dy: number): Move {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return 'none';
  if (ax <= WALK_MAX && ay <= STEP_UP && ax >= ay) return 'walk';
  if (ax > WALK_MAX && (ay < 100 || ay < ax / 4)) return 'dash';
  if (dy < 0) return dist < HOP_MAX ? 'hop' : 'leap';
  if (ax < DRIP_ACROSS) return 'drip';
  return dist < HOP_MAX ? 'hop' : 'ledge';
}
