// Drawings for the mainland map as SVG markup: the board's landmarks and scenery sprites (lifted from its drawing
// kit, same coordinates) and the cast's sprites. Hard #111 outlines in both modes (the map is a vivid scene, like the
// old islands); fills are the theme's --reward (sand), --read (grass) and --info (sea) plus the fixed boss-art colours.
// Everything is referenced by id (`hm-<name>`) from one hidden <defs> block, so each sprite is stored once.
import type { MapArt } from './layout';

export const INK = '#111';
export const PAPER = '#fbf3dc';
export const WOOD = '#9a6634';
export const RED = '#e63946';
export const PURPLE = '#5b2a86';
export const LEAF = '#3f8f5a';
export const ROCK = '#a79f90';
export const SAND = 'var(--reward)';
export const GRASS = 'var(--read)';
export const SEA = 'var(--info)';
export const ROADC = '#f1dca2';
/** Shallow water round every coast: the sea colour lightened, so it follows the colour theme. */
export const SHALLOW = 'color-mix(in srgb, var(--info) 52%, #ffffff)';

const G = 'stroke="#111" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';

/**
 * Landmarks, from the board (ground line at y = 14). Moving parts are drawn separately (MOVING): the windmill's sails,
 * the lighthouse beam, the castle's banners, the volcano's smoke, the snake, the mine cart and the volcano's crab.
 */
export const LANDMARKS: Record<MapArt, string> = {
  palms: `<g ${G}>
<path d="M-62 14 V-6 H-40 V14 Z" fill="${PAPER}"/><path d="M-67 -4 L-51 -18 L-35 -4 Z" fill="var(--reward)"/><path d="M-55 14 v-9 h7 v9" fill="${WOOD}"/>
<path d="M-14 12 C-16 -10 -10 -30 -2 -44" fill="none" stroke="${WOOD}" stroke-width="7"/>
<path d="M-14 12 C-16 -10 -10 -30 -2 -44" fill="none" stroke-width="2" stroke-dasharray="1 6"/>
<path d="M-2 -44 C-20 -56 -36 -48 -40 -38 C-28 -44 -14 -44 -2 -44 Z M-2 -44 C10 -60 30 -58 36 -46 C22 -50 10 -48 -2 -44 Z M-2 -44 C-10 -30 -6 -20 -2 -16 C2 -26 2 -36 -2 -44 Z M-2 -44 C14 -40 26 -30 28 -20 C16 -30 6 -38 -2 -44 Z" fill="${LEAF}"/>
<path d="M22 14 C22 2 26 -12 32 -20" fill="none" stroke="${WOOD}" stroke-width="6"/>
<path d="M32 -20 C20 -30 8 -26 6 -18 C16 -22 24 -22 32 -20 Z M32 -20 C42 -32 56 -28 58 -20 C48 -22 40 -22 32 -20 Z" fill="${LEAF}"/>
<circle cx="-6" cy="-40" r="3.5" fill="${WOOD}"/><circle cx="2" cy="-38" r="3.5" fill="${WOOD}"/>
<path d="M40 14 a9 9 0 0 1 18 0 Z" fill="${RED}"/><path d="M49 14 v-9" fill="none"/></g>`,
  lighthouse: `<g ${G}>
<path d="M-30 14 Q-34 4 -24 2 Q-20 -6 -12 2 L-12 14 Z M12 14 L12 4 Q20 -4 28 4 Q36 6 32 14 Z" fill="${ROCK}"/>
<path d="M-12 12 L-8 -36 L8 -36 L12 12 Z" fill="#ffffff"/>
<path d="M-10.8 -2 L10.8 -2 L10 -12 L-10 -12 Z M-9.2 -22 L9.2 -22 L8.6 -30 L-8.6 -30 Z" fill="${RED}"/>
<rect x="-10" y="-50" width="20" height="14" fill="var(--reward)"/>
<path d="M-13 -50 L0 -62 L13 -50 Z" fill="${RED}"/>
<path d="M-4 12 v-10 h8 v10" fill="${WOOD}"/></g>`,
  windmill: `<g ${G}>
<path d="M22 14 v-12 a8 8 0 0 1 16 0 v12 Z" fill="#e9c46a"/><path d="M26 6 h8 M25 0 h10" fill="none" stroke-width="1.5"/>
<path d="M-14 14 L-9 -24 L9 -24 L14 14 Z" fill="${PAPER}"/>
<path d="M-4 14 v-12 a4 4 0 0 1 8 0 v12" fill="${WOOD}"/>
<path d="M-12 -24 L0 -34 L12 -24 Z" fill="${RED}"/></g>`,
  library: `<g ${G}>
<rect x="-26" y="4" width="52" height="10" fill="${PAPER}"/>
<path d="M-22 -6 v10 a22 7 0 0 0 44 0 v-10" fill="var(--info)"/><ellipse cx="0" cy="-6" rx="22" ry="7" fill="var(--info)"/>
<path d="M-22 -22 v10 a22 7 0 0 0 44 0 v-10" fill="var(--info)"/><ellipse cx="0" cy="-22" rx="22" ry="7" fill="var(--info)"/>
<path d="M-22 -38 v10 a22 7 0 0 0 44 0 v-10" fill="var(--info)"/><ellipse cx="0" cy="-38" rx="22" ry="7" fill="var(--info)"/>
<ellipse cx="0" cy="-38" rx="12" ry="3.5" fill="#ffffff" stroke-width="2"/>
<path d="M-56 14 V-14 H-34 V14 Z" fill="${PAPER}"/><path d="M-60 -12 L-45 -24 L-30 -12 Z" fill="${PURPLE}"/><path d="M-50 14 v-12 h8 v12 M-52 -8 h12" fill="none" stroke-width="2"/>
<path d="M34 14 V-2 H56 V14 Z" fill="${PAPER}"/><path d="M38 2 h14 M38 7 h14" fill="none" stroke-width="2"/></g>`,
  mountain: `<g ${G}>
<path d="M-62 14 L-18 -50 L4 -12 L22 -38 L62 14 Z" fill="${ROCK}"/>
<path d="M-31 -30 L-18 -50 L-5 -30 L-11 -34 L-18 -27 L-25 -34 Z M14 -26 L22 -38 L31 -25 L26 -28 L21 -22 Z" fill="#ffffff"/>
<path d="M-36 4 l8 -12 M30 4 l6 -9" fill="none" stroke-width="2"/>
<path d="M-10 14 v-10 a8 8 0 0 1 16 0 v10 Z" fill="#111"/><path d="M-14 14 h24" fill="none"/>
<path d="M-4 14 H34" fill="none" stroke-width="1.6" stroke-dasharray="3 2"/></g>`,
  castle: `<g ${G}>
<path d="M-30 14 V-18 h8 v-6 h6 v6 h8 v-6 h6 v6 h8 v-6 h6 v6 h8 v-6 h6 v6 h4 V14 Z" fill="${PAPER}"/>
<path d="M-38 14 V-30 h4 v-5 h4 v5 h4 v-5 h4 v5 h4 V14 Z M18 14 V-30 h4 v-5 h4 v5 h4 v-5 h4 v5 h4 V14 Z" fill="${PAPER}"/>
<path d="M-8 14 v-14 a8 8 0 0 1 16 0 v14 Z" fill="${WOOD}"/>
<path d="M-28 -35 v-16 M28 -35 v-16" fill="none"/>
<rect x="-31" y="-20" width="5" height="7" fill="#111" stroke="none"/><rect x="25" y="-20" width="5" height="7" fill="#111" stroke="none"/></g>`,
  volcano: `<g ${G}>
<path d="M-54 14 L-14 -36 L12 -36 L54 14 Z" fill="${WOOD}"/>
<path d="M-14 -36 L12 -36 L8 -28 L4 -32 L0 -20 L-4 -30 L-8 -24 Z" fill="${RED}"/>
<path d="M2 -24 C6 -10 14 -4 12 8" fill="none" stroke="${RED}" stroke-width="5"/>
<path d="M-24 -6 l6 -8 M24 0 l-5 -9" fill="none" stroke-width="2"/></g>`,
  jungle: `<g ${G}>
<path d="M-48 10 C-54 -16 -32 -34 -18 -24 C-14 -46 18 -48 22 -26 C40 -32 56 -12 48 10 Z" fill="${LEAF}"/>
<path d="M-24 -4 C-18 -14 -6 -14 -2 -6 M16 -8 C22 -16 30 -14 32 -6" fill="none" stroke-width="2"/></g>`,
};

