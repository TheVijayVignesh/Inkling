// Day and night palettes of each boss arena (fixed colors: they belong to the arena, not to the color theme).

// "The All-Night Café": the Snuffer's arena. Striped amber wallpaper, a wide rain-streaked window onto the street,
// pendant lamps, little tables each with an oil lamp meant to burn all evening, and a checkered floor. Honey and
// cream by day, coffee-dark and lamp-lit at night. Fixed colors: they belong to this arena, not the color theme.
export const CAFE = {
  light: { wall: '#f7ecc2', stripe: '#eedc9f', line: '#7a5420', window: '#cfe0ea', street: '#a9bfcc', table: '#8a5a2b', glow: '#ffd36a', flame: '#ffb703', floorA: '#f3e3c0', floorB: '#c79a5a', awning: '#b23a2e' },
  dark: { wall: '#2a1d10', stripe: '#33240f', line: '#120b04', window: '#18233a', street: '#26324c', table: '#4a2f16', glow: '#ffc24a', flame: '#ffb703', floorA: '#3a2a16', floorB: '#20160b', awning: '#7a221b' },
}

// "The Dispatch Office": the Metronome's arena. An olive-papered office where jobs wait: a wall of clocks each
// showing a different time, pigeonholes stuffed with dockets, a pneumatic tube along the ceiling, a desk with a
// ticker-tape machine, and wooden boards. Olive and mustard by day, dark umber at night under one desk lamp.
export const DISPATCH = {
  light: { wall: '#ece9c6', paper: '#dedaa8', line: '#4f4a1f', clock: '#fbf8e8', brass: '#cfa03a', wood: '#a8773e', woodDk: '#7d5428', tube: '#9aa5ad', docket: '#f4ead0', glow: '#ffe08a' },
  dark: { wall: '#23240f', paper: '#2c2d14', line: '#0c0c04', clock: '#cfc9a6', brass: '#a07a28', wood: '#4a3418', woodDk: '#33230f', tube: '#4a5258', docket: '#a9a084', glow: '#ffc24a' },
}

// "The Ghost Station": the Twin Conductor's arena. A disused underground platform in mauve tile: an enamel sign for
// SINGLETON ST., a dark tunnel mouth, a row of turnstiles, and a crowd of pale passengers all holding the same brass
// token. Mauve by day, plum-dark at night with the ghosts glowing. Fixed colors: they belong to this arena.
export const STATION = {
  light: { wall: '#f1e1ea', tile: '#e4cbd8', line: '#5e3550', sign: '#5e3550', signText: '#f1e1ea', tunnel: '#3a2234', ghost: '#ffffff', token: '#c79a3a', floor: '#d9c2cf', gate: '#8a6a80' },
  dark: { wall: '#24131f', tile: '#2e1a29', line: '#0e070c', sign: '#5e3550', signText: '#f1e1ea', tunnel: '#0c0509', ghost: '#cfe0e8', token: '#c79a3a', floor: '#1a0e17', gate: '#4a3245' },
}

// "The Grand Lobby": the Porter's arena. An art-deco hotel lobby in teal and gold: sunburst fans on the walls, brass
// lift doors with a dial, a revolving luggage rack whose shelves turn on their own, potted palms and a diamond
// marble floor. Pale teal by day, deep lagoon at night. Fixed colors: they belong to this arena, not the theme.
export const LOBBY = {
  light: { wall: '#cfe8e4', panel: '#b4dad4', line: '#1f5751', gold: '#d6ab45', lift: '#c8a050', floorA: '#eef3ef', floorB: '#bfd6d0', palm: '#4f8a5f', pot: '#b36b45', cases: ['#9c3d3d', '#3d5a9c', '#8a6a3a'] },
  dark: { wall: '#10302f', panel: '#164040', line: '#051514', gold: '#b88d34', lift: '#8f7236', floorA: '#1d3a38', floorB: '#122826', palm: '#2c5238', pot: '#6e3f28', cases: ['#6b2a2a', '#2a3d6b', '#5f4826'] },
}

// "The Freight Locker Hall": the Clerk's arena. Concrete and steel: rows of numbered lockers behind narrow barred
// gates, caged lamps throwing sodium light, a freight cart, and a hazard-striped loading edge. Cool concrete grey by
// day, near-black under amber lamps at night. Fixed colors: they belong to this arena, not the color theme.
export const LOCKERS = {
  light: { wall: '#e2e2de', line: '#3b3f44', locker: '#9aa5ad', lockerDk: '#7d8890', gate: '#5b6168', glow: '#ffd27a', hazard: '#f2c230', floor: '#c9cac4', cart: '#8a5a2b' },
  dark: { wall: '#222428', line: '#0b0c0e', locker: '#3e454c', lockerDk: '#30363c', gate: '#15181b', glow: '#ffb84a', hazard: '#b88f1c', floor: '#1a1b1e', cart: '#4a3016' },
}

