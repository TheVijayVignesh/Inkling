// Who lives on the mainland map, declared as data: where each one goes, how fast, and where it pauses. The code that
// moves them is motion.ts; the drawings are art.ts. Coordinates are world units (the board's map is 1256 x 648).
//
// Two layers, as agreed with the owner:
// - residents are always there (villagers, turtles, deer, the miller...): each lives by small routines, never a fixed
//   loop. `steps` is its usual routine and `routines` the others it may choose instead; each time round motion.ts
//   picks one, stretches its pauses and pace a little, may turn back part way (`turnBack`) or stop for a look on the
//   way (`linger`), and between routines does a few idle things at home (IDLES: look round, graze, peck...). Every
//   routine starts and ends at the same home, or out of sight, so nobody ever jumps;
// - visitors come and go (dolphins, bird flocks, a jumping fish, a shoal): each turns up at irregular intervals at one
//   of its spots, chosen at random among the spots on screen.
// Activity never depends on the learner's progress: every island is equally alive.
//
// Rules the unit tests hold the data to: sea life stays in water, land life on land, forest life among trees, and no
// path enters a name plate or badge (layout.keepOut).

import type { Pt } from './geometry';

/** Sprite family (art.ts draws `<kind>-a`, `<kind>-b` for moving, `<kind>-s` standing, and the named poses). */
export type Kind =
  | 'villager'
  | 'traveller'
  | 'cart'
  | 'miller'
  | 'docker'
  | 'woodcutter'
  | 'forager'
  | 'farmer'
  | 'cow'
  | 'sheep'
  | 'chicken'
  | 'dog'
  | 'gardener'
  | 'hiker'
  | 'guard'
  | 'keeper'
  | 'stroller'
  | 'minecart'
  | 'turtle'
  | 'seaturtle'
  | 'crab'
  | 'deer'
  | 'rabbit'
  | 'squirrel'
  | 'gull'
  | 'sailboat'
  | 'ferry'
  | 'rowboat';

/** Where an actor belongs; the tests check every point of its path against it. */
export type Zone = 'land' | 'beach' | 'sea' | 'landmark' | 'sky' | 'tree';

/** A road of the scene by index (scenery.roads), walked between two fractions of its length. */
export interface RoadLeg {
  road: number;
  from: number;
  to: number;
}

export type Step =
  /** Walk (or sail, swim, roll) along these points, smoothed. `carry` uses the carrying sprites; `hidden` moves out of sight (behind something). `hop` bounces this high (rabbits). */
  | { go: Pt[] | RoadLeg; speed?: number; carry?: boolean; hidden?: boolean; hop?: number; smooth?: boolean }
  /** Walk the previous `go` backwards. */
  | { back: true; speed?: number; carry?: boolean; hidden?: boolean; hop?: number }
  /** Stay put: `pose` names a sprite (two frames when `anim`), `hidden` means indoors or out of sight (fading at both ends), `face` turns it. */
  | { wait: number; pose?: string; anim?: boolean; hidden?: boolean; face?: 1 | -1 };

/** A small thing an actor does at home between routines: a pose held for min..max seconds (`turn` faces the other way). */
export interface Idle {
  pose: string;
  anim?: boolean;
  min: number;
  max: number;
  turn?: boolean;
}

export interface Actor {
  id: string;
  kind: Kind;
  zone: Zone;
  /** Its usual routine. */
  steps: Step[];
  /** Other routines it may choose instead, each from the same home (or starting and ending out of sight). */
  routines?: Step[][];
  /** Chance, each time round, of turning back part way along a walk out and back (the waits at the far end skipped). */
  turnBack?: number;
  /** Chance, per walk, of stopping part way for a look round (default by kind: LINGER). */
  linger?: number;
  /** Idle actions at home between routines (default by kind: IDLES). */
  idles?: Idle[];
  /** Walks in another resident's footsteps (the dog): `lag` seconds behind, offset by dx, dy. */
  follow?: { id: string; lag: number; dx: number; dy: number };
  /** World units per second while moving (a step can override it). */
  speed: number;
  /** Seconds into its life at time 0 (before the random start), so neighbours never start in step. */
  offset: number;
  /** Size relative to its drawing (1 = people about 8 units tall at the board's scale). */
  scale?: number;
  /** Clothes and skin, for people (CSS colours). */
  colors?: { c: string; s?: string };
  /** Stride: world units per walking frame (two frames per stride). */
  stride?: number;
}