/** The landmarks' moving parts, in landmark units, each drawn around its own pivot (see MOVING_AT). */
export const MOVING = {
  sails: `<g ${G}><path d="M0 0 L4 -40 L-6 -40 Z M0 0 L40 4 L40 -6 Z M0 0 L-4 40 L6 40 Z M0 0 L-40 -4 L-40 6 Z" fill="#ffffff"/><path d="M0 -8 L1 -36 M8 0 L36 1 M0 8 L-1 36 M-8 0 L-36 -1" fill="none" stroke-width="1.2"/><circle r="4" fill="#111"/></g>`,
  banner: `<path d="M0 0 l12 4 l-12 4 Z" fill="${RED}" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>`,
  pennant: `<g stroke="#111" stroke-linejoin="round" stroke-linecap="round"><path d="M0 0 V-14" fill="none" stroke-width="1.6"/><path d="M0.6 -14 l9 3 l-9 3 Z" fill="${RED}" stroke-width="1.4"/></g>`,
  snake: `<g ${G}><path d="M-34 18 C-34 8 -14 6 -12 14 C-10 22 10 22 12 12 C14 4 32 4 34 12" fill="none" stroke-width="9"/>
<path d="M-34 18 C-34 8 -14 6 -12 14 C-10 22 10 22 12 12 C14 4 32 4 34 12" fill="none" stroke="var(--reward)" stroke-width="5"/>
<circle cx="34" cy="10" r="5.5" fill="var(--reward)"/><circle cx="35.5" cy="8.5" r="1.4" fill="#111" stroke="none"/></g>`,
  beam: `<path d="M0 -4 L64 -17 Q68 0 64 17 L0 4 Z" fill="url(#hm-beam)"/>`,
  glow: `<ellipse rx="16" ry="6" fill="#ff9f43"/>`,
  puff: `<circle r="5" fill="#ffffff" stroke="#111" stroke-width="2"/>`,
  chimney: `<circle r="2.4" fill="#ffffff" stroke="#111" stroke-width="1"/>`,
};

