// One door per track, each part of its island: where it is drawn on its landmark, how it is shaped, how it moves, and
// the timeline of the way in. The drawings are DoorArt.svelte (the same drawing at map size and full screen); the
// scene's copy is SceneDoor.svelte; the travel maths is travel.ts; the layer is DoorTransition.svelte. Pure.
import type { Rect } from './geometry';

/** swing: two leaves turn inward on hinges at the sides; swing1: one leaf hinged right; slide: two leaves part
 *  sideways; rise: one leaf lifts; vault: a round door unbolts (its wheel spins) and swings inward. */
export type Motion = 'swing' | 'swing1' | 'slide' | 'rise' | 'vault';
export type Shape = 'rect' | 'arch' | 'round';

export interface DoorSpec {
  /** Width / height of the doorway (the same as the door drawn on the landmark: see SCENE_DOORS). */
  aspect: number;
  shape: Shape;
  motion: Motion;
  /** The frame round the doorway (drawn in black with this colour on top, on the map and full screen). */
  trim: string;
  /** What the door is, for the record. */
  what: string;
}

/**
 * Where each door is drawn on its landmark, in the landmark's own units (its ground line is y = 14): top-left, width
 * and height. The full-screen doorway has exactly these proportions, so the camera can fly into the small door and
 * hand over to the large one with no visible switch.
 */
export const SCENE_DOORS: Readonly<Record<string, Rect>> = {
  /** The beach hut's door (the board's, unchanged). */
  js: { x: -55, y: 5, w: 7, h: 9 },
  /** The lighthouse door, now round-topped, in the white below the first red band. */
  svelte: { x: -3.5, y: 12 - 35 / 3, w: 7, h: 35 / 3 },
  /** The windmill's barn doors, on a rail, in place of the board's arched door. */
  react: { x: -5, y: 14 - 10 / 0.86, w: 10, h: 10 / 0.86 },
  /** The mine mouth (the board's arch), now closed by timber gates. */
  c: { x: -10, y: -4, w: 16, h: 18 },
  /** The castle gateway (the board's arch), now behind a portcullis. */
  cpp: { x: -8, y: -8, w: 16, h: 22 },
  /** A forge door at the foot of the volcano, in a stone surround (new). */
  rust: { x: -12, y: 14 - 40 / 3, w: 12, h: 40 / 3 },
  /** A stone doorway into the Python hill, the snake curled below it (new). */
  py: { x: -5.5, y: 10 - 13.75, w: 11, h: 13.75 },
  /** A round vault door in the foot of the database (new). */
  sql: { x: -6.2, y: 1.2, w: 12.4, h: 12.4 },
};

const a = (id: string) => SCENE_DOORS[id].w / SCENE_DOORS[id].h;