// "The Night Noodle Mill": the Knotmonger's arena. A red-brick factory floor: copper pipes breathing steam, noodles
// drying on poles, a round factory window, and a conveyor carrying paired wicker baskets. Warm brick by day,
// ember-dark at night. Fixed colors: they belong to this arena, not the color theme.
export const MILL = {
  light: { wall: '#f1d5ca', brick: '#e4b6a6', line: '#8e4b3b', copper: '#c27c4a', steam: '#ffffff', noodle: '#f2d49b', belt: '#6b5a55', basket: '#c99b5f', window: '#fbe8c4', floor: '#d9a996' },
  dark: { wall: '#3a1f1d', brick: '#4b2824', line: '#1d0f0e', copper: '#8f5532', steam: '#9a8681', noodle: '#a88e5c', belt: '#2a2120', basket: '#6e5232', window: '#2a3550', floor: '#2d1816' },
}

// "The Midnight Baggage Station": the Ronin's arena. A country rail platform in the rain: layered mountains in mist,
// bamboo, a tiled station eave hung with red paper lanterns, a winding wooden baggage chute and wet planks.
// Misty blue-grey by day, deep indigo at night. Fixed colors: they belong to this arena, not the color theme.
export const RAIN = {
  light: { sky: '#dfe5ee', skyTop: '#c9d3e2', far: '#b4c0d4', near: '#9aa9c2', plank: '#a8a29a', wet: '#8f8a84', line: '#5f6b86', lantern: '#d8574f', glow: '#f6d8a8', bamboo: '#8fa98a', rain: '#7d8db0', moon: '#f4f1e6' },
  dark: { sky: '#1c2142', skyTop: '#11142b', far: '#272d55', near: '#323a66', plank: '#3b3a4a', wet: '#2e2d3c', line: '#0b0d1c', lantern: '#c2413b', glow: '#ffcf7a', bamboo: '#3c5248', rain: '#5b6aa6', moon: '#e9e4cf' },
}

// "The Midnight Reading Room": the Folio's arena. Emerald library walls, shelves of book spines, green banker's
// lamps pooling light, an arched window, a card catalogue with drawers left open, and a floor laid out like a table
// grid. Pale emerald by day, deep green after closing. Fixed colors: they belong to this arena, not the color theme.
export const ROOM = {
  light: { wall: '#d5e8dc', panel: '#c2dccb', line: '#2f5a46', shelf: '#7a5236', lamp: '#2f7d5b', glow: '#fff2b8', floor: '#c4dccb', grid: '#9fc2ad', window: '#eef6f0', books: ['#9c3d3d', '#3d5a9c', '#c99b3a', '#4f7d5a', '#7a4f8c'] },
  dark: { wall: '#0f2a20', panel: '#14342a', line: '#06140f', shelf: '#3b2718', lamp: '#1f5a40', glow: '#ffe08a', floor: '#13261d', grid: '#1f3a2c', window: '#1c2b48', books: ['#6b2a2a', '#2a3d6b', '#8a6a28', '#355540', '#553663'] },
}

// "The Revolving Theatre": the Latch's arena. A theatre entrance in violet and crimson: a bulb-lit marquee, a
// revolving glass door, playbills, velvet ropes on brass posts and a red carpet. Lavender dusk by day, deep violet
// night with the bulbs blazing. Fixed colors: they belong to this arena, not the color theme.
export const THEATRE = {
  light: { wall: '#e6e0f4', panel: '#d5cbec', line: '#3d2a5e', marquee: '#5a3a86', bulb: '#fff1a8', gold: '#e0b13a', glass: '#c9d8ee', carpet: '#a3263a', floor: '#cfc3e6', bill: '#f4ead0' },
  dark: { wall: '#1a1530', panel: '#221b3e', line: '#0a0716', marquee: '#3a2560', bulb: '#ffe680', gold: '#c4962c', glass: '#2d3a5c', carpet: '#6e1424', floor: '#15112a', bill: '#c9bf9e' },
}

