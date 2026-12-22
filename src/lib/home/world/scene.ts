// Builds the still parts of the mainland map (sea, land, river, roads, trees, houses...) as SVG markup, decides which
// scenery must be drawn in front of the cast (a tree a villager walks behind), and lists the small looping pieces
// (waves, smoke, sails, banners...) the component animates with CSS. Pure.
import { GRASS, SAND, SEA, SHALLOW, ROADC } from './art';
import { ROUTES } from './model';
import { pathD, samples, type Pt } from './geometry';
import { CORE, SPOTS, WORLD } from './layout';
import { lifeRandom, type Timeline } from './motion';
import { FAR_ISLANDS, ITEMS, MAINLAND, PY_ISLAND, RIVER, ROADS, SIGNPOST, SQL_ISLAND, type Item } from './scenery';

const f = (n: number) => String(Math.round(n * 10) / 10);

function useItem([k, x, y, s, flip]: Item, extra = ''): string {
  const sx = flip ? -s : s;
  return `<use href="#hm-${k}" transform="translate(${f(x)} ${f(y)}) scale(${+sx.toFixed(3)} ${+s.toFixed(3)})"${extra}/>`;
}

/** Houses that get a chimney (and smoke). */
export const CHIMNEYS: Pt[] = [
  [130, 172],
  [265.3, 161.6],
  [503.5, 466.5],
];
/** Houses whose window lights up now and then. */
export const WINDOWS: Pt[] = [
  [96, 196],
  [166, 150],
  [130.5, 129.6],
  [78, 236],
  [307.3, 469.4],
];
/** Trees that sway (drawn as their own pieces). */
export const SWAYING: Pt[] = [
  [132, 433],
  [200, 454],
  [169, 486],
  [471, 286],
  [569, 364],
  [535, 348],
  [874, 433],
  [788, 120],
  [685, 87],
  [943, 453],
  [604, 156],
  [1124, 411],
  [1129, 119],
];
/** The tree an owl lives in (its eyes blink in the crown). */
export const OWL_TREE: Pt = [532, 317];

/** Scale of the scenery item nearest a point (the house a window belongs to, say). */
const scaleAt = ([x, y]: Pt) => ITEMS.reduce((best, it) => (Math.hypot(it[1] - x, it[2] - y) < Math.hypot(best[1] - x, best[2] - y) ? it : best))[3];

const near = (x: number, y: number, [a, b]: Pt, r = 2) => Math.abs(x - a) < r && Math.abs(y - b) < r;
const isHouse = (k: string) => k === 'house';

/** Index of every item drawn by something else than the ground: swaying trees, the bobbing buoy and squid, the jumping-fish drawing, the waves near the map. */
export function movingItems(): Set<number> {
  const out = new Set<number>();
  ITEMS.forEach(([k, x, y, , , src], i) => {
    if ((k === 'tree' || k === 'tree2' || k === 'pine') && SWAYING.some((p) => near(x, y, p))) out.add(i);
    if (k === 'buoy' || k === 'squid' || k === 'fish' || k === 'sheep') out.add(i);
    if (src === 'wave' && x > CORE.x - 140 && x < CORE.x + CORE.w + 140 && y > CORE.y - 60 && y < CORE.y + CORE.h + 60) out.add(i);
  });
  return out;
}

/** Sprite box (half width, height) of scenery that can hide someone behind it, at scale 1. */
const BOX: Record<string, [number, number]> = {
  tree: [14, 39],
  tree2: [15, 30],
  pine: [15, 42],
  bush: [13, 11],
  house: [14, 24],
  housec: [14, 25],
  house2: [15, 22],
  rock: [12, 12],
  hill: [23, 26],
  stump: [6, 9.5],
  umbrella: [15, 16],
  crates: [5, 10],
};