export const FADE = 0.5;

const P = (...pts: [number, number][]): Pt[] => pts;
const inOut = (x: number): Step[] => [{ wait: 1.2, pose: 's' }, { wait: x, hidden: true }];

// Skin and clothes (kept to the board's palette: boss-art red, purple, info blue, leaf, wood, reward).
const SKIN = ['#f1c27d', '#c68642', '#8d5524', '#ffdbac', '#e0ac69'];

const LOOK: Idle = { pose: 's', min: 1.2, max: 3, turn: true };
const STAND: Idle = { pose: 's', min: 1.5, max: 5 };
const graze = (min: number, max: number): Idle => ({ pose: 'graze', anim: true, min, max });
const PEOPLE = [LOOK, STAND, LOOK];

/** What each kind does at home between routines. */
export const IDLES: Record<Kind, Idle[]> = {
  villager: PEOPLE,
  traveller: PEOPLE,
  cart: [STAND],
  miller: PEOPLE,
  docker: PEOPLE,
  woodcutter: PEOPLE,
  forager: PEOPLE,
  farmer: [...PEOPLE, { pose: 'hoe', anim: true, min: 2, max: 5 }],
  cow: [graze(4, 10), graze(3, 7), LOOK, STAND],
  sheep: [graze(3, 9), graze(4, 8), LOOK],
  chicken: [{ pose: 'peck', anim: true, min: 0.8, max: 2.6 }, { pose: 'peck', anim: true, min: 1, max: 2 }, { ...LOOK, min: 0.6, max: 1.6 }],
  dog: [STAND],
  gardener: PEOPLE,
  hiker: PEOPLE,
  guard: [LOOK, STAND],
  keeper: [LOOK, STAND],
  stroller: [LOOK, STAND, { ...LOOK, min: 2, max: 4 }],
  minecart: [STAND],
  turtle: [STAND],
  seaturtle: [STAND],
  crab: [{ pose: 's', min: 0.8, max: 3 }],
  deer: [graze(4, 10), { ...LOOK, min: 1.5, max: 4 }, STAND],
  rabbit: [{ pose: 'nibble', anim: true, min: 1.5, max: 5 }, { ...LOOK, min: 0.8, max: 2 }],
  squirrel: [{ pose: 's', min: 1, max: 4 }],
  gull: [STAND],
  sailboat: [STAND],
  ferry: [STAND],
  rowboat: [STAND],
};

/** Chance, per walk, of stopping part way for a look round. */
export const LINGER: Partial<Record<Kind, number>> = { villager: 0.2, traveller: 0.2, cart: 0.12, stroller: 0.25, hiker: 0.3, forager: 0.2, deer: 0.25, seaturtle: 0.3, rowboat: 0.2, guard: 0.15 };