/** Scenery sprites from the board (ground point at 0 0). */
export const SPRITES: Record<string, string> = {
  tree: `<g ${G}><path d="M-3 0 V-14 H3 V0 Z" fill="${WOOD}"/><circle cx="0" cy="-25" r="14" fill="${LEAF}"/><path d="M-7 -31 a8 8 0 0 1 8 -4" fill="none" stroke-width="1.6"/></g>`,
  tree2: `<g ${G}><path d="M-3 0 V-10 H3 V0 Z" fill="${WOOD}"/><path d="M-15 -12 a9 9 0 0 1 4 -16 a11 11 0 0 1 20 -2 a9 9 0 0 1 6 16 Z" fill="#58b072"/></g>`,
  pine: `<g ${G}><path d="M-2.5 0 V-6 H2.5 V0 Z" fill="${WOOD}"/><path d="M0 -42 L11 -24 L6 -24 L15 -6 L-15 -6 L-6 -24 L-11 -24 Z" fill="#2f7a4a"/></g>`,
  bush: `<g ${G}><path d="M-13 0 a7 7 0 0 1 3 -10 a8 8 0 0 1 14 -1 a7 7 0 0 1 9 11 Z" fill="#4c9c66"/><circle cx="-3" cy="-6" r="1.8" fill="${RED}" stroke="none"/><circle cx="5" cy="-4" r="1.8" fill="${RED}" stroke="none"/></g>`,
  rock: `<g ${G}><path d="M-12 0 L-9 -8 L-2 -12 L7 -10 L12 0 Z" fill="${ROCK}"/><path d="M-2 -12 L0 -4" fill="none" stroke-width="1.5"/></g>`,
  house: `<g ${G}><path d="M-11 0 V-13 H11 V0 Z" fill="${PAPER}"/><path d="M-14 -12 L0 -24 L14 -12 Z" fill="${RED}"/><path d="M-3 0 v-7 h6 v7" fill="${WOOD}"/><rect x="5" y="-10" width="4" height="4" fill="var(--info)" stroke-width="1.5"/></g>`,
  housec: `<g ${G}><path d="M5 -17 V-25 H10 V-12" fill="${PAPER}"/><path d="M-11 0 V-13 H11 V0 Z" fill="${PAPER}"/><path d="M-14 -12 L0 -24 L14 -12 Z" fill="${RED}"/><path d="M-3 0 v-7 h6 v7" fill="${WOOD}"/><rect x="5" y="-10" width="4" height="4" fill="var(--info)" stroke-width="1.5"/></g>`,
  house2: `<g ${G}><path d="M-12 0 V-12 H12 V0 Z" fill="${PAPER}"/><path d="M-15 -11 L-8 -22 H8 L15 -11 Z" fill="var(--info)"/><path d="M-3 0 v-7 h6 v7" fill="${WOOD}"/></g>`,
  tuft: '<path d="M-6 0 l-2 -7 M0 0 v-9 M6 0 l2 -7" stroke="#111" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>',
  flowers: `<g stroke="#111" stroke-width="1.5"><circle cx="-6" cy="-3" r="3" fill="#ffffff"/><circle cx="2" cy="-6" r="3" fill="${RED}"/><circle cx="7" cy="-1" r="3" fill="var(--reward)"/></g>`,
  sheep: `<g ${G}><path d="M-12 -6 a6 6 0 0 1 6 -8 a7 7 0 0 1 12 0 a6 6 0 0 1 4 10 a6 6 0 0 1 -10 4 a6 6 0 0 1 -12 -6 Z" fill="#fff"/><ellipse cx="12" cy="-9" rx="4.5" ry="5" fill="#111"/><path d="M-6 0 v4 M4 0 v4" fill="none"/></g>`,
  hill: `<g ${G}><path d="M-22 0 L-6 -26 L4 -12 L10 -20 L24 0 Z" fill="${ROCK}"/><path d="M-11 -18 L-6 -26 L-1 -18 L-5 -20 Z" fill="#fff" stroke-width="2"/></g>`,
  lavarock: `<g ${G}><path d="M-12 0 L-8 -9 L2 -12 L11 -6 L12 0 Z" fill="#5b4636"/><path d="M-4 -9 l3 5 l4 -2" fill="none" stroke="${RED}" stroke-width="2"/></g>`,
  stump: `<g ${G}><path d="M-6 0 V-7 H6 V0 Z" fill="${WOOD}"/><ellipse cx="0" cy="-7" rx="6" ry="2.5" fill="#e9c46a"/></g>`,
  tent: `<g ${G}><path d="M-14 0 L0 -20 L14 0 Z" fill="#ef8a5b"/><path d="M0 -20 L-3 0 M0 -20 L3 0" fill="none" stroke-width="1.6"/></g>`,
  wave: '<path d="M-11 0 q5.5 -6 11 0 t11 0" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round" opacity=".5"/>',
  cloud: '<path d="M-46 12 a14 14 0 0 1 8 -24 a22 22 0 0 1 40 -8 a18 18 0 0 1 32 12 a12 12 0 0 1 8 20 Z" fill="#fff" stroke="#111" stroke-width="3" stroke-linejoin="round"/>',
  whale: `<g ${G}><path d="M-42 4 C-42 -20 8 -24 30 -8 L44 -20 L42 -2 L52 6 L34 4 C20 14 -42 16 -42 4 Z" fill="#5d7fa8"/><path d="M-36 6 C-10 12 14 10 30 2" fill="none" stroke-width="2"/><circle cx="-26" cy="-4" r="2.4" fill="#111" stroke="none"/><path d="M-50 14 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke-width="2"/></g>`,
  spout: '<g><path d="M-12 -22 C-14 -32 -20 -36 -26 -34 M-12 -22 C-10 -32 -4 -36 2 -34 M-12 -22 V-36" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"/><path d="M-12 -22 C-14 -32 -20 -36 -26 -34 M-12 -22 C-10 -32 -4 -36 2 -34 M-12 -22 V-36" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>',
  gull: '<path d="M-9 0 Q-4.5 -7 0 0 Q4.5 -7 9 0" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>',
  buoy: `<g ${G}><path d="M-7 0 L-5 -16 L5 -16 L7 0 Z" fill="${RED}"/><path d="M-6 -8 h12" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 -16 v-6" fill="none"/><circle cx="0" cy="-24" r="2.5" fill="var(--reward)"/><path d="M-14 3 q7 -5 14 0 t14 0" fill="none" stroke-width="2"/></g>`,
  searock: `<g ${G}><path d="M-16 0 L-11 -12 L-2 -16 L9 -12 L16 0 Z" fill="${ROCK}"/><path d="M-24 3 q6 -5 12 0 M12 3 q6 -5 12 0" fill="none" stroke-width="2"/></g>`,
  squid: `<g ${G}><path d="M-12 2 q-6 8 -12 6 M-4 2 q-2 10 -6 13 M4 2 q2 10 6 13 M12 2 q6 8 12 6" fill="none" stroke-width="6"/><path d="M-12 2 q-6 8 -12 6 M-4 2 q-2 10 -6 13 M4 2 q2 10 6 13 M12 2 q6 8 12 6" fill="none" stroke="#b388eb" stroke-width="2.5"/><path d="M-15 4 C-18 -30 18 -30 15 4 Z" fill="#b388eb"/><ellipse cx="-5" cy="-8" rx="3.5" ry="4.5" fill="#fff"/><ellipse cx="5" cy="-8" rx="3.5" ry="4.5" fill="#fff"/><circle cx="-4.5" cy="-7" r="1.8" fill="#111" stroke="none"/><circle cx="5.5" cy="-7" r="1.8" fill="#111" stroke="none"/><path d="M-26 6 q6 -5 13 0 M13 6 q6 -5 13 0" fill="none" stroke-width="2"/></g>`,
  islet: `<g ${G}><path d="M-26 0 C-26 -8 26 -8 26 0 C26 6 -26 6 -26 0 Z" fill="var(--reward)"/><path d="M-2 -2 C-4 -12 -2 -22 4 -28" fill="none" stroke="${WOOD}" stroke-width="4"/><path d="M4 -28 C-6 -34 -14 -30 -16 -24 C-8 -28 -2 -28 4 -28 Z M4 -28 C12 -36 22 -32 24 -26 C16 -28 10 -28 4 -28 Z" fill="${LEAF}"/></g>`,
  sign: `<g ${G}><path d="M-2.5 0 V-48 H2.5 V0 Z" fill="${WOOD}"/><path d="M-4 -48 H44 L52 -41 L44 -34 H-4 Z" fill="${PAPER}"/><path d="M-4 -30 H44 L52 -23 L44 -16 H-4 Z" fill="${PAPER}"/></g>`,
  field: `<g ${G}><path d="M-40 0 L-30 -26 L36 -26 L44 0 Z" fill="#e9c46a"/><path d="M-30 -6 H38 M-26 -13 H36 M-22 -20 H34" fill="none" stroke-width="1.6" opacity=".8"/></g>`,
  field2: `<g ${G}><path d="M-40 0 L-30 -26 L36 -26 L44 0 Z" fill="#9bd17a"/><path d="M-30 -6 H38 M-26 -13 H36 M-22 -20 H34" fill="none" stroke-width="1.6" opacity=".7"/></g>`,
  steam: '<path d="M0 0 q-6 -8 0 -16 q6 -8 0 -16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>',
  umbrella: `<g ${G}><path d="M0 0 V-15" fill="none" stroke-width="1.6"/><path d="M-10 -13 a10 7 0 0 1 20 0 Z" fill="${RED}"/><path d="M-3.3 -13 a3.3 7 0 0 1 6.6 0" fill="#fff" stroke-width="1.6"/><rect x="-15" y="-2" width="10" height="4" rx="1" fill="var(--info)" stroke-width="1.4"/></g>`,
  pier: `<g ${G}><path d="M0 -3 H-28 V3 H0 Z" fill="${WOOD}"/><path d="M-7 -3 V3 M-14 -3 V3 M-21 -3 V3" fill="none" stroke-width="1.2"/><path d="M-26 3 v4 M-14 3 v4" fill="none" stroke-width="2"/></g>`,
  foam: '<path d="M-8 0 q4 -3.4 8 0 t8 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
  window: '<circle r="4.6" fill="#ffe066" opacity=".35"/><rect x="-2.2" y="-2.2" width="4.4" height="4.4" fill="#ffe066" stroke="#111" stroke-width="1.4"/>',
  owl: '<ellipse rx="4.4" ry="2.8" fill="#4a3a2a" opacity=".85"/><circle cx="-1.8" r="1.35" fill="#ffe066" stroke="#111" stroke-width=".4"/><circle cx="1.8" r="1.35" fill="#ffe066" stroke="#111" stroke-width=".4"/><circle cx="-1.6" cy=".2" r=".55" fill="#111"/><circle cx="2" cy=".2" r=".55" fill="#111"/><path d="M-.5 1 L0 1.9 L.5 1 Z" fill="#e76f51"/>',
  cshadow: '<ellipse rx="50" ry="14" fill="url(#hm-soft)"/>',
  crates: `<g stroke="#111" stroke-width="1.4" stroke-linejoin="round"><rect x="-4" y="-6" width="6" height="6" fill="#c8924f"/><rect x="1" y="-5" width="5" height="5" fill="#b07a3f"/><rect x="-2" y="-10" width="5" height="4" fill="#c8924f"/></g>`,
};

/** Small UI glyphs for the plates and the strip. */
export const GLYPHS = {
  card: '<g stroke="#111" stroke-width="2" stroke-linejoin="round"><rect x="-6" y="-8" width="11" height="14" rx="1.5" fill="#fff" transform="rotate(-10)"/><rect x="-3" y="-8" width="11" height="14" rx="1.5" fill="#fff"/></g>',
  bosshead: '<g stroke="#111" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M-11 -12 L-15 -24 L-5 -16 M11 -12 L15 -24 L5 -16" fill="#fff"/><path d="M-14 6 C-16 -14 16 -14 14 6 Z" fill="#e63946"/><path d="M-9 -5 l6 3 M9 -5 l-6 3" fill="none" stroke-width="2.4"/><path d="M-6 2 h12" fill="none" stroke-width="2"/></g>',
  star: 'M0 -10 L2.9 -3.6 L9.6 -3.1 L4.5 1.4 L6 8.1 L0 4.6 L-6 8.1 L-4.5 1.4 L-9.6 -3.1 L-2.9 -3.6 Z',
};