/** Items some actor walks behind: drawn again over the cast so the depth reads right. */
export function frontItems(timelines: readonly Timeline[], items: readonly Item[] = ITEMS): Set<number> {
  const pts: Pt[] = [];
  for (const tl of timelines) {
    if (tl.actor.zone === 'sea' || tl.actor.zone === 'sky') continue;
    for (const l of tl.legs) {
      if (l.kind !== 'move' || l.hidden) continue;
      const a = Math.min(l.d0, l.d1);
      const b = Math.max(l.d0, l.d1);
      for (let d = a; d <= b; d += 2) {
        const i = l.tr.at.findIndex((v) => v >= d);
        const p = l.tr.pts[Math.max(0, i)];
        pts.push(p);
      }
    }
  }
  const out = new Set<number>();
  const moving = movingItems();
  items.forEach(([k, x, y, s], i) => {
    const box = BOX[k];
    if (!box || moving.has(i)) return;
    const hw = box[0] * s;
    const top = y - box[1] * s;
    if (pts.some(([px, py]) => py < y - 1 && px + 3 > x - hw && px - 3 < x + hw && py > top && py - 10 < y)) out.add(i);
  });
  return out;
}

export function land(id: string, pts: readonly Pt[], fill: string, rim = 9): { clip: string; halo: string; body: string } {
  const d = pathD(pts);
  return {
    clip: `<clipPath id="${id}"><path d="${d}"/></clipPath>`,
    halo: `<path d="${d}" fill="${SHALLOW}" stroke="${SHALLOW}" stroke-width="40" stroke-linejoin="round"/>`,
    body:
      `<path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#hm-grassdots)"/>` +
      `<g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="#111" stroke-width="${2 * rim + 5}"/><path d="${d}" fill="none" stroke="${SAND}" stroke-width="${2 * rim}"/></g>` +
      `<path d="${d}" fill="none" stroke="#111" stroke-width="4" stroke-linejoin="round"/>`,
  };
}

/** A road; `route` ("js-svelte") tags it as that suggested-order route (data-route), with no effect on the drawing. */
export function road(pts: readonly Pt[], w = 19, route?: string): string {
  const d = pathD(pts, false);
  return (
    (route ? `<g data-route="${route}">` : '<g>') +
    `<path d="${d}" fill="none" stroke="#111" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${ROADC}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#c9a865" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>` +
    '</g>'
  );
}

export const RIVER_D = pathD(RIVER, false);

/** The cows' paddock in the woods west of the river (a clearing on the board). */
export const PADDOCK = { x: 480, y: 356, w: 74, h: 38 };

/** The paddock's fence: the back rail and sides under the cows, the front rail over them. */
export function paddockMarkup(part: 'back' | 'front'): string {
  const { x, y, w, h } = PADDOCK;
  const posts = (y0: number, xs: number[]) => xs.map((px) => `<rect x="${px - 1.3}" y="${y0 - 8}" width="2.6" height="9" fill="#9a6634" stroke="#111" stroke-width="1"/>`).join('');
  const rail = (y0: number, x0: number, x1: number) =>
    `<path d="M${x0} ${y0 - 6} H${x1} M${x0} ${y0 - 2.5} H${x1}" stroke="#111" stroke-width="2.6" stroke-linecap="round"/><path d="M${x0} ${y0 - 6} H${x1} M${x0} ${y0 - 2.5} H${x1}" stroke="#c8924f" stroke-width="1.2" stroke-linecap="round"/>`;
  const xs = Array.from({ length: 7 }, (_, i) => x + (i * w) / 6);
  if (part === 'front') return rail(y + h, x, x + w) + posts(y + h, xs);
  const side = (px: number) => `<path d="M${px} ${y - 4} V${y + h - 4}" stroke="#111" stroke-width="2.6"/><path d="M${px} ${y - 4} V${y + h - 4}" stroke="#c8924f" stroke-width="1.2"/>`;
  return `<path d="M${x} ${y} H${x + w} V${y + h} H${x} Z" fill="#7cc27f" opacity=".5"/>` + rail(y, x, x + w) + posts(y, xs) + side(x) + side(x + w);
}