const BASE: Actor[] = [
  // ---- The village north-west of the palms: neighbours walking between houses, pausing at a door and going in.
  {
    id: 'villager-1', kind: 'villager', zone: 'land', speed: 6, offset: 3, colors: { c: '#e63946', s: SKIN[0] },
    steps: [{ wait: 6, hidden: true }, { go: P([130, 175], [146, 168], [164, 154]) }, ...inOut(9), { back: true }, ...inOut(4)],
    routines: [
      // A longer call: along the lane to the neighbours', a chat at the corner, home again.
      [{ wait: 5, hidden: true }, { go: P([130, 175], [146, 168], [164, 154], [184, 160], [212, 167]) }, { wait: 4, pose: 's', face: 1 }, { back: true }, ...inOut(5)],
      // Just out of the door for a look at the day, and back in.
      [{ wait: 4, hidden: true }, { go: P([130, 175], [139, 171.5]) }, { wait: 5, pose: 's' }, { back: true }, ...inOut(6)],
    ],
  },
  {
    id: 'villager-2', kind: 'villager', zone: 'land', speed: 5.5, offset: 11, colors: { c: '#5b8fd6', s: SKIN[2] },
    steps: [{ go: P([96, 199], [101, 214], [91, 230], [78, 239]) }, ...inOut(8), { back: true }, ...inOut(10)],
    // Or up the lane to the house on the hill (villager-4's way, the other way round).
    routines: [[{ go: P([96, 199], [101, 187], [111, 168], [119, 148], [130.5, 132]) }, ...inOut(8), { back: true }, ...inOut(7)]],
    turnBack: 0.2,
  },
  {
    id: 'villager-3', kind: 'villager', zone: 'land', speed: 6.5, offset: 27, colors: { c: '#f2b705', s: SKIN[1] },
    steps: [{ go: P([166, 153], [184, 160], [212, 167], [244, 169], [265, 164]) }, { wait: 2.5, pose: 's', face: -1 }, ...inOut(7), { back: true }, ...inOut(12)],
    turnBack: 0.35,
  },
  {
    id: 'villager-4', kind: 'villager', zone: 'land', speed: 5, offset: 6, colors: { c: '#3f8f5a', s: SKIN[3] },
    steps: [{ wait: 9, hidden: true }, { go: P([130.5, 132], [119, 148], [111, 168], [101, 187], [96, 199]) }, ...inOut(6), { back: true }, ...inOut(3)],
    turnBack: 0.3,
  },
  // By the river: a villager fetches water from the bank.
  {
    id: 'villager-5', kind: 'villager', zone: 'land', speed: 5, offset: 2, colors: { c: '#9b5de5', s: SKIN[4] },
    steps: [{ go: P([503.5, 469], [522, 474], [547, 471]) }, { wait: 5, pose: 's', face: 1 }, { back: true }, ...inOut(11)],
  },

  // ---- Travellers on the roads, always in the suggested order: JavaScript to Svelte and to React, C to C++ to Rust.
  // They come out of one landmark and go into the next (fading where the road meets the plate or the building).
  {
    id: 'cart', kind: 'cart', zone: 'land', speed: 7, offset: 0, stride: 3,
    steps: [{ wait: 5, hidden: true }, { go: { road: 0, from: 0.02, to: 0.71 } }, { wait: 0.4, pose: 's' }, { wait: 9, hidden: true }],
  },
  {
    id: 'traveller-react', kind: 'traveller', zone: 'land', speed: 5, offset: 13, colors: { c: '#5b2a86', s: SKIN[1] },
    steps: [{ wait: 7, hidden: true }, { go: { road: 1, from: 0.04, to: 0.86 } }, { wait: 0.4, pose: 's' }, { wait: 12, hidden: true }],
  },
  // The systems road dips under the Rust plate (as on the board), so two travellers share it: one leaves C heading
  // for C++ and turns off where the road meets the plate; one leaves C++ for Rust and arrives under the plate.
  {
    id: 'traveller-c', kind: 'traveller', zone: 'land', speed: 5, offset: 4, colors: { c: '#e76f51', s: SKIN[3] },
    steps: [{ wait: 8, hidden: true }, { go: { road: 2, from: 0.41, to: 0.6 } }, { wait: 0.4, pose: 's' }, { wait: 10, hidden: true }],
  },
  {
    id: 'traveller-cpp', kind: 'traveller', zone: 'land', speed: 5, offset: 11, colors: { c: '#2a9d8f', s: SKIN[0] },
    steps: [{ wait: 9, hidden: true }, { go: { road: 3, from: 0.15, to: 0.6 } }, { wait: 0.4, pose: 's' }, { wait: 8, hidden: true }],
  },

  // ---- The JavaScript beach: a stroller, a turtle digging a nest, a crab, and shore birds (motion.ts scatters them
  // when the stroller passes).
  {
    id: 'stroller', kind: 'stroller', zone: 'beach', speed: 4, offset: 0, colors: { c: '#ffffff', s: SKIN[0] },
    steps: [
      { go: P([47, 392], [45, 412], [46, 436], [50, 462], [57, 490]) },
      { wait: 4, pose: 's', face: -1 },
      { back: true },
      { wait: 5, pose: 's', face: -1 },
    ],
    turnBack: 0.3,
  },
  {
    id: 'turtle-nest', kind: 'turtle', zone: 'beach', speed: 1.6, offset: 0, stride: 1.4,
    steps: [
      { wait: 8, hidden: true },
      { go: P([4, 446], [22, 446], [40, 446]), smooth: false },
      { wait: 14, pose: 'dig', anim: true },
      { wait: 4, pose: 's' },
      { back: true },
      { wait: 10, hidden: true },
    ],
  },
  {
    id: 'turtle-rest', kind: 'turtle', zone: 'beach', speed: 1.5, offset: 30, stride: 1.4,
    steps: [{ wait: 6, hidden: true }, { go: P([158, 624], [160, 610], [162, 598]) }, { wait: 16, pose: 's' }, { back: true }, { wait: 14, hidden: true }],
  },
  {
    id: 'crab-beach', kind: 'crab', zone: 'beach', speed: 9, offset: 1, stride: 1.2,
    steps: [{ go: P([52, 498], [60, 492]) }, { wait: 3, pose: 's' }, { go: P([60, 492], [55, 480]) }, { wait: 5, pose: 's' }, { go: P([55, 480], [52, 498]) }, { wait: 2, pose: 's' }],
    routines: [
      [{ go: P([52, 498], [55, 480]) }, { wait: 4, pose: 's' }, { go: P([55, 480], [60, 492]) }, { wait: 2, pose: 's' }, { go: P([60, 492], [52, 498]) }, { wait: 3, pose: 's' }],
      [{ go: P([52, 498], [60, 492]) }, { wait: 4, pose: 's' }, { back: true }, { wait: 2, pose: 's' }],
    ],
  },

  // ---- The woods: deer at the forest edge (stepping back among the trees), rabbits between bushes, a squirrel on a
  // trunk, a woodcutter at the stumps and a forager among the trees.
  {
    id: 'deer-east', kind: 'deer', zone: 'land', speed: 3, offset: 0, stride: 2.4,
    steps: [{ go: P([668, 318], [684, 334], [706, 343]) }, { wait: 9, pose: 'graze', anim: true }, { wait: 3, pose: 's' }, { wait: 6, pose: 'graze', anim: true }, { back: true }, { wait: 14, pose: 's' }],
    turnBack: 0.35,
  },
  {
    id: 'deer-west', kind: 'deer', zone: 'land', speed: 2.8, offset: 17, stride: 2.4,
    steps: [{ go: P([162, 539], [152, 533], [143, 528]) }, { wait: 7, pose: 'graze', anim: true }, { wait: 2, pose: 's', face: 1 }, { wait: 8, pose: 'graze', anim: true }, { back: true }, { wait: 16, pose: 's' }],
    turnBack: 0.35,
  },
  {
    id: 'rabbit-1', kind: 'rabbit', zone: 'land', speed: 9, offset: 0, stride: 3,
    steps: [{ go: P([166, 452], [182, 462], [196, 470]), hop: 3 }, { wait: 5, pose: 'nibble', anim: true }, { back: true, hop: 3 }, { wait: 6, pose: 's' }],
    turnBack: 0.35,
  },
  {
    id: 'rabbit-2', kind: 'rabbit', zone: 'land', speed: 8, offset: 9, stride: 3,
    steps: [{ go: P([382, 304], [393, 323], [404, 346]), hop: 3 }, { wait: 4, pose: 'nibble', anim: true }, { back: true, hop: 3 }, { wait: 7, pose: 'nibble', anim: true }],
    turnBack: 0.35,
  },
  {
    id: 'squirrel', kind: 'squirrel', zone: 'tree', speed: 7, offset: 0, stride: 1.2,
    steps: [{ wait: 4, pose: 's' }, { go: P([488, 426], [487.5, 413]) }, { wait: 6, hidden: true }, { back: true, carry: true }, { wait: 3, pose: 's' }],
  },
  {
    id: 'woodcutter', kind: 'woodcutter', zone: 'land', speed: 3.5, offset: 0, colors: { c: '#e63946', s: SKIN[1] },
    steps: [
      { go: P([794, 592], [805, 589]) },
      { wait: 7, pose: 'chopping', anim: true, face: 1 },
      { go: P([805, 589], [818, 584], [829, 578]) },
      { wait: 7, pose: 'chopping', anim: true, face: 1 },
      { go: P([829, 578], [812, 584], [794, 592]) },
      { wait: 5, pose: 's' },
    ],
    routines: [
      [{ go: P([794, 592], [805, 589]) }, { wait: 9, pose: 'chopping', anim: true, face: 1 }, { go: P([805, 589], [794, 592]) }, { wait: 4, pose: 's' }],
      [{ go: P([794, 592], [805, 589], [818, 584], [829, 578]) }, { wait: 10, pose: 'chopping', anim: true, face: 1 }, { go: P([829, 578], [812, 584], [794, 592]) }, { wait: 4, pose: 's' }],
    ],
  },
  {
    id: 'forager', kind: 'forager', zone: 'land', speed: 3.6, offset: 8, colors: { c: '#9a6634', s: SKIN[0] },
    steps: [
      { go: P([96, 548], [112, 553]) },
      { wait: 5, pose: 'pick', anim: true, face: 1 },
      { go: P([112, 553], [109, 569], [130, 584], [156, 587]) },
      { wait: 5, pose: 'pick', anim: true, face: 1 },
      { go: P([156, 587], [130, 584], [104, 568], [96, 548]) },
      { wait: 4, pose: 's' },
    ],
    routines: [[{ go: P([96, 548], [112, 553]) }, { wait: 7, pose: 'pick', anim: true, face: 1 }, { go: P([112, 553], [96, 548]) }, { wait: 3, pose: 's' }]],
  },

  // ---- Farm life round the villages: cows in the paddock by the river woods, a small flock on the pasture by the
  // React fields, chickens by the cottage at the west end of the village, a farmer hoeing the wheat field, and the
  // dog that trots after its villager (villager-3; it goes in when they do).
  {
    id: 'cow-1', kind: 'cow', zone: 'land', speed: 1.6, offset: 0, stride: 1.6,
    steps: [{ go: P([492, 371], [503, 375]) }, { wait: 11, pose: 'graze', anim: true }, { go: P([503, 375], [496, 384]) }, { wait: 8, pose: 'graze', anim: true }, { go: P([496, 384], [492, 371]) }, { wait: 6, pose: 's' }],
    routines: [[{ go: P([492, 371], [496, 384]) }, { wait: 9, pose: 'graze', anim: true }, { go: P([496, 384], [503, 375]) }, { wait: 7, pose: 'graze', anim: true }, { go: P([503, 375], [492, 371]) }, { wait: 5, pose: 's' }]],
  },
  {
    id: 'cow-2', kind: 'cow', zone: 'land', speed: 1.4, offset: 9, stride: 1.6,
    steps: [{ go: P([540, 382], [524, 386]) }, { wait: 9, pose: 'graze', anim: true }, { wait: 4, pose: 's', face: 1 }, { back: true }, { wait: 12, pose: 'graze', anim: true }],
    turnBack: 0.4,
  },
  {
    id: 'cow-3', kind: 'cow', zone: 'land', speed: 1.5, offset: 20, stride: 1.6,
    steps: [{ wait: 7, pose: 'graze', anim: true }, { go: P([520, 366], [536, 369]) }, { wait: 10, pose: 'graze', anim: true }, { back: true }, { wait: 5, pose: 's' }],
    turnBack: 0.4,
  },
  ...[
    [314, 582, 0],
    [334, 594, 6],
    [352, 579, 13],
    [372, 600, 3],
    [404, 598, 18],
  ].map(
    ([x, y, o], i): Actor => ({
      id: `sheep-${i + 1}`,
      kind: 'sheep',
      zone: 'land',
      speed: 1.8,
      offset: o,
      stride: 1.4,
      steps: [{ wait: 8 + i * 2, pose: 'graze', anim: true }, { go: P([x, y], [x + (i % 2 ? -9 : 9), y + (i % 3) - 1]) }, { wait: 10, pose: 'graze', anim: true }, { back: true }, { wait: 3, pose: 's' }],
      turnBack: 0.3,
    }),
  ),
  ...[
    [94, 250, 0],
    [104, 256, 2.4],
    [112, 249, 5],
  ].map(
    ([x, y, o], i): Actor => ({
      id: `chicken-${i + 1}`,
      kind: 'chicken',
      zone: 'land',
      speed: 6,
      offset: o,
      stride: 0.9,
      steps: [{ wait: 2.6, pose: 'peck', anim: true }, { go: P([x, y], [x + 5, y + 2]) }, { wait: 1.8, pose: 'peck', anim: true }, { go: P([x + 5, y + 2], [x - 2, y + 4]) }, { wait: 3, pose: 's' }, { go: P([x - 2, y + 4], [x, y]) }],
      routines: [
        [{ go: P([x, y], [x - 3, y + 3]) }, { wait: 2, pose: 'peck', anim: true }, { go: P([x - 3, y + 3], [x + 4, y + 1]) }, { wait: 1.5, pose: 'peck', anim: true }, { go: P([x + 4, y + 1], [x, y]) }, { wait: 2, pose: 's' }],
        [{ go: P([x, y], [x + 3, y - 2]) }, { wait: 2.4, pose: 'peck', anim: true }, { back: true }, { wait: 1.2, pose: 's' }],
      ],
    }),
  ),
  {
    id: 'farmer', kind: 'farmer', zone: 'land', speed: 2.6, offset: 0, colors: { c: '#5b8fd6', s: SKIN[1] },
    steps: [
      { go: P([222, 566], [242, 566]) },
      { wait: 6, pose: 'hoe', anim: true, face: 1 },
      { go: P([242, 566], [262, 566]) },
      { wait: 6, pose: 'hoe', anim: true, face: 1 },
      { go: P([262, 566], [284, 566]) },
      { wait: 4, pose: 's', face: -1 },
      { go: P([284, 566], [222, 566]) },
      { wait: 3, pose: 's' },
    ],
    routines: [
      [{ go: P([222, 566], [242, 566]) }, { wait: 6, pose: 'hoe', anim: true, face: 1 }, { go: P([242, 566], [262, 566]) }, { wait: 7, pose: 'hoe', anim: true, face: 1 }, { wait: 3, pose: 's', face: -1 }, { go: P([262, 566], [222, 566]) }, { wait: 3, pose: 's' }],
      [{ go: P([222, 566], [242, 566]) }, { wait: 8, pose: 'hoe', anim: true, face: 1 }, { go: P([242, 566], [222, 566]) }, { wait: 4, pose: 's' }],
    ],
  },

  // ---- Turtles paddling near the beaches (half under water).
  {
    id: 'seaturtle-north', kind: 'seaturtle', zone: 'sea', speed: 3, offset: 0, stride: 3,
    steps: [{ go: P([150, 48], [205, 52], [262, 50]) }, { wait: 3, pose: 's' }, { back: true }, { wait: 3, pose: 's' }],
    turnBack: 0.4,
  },
  {
    id: 'seaturtle-east', kind: 'seaturtle', zone: 'sea', speed: 2.6, offset: 20, stride: 3,
    steps: [{ go: P([1052, 74], [1100, 70], [1158, 66]) }, { wait: 4, pose: 's' }, { back: true }, { wait: 2, pose: 's' }],
    turnBack: 0.4,
  },

  // ---- Landmark people.
  // Svelte: the keeper walks round the lighthouse gallery (out of sight behind the lantern on the way back).
  {
    id: 'keeper', kind: 'keeper', zone: 'landmark', speed: 4, offset: 0, scale: 0.85, colors: { c: '#1d4e89', s: SKIN[0] },
    steps: [{ go: P([431, 117], [453, 117]) }, { wait: 2, pose: 's', face: 1 }, { back: true, hidden: true }, { wait: 1, hidden: true }],
    // Or a longer look out to sea from the rail, or just a step out and in again.
    routines: [
      [{ go: P([431, 117], [453, 117]) }, { wait: 6, pose: 's', face: 1 }, { back: true, hidden: true }, { wait: 4, hidden: true }],
      [{ go: P([431, 117], [440, 117]) }, { wait: 3, pose: 's', face: 1 }, { back: true, hidden: true }, { wait: 6, hidden: true }],
    ],
  },
  // React: the miller carries sacks from the mill door to the granary.
  {
    id: 'miller', kind: 'miller', zone: 'landmark', speed: 4.5, offset: 2, colors: { c: '#f1f1f1', s: SKIN[3] },
    steps: [{ go: P([398, 496], [418, 497], [434, 496]), carry: true }, { wait: 1.5, pose: 's' }, { back: true }, { wait: 1.2, pose: 's' }, { wait: 4, hidden: true }],
  },
  // C: a hiker on the mountain trail, and the miner's cart in and out of the tunnel.
  {
    id: 'hiker', kind: 'hiker', zone: 'landmark', speed: 3.2, offset: 5, colors: { c: '#e76f51', s: SKIN[1] },
    steps: [{ go: P([650, 233], [661, 214], [674, 194], [686, 172], [694, 158]) }, { wait: 6, pose: 's', face: 1 }, { back: true }, { wait: 5, pose: 's' }],
    turnBack: 0.35,
  },
  {
    id: 'minecart', kind: 'minecart', zone: 'landmark', speed: 6, offset: 0, stride: 2,
    steps: [{ wait: 6, hidden: true }, { go: P([727, 236], [766, 236]) }, { wait: 5, pose: 's' }, { back: true }, { wait: 0.3, pose: 's' }],
  },
  // C++: a guard pacing the wall between the towers.
  {
    id: 'guard', kind: 'guard', zone: 'landmark', speed: 3, offset: 3, colors: { c: '#a79f90', s: SKIN[2] },
    steps: [{ go: P([701, 446], [737, 446]) }, { wait: 3, pose: 's' }, { back: true }, { wait: 4, pose: 's' }],
    turnBack: 0.3,
  },
  // Rust: the crab at the foot of the volcano, in short bursts.
  {
    id: 'crab-rust', kind: 'crab', zone: 'landmark', speed: 10, offset: 0, stride: 1.2,
    steps: [{ go: P([832, 358], [842, 357]) }, { wait: 4, pose: 's' }, { go: P([842, 357], [826, 358]) }, { wait: 2.5, pose: 's' }, { go: P([826, 358], [832, 358]) }, { wait: 6, pose: 's' }],
    routines: [
      [{ go: P([832, 358], [826, 358]) }, { wait: 3, pose: 's' }, { go: P([826, 358], [842, 357]) }, { wait: 2, pose: 's' }, { go: P([842, 357], [832, 358]) }, { wait: 5, pose: 's' }],
      [{ go: P([832, 358], [838, 357.6]) }, { wait: 2, pose: 's' }, { back: true }, { wait: 3, pose: 's' }],
    ],
  },
  // Python: a gardener on the north side of the island, watering.
  {
    id: 'gardener', kind: 'gardener', zone: 'land', speed: 3.5, offset: 0, colors: { c: '#3f8f5a', s: SKIN[4] },
    steps: [{ go: P([1090, 136], [1110, 130], [1148, 130]) }, { wait: 7, pose: 'water', anim: true, face: 1 }, { back: true }, { wait: 4, pose: 's' }],
    routines: [[{ go: P([1090, 136], [1110, 130]) }, { wait: 6, pose: 'water', anim: true, face: 1 }, { back: true }, { wait: 3, pose: 's' }]],
  },
  // SQL: a dock worker carries crates along the pier; the ferry runs from the island's south jetty to the mainland and
  // back (south of the plate and its badges).
  {
    id: 'docker', kind: 'docker', zone: 'land', speed: 4, offset: 0, colors: { c: '#1d4e89', s: SKIN[2] },
    steps: [{ go: P([1033, 487], [1009, 489]), carry: true }, { wait: 1.5, pose: 's' }, { back: true }, { wait: 2.5, pose: 's' }, { wait: 3, hidden: true }],
  },
  {
    id: 'ferry', kind: 'ferry', zone: 'sea', speed: 6, offset: 0,
    steps: [{ go: P([1022, 598], [990, 606], [945, 605], [907, 598]) }, { wait: 8, pose: 's' }, { back: true }, { wait: 10, pose: 's' }],
  },

  // ---- Boats.
  {
    id: 'sailboat', kind: 'sailboat', zone: 'sea', speed: 9, offset: 0, scale: 0.9,
    steps: [{ go: P([1032, 330], [1140, 340], [1252, 346], [1326, 416], [1318, 560], [1250, 668], [1150, 712], [1030, 706]) }, { wait: 6, pose: 's' }, { back: true }, { wait: 6, pose: 's' }],
    turnBack: 0.3,
  },
  {
    id: 'rowboat', kind: 'rowboat', zone: 'sea', speed: 1.4, offset: 0, stride: 2,
    steps: [{ go: P([606, 44], [626, 48], [640, 44]) }, { wait: 9, pose: 's' }, { back: true }, { wait: 7, pose: 's' }],
    turnBack: 0.4,
  },
  {
    id: 'farboat', kind: 'sailboat', zone: 'sea', speed: 7, offset: 40, scale: 0.6,
    steps: [{ go: P([-330, 110], [-240, 70], [-120, 90], [-60, 200], [-150, 330], [-290, 300], [-380, 220]) }, { wait: 5, pose: 's' }, { back: true }, { wait: 5, pose: 's' }],
    turnBack: 0.3,
  },
  {
    id: 'farboat-east', kind: 'sailboat', zone: 'sea', speed: 7, offset: 10, scale: 0.6,
    steps: [{ go: P([1380, 760], [1480, 640], [1560, 470], [1584, 330], [1562, 170], [1500, 86]) }, { wait: 6, pose: 's' }, { back: true }, { wait: 6, pose: 's' }],
    turnBack: 0.3,
  },
];