// ---------------------------------------------------------------- the cast
// People stand about 9 units tall: a head dot and a body, no face; two walking frames (legs apart, then together
// with the body bobbed up). Accessories say who they are: the miller's sack, the guard's spear, the hiker's pack...

const O = 'stroke="#111" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"';

function person(frame: 'a' | 'b' | 's', extra = '', behind = '', bend = 0): string {
  const up = frame === 'b' ? -0.5 : 0;
  const legs =
    frame === 'a'
      ? '<path d="M-0.9 -2.6 L-1.9 0 M0.9 -2.6 L1.9 0" stroke="#111" stroke-width="1.1" stroke-linecap="round"/>'
      : frame === 'b'
        ? '<path d="M-0.5 -2.8 L-0.4 0 M0.5 -2.8 L0.7 0" stroke="#111" stroke-width="1.1" stroke-linecap="round"/>'
        : '<path d="M-0.7 -2.6 L-0.9 0 M0.7 -2.6 L0.9 0" stroke="#111" stroke-width="1.1" stroke-linecap="round"/>';
  const body = `<g transform="translate(0 ${up}) rotate(${bend} 0 -2.6)">${behind}<path d="M-2.1 -2.3 Q-2.4 -6.1 0 -6.3 Q2.4 -6.1 2.1 -2.3 Z" fill="var(--c)" ${O}/><circle cy="-7.9" r="1.75" fill="var(--s)" ${O}/>${extra}</g>`;
  return legs + body;
}

const SACK = '<ellipse cx="1.3" cy="-7.3" rx="2.5" ry="1.9" fill="#ecdcb0" stroke="#111" stroke-width=".8"/>';
const CRATE = '<rect x="0.4" y="-9.6" width="3.6" height="3.4" fill="#c8924f" stroke="#111" stroke-width=".8"/>';
const PACK = '<rect x="-3.6" y="-6.6" width="2.2" height="3.6" rx=".6" fill="#9a6634" stroke="#111" stroke-width=".8"/>';
const BUNDLE = '<path d="M-0.5 -5 L-3.2 -9.2" stroke="#9a6634" stroke-width=".9"/><circle cx="-3.4" cy="-9.4" r="1.3" fill="#e76f51" stroke="#111" stroke-width=".7"/>';
const HAT = '<path d="M-2.8 -8.9 H2.8 M-1.5 -9 Q0 -11.2 1.5 -9" fill="#f2b705" stroke="#111" stroke-width=".8"/>';
const CAP = '<path d="M-1.9 -8.6 Q0 -10.6 1.9 -8.6 Z M1.6 -8.8 h1.3" fill="#1d4e89" stroke="#111" stroke-width=".7"/>';
const HELMET = '<path d="M-2 -8.3 Q0 -10.8 2 -8.3 Z" fill="#c9c9c9" stroke="#111" stroke-width=".7"/>';
const SPEAR = '<path d="M2.7 -1 V-12.5" stroke="#9a6634" stroke-width=".9"/><path d="M2.7 -14.4 l.9 1.9 h-1.8 Z" fill="#c9c9c9" stroke="#111" stroke-width=".5"/>';
const BASKET = '<path d="M1.6 -4.6 h3.2 l-.5 2.2 h-2.2 Z" fill="#c8924f" stroke="#111" stroke-width=".7"/>';
const CAN = '<path d="M1.8 -5.2 h2.6 v2.4 h-2.6 Z M4.4 -4.6 l2 -1.2" fill="#5b8fd6" stroke="#111" stroke-width=".7"/>';
const AXE_UP = '<path d="M1.4 -5 L3.6 -10.4" stroke="#9a6634" stroke-width=".9"/><path d="M3.2 -10.6 l1.8 .2 l-.5 1.6 Z" fill="#c9c9c9" stroke="#111" stroke-width=".5"/>';
const AXE_SHOULDER = '<path d="M1.2 -5.4 L-2.6 -10" stroke="#9a6634" stroke-width=".9"/><path d="M-2.9 -10.4 l1.9 -.4 l-.2 1.7 Z" fill="#c9c9c9" stroke="#111" stroke-width=".5"/>';
const AXE_DOWN = '<path d="M1.4 -5 L5.6 -3.6" stroke="#9a6634" stroke-width=".9"/><path d="M5.4 -4.4 l.8 1.6 l-1.5 .3 Z" fill="#c9c9c9" stroke="#111" stroke-width=".5"/>';

const peopleSets: Record<string, Record<string, string>> = {
  villager: {},
  stroller: { all: HAT },
  traveller: { all: BUNDLE },
  keeper: { all: CAP },
  hiker: { behind: PACK },
  guard: { all: HELMET + SPEAR },
  miller: { carry: SACK },
  docker: { carry: CRATE, all: CAP.replace('#1d4e89', '#e63946') },
  gardener: { all: HAT },
  forager: { all: BASKET },
  farmer: { all: HAT.replace('#f2b705', '#e9c46a') + '<path d="M-2.4 -5.4 L-4.6 -12" stroke="#9a6634" stroke-width=".9"/>' },
  woodcutter: { all: AXE_SHOULDER },
};

function peopleDefs(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [kind, acc] of Object.entries(peopleSets)) {
    const all = acc.all ?? '';
    const behind = acc.behind ?? '';
    for (const f of ['a', 'b', 's'] as const) out[`${kind}-${f}`] = person(f, all, behind);
    if (acc.carry) {
      out[`${kind}-ca`] = person('a', all + acc.carry, behind);
      out[`${kind}-cb`] = person('b', all + acc.carry, behind);
    }
  }
  // The farmer hoes a furrow: the hoe up, then down into the soil.
  const HOE_UP = '<path d="M1.6 -5.6 L4.6 -11.4" stroke="#9a6634" stroke-width=".9"/><path d="M4.2 -11.8 l1.8 1.2" stroke="#c9c9c9" stroke-width="1.2"/>';
  const HOE_DOWN = '<path d="M1.6 -5 L6.2 -1.4" stroke="#9a6634" stroke-width=".9"/><path d="M6 -1.8 l.4 1.8" stroke="#c9c9c9" stroke-width="1.2"/><circle cx="7.2" cy="-.4" r=".7" fill="#9a6634"/>';
  const FHAT = HAT.replace('#f2b705', '#e9c46a');
  out['farmer-hoea'] = person('s', FHAT + HOE_UP, '', -6);
  out['farmer-hoeb'] = person('s', FHAT + HOE_DOWN, '', 16);
  out['woodcutter-choppinga'] = person('s', AXE_UP);
  out['woodcutter-choppingb'] = person('s', AXE_DOWN, '', 12);
  out['forager-picka'] = person('s', BASKET, '', 28);
  out['forager-pickb'] = person('s', BASKET, '', 34);
  out['gardener-watera'] = person('s', HAT + CAN);
  out['gardener-waterb'] = person('s', HAT + CAN + '<circle cx="7" cy="-4.4" r=".5" fill="#5b8fd6"/><circle cx="7.6" cy="-2.6" r=".5" fill="#5b8fd6"/>');
  return out;
}

const T = 'stroke="#111" stroke-linejoin="round" stroke-linecap="round"';

