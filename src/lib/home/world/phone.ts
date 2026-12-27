import { pythonCoastMarkup } from './pythonArt';
import { roadsMarkup } from './roadsArt';
// The phone map: the board's scrolling portrait layout of direction A (Python at the top, the web half, the river
// across, the systems half, SQL at the bottom), 390 world units wide. It shares the drawing kit, the landmarks, the
// plates and the motion code with the laptop map; its cast is smaller (see PHONE_RESIDENTS). Pure.
import { RESIDENTS, type Actor, type Step } from './cast';
import { GRASS, SAND, SEA } from './art';
import { pathD, type Pt, type Rect } from './geometry';
import { SPOTS, type Spot } from './layout';
import { compile, type Timeline } from './motion';
import { land, type Piece } from './scene';
import { natureAssignments, naturePlacement, sceneryVignettes } from './nature';
import { ROUTES } from './model';
import { P_ITEMS, P_MAINLAND, P_PY_ISLAND, P_RIVER, P_ROADS, P_SQL_ISLAND } from './phoneScenery';

export const P_WORLD: Rect = { x: 0, y: 0, w: 390, h: 1090 };
/** Plates are drawn smaller on the phone (the board's 17 px names). */
export const P_PLATE_SCALE = 0.78;

const spot = (id: string, x: number, y: number, sc: number, mascot: [number, number]): Spot => ({ ...SPOTS[id], x, y, sc, mascot });
export const P_SPOTS: Readonly<Record<string, Spot>> = {
  py: spot('py', 112, 120, 0.95, [196, 126]),
  svelte: spot('svelte', 300, 176, 0.9, [214, 182]),
  js: spot('js', 110, 340, 1, [196, 352]),
  react: spot('react', 282, 448, 1, [196, 452]),
  c: spot('c', 110, 640, 1.05, [204, 646]),
  cpp: spot('cpp', 278, 740, 1, [196, 748]),
  rust: spot('rust', 120, 830, 1, [212, 836]),
  sql: spot('sql', 282, 1012, 0.95, [190, 1018]),
};

/** Badges go on the plate's inner end on the phone: reviews due on the left in the right-hand column, an open boss on
 *  the right in the left-hand column, so neither leaves the 390-wide map. */
export const P_BADGE_FLIP: Readonly<{ due: readonly string[]; boss: readonly string[] }> = {
  due: Object.keys(P_SPOTS).filter((id) => P_SPOTS[id].x > 195),
  boss: Object.keys(P_SPOTS).filter((id) => P_SPOTS[id].x <= 195),
};

export const PHONE_FIELD_DRAWINGS=natureAssignments(P_ITEMS,true);

const f = (n: number) => String(Math.round(n * 10) / 10);
export const P_RIVER_D = pathD(P_RIVER, false);

export function phoneGround(): string {
  const W = P_WORLD;
  const lands = [land('hmp-main', P_MAINLAND, GRASS), land('hmp-py', P_PY_ISLAND, '#4fae6c'), land('hmp-sql', P_SQL_ISLAND, GRASS)];
  const md = pathD(P_MAINLAND);
  // South of the river is the systems half's highland.
  const hi = pathD(P_RIVER, false) + ' L420 1200 L-20 1200 Z';
  const items = P_ITEMS.filter((i) => i[5] !== 'wave')
    .slice()
    .sort((a, b) => a[2] - b[2])
    .map(([k, x, y, s, flip]) => {
      const art=naturePlacement(PHONE_FIELD_DRAWINGS,k,x,y,s,flip);
      return `<use href="#hm-${art.sprite}" transform="translate(${f(x)} ${f(y)}) scale(${art.flip?-art.scale:art.scale} ${art.scale})"/>`;
    })
    .join('');
  return (
    `<defs>${lands.map((l) => l.clip).join('')}</defs>` +
    `<rect x="-40" y="-40" width="${W.w + 80}" height="${W.h + 80}" fill="${SEA}"/><rect x="-40" y="-40" width="${W.w + 80}" height="${W.h + 80}" fill="url(#hm-seadots)"/>` +
    lands.map((l) => l.halo).join('') +
    lands.map((l) => l.body).join('') +
    `<g clip-path="url(#hmp-main)"><path d="${hi}" fill="#b4c978"/><path d="${hi}" fill="url(#hm-grassdots)"/>` +
    `<path d="${md}" fill="none" stroke="#111" stroke-width="23"/><path d="${md}" fill="none" stroke="${SAND}" stroke-width="18"/></g>` +
    `<path d="${md}" fill="none" stroke="#111" stroke-width="4"/>` +
    `<g clip-path="url(#hmp-main)"><path d="${P_RIVER_D}" fill="none" stroke="#111" stroke-width="20" stroke-linecap="round"/><path d="${P_RIVER_D}" fill="none" stroke="${SEA}" stroke-width="14" stroke-linecap="round"/></g>` +
    roadsMarkup(P_ROADS, ROUTES) +
    pythonCoastMarkup('hmp-py',true) +
    sceneryVignettes(true) +
    items
  );
}