// Six arenas for the C and C++ bosses. Fixed colors: they belong to each arena, not the color theme.
// "The Records Office" (Stork Archivist): slate blue, red ink.
export const RECORDS = {
  light: { wall: '#dfe5ee', line: '#2c3647', wood: '#a98550', hole: '#7d6038', paper: '#f4ecd6', ink: '#b3261e', metal: '#9aa6b4', floor: '#c9b48a' },
  dark: { wall: '#151b26', line: '#05070b', wood: '#4d3b22', hole: '#2e2314', paper: '#a9a187', ink: '#8e1e18', metal: '#46515f', floor: '#2a2214' },
}
// "The Prop Room" (Ribbon Magician): plum and wood, a lamp in the rafters.
export const PROPS = {
  light: { wall: '#ead9e8', line: '#3a2840', wood: '#a47a46', beam: '#8f6a3c', glow: '#ffe08a', brass: '#cfa03a', trunk: '#9a6b34', cloth: '#7c5ea0', floor: '#cdb48f' },
  dark: { wall: '#1d1424', line: '#08040b', wood: '#4a3418', beam: '#33240f', glow: '#ffc24a', brass: '#a07a28', trunk: '#4d3517', cloth: '#42305a', floor: '#2b2012' },
}
// "The Counting House" (Abacus clerk): chalk slate and honey wood.
export const COUNTING = {
  light: { wall: '#ebe6d3', line: '#2f3a30', slate: '#3b4d44', chalk: '#f3f1e6', wood: '#8a5a2b', bead: '#d9a845', paper: '#f4ecd6', floor: '#c6b48c' },
  dark: { wall: '#1a1d16', line: '#060805', slate: '#1c2a24', chalk: '#cfd3c2', wood: '#4d3217', bead: '#a07a28', paper: '#a9a187', floor: '#262015' },
}
// "The Letterpress Shop" (Proofreader): ink-stained cream, green-grey iron.
export const PRESS = {
  light: { wall: '#e9eadb', line: '#2c3a30', paper: '#fbf8ee', red: '#b3261e', wood: '#a47a46', case: '#c7a86e', type: '#6b7279', metal: '#7e8a86', floor: '#c4b891' },
  dark: { wall: '#161c18', line: '#050806', paper: '#b8b5a3', red: '#8e1e18', wood: '#4a3418', case: '#5a4727', type: '#3b4044', metal: '#3e4845', floor: '#232016' },
}
// "The Coat Check" (Cloakroom Attendant): burgundy and brass.
export const COAT = {
  light: { wall: '#f1dfdc', line: '#4a2228', wood: '#8a5a2b', brass: '#cfa03a', coatA: '#6b7a8f', coatB: '#8f6b4a', coatC: '#4f6b57', tag: '#f3e2c0', floor: '#d1b79a' },
  dark: { wall: '#25100f', line: '#0c0405', wood: '#4a2f16', brass: '#a07a28', coatA: '#323b49', coatB: '#4a3523', coatC: '#27382d', tag: '#a99c80', floor: '#2d1d12' },
}
// "The Single-Trunk Stage" (Trunk Conjurer): plum curtains, footlights.
export const STAGE = {
  light: { wall: '#e4d9ef', line: '#33204a', curtain: '#8a3f6b', glow: '#ffe08a', trunk: '#9a6b34', brass: '#cfa03a', floor: '#b79a73' },
  dark: { wall: '#150c1f', line: '#05020a', curtain: '#4a1f3a', glow: '#ffc24a', trunk: '#4d3517', brass: '#a07a28', floor: '#21160f' },
}
// "The Left-Luggage Room" (Comment Clerk): railway slate-blue and tag-paper buff.
export const LUGGAGE = {
  light: { wall: '#dfe4e6', line: '#27323a', locker: '#6b7f8a', lockerB: '#8a9a8f', tag: '#f0e3b4', string: '#8a5a2b', brass: '#cfa03a', pencil: '#6b6b6b', floor: '#bfb59a' },
  dark: { wall: '#12171b', line: '#05080a', locker: '#2f3b44', lockerB: '#3a463f', tag: '#a9a07c', string: '#4d3217', brass: '#a07a28', pencil: '#8a8a8a', floor: '#1f1c14' },
}
// "The Card-Catalogue Hall" (Card Archivist): oak drawers and cream cards in a green-lit hall.
export const CARDS = {
  light: { wall: '#e4e9dc', line: '#26332b', oak: '#a47a46', oakB: '#8a6535', card: '#f6efd8', brass: '#cfa03a', lamp: '#d9c27a', ladder: '#7a5a30', floor: '#c8bb94' },
  dark: { wall: '#121a15', line: '#050806', oak: '#4d3a1f', oakB: '#3d2d17', card: '#a99f84', brass: '#a07a28', lamp: '#8a7a3a', ladder: '#3d2d17', floor: '#221e14' },
}
// "The Doorman's Hall" (Nesting Butler): receding arches in plum and brass.
export const HALL = {
  light: { wall: '#eadfe3', line: '#3a2a38', arch: '#a8899a', archB: '#c0a5b0', brass: '#cfa03a', hook: '#8a5a2b', coat: '#5a6180', tag: '#f3e2c0', carpet: '#8c4a55', floor: '#cdb8a8' },
  dark: { wall: '#1d1219', line: '#09050a', arch: '#4a3743', archB: '#3a2b36', brass: '#a07a28', hook: '#4d3217', coat: '#2c3045', tag: '#a99c80', carpet: '#4a2229', floor: '#261a18' },
}

