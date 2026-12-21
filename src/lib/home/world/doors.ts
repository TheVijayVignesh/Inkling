// One door per track, each part of its island: how it is shaped and how it moves. The drawings are DoorArt.svelte;
// the timing is DoorTransition.svelte. Pure.

/** swing: two leaves turn inward on hinges at the sides; swing1: one leaf hinged right; slide: two leaves part
 *  sideways; rise: one leaf lifts; vault: a round door unbolts (its wheel spins) and swings inward. */
export type Motion = 'swing' | 'swing1' | 'slide' | 'rise' | 'vault';
export type Shape = 'rect' | 'arch' | 'round';

export interface DoorSpec {
  /** Width / height of the doorway. */
  aspect: number;
  shape: Shape;
  motion: Motion;
  /** What the door is, for the record (and a title for screen readers is not needed: the layer is decorative). */
  what: string;
}

export const DOORS: Readonly<Record<string, DoorSpec>> = {
  js: { aspect: 0.72, shape: 'rect', motion: 'swing', what: "the beach hut's plank doors, latch lifted" },
  svelte: { aspect: 0.6, shape: 'arch', motion: 'swing1', what: "the lighthouse's round-topped door, light spilling out" },
  react: { aspect: 0.86, shape: 'rect', motion: 'slide', what: "the windmill's barn doors, rolling apart on their rail" },
  c: { aspect: 0.9, shape: 'arch', motion: 'swing', what: "the mine tunnel's timber gates, dust falling" },
  cpp: { aspect: 0.82, shape: 'arch', motion: 'rise', what: "the castle's portcullis, rising on its chains" },
  rust: { aspect: 0.9, shape: 'rect', motion: 'swing', what: 'heavy riveted forge doors, a glow and sparks behind' },
  py: { aspect: 0.8, shape: 'rect', motion: 'slide', what: 'carved stone doors with the snake, sliding apart' },
  sql: { aspect: 1, shape: 'round', motion: 'vault', what: 'a round vault door: the wheel spins, then it swings open' },
};

/** Design width of every doorway drawing (its height is DESIGN_W / aspect). */
export const DESIGN_W = 600;

export interface Opening {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the doorway sits on a W x H screen: as tall as it can be (82% of the height, less on narrow screens), centred, a little low (centred on a phone). */
export function openingRect(spec: DoorSpec, W: number, H: number): Opening {
  const h = Math.min(H * 0.82, (W * 0.86) / spec.aspect);
  const w = h * spec.aspect;
  return { x: (W - w) / 2, y: (H - h) * (H > W * 1.3 ? 0.5 : 0.62), w, h };
}

/** The doorway's outline in screen pixels (for the wall's hole and its trim). */
export function openingPath(spec: DoorSpec, o: Opening): string {
  const { x, y, w, h } = o;
  if (spec.shape === 'round') {
    const r = Math.min(w, h) / 2;
    return `M${x + w / 2 - r} ${y + h / 2} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  }
  if (spec.shape === 'arch') {
    const r = w / 2;
    return `M${x} ${y + h} V${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h} Z`;
  }
  return `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
}

/** Timeline of the door, in milliseconds from the moment it is asked for (after the map's zoom and hold). */
export const DOOR_MS = {
  /** The door fades and settles in over the zoomed map. */
  in: 200,
  /** The latch, bolt, wheel or chains let go. */
  latch: 180,
  /** The door opens (with a little settle at the end). */
  open: 650,
  /** Into the doorway: the wall grows past the screen and fades, starting this far into the opening. */
  throughAt: 400,
  through: 400,
  /** Longest wait for the track page to be laid out behind the door. */
  maxWait: 1500,
};