export function phonePieces(): Piece[] {
  const out: Piece[] = [];
  P_ITEMS.forEach(([k, x, y, s], i) => {
    if (k === 'wave') out.push({ kind: 'wave', sprite: 'wave', x, y, s, delay: -((i * 0.618) % 1) * 5, dur: 3.8 + ((i * 0.37) % 1) * 2, box: [-13, -6, 26, 8] });
  });
  const clouds: [number, number, number][] = [
    [380, 6, 1],
    [10, 1086, 1],
  ];
  const drift = P_WORLD.w + 260;
  clouds.forEach(([x, y, s], i) => {
    const dur = 160 + i * 40;
    const start = (x + 130) / drift;
    const vars = { '--drift': `${drift}px` };
    out.push({ kind: 'cloud', sprite: 'cloud', x: -130, y, s, delay: -start * dur, dur, box: [-50, -26, 100, 42], vars });
  });
  return out;
}

/** A landmark's people moved from the laptop map to the phone's landmark of the same track (same place on the drawing). */
function relocate(a: Actor, track: string): Actor {
  const from = SPOTS[track];
  const to = P_SPOTS[track];
  const k = to.sc / from.sc;
  const map = ([x, y]: Pt): Pt => [to.x + (x - from.x) * k, to.y + (y - from.y) * k];
  const move = (steps: Step[]) => steps.map((s): Step => ('go' in s && Array.isArray(s.go) ? { ...s, go: s.go.map(map) } : s));
  return { ...a, steps: move(a.steps), routines: a.routines?.map(move), speed: a.speed * k, scale: (a.scale ?? 1) * Math.max(0.8, k) };
}

const AT: Record<string, string> = { keeper: 'svelte', miller: 'react', hiker: 'c', minecart: 'c', guard: 'cpp', 'crab-rust': 'rust', gardener: 'py' };
const P = (...pts: [number, number][]): Pt[] => pts;

export const PHONE_RESIDENTS: Actor[] = [
  ...RESIDENTS.filter((a) => AT[a.id]).map((a) => relocate(a, AT[a.id])),
  {
    id: 'p-cart', kind: 'cart', zone: 'land', speed: 6, offset: 0, stride: 3,
    steps: [{ wait: 4, hidden: true }, { go: P([164, 313], [200, 270], [228, 238]) }, { wait: 0.4, pose: 's' }, { wait: 7, hidden: true }],
  },
  {
    id: 'p-traveller', kind: 'traveller', zone: 'land', speed: 4.5, offset: 6, colors: { c: '#5b2a86', s: '#c68642' },
    steps: [{ wait: 6, hidden: true }, { go: P([204, 382], [214, 392], [224, 404]) }, { wait: 0.4, pose: 's' }, { wait: 6, hidden: true }],
  },
  {
    id: 'p-traveller-c', kind: 'traveller', zone: 'land', speed: 3, offset: 2, colors: { c: '#e76f51', s: '#ffdbac' },
    steps: [{ wait: 5, hidden: true }, { go: P([205, 669], [214, 676], [222, 683]) }, { wait: 0.4, pose: 's' }, { wait: 6, hidden: true }],
  },
  {
    id: 'p-sailboat', kind: 'sailboat', zone: 'sea', speed: 6, offset: 0, scale: 0.7,
    steps: [{ go: P([250, 40], [312, 32], [366, 40]) }, { wait: 5, pose: 's' }, { back: true }, { wait: 5, pose: 's' }],
  },
  {
    id: 'p-seaturtle', kind: 'seaturtle', zone: 'sea', speed: 2.4, offset: 0, stride: 3,
    steps: [{ go: P([108, 950], [136, 954], [160, 958]) }, { wait: 4, pose: 's' }, { back: true }, { wait: 3, pose: 's' }],
  },
];

export const PHONE_TIMELINES: Timeline[] = PHONE_RESIDENTS.map(compile);
export const PHONE_DOLPHINS: [Pt, Pt][] = [[[226, 18], [376, 12]]];