// The React bosses.
// "The Deli Counter" (Double Ticket): white tile and tomato red, an order rail and a now-serving board.
export const DELI = {
  light: { wall: '#f2ebe0', line: '#3a2420', tile: '#e2d8c8', counter: '#b8443a', counterB: '#8f2c24', steel: '#a8adb0', brass: '#cfa03a', paper: '#f3e2c0', board: '#2f3a36', glow: '#f6d77a', floor: '#cdb79a' },
  dark: { wall: '#1f1715', line: '#080404', tile: '#2a201d', counter: '#5e221d', counterB: '#43170f', steel: '#4f5456', brass: '#a07a28', paper: '#a99c80', board: '#121816', glow: '#c79a3a', floor: '#2a1e17' },
}
// "The Waiting Room" (Stalled Hourglass): sage wallpaper, a row of chairs, a wall clock and a shuttered counter window.
export const WAITING = {
  light: { wall: '#e3e8d8', line: '#2b3326', stripe: '#d3dbc4', wood: '#8a5a2b', seat: '#7a2f3a', clock: '#f6efd8', brass: '#cfa03a', shutter: '#a9b19a', plant: '#5a7a4a', floor: '#c4b493' },
  dark: { wall: '#151a12', line: '#050704', stripe: '#1c2318', wood: '#4d3217', seat: '#3d171d', clock: '#a9a187', brass: '#a07a28', shutter: '#3a4034', plant: '#2a3a22', floor: '#211c12' },
}
// "The Town Square at Dawn" (Early Herald): cobbles, a notice board, a lamppost and two houses, one window lit, one dark.
export const SQUARE = {
  light: { sky: '#f4dcc2', line: '#2c2a36', house: '#d7c3a5', houseB: '#bfa6a0', roof: '#6b4a5a', lit: '#f6d77a', dark: '#3a3f55', board: '#8a5a2b', paper: '#f3e2c0', lamp: '#4a4f5a', cobble: '#b9ab94', floor: '#cdbfa6' },
  dark: { sky: '#1b1a2a', line: '#06050a', house: '#3a3330', houseB: '#332a2d', roof: '#2a1d26', lit: '#d9a845', dark: '#14161f', board: '#4d3217', paper: '#a99c80', lamp: '#22252b', cobble: '#2e2a24', floor: '#25211c' },
}

// The Rust bosses.
// "The Assay Office" (Crooked Scale): oxblood panelling, a weights cabinet and a tall graduated dial.
export const ASSAY = {
  light: { wall: '#efe2d6', line: '#3a1f1f', panel: '#8c3a34', panelB: '#a85a4e', brass: '#cfa03a', dial: '#f6efd8', wood: '#7a4a26', bead: '#5a6180', floor: '#c9b08f' },
  dark: { wall: '#1e1212', line: '#080303', panel: '#45181a', panelB: '#55241f', brass: '#a07a28', dial: '#a99f84', wood: '#3d2513', bead: '#2c3045', floor: '#271a12' },
}
// "The Watchmaker's Bench" (Overwound Watch): teal night, a long-case clock, a lamp and trays of tiny gears.
export const BENCH = {
  light: { wall: '#dce9e6', line: '#1f3330', clock: '#7a4a26', clockB: '#5e3a1d', face: '#f6efd8', gold: '#d9a845', teal: '#2f6f6a', lamp: '#f6d77a', bench: '#9a6b34', felt: '#3f6b55', floor: '#bfae8c' },
  dark: { wall: '#0f1b1a', line: '#030807', clock: '#3d2513', clockB: '#2c1a0d', face: '#a99f84', gold: '#a07a28', teal: '#1d4440', lamp: '#d9a845', bench: '#4d3517', felt: '#1f3a2c', floor: '#1d1a12' },
}
// "The Branching Rail Yard" (Stubborn Switchman): dusk over tracks that fork like a tree, a signal gantry and a signal box.
export const YARD = {
  light: { sky: '#f2d6c4', line: '#2a2422', brick: '#a8553f', brickB: '#8c4232', rail: '#6b6f73', sleeper: '#7a5a3a', signal: '#c23b2e', lamp: '#f6d77a', iron: '#3a3f45', ballast: '#b8aa96', floor: '#c9b9a0' },
  dark: { sky: '#1c1520', line: '#070505', brick: '#4d2419', brickB: '#3d1a12', rail: '#3a3d40', sleeper: '#3a2a1a', signal: '#a32a20', lamp: '#d9a845', iron: '#1c1f22', ballast: '#2a2620', floor: '#231d17' },
}
