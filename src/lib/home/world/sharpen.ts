// Staying sharp on the way in. The camera is a CSS scale on the world, and a scale only stretches what the browser
// has already rasterised: flying 30x to 60x into a landmark, the re-rasterising runs behind the camera (far behind on
// a large or high-density screen), so the landmark and the ground around it are shown as a stretched, soft picture.
//
// So while the camera moves, the pieces it flies into are laid out at the size they have on screen (CSS zoom, by the
// camera's scale) and scaled back down by the same amount. They sit exactly where they were, but each is now its own
// picture, rasterised at its laid-out size, which is at least its size on screen: the camera only ever scales it
// down, and that stays sharp however far behind the rasteriser is.
//
// The size goes up in steps of STEP, to the first step at or above what the camera needs, not on every frame: a
// redraw of a large screen is the costly part, and this asks for about twenty over the whole way in rather than one
// per frame (two hundred at 120 Hz).
import type { Rect } from './geometry';

export interface Sharpener {
  /** Draw the pieces for a camera of scale `s` (CSS pixels per world unit) showing the world rect `view`. */
  to(s: number, view: Rect): void;
  /** Put everything back as it was. */
  off(): void;
}

type El = HTMLElement | SVGElement;
interface Piece {
  el: El;
  /** World position, for pieces that can leave the view (null: always drawn). */
  at: readonly [number, number] | null;
  /** The element's own left and top as written, to put back. */
  left: string;
  top: string;
  /** Where its box goes inside its parent, to land exactly where it is drawn at rest (see `snapped`). */
  tx: number;
  ty: number;
  /** The size it is laid out at now (0: not yet). */
  z: number;
}

/** World units around the door within which looping pieces (swaying trees, waves, smoke) are kept sharp too. */
const REACH = 240;
/** Pieces this far outside the view (world units) are left alone: they are off screen. */
const MARGIN = 60;
/** Each redraw is this much larger than the last (see the top of the file). */
export const STEP = 1.25;
/** The steps are BASE x STEP^k, so none is exactly 1: a pure translation and a scale are placed by different rules
 *  (see `carried`), and a piece must not hop between them. */
const BASE = 1.001;

/** The size to lay out at for a camera scale of `s`: the first step at or above it. */
export function stepFor(s: number): number {
  if (!(s > 0)) return BASE;
  return BASE * Math.pow(STEP, Math.ceil(Math.log(s / BASE) / Math.log(STEP) - 1e-9));
}

const px = (v: string) => parseFloat(v) || 0;

/**
 * How far `el`'s parent sits from the origin of its nearest scaled or animated ancestor (walking up to `world`,
 * whose own scale ends the walk): the offset a browser carries down to `el` and rounds when it places it.
 */
function carried(el: El, world: HTMLElement): [number, number] {
  let x = 0;
  let y = 0;
  for (let a = el.parentElement; a && a !== world; a = a.parentElement) {
    const cs = getComputedStyle(a);
    const anims = a.getAnimations();
    // A looping animation or a will-change keeps the ancestor on its own layer: the offset stops there.
    if (cs.willChange.includes('transform') || anims.some((an) => !(an instanceof CSSTransition))) break;
    let tx = 0;
    let ty = 0;
    if (cs.transform !== 'none') {
      const m = new DOMMatrixReadOnly(cs.transform);
      if (!m.is2D || m.a !== 1 || m.b !== 0 || m.c !== 0 || m.d !== 1) break;
      // A plain shift (a lifted landmark) carries the offset through; one still easing will settle on whole pixels.
      if (!anims.length) {
        tx = m.e;
        ty = m.f;
      }
    }
    x += px(a.style.left) + tx;
    y += px(a.style.top) + ty;
  }
  return [x, y];
}

/**
 * Where a browser really draws an SVG picture that sits at a fractional position: on a whole pixel of the space it
 * is painted in. At rest that is far below what the eye sees; here a pixel of that space is up to 60 pixels of
 * screen, and the door layer is laid over the landmark's door as the landmark is drawn at rest. So the sharpened
 * copy goes to the same rounded place: `c` is the offset carried down to it, `at` its own left or top. Returns its
 * place relative to where the browser puts an element that has no offset of its own.
 */
const snapped = (c: number, at: number) => Math.round(c + at) - Math.round(c);