const farmAnimals: Record<string, string> = {};
function animalDefs(): Record<string, string> {
  // Farm life: cows in the paddock, a small flock of sheep, chickens, the villager's dog.
  const cowLegs = (f: 'a' | 'b' | 's') =>
    `<path d="${f === 'a' ? 'M-4.4 -3 L-5.2 0 M-3 -3 L-2.4 0 M3 -3 L2.4 0 M4.4 -3 L5.2 0' : f === 'b' ? 'M-4.4 -3 L-3.8 0 M-3 -3 L-3.6 0 M3 -3 L3.6 0 M4.4 -3 L3.8 0' : 'M-4.4 -3 L-4.6 0 M-3 -3 L-3 0 M3 -3 L3 0 M4.4 -3 L4.6 0'}" stroke="#111" stroke-width="1.1" stroke-linecap="round"/>`;
  const cowBody =
    '<path d="M-6.4 -4.2 q-1.4 1 -1 3" fill="none" stroke="#111" stroke-width=".7"/><rect x="-6" y="-8.2" width="11.6" height="5.6" rx="2.6" fill="#fff" stroke="#111" stroke-width=".8"/><path d="M-3.6 -8.1 q1.4 2.2 -.6 3.6 q-1.6 -.4 -1.6 -2.6 Z M1.4 -8 q2 1 1.4 3 q-1.6 .6 -2.6 -.8 Z" fill="#111"/><ellipse cx="2.6" cy="-2.6" rx="1.3" ry=".7" fill="#f4a3b4" stroke="#111" stroke-width=".4"/>';
  const cowHead = (down: boolean) =>
    down
      ? '<g transform="translate(6 -2.6)"><ellipse rx="1.9" ry="1.5" fill="#fff" stroke="#111" stroke-width=".7"/><ellipse cx="1" cy=".6" rx="1" ry=".7" fill="#f4a3b4" stroke="#111" stroke-width=".4"/><path d="M-1.2 -1.2 l-.6 -1 M.6 -1.4 l.6 -1" stroke="#111" stroke-width=".6"/></g>'
      : '<g transform="translate(6.6 -8.4)"><ellipse rx="1.9" ry="1.6" fill="#fff" stroke="#111" stroke-width=".7"/><ellipse cx="1.1" cy=".7" rx="1" ry=".7" fill="#f4a3b4" stroke="#111" stroke-width=".4"/><path d="M-1 -1.3 l-.6 -1.1 M.6 -1.5 l.7 -1" stroke="#111" stroke-width=".6"/><circle cx=".5" cy="-.3" r=".3" fill="#111"/></g>';
  const sheepBody =
    '<path d="M-4.6 -3.2 a2 2 0 0 1 1 -3.4 a2.4 2.4 0 0 1 3.8 -.8 a2.2 2.2 0 0 1 3.6 .6 a2 2 0 0 1 .6 3.6 Z" fill="#fff" stroke="#111" stroke-width=".7"/>';
  const sheepHead = (down: boolean) => (down ? '<ellipse cx="5" cy="-2.2" rx="1.3" ry="1.5" fill="#111"/>' : '<ellipse cx="5.2" cy="-5.6" rx="1.3" ry="1.6" fill="#111"/>');
  const sheepLegs = (f: 'a' | 'b' | 's') =>
    `<path d="${f === 'a' ? 'M-2.6 -3 L-3.2 0 M2 -3 L2.6 0' : f === 'b' ? 'M-2.6 -3 L-2 0 M2 -3 L1.4 0' : 'M-2.6 -3 V0 M2 -3 V0'}" stroke="#111" stroke-width=".9" stroke-linecap="round"/>`;
  const chicken = (peck: boolean, step: boolean) =>
    `<path d="M-.6 -1 L${step ? '-1.2' : '-.6'} 0 M.6 -1 L${step ? '1' : '.6'} 0" stroke="#e76f51" stroke-width=".5"/><g transform="${peck ? 'rotate(28 0 -2)' : ''}"><path d="M-2.2 -2.6 q-.4 -1.4 .6 -1.6" fill="#fff" stroke="#111" stroke-width=".5"/><ellipse cx="0" cy="-2.2" rx="2" ry="1.4" fill="#fff" stroke="#111" stroke-width=".55"/><circle cx="1.8" cy="-3.6" r=".95" fill="#fff" stroke="#111" stroke-width=".5"/><path d="M1.6 -4.7 q.4 -.6 .8 0" fill="#e63946" stroke="#e63946" stroke-width=".5"/><path d="M2.7 -3.6 l.8 .3 l-.8 .3 Z" fill="#f2b705"/></g>`;
  const dog = (f: 'a' | 'b' | 's') =>
    `<path d="${f === 'a' ? 'M-2.4 -2 L-3.2 0 M2.2 -2 L3 0' : f === 'b' ? 'M-2.4 -2 L-1.6 0 M2.2 -2 L1.4 0' : 'M-2.4 -2 V0 M2.2 -2 V0'}" stroke="#111" stroke-width=".9" stroke-linecap="round"/><path d="M-3.4 -3.4 q-1.4 -1.2 -1 -2.8" fill="none" stroke="#111" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="0" cy="-3" rx="3.4" ry="1.5" fill="#c8924f" stroke="#111" stroke-width=".6"/><circle cx="3.4" cy="-4.4" r="1.3" fill="#c8924f" stroke="#111" stroke-width=".55"/><path d="M2.8 -5.4 l-.4 1.4" stroke="#7a5230" stroke-width=".9"/><circle cx="4.7" cy="-4.2" r=".35" fill="#111"/>`;
  Object.assign(farmAnimals, {
    'cow-a': cowLegs('a') + cowBody + cowHead(false),
    'cow-b': cowLegs('b') + cowBody + cowHead(false),
    'cow-s': cowLegs('s') + cowBody + cowHead(false),
    'cow-grazea': cowLegs('s') + cowBody + cowHead(true),
    'cow-grazeb': cowLegs('s') + cowBody + cowHead(true).replace('translate(6 -2.6)', 'translate(6 -2.2)'),
    'sheep-a': sheepLegs('a') + sheepBody + sheepHead(false),
    'sheep-b': sheepLegs('b') + sheepBody + sheepHead(false),
    'sheep-s': sheepLegs('s') + sheepBody + sheepHead(false),
    'sheep-grazea': sheepLegs('s') + sheepBody + sheepHead(true),
    'sheep-grazeb': sheepLegs('s') + sheepBody + sheepHead(true).replace('cy="-2.2"', 'cy="-1.8"'),
    'chicken-a': chicken(false, true),
    'chicken-b': chicken(false, false),
    'chicken-s': chicken(false, false),
    'chicken-pecka': chicken(true, false),
    'chicken-peckb': chicken(false, false),
    'dog-a': dog('a'),
    'dog-b': dog('b'),
    'dog-s': dog('s'),
  });

  const shell = '<path d="M-5.2 -0.4 Q-5 -5.4 0 -5.6 Q5 -5.4 5.2 -0.4 Z" fill="#6b8e4e" stroke="#111" stroke-width="1"/><path d="M-2.6 -1 L-1.6 -4.4 L1.6 -4.4 L2.6 -1 M-1.6 -4.4 L0 -5.4 L1.6 -4.4" fill="none" stroke="#111" stroke-width=".6" opacity=".7"/>';
  const head = '<circle cx="6.4" cy="-1.8" r="1.7" fill="#a3c77a" stroke="#111" stroke-width=".8"/><circle cx="7" cy="-2.2" r=".35" fill="#111"/>';
  const flipA = '<path d="M3.6 -0.2 L6 1.2 M-3.6 -0.2 L-6.2 0.8" stroke="#111" stroke-width="1.6" stroke-linecap="round"/><path d="M3.6 -0.2 L6 1.2 M-3.6 -0.2 L-6.2 0.8" stroke="#a3c77a" stroke-width=".8" stroke-linecap="round"/>';
  const flipB = '<path d="M3.2 -0.2 L4.6 1.6 M-3.6 -0.2 L-5.2 1.6" stroke="#111" stroke-width="1.6" stroke-linecap="round"/><path d="M3.2 -0.2 L4.6 1.6 M-3.6 -0.2 L-5.2 1.6" stroke="#a3c77a" stroke-width=".8" stroke-linecap="round"/>';
  const sand = (k: number) =>
    `<g fill="#e9c46a" stroke="#111" stroke-width=".4">${[
      [-7, -2, 1],
      [-9, -4, 0.8],
      [-8, 0, 0.7],
      [-10.5, -1.5, 0.6],
    ]
      .map(([x, y, r], i) => `<circle cx="${x - ((i + k) % 2) * 1.2}" cy="${y - ((i + k) % 3) * 0.8}" r="${r}"/>`)
      .join('')}</g>`;
  const waterline = '<path d="M-8 0.4 q2 -1.2 4 0 t4 0 t4 0 t4 0" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/>';
  const crabBody = '<ellipse cy="-2.2" rx="3.2" ry="2" fill="#ef6c3c" stroke="#111" stroke-width=".8"/><circle cx="-3.8" cy="-3.8" r="1.1" fill="#ef6c3c" stroke="#111" stroke-width=".6"/><circle cx="3.8" cy="-3.8" r="1.1" fill="#ef6c3c" stroke="#111" stroke-width=".6"/><circle cx="-1" cy="-3.9" r=".45" fill="#111"/><circle cx="1" cy="-3.9" r=".45" fill="#111"/>';
  const crabLegs = (s: number) => `<path d="M-2.4 -1.2 l-1.8 ${1 + s} M-1.2 -0.6 l-1 ${1.2 - s} M2.4 -1.2 l1.8 ${1 + s} M1.2 -0.6 l1 ${1.2 - s}" stroke="#111" stroke-width=".7" fill="none"/>`;
  const deerBody = '<ellipse cx="0" cy="-6.6" rx="5" ry="2.4" fill="#b07a4a" stroke="#111" stroke-width=".8"/><circle cx="-5" cy="-7.4" r=".9" fill="#fff" stroke="#111" stroke-width=".5"/>';
  const deerHead = (down: boolean) =>
    down
      ? '<path d="M3.6 -7.2 L6 -3.6" stroke="#b07a4a" stroke-width="2.2" stroke-linecap="round"/><path d="M3.6 -7.2 L6 -3.6" fill="none" stroke="#111" stroke-width=".5" opacity=".5"/><ellipse cx="6.6" cy="-2.6" rx="1.8" ry="1.1" fill="#b07a4a" stroke="#111" stroke-width=".7"/><path d="M5.6 -3.6 l-.6 -1.6 M6.4 -3.6 l.4 -1.6" stroke="#111" stroke-width=".6"/>'
      : '<path d="M3.6 -7.6 L5.4 -10.6" stroke="#b07a4a" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="6.4" cy="-11.2" rx="1.9" ry="1.2" fill="#b07a4a" stroke="#111" stroke-width=".7"/><path d="M5.2 -12.2 l-.8 -2 l-.8 .6 M6 -12.4 l.6 -2 l.8 .4" fill="none" stroke="#111" stroke-width=".6"/><circle cx="7" cy="-11.4" r=".3" fill="#111"/>';
  const deerLegs = (f: 'a' | 'b' | 's') =>
    `<path d="${
      f === 'a' ? 'M-3.4 -5 L-4.4 0 M-2 -5 L-1.2 0 M2.4 -5 L1.6 0 M3.6 -5 L4.6 0' : f === 'b' ? 'M-3.4 -5 L-2.8 0 M-2 -5 L-2.6 0 M2.4 -5 L3.2 0 M3.6 -5 L3 0' : 'M-3.4 -5 L-3.6 0 M-2 -5 L-1.8 0 M2.4 -5 L2.4 0 M3.6 -5 L3.8 0'
    }" stroke="#111" stroke-width=".9" stroke-linecap="round"/>`;
  const rabbit = (hop: boolean) =>
    hop
      ? '<g transform="translate(0 -1.2)"><ellipse cx="0" cy="-2" rx="2.8" ry="1.4" fill="#a08c78" stroke="#111" stroke-width=".7"/><circle cx="2.6" cy="-2.8" r="1.2" fill="#a08c78" stroke="#111" stroke-width=".6"/><path d="M2.4 -3.8 l-1.6 -2 M3 -3.8 l-1 -2.2" stroke="#111" stroke-width=".8" stroke-linecap="round"/><circle cx="-2.8" cy="-2.2" r=".8" fill="#fff" stroke="#111" stroke-width=".4"/></g>'
      : '<ellipse cx="0" cy="-1.7" rx="2.2" ry="1.7" fill="#a08c78" stroke="#111" stroke-width=".7"/><circle cx="1.9" cy="-3.1" r="1.2" fill="#a08c78" stroke="#111" stroke-width=".6"/><path d="M1.8 -4.1 l-.3 -2.4 M2.4 -4.1 l.4 -2.3" stroke="#111" stroke-width=".8" stroke-linecap="round"/><circle cx="-2.2" cy="-1.8" r=".8" fill="#fff" stroke="#111" stroke-width=".4"/>';
  const bird = (dx: number, dy: number, peck: boolean) =>
    `<g transform="translate(${dx} ${dy})"><path d="M-.4 -1 L-.6 0 M.4 -1 L.5 0" stroke="#111" stroke-width=".4"/><ellipse cx="0" cy="-1.9" rx="1.7" ry="1.05" fill="#f4f1ea" stroke="#111" stroke-width=".55"/><path d="M-1.6 -2.2 Q-.4 -3 1 -2.3" fill="none" stroke="#8a8a8a" stroke-width=".7"/>${
      peck ? '<circle cx="1.8" cy="-1.1" r=".75" fill="#f4f1ea" stroke="#111" stroke-width=".5"/><path d="M2.4 -.8 l.7 .7" stroke="#e76f51" stroke-width=".55"/>' : '<circle cx="1.6" cy="-3" r=".75" fill="#f4f1ea" stroke="#111" stroke-width=".5"/><path d="M2.3 -3 h.9" stroke="#e76f51" stroke-width=".55"/>'
    }</g>`;
  const flyer = (dx: number, dy: number, up: boolean) =>
    `<path transform="translate(${dx} ${dy})" d="${up ? 'M-2.4 0 Q-1.2 -2 0 0 Q1.2 -2 2.4 0' : 'M-2.4 -.6 Q-1.2 .2 0 0 Q1.2 .2 2.4 -.6'}" fill="none" stroke="#111" stroke-width=".7" stroke-linecap="round"/>`;
  const gullA = '<path d="M-4.5 0 Q-2.2 -3.5 0 0 Q2.2 -3.5 4.5 0" fill="none" stroke="#111" stroke-width="1.2" stroke-linecap="round"/>';
  const gullB = '<path d="M-4.5 -1.2 Q-2.2 0.2 0 0 Q2.2 0.2 4.5 -1.2" fill="none" stroke="#111" stroke-width="1.2" stroke-linecap="round"/>';
  const squirrel = (up: boolean) =>
    `<g transform="rotate(${up ? -90 : 0})"><path d="M-1.4 -1.4 C-4 -1 -4.4 -4.8 -2 -4.8" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round"/><path d="M-1.4 -1.4 C-4 -1 -4.4 -4.8 -2 -4.8" fill="none" stroke="#c8692e" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="0" cy="-1.4" rx="1.6" ry="1.1" fill="#c8692e" stroke="#111" stroke-width=".55"/><circle cx="1.5" cy="-2.2" r=".85" fill="#c8692e" stroke="#111" stroke-width=".5"/></g>`;
  return {
    'turtle-a': shell + head + flipA,
    'turtle-b': shell + head + flipB,
    'turtle-s': shell + head + flipA,
    'turtle-diga': `<g transform="rotate(-8)">${shell + head + flipA}</g>${sand(0)}`,
    'turtle-digb': `<g transform="rotate(-6)">${shell + head + flipB}</g>${sand(1)}`,
    'seaturtle-a': `<g transform="translate(0 1.2)">${shell + head}</g><path d="M3 .6 l2.6 -1 M-3 .6 l-2.6 -1" stroke="#111" stroke-width=".9"/>${waterline}`,
    'seaturtle-b': `<g transform="translate(0 1.6)">${shell + head}</g><path d="M3 .6 l2.6 1 M-3 .6 l-2.6 1" stroke="#111" stroke-width=".9"/>${waterline}`,
    'seaturtle-s': `<g transform="translate(0 2)">${shell + head}</g>${waterline}`,
    'crab-a': crabLegs(0) + crabBody,
    'crab-b': crabLegs(0.6) + crabBody,
    'crab-s': crabLegs(0.3) + crabBody,
    'deer-a': deerLegs('a') + deerBody + deerHead(false),
    'deer-b': deerLegs('b') + deerBody + deerHead(false),
    'deer-s': deerLegs('s') + deerBody + deerHead(false),
    'deer-grazea': deerLegs('s') + deerBody + deerHead(true),
    'deer-grazeb': deerLegs('s') + deerBody + deerHead(true).replace('cy="-2.6"', 'cy="-2.2"'),
    'rabbit-a': rabbit(true),
    'rabbit-b': rabbit(true),
    'rabbit-s': rabbit(false),
    'rabbit-nibblea': rabbit(false),
    'rabbit-nibbleb': rabbit(false).replace('cy="-3.1"', 'cy="-2.7"'),
    'squirrel-a': squirrel(true),
    'squirrel-b': squirrel(true).replace('cy="-1.4" rx', 'cy="-1.2" rx'),
    'squirrel-s': squirrel(false),
    'squirrel-ca': `<g transform="rotate(180)">${squirrel(true)}</g>`,
    'squirrel-cb': `<g transform="rotate(180)">${squirrel(true).replace('cy="-1.4" rx', 'cy="-1.2" rx')}</g>`,
    ...farmAnimals,
    'gull-a': gullA,
    'gull-b': gullB,
    'gull-s': gullA,
    'birds-peck': bird(-4, 0, true) + bird(0, 1.5, false) + bird(4.5, -0.5, true),
    'birds-look': bird(-4, 0, false) + bird(0, 1.5, true) + bird(4.5, -0.5, false),
    'birds-flya': flyer(-4, -1, true) + flyer(0, 0.5, false) + flyer(4.5, -1.5, true),
    'birds-flyb': flyer(-4, -1, false) + flyer(0, 0.5, true) + flyer(4.5, -1.5, false),
    'flock-a': [[-8, 0], [-3, -3], [2, 1], [6, -4], [10, 0], [-1, 4]].map(([x, y], i) => flyer(x, y, i % 2 === 0)).join(''),
    'flock-b': [[-8, 0], [-3, -3], [2, 1], [6, -4], [10, 0], [-1, 4]].map(([x, y], i) => flyer(x, y, i % 2 === 1)).join(''),
    dolphin: `<g ${T}><path d="M-10 0 L-13.4 -3.4 L-12.2 0 L-13.4 3.4 Z" fill="#6f8fb8" stroke-width=".9"/><path d="M-1 -3.6 L-3.8 -7.4 L2.4 -3.9 Z" fill="#6f8fb8" stroke-width=".9"/><path d="M-10.5 0 C-6 -4.4 4 -5.2 9 -1.4 L12.6 -0.6 L9 0.6 C4 3 -6 2.8 -10.5 0 Z" fill="#7d9cc4" stroke-width="1"/><path d="M-6 1.4 C-1 2.6 4 2.2 8.6 0.4" fill="none" stroke="#fff" stroke-width=".9"/><circle cx="6.4" cy="-1.4" r=".55" fill="#111" stroke="none"/></g>`,
    fish: `<g ${T}><path d="M-4.5 0 C-1.8 -3.6 2.7 -3.6 4.5 0 C2.7 3.6 -1.8 3.6 -4.5 0 Z M-4.5 0 L-7.6 -2.7 L-7.6 2.7 Z" fill="#ff9f43" stroke-width=".8"/><circle cx="2.2" cy="-.5" r=".6" fill="#111" stroke="none"/></g>`,
    ripple: '<ellipse rx="6" ry="1.9" fill="none" stroke="#fff" stroke-width="1.1"/><ellipse rx="3" ry=".9" fill="none" stroke="#fff" stroke-width=".8"/>',
    shoal: [[-9, 1], [-5, -2], [-1, 2], [3, -1], [7, 1.5], [10, -2], [-3, -4], [5, 3.5]]
      .map(([x, y], i) => `<path d="M${x - 1.6} ${y} h3.2" stroke="${i % 2 ? '#ffffff' : '#e8f4ff'}" stroke-width="1.1" stroke-linecap="round"/>`)
      .join(''),
    splash: '<g fill="#fff" stroke="#111" stroke-width=".5"><circle cx="-3" cy="-2" r=".9"/><circle cx="0" cy="-3.4" r="1"/><circle cx="3" cy="-2" r=".9"/></g>',
    leaf: '<ellipse rx="1.8" ry="1" fill="#9cc94a" stroke="#111" stroke-width=".5"/>',
  };
}