export const DOORS: Readonly<Record<string, DoorSpec>> = {
  js: { aspect: a('js'), shape: 'rect', motion: 'swing', trim: '#9a6634', what: "the beach hut's plank doors, latch lifted" },
  svelte: { aspect: a('svelte'), shape: 'arch', motion: 'swing1', trim: '#d9d3c4', what: "the lighthouse's round-topped door, light spilling out" },
  react: { aspect: a('react'), shape: 'rect', motion: 'slide', trim: '#9a6634', what: "the windmill's barn doors, rolling apart on their rail" },
  c: { aspect: a('c'), shape: 'arch', motion: 'swing', trim: '#9a6634', what: "the mine tunnel's timber gates, grit falling" },
  cpp: { aspect: a('cpp'), shape: 'arch', motion: 'rise', trim: '#a79f90', what: "the castle's portcullis, rising on its chains" },
  rust: { aspect: a('rust'), shape: 'rect', motion: 'swing', trim: '#3d2f25', what: 'heavy riveted forge doors, a glow and sparks behind' },
  py: { aspect: a('py'), shape: 'rect', motion: 'slide', trim: '#a79f90', what: 'carved stone doors with the snake, grinding apart' },
  sql: { aspect: a('sql'), shape: 'round', motion: 'vault', trim: '#5d6f86', what: 'a round vault door: the wheel spins, then it swings open' },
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

/** The doorway's outline (for the wall's hole and its trim, on screen and on the landmark). */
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

/**
 * A surround of stone round some doorways (the forge door, the Python doorway), drawn the same on the landmark and full
 * screen: a band `band` x the doorway's height wide on the sides and top (open at the ground), with block joints.
 * Returns path data in the same units as `o`, and the joints' stroke width.
 */
export const SURROUNDS: Readonly<Record<string, { band: number; fill: string; rows: number }>> = {
  rust: { band: 0.2, fill: '#5b4636', rows: 4 },
  py: { band: 0.15, fill: '#b2aa9b', rows: 5 },
};

export function surround(id: string, o: Opening): { ring: string; joints: string; jointW: number; fill: string } | null {
  const s = SURROUNDS[id];
  if (!s) return null;
  const b = s.band * o.h;
  const { x, y, w, h } = o;
  const ring = `M${x - b} ${y + h} V${y - b} H${x + w + b} V${y + h} Z M${x} ${y + h} H${x + w} V${y} H${x} Z`;
  const step = h / s.rows;
  const j: string[] = [];
  for (let i = 1; i < s.rows; i++) {
    const yy = y + h - i * step;
    j.push(`M${x - b} ${yy} H${x}`, `M${x + w} ${yy} H${x + w + b}`);
    const v = i % 2 ? b * 0.45 : b * 0.6;
    j.push(`M${x - b + v} ${yy} V${yy + step}`, `M${x + w + b - v} ${yy} V${yy + step}`);
  }
  for (let i = 1; i < 3; i++) j.push(`M${x + (w * i) / 3} ${y - b} V${y}`);
  j.push(`M${x - b} ${y} H${x}`, `M${x + w} ${y} H${x + w + b}`);
  return { ring, joints: j.join(' '), jointW: h * 0.012, fill: s.fill };
}

/** Whether a point is inside the doorway. */
export function inOpening(spec: DoorSpec, o: Opening, px: number, py: number): boolean {
  if (spec.shape === 'round') {
    const r = Math.min(o.w, o.h) / 2;
    return Math.hypot(px - (o.x + o.w / 2), py - (o.y + o.h / 2)) <= r;
  }
  if (px < o.x || px > o.x + o.w || py > o.y + o.h) return false;
  if (spec.shape === 'arch' && py < o.y + o.w / 2) return Math.hypot(px - (o.x + o.w / 2), py - (o.y + o.w / 2)) <= o.w / 2;
  return py >= o.y;
}

/**
 * How far the wall must grow (about the doorway's centre) for the doorway to hold the whole W x H screen: the last
 * step of the way in, walking through. A little over the exact figure, so no corner of wall is left at the end.
 */
export function throughScale(spec: DoorSpec, o: Opening, W: number, H: number): number {
  const cx = o.x + o.w / 2;
  const cy = o.y + o.h / 2;
  const fits = (f: number) => {
    const g: Opening = { x: cx - (o.w * f) / 2, y: cy - (o.h * f) / 2, w: o.w * f, h: o.h * f };
    return [0, W].every((x) => [0, H].every((y) => inOpening(spec, g, x, y)));
  };
  let lo = 1;
  let hi = 2;
  while (!fits(hi)) hi *= 2;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return hi * 1.04;
}

/**
 * The way in, in milliseconds at 1x (the preview's pace control plays it at 0.75x or 1.25x). From the click: the
 * camera travels from the whole map into the island's door (one eased move), a beat at the closed door, and the door
 * opens; as it finishes opening the view walks through the doorway onto the page.
 */
export const DOOR_MS = {
  /** From the whole map, past the island, into the door until it fills the screen. */
  travel: 1650,
  /** At the closed door: a held moment, then the latch, bolt, wheel or chains let go (the last LATCH of it). */
  beat: 250,
  latch: 150,
  /** The door opens, slowly and with weight, to fully open (swung back, raised out of sight, slid aside). */
  open: 1250,
  /** Walking through the doorway: starts this far into the opening and grows the wall past the screen's edges. */
  throughAt: 700,
  through: 750,
  /** The way back to the map: a pull-back from close on the landmark (no door). */
  back: 900,
  /** Longest wait for the track page to be laid out behind the door. */
  maxWait: 1500,
};

/** Paces the preview offers (playback rates: 0.75x is slower). */
export const DOOR_PACES = [0.75, 1, 1.25] as const;

/** The whole way in at a pace (playback rate), from the click to the last of the wall leaving the screen. */
export function wayInMs(pace = 1): number {
  return (DOOR_MS.travel + DOOR_MS.beat + DOOR_MS.throughAt + DOOR_MS.through) / pace;
}

/**
 * The hand-off from the map's door to the full-screen one, by how big the door looks (k = its size now / its size at
 * the end). The large door fades in over the small one while the small one is still crisp (a door about 70 to 130 px
 * tall on a laptop); the wall round it takes over from the landmark later, before the scene's outlines grow heavy; the
 * plates lift away early in the travel (by its eased progress, not k).
 */
export const HANDOFF = {
  door: [0.075, 0.15] as const,
  wall: [0.3, 0.72] as const,
  labels: [0.06, 0.3] as const,
  /** The cast and the mascot (their own composited layers, which would go soft) step out of the picture mid-way. */
  cast: [0.3, 0.5] as const,
  /** On the way back, the pull-back starts this far along the way in (the landmark filling the view). */
  back: 0.4,
};

/** The travel's single eased curve: a gentle start, a steady middle, a soft arrival (a CSS-style cubic Bézier). */
export const TRAVEL_EASE = [0.42, 0, 0.3, 1] as const;