/**
 * Lay `p` out `z` times larger and scale it back. Its own left and top are zeroed and become a translation inside
 * the scale: CSS zoom multiplies an element's own transform lengths, so under a zoom of z, `scale(1 / z)
 * translate(tx, ty)` puts the box at (tx, ty), at its original size.
 */
function apply(p: Piece, z: number) {
  if (p.z === z) return;
  p.z = z;
  p.el.style.setProperty('zoom', String(z));
  p.el.style.transform = `scale(${1 / z}) translate(${p.tx}px, ${p.ty}px)`;
}

function clear(p: Piece) {
  p.el.style.removeProperty('zoom');
  p.el.style.transform = '';
  p.el.style.transformOrigin = '';
  p.el.style.willChange = '';
  p.el.style.left = p.left;
  p.el.style.top = p.top;
}

const NONE: Sharpener = { to() {}, off() {} };

/**
 * A sharpener for the way into (or back from) the landmark `id`, whose door is centred on `focus` (world units),
 * starting from a camera of scale `s`. `world` is the map's `.world` element. Takes in the still layers (ground,
 * river, front scenery), the landmark with its moving parts, the mascot and the looping pieces near the door.
 * Returns a no-op where CSS zoom does not behave as above (checked once, on the landmark).
 */
export function sharpener(world: HTMLElement, id: string, focus: { x: number; y: number }, s: number): Sharpener {
  const pieces: Piece[] = [];
  const add = (el: El | null, at: Piece['at'] = null): Piece | null => {
    if (!el) return null;
    const p: Piece = { el, at, left: el.style.left, top: el.style.top, tx: px(el.style.left), ty: px(el.style.top), z: 0 };
    if (el instanceof SVGSVGElement) {
      const [cx, cy] = carried(el, world);
      p.tx = snapped(cx, p.tx);
      p.ty = snapped(cy, p.ty);
    }
    el.style.left = '0';
    el.style.top = '0';
    el.style.transformOrigin = '0 0';
    // Its own picture, rasterised at its laid-out size (not at whatever scale the world was last drawn at).
    el.style.willChange = 'transform';
    pieces.push(p);
    return p;
  };
  const lm = world.querySelector<HTMLElement>(`[data-landmark="${id}"]`);
  const body = lm?.querySelector<SVGSVGElement>('.lm-body > svg') ?? null;
  if (!body) return NONE;
  const z0 = stepFor(s);

  // Does zoom plus the scale back leave a box where it was? (Not in every engine; if not, leave the map as it is.)
  const before = body.getBoundingClientRect();
  const first = add(body)!;
  apply(first, z0 * 2);
  const after = body.getBoundingClientRect();
  const moved = Math.max(Math.abs(after.left - before.left), Math.abs(after.top - before.top), Math.abs(after.width - before.width), Math.abs(after.height - before.height));
  // Allow for the rounding above (under a world pixel and a half, at the scale the map is shown at now).
  const unit = before.width / (body.width.baseVal.value || 1);
  if (!(moved < 1.5 * unit + 0.5)) {
    clear(first);
    return NONE;
  }

  for (const el of lm!.querySelectorAll<SVGElement>('.lm-body > .part > svg')) add(el);
  for (const el of world.querySelectorAll<SVGElement>(':scope > svg.layer')) add(el);
  for (const pc of world.querySelectorAll<HTMLElement>('.pieces > .pc:not(.drift)')) {
    const x = px(pc.style.left);
    const y = px(pc.style.top);
    if (Math.abs(x - focus.x) < REACH && Math.abs(y - focus.y) < REACH) add(pc.querySelector<SVGElement>(':scope > svg'), [x, y]);
  }
  const mascot = world.querySelector<HTMLElement>(':scope > .mascot');
  if (mascot) {
    const x = px(mascot.style.left);
    const y = px(mascot.style.top);
    if (Math.abs(x - focus.x) < REACH && Math.abs(y - focus.y) < REACH) add(mascot, [x, y]);
  }
  for (const p of pieces) apply(p, z0);

  return {
    to(scale, view) {
      const z = stepFor(scale);
      for (const p of pieces) {
        if (p.at) {
          const [x, y] = p.at;
          if (x < view.x - MARGIN || x > view.x + view.w + MARGIN || y < view.y - MARGIN || y > view.y + view.h + MARGIN) continue;
        }
        apply(p, z);
      }
    },
    off() {
      for (const p of pieces) clear(p);
    },
  };
}