function vehicleDefs(): Record<string, string> {
  const pony = (f: 'a' | 'b') =>
    `<path d="${f === 'a' ? 'M3.4 -3 L2.6 0 M5 -3 L5.6 0 M8.4 -3 L7.6 0 M10 -3 L10.8 0' : 'M3.4 -3 L4 0 M5 -3 L4.6 0 M8.4 -3 L9 0 M10 -3 L9.6 0'}" stroke="#111" stroke-width=".9" stroke-linecap="round"/><ellipse cx="6.7" cy="-4.4" rx="4.2" ry="2" fill="#8d5524" stroke="#111" stroke-width=".8"/><path d="M10 -5.2 L11.6 -8" stroke="#8d5524" stroke-width="2" stroke-linecap="round"/><ellipse cx="12.4" cy="-8.4" rx="1.7" ry="1.1" fill="#8d5524" stroke="#111" stroke-width=".7"/><path d="M2.6 -4.6 q-1.6 .6 -1.4 2.4" fill="none" stroke="#111" stroke-width=".9"/>`;
  const cart = (f: 'a' | 'b') =>
    `<path d="M-1 -4.4 H2.8" stroke="#111" stroke-width=".8"/><path d="M-9.4 -7 H-0.6 L-1.2 -2.6 H-8.8 Z" fill="#9a6634" stroke="#111" stroke-width=".8" stroke-linejoin="round"/><path d="M-8.6 -7 Q-5 -10.4 -1.4 -7" fill="#ecdcb0" stroke="#111" stroke-width=".7"/><circle cx="-5" cy="-1.8" r="2" fill="#f1dca2" stroke="#111" stroke-width=".8"/><path d="M-5 -3.8 V0.2 M-7 -1.8 H-3" stroke="#111" stroke-width=".5" transform="rotate(${f === 'a' ? 0 : 45} -5 -1.8)"/>${pony(f)}`;
  const mine = (f: 'a' | 'b') =>
    `<g stroke="#111" stroke-linejoin="round"><path d="M-8 -7 H8 L6.6 -1.6 H-6.6 Z" fill="#9a6634" stroke-width="1.6"/><circle cx="-3" cy="-7.6" r="1.6" fill="#7a7468" stroke-width=".8"/><circle cx="0.6" cy="-8.2" r="1.8" fill="#8e877a" stroke-width=".8"/><circle cx="3.8" cy="-7.4" r="1.4" fill="#e9c46a" stroke-width=".8"/><circle cx="-4" cy="-1.4" r="1.7" fill="#111"/><circle cx="4" cy="-1.4" r="1.7" fill="#111"/><path d="M-4 -2.6 V-0.2 M4 -2.6 V-0.2" stroke="#666" stroke-width=".6" transform="rotate(${f === 'a' ? 0 : 60} 0 -1.4)"/></g>`;
  const boat = `<g ${G}><path d="M-26 0 L26 0 L18 12 L-18 12 Z" fill="${WOOD}"/><path d="M0 0 V-44" fill="none"/><path d="M2 -42 L24 -4 L2 -4 Z" fill="#fff"/><path d="M-2 -36 L-20 -4 L-2 -4 Z" fill="var(--reward)"/><path d="M-36 15 q6 -5 12 0 t12 0 M14 15 q6 -5 12 0 t12 0" fill="none" stroke-width="2"/></g>`;
  const ferry = (f: 'a' | 'b' | 's') =>
    `<g stroke="#111" stroke-linejoin="round" stroke-linecap="round"><path d="M-15 -2 H15 L12 3.4 H-12 Z" fill="${RED}" stroke-width="1.1"/><path d="M-15 -2 H15" stroke-width="1.1"/><rect x="-8" y="-8.6" width="12" height="6.6" fill="#fff" stroke-width="1"/><path d="M-6 -6.6 h2 M-2.6 -6.6 h2 M0.8 -6.6 h2" stroke="#5b8fd6" stroke-width="1.4"/><rect x="6" y="-11" width="3.2" height="9" fill="#f2b705" stroke-width="1"/><path d="M6 -11 h3.2" stroke-width="2"/>${
      f === 's' ? '' : `<path d="M-19 ${f === 'a' ? 3 : 4} q2 -1.6 4 0 t4 0" fill="none" stroke="#fff" stroke-width="1"/>`
    }</g>`;
  const rowboat = (f: 'a' | 'b' | 's') =>
    `<g stroke="#111" stroke-linejoin="round" stroke-linecap="round"><path d="M${f === 'b' ? '9.4 -4.4' : '9 -4'} L18 ${f === 'b' ? -13 : -14.4}" fill="none" stroke="#9a6634" stroke-width=".8"/><path d="M18 ${f === 'b' ? -13 : -14.4} Q19.6 -6 19 2.4" fill="none" stroke="#111" stroke-width=".4" stroke-dasharray="1 1"/><circle cx="1.6" cy="-9" r="1.7" fill="#c68642" stroke-width=".7"/><path d="M-1 -2 Q-1.4 -6.6 1.6 -7.2 Q4.4 -6.6 4 -2 Z" fill="#f2b705" stroke-width=".7"/><path d="M-0.4 -9.8 H3.6 M0.4 -10 Q1.6 -11.6 2.8 -10" fill="#9a6634" stroke-width=".6"/><path d="M-10 -2 H10 L7.4 2.4 H-7.4 Z" fill="#9a6634" stroke-width="1"/><path d="M-12 3.2 q2 -1.4 4 0 t4 0 M8 3.2 q2 -1.4 4 0" fill="none" stroke="#fff" stroke-width=".9"/></g>`;
  return {
    'cart-a': cart('a'),
    'cart-b': cart('b'),
    'cart-s': cart('a'),
    'minecart-a': mine('a'),
    'minecart-b': mine('b'),
    'minecart-s': mine('a'),
    'sailboat-a': boat,
    'sailboat-b': boat,
    'sailboat-s': boat,
    'ferry-a': ferry('a'),
    'ferry-b': ferry('b'),
    'ferry-s': ferry('s'),
    'rowboat-a': rowboat('a'),
    'rowboat-b': rowboat('b'),
    'rowboat-s': rowboat('s'),
  };
}