/** Everyone, plus the dog: it follows villager-3 (whatever they choose to do), a second and a bit behind, a little to
 *  the side. Its own steps are the villager's moved aside, for the tests and the scenery in front. */
export const RESIDENTS: Actor[] = [
  ...BASE,
  (() => {
    const v = BASE.find((a) => a.id === 'villager-3')!;
    const [dx, dy] = [-2, 3];
    const side = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x + dx, y + dy]);
    const aside = (steps: Step[]) => steps.map((s) => ('go' in s && Array.isArray(s.go) ? { ...s, go: side(s.go) } : s));
    return { ...v, id: 'dog', kind: 'dog', colors: undefined, stride: 1.3, steps: aside(v.steps), routines: v.routines?.map(aside), follow: { id: v.id, lag: 1.3, dx, dy } } as Actor;
  })(),
];

/** Sea spots for a passing school of dolphins: they arc from the first point to the second. */
export const DOLPHIN_SPOTS: [Pt, Pt][] = [
  [[128, 42], [332, 36]],
  [[1062, 340], [1232, 334]],
  [[652, 28], [862, 32]],
  [[300, 664], [500, 660]],
  [[660, 664], [880, 660]],
  [[1290, 120], [1430, 104]],
  [[1296, 420], [1430, 450]],
  [[1290, 600], [1420, 624]],
  [[-30, 280], [-160, 300]],
  [[-30, 600], [-160, 574]],
]

/** River and sea points where a fish jumps. */
export const FISH_SPOTS: Pt[] = [
  [585, 200],
  [571, 304],
  [588, 384],
  [569, 455],
  [578, 140],
  [24, 606],
  [700, 650],
  [1250, 300],
];

/** Coast shallows where a shoal of little fish shimmers. */
export const SHOAL_SPOTS: Pt[] = [
  [100, 72],
  [8, 300],
  [440, 645],
  [960, 610],
  [1000, 170],
  [1205, 380],
  [-40, 470],
  [1290, 250],
];