/** The still ground: sea, shallows, land, beach, river, roads, piers and every item not drawn elsewhere, back to front. */
export function groundMarkup(skip: ReadonlySet<number>): string {
  const W = WORLD;
  const lands = [
    land('hm-main', MAINLAND, GRASS),
    land('hm-py', PY_ISLAND, '#4fae6c'),
    land('hm-sql', SQL_ISLAND, GRASS),
    ...FAR_ISLANDS.map((fi, i) => land(`hm-far${i}`, fi.pts, i ? '#4fae6c' : GRASS)),
  ];
  const md = pathD(MAINLAND);
  const hi = pathD(RIVER, false) + ' L1300 -40 L1300 700 Z';
  const highland =
    `<g clip-path="url(#hm-main)"><path d="${hi}" fill="#b4c978"/><path d="${hi}" fill="url(#hm-grassdots)"/>` +
    // The JavaScript beach: a crescent of sand on the west coast.
    `<ellipse cx="22" cy="430" rx="50" ry="96" fill="${SAND}"/><path d="M40 360 q4 2 8 0 M36 470 q4 2 8 0 M50 418 q3 2 6 0" fill="none" stroke="#c9a865" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="${md}" fill="none" stroke="#111" stroke-width="23"/><path d="${md}" fill="none" stroke="${SAND}" stroke-width="18"/></g>` +
    `<path d="${md}" fill="none" stroke="#111" stroke-width="4"/>`;
  const river =
    `<g clip-path="url(#hm-main)"><path d="${RIVER_D}" fill="none" stroke="#111" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${RIVER_D}" fill="none" stroke="${SEA}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const piers = `<use href="#hm-pier" transform="translate(1046 489) scale(1.4 1)"/><use href="#hm-pier" transform="translate(874 559) rotate(-127) scale(1.3 1)"/><use href="#hm-pier" transform="translate(1054 566) rotate(-45)"/><use href="#hm-crates" transform="translate(1046 496)"/>`;
  const items = ITEMS.map((it, i) => ({ it, i }))
    .filter(({ i }) => !skip.has(i))
    .sort((a, b) => a.it[2] - b.it[2] || a.i - b.i)
    .map(({ it }) => (isHouse(it[0]) && CHIMNEYS.some((p) => near(it[1], it[2], p)) ? useItem(['housec', it[1], it[2], it[3], it[4], it[5]]) : useItem(it)))
    .join('');
  const sign = `<g font-family="var(--font-ui)" font-weight="700" font-size="11" fill="#111" text-anchor="middle"><text x="${SIGNPOST[0] + 20}" y="${SIGNPOST[1] - 37}">Svelte</text><text x="${SIGNPOST[0] + 20}" y="${SIGNPOST[1] - 19}">React</text></g>`;
  return (
    `<defs>${lands.map((l) => l.clip).join('')}</defs>` +
    `<rect x="${W.x}" y="${W.y}" width="${W.w}" height="${W.h}" fill="${SEA}"/><rect x="${W.x}" y="${W.y}" width="${W.w}" height="${W.h}" fill="url(#hm-seadots)"/>` +
    lands.map((l) => l.halo).join('') +
    lands.map((l) => l.body).join('') +
    highland +
    river +
    ROADS.map((r, i) => road(r, 19, ROUTES[i]?.join('-'))).join('') +
    piers +
    paddockMarkup('back') +
    items +
    sign
  );
}

/** The given items again, for the layer over the cast. */
export function itemsMarkup(indices: ReadonlySet<number>): string {
  return ITEMS.map((it, i) => ({ it, i }))
    .filter(({ i }) => indices.has(i))
    .sort((a, b) => a.it[2] - b.it[2])
    .map(({ it }) => (isHouse(it[0]) && CHIMNEYS.some((p) => near(it[1], it[2], p)) ? useItem(['housec', it[1], it[2], it[3], it[4], it[5]]) : useItem(it)))
    .join('');
}

// ---------------------------------------------------------------- looping pieces (CSS)

export interface Piece {
  /** CSS class (the keyframes): wave, foam, sway, smoke, window, buoy, squid, spout, owl, cloud, shadow, gull, steam. */
  kind: string;
  /** Sprite (`hm-<sprite>`) or a moving part (`hm-m-<sprite>`). */
  sprite: string;
  x: number;
  y: number;
  s: number;
  flip?: boolean;
  /** Negative delay: where in its loop it starts, so nothing moves in step. */
  delay: number;
  dur: number;
  /** Box of the piece's own drawing (for its <svg>). */
  box: [number, number, number, number];
  /** Extra CSS custom properties (e.g. how far a cloud drifts). */
  vars?: Record<string, string>;
}

/** The gulls: where each circles (it wanders round there, motion.ts gullAt) and how wide. Round the lighthouse, and
 *  the board's three over the sea. */
export function gullHomes(): { home: Pt; r: number }[] {
  const sv = SPOTS.svelte;
  return [
    { home: [sv.x - 4, sv.y - 112], r: 40 },
    { home: [sv.x + 10, sv.y - 100], r: 30 },
    { home: [980, 40], r: 30 },
    { home: [1000, 28], r: 26 },
    { home: [300, 36], r: 34 },
  ];
}

/**
 * A loop's length and where in it a piece starts, drawn from the map's seed: each piece's own `dur` give or take 15%,
 * and any phase, so no two neighbours (trees, chimneys, waves) ever sway or puff in step.
 */
function timing(salt: number, i: number, dur: number): { delay: number; dur: number } {
  const d = dur * (0.85 + 0.3 * lifeRandom(salt, i));
  return { dur: d, delay: -lifeRandom(salt + 1, i) * d };
}

export function pieces(): Piece[] {
  const out: Piece[] = [];
  const moving = movingItems();
  ITEMS.forEach(([k, x, y, s, flip], i) => {
    if (!moving.has(i)) return;
    if (k === 'wave') out.push({ kind: 'wave', sprite: 'wave', x, y, s, ...timing(201, i, 4.6), box: [-13, -6, 26, 8] });
    else if (k === 'buoy') out.push({ kind: 'buoy', sprite: 'buoy', x, y, s, ...timing(203, i, 3.2), box: [-16, -28, 32, 32] });
    else if (k === 'squid') out.push({ kind: 'squid', sprite: 'squid', x, y, s, ...timing(205, i, 3.4), box: [-28, -26, 56, 44] });
    else if (k !== 'fish' && k !== 'sheep') out.push({ kind: 'sway', sprite: k, x, y, s, flip: !!flip, ...timing(207, i, 6), box: [-18, -44, 36, 46] });
  });
  // Foam lapping the coasts: short white arcs just off the shore, sliding in and fading.
  const coasts: [readonly Pt[], number][] = [
    [MAINLAND, 26],
    [PY_ISLAND, 8],
    [SQL_ISLAND, 8],
  ];
  let n = 0;
  for (const [poly, count] of coasts) {
    const ring = samples(poly, true, 6);
    const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length;
    const cy = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    for (let k = 0; k < count; k++) {
      const [px, py] = ring[Math.floor(((k + 0.5) / count) * ring.length)];
      // Skip the river mouths.
      if (Math.abs(px - 580) < 30 && (py < 110 || py > 590)) continue;
      const nx = px - cx;
      const ny = py - cy;
      const l = Math.hypot(nx, ny) || 1;
      const ox = (nx / l) * 13;
      const oy = (ny / l) * 13;
      const ang = (Math.atan2(ny, nx) * 180) / Math.PI + 90;
      out.push({ kind: 'foam', sprite: 'foam', x: px + ox, y: py + oy, s: 1, ...timing(209, n++, 6), box: [-10, -4, 20, 8], vars: { '--rot': `${ang.toFixed(0)}deg`, '--dx': `${(-ox / 4).toFixed(1)}px`, '--dy': `${(-oy / 4).toFixed(1)}px` } });
    }
  }
  // Two puffs per chimney, half a loop apart; each chimney at its own pace and phase.
  CHIMNEYS.forEach((p, i) => {
    const s = scaleAt(p);
    const { dur, delay } = timing(211, i, 4.4);
    for (let k = 0; k < 2; k++) out.push({ kind: 'chimney', sprite: 'm-chimney', x: p[0] + 7.5 * s, y: p[1] - 26 * s, s: 1, delay: delay - (k * dur) / 2, dur, box: [-4, -4, 8, 8] });
  });
  // Window lights: the map moves them (motion.ts windowLight), on and off at irregular times; no CSS loop.
  WINDOWS.forEach((p, i) => {
    const s = scaleAt(p);
    out.push({ kind: 'window', sprite: 'window', x: p[0] + 7 * s, y: p[1] - 8 * s, s, delay: 0, dur: 0, box: [-5, -5, 10, 10] });
  });
  const [ox, oy] = OWL_TREE;
  out.push({ kind: 'owl', sprite: 'owl', x: ox + 1, y: oy - 19 * scaleAt(OWL_TREE), s: 1, ...timing(213, 0, 5.5), box: [-5, -3, 10, 6] });
  // Whale spout, the steam vent, the Rust volcano's smoke and glow.
  out.push({ kind: 'spout', sprite: 'spout', x: 1180, y: 630, s: 1, ...timing(215, 0, 9), box: [-30, -40, 36, 22] });
  out.push({ kind: 'steam', sprite: 'steam', x: 900, y: 214, s: 1, ...timing(217, 0, 5), box: [-6, -34, 12, 36] });
  const rust = SPOTS.rust;
  const crater = { x: rust.x - 1 * rust.sc, y: rust.y + (-38 - 14) * rust.sc };
  const puff = timing(219, 0, 6.6);
  for (let k = 0; k < 3; k++) out.push({ kind: 'smoke', sprite: 'm-puff', x: crater.x, y: crater.y, s: 1.2, delay: puff.delay - (k * puff.dur) / 3, dur: puff.dur, box: [-7, -7, 14, 14] });
  out.push({ kind: 'glow', sprite: 'm-glow', x: rust.x - 1 * rust.sc, y: rust.y + (-34 - 14) * rust.sc, s: rust.sc, ...timing(221, 0, 3.2), box: [-18, -8, 36, 16] });
  // Gulls: placed at home; the map moves them (motion.ts gullAt). Only their wingbeat is a CSS loop, each its own.
  gullHomes().forEach(({ home: [x, y] }, i) => {
    const flap = timing(223, i, 0.5);
    out.push({ kind: 'gull', sprite: 'gull', x, y, s: 0.55, delay: flap.delay, dur: flap.dur, box: [-6, -4, 12, 6] });
  });
  // Clouds drifting across the top and bottom bands (and the wide edges), each with a shadow on the land below.
  const clouds: [number, number, number][] = [
    [30, 12, 1.5],
    [1230, 4, 1.3],
    [40, 656, 1.4],
    [1250, 650, 1.1],
    [620, -70, 1.2],
    [-260, 60, 1.3],
    [1500, 760, 1.2],
  ];
  const drift = WORLD.w + 260;
  clouds.forEach(([x, y, s], i) => {
    const dur = 520 + i * 70;
    const start = (x - (WORLD.x - 130)) / drift;
    const vars = { '--drift': `${drift}px` };
    out.push({ kind: 'cloud', sprite: 'cloud', x: WORLD.x - 130, y, s, delay: -start * dur, dur, box: [-50, -26, 100, 42], vars });
    out.push({ kind: 'shadow', sprite: 'cshadow', x: WORLD.x - 130 + 40, y: y + 84, s, delay: -start * dur, dur, box: [-50, -14, 100, 28], vars });
  });
  return out;
}

/** World point of a landmark's local point (landmarks are drawn at ground - 14 x scale). */
export function local(id: string, lx: number, ly: number): Pt {
  const s = SPOTS[id];
  return [s.x + lx * s.sc, s.y + (ly - 14) * s.sc];
}