/** Every actor sprite, by id without the `hm-` prefix. */
export const ACTOR_SPRITES: Record<string, string> = { ...peopleDefs(), ...animalDefs(), ...vehicleDefs() };

/** The hidden defs block every map drawing refers to. */
export function defsMarkup(): string {
  const g = (id: string, body: string) => `<g id="hm-${id}">${body}</g>`;
  const parts = [
    '<pattern id="hm-seadots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.5" fill="#0b2a4a" opacity=".13"/><circle cx="12" cy="12" r="1.5" fill="#0b2a4a" opacity=".13"/></pattern>',
    '<radialGradient id="hm-soft"><stop offset="0" stop-color="#0b2a4a" stop-opacity=".16"/><stop offset=".6" stop-color="#0b2a4a" stop-opacity=".1"/><stop offset="1" stop-color="#0b2a4a" stop-opacity="0"/></radialGradient>',
    '<linearGradient id="hm-beam" x1="0" x2="1"><stop offset="0" stop-color="#fffbd6" stop-opacity=".95"/><stop offset="1" stop-color="#fffbd6" stop-opacity="0"/></linearGradient>',
    '<pattern id="hm-grassdots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.4" fill="#0b3a1e" opacity=".12"/><circle cx="14" cy="14" r="1.4" fill="#0b3a1e" opacity=".12"/></pattern>',
    ...Object.entries(LANDMARKS).map(([k, v]) => g(`lm-${k}`, v)),
    ...Object.entries(SPRITES).map(([k, v]) => g(k, v)),
    ...Object.entries(ACTOR_SPRITES).map(([k, v]) => g(`a-${k}`, v)),
    ...Object.entries(MOVING).map(([k, v]) => g(`m-${k}`, v)),
    g('card', GLYPHS.card),
    g('bosshead', GLYPHS.bosshead),
  ];
  return parts.join('');
}

/** Box of each actor's drawing around its feet: [x, y, width, height] at scale 1 (sized generously for spears and sails). */
export function actorBox(sprite: string): [number, number, number, number] {
  const kind = sprite.split('-')[0];
  switch (kind) {
    case 'sailboat':
      return [-40, -48, 80, 66];
    case 'ferry':
      return [-22, -14, 44, 20];
    case 'rowboat':
      return [-14, -17, 36, 22];
    case 'cart':
      return [-12, -12, 28, 14];
    case 'minecart':
      return [-10, -11, 20, 12];
    case 'dolphin':
      return [-16, -10, 32, 16];
    case 'flock':
      return [-12, -7, 26, 14];
    case 'birds':
      return [-8, -6, 17, 8];
    case 'ripple':
    case 'shoal':
      return [-12, -5, 24, 10];
    case 'cow':
      return [-10, -13, 20, 14];
    case 'deer':
      return [-8, -16, 18, 17];
    case 'turtle':
    case 'seaturtle':
      return [-12, -8, 22, 11];
    default:
      return [-8, -16, 16, 18];
  }
}
