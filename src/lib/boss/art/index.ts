// Boss artwork registry: each boss names its art (Issue.art). An entry pairs the character (a component that draws
// a named frame, plus its animation timing) with the boss's own attack effects (projectile + impact) and its arena
// scene. New bosses add components + a spec here; bosses without art get the generic character and plain arena.
import type { Component } from 'svelte';
import type { BossArtSpec } from './anim';
import { CLERK, FOLIO, GENERIC_BOSS, KNOTMONGER, LATCH, METRONOME, PHANTOM_FINE, PORTER, ARCHIVIST, MAGICIAN, ABACUS, PROOFREADER, ATTENDANT, CONJURER, COMMENT_CLERK, CARD_ARCHIVIST, NESTING_BUTLER, RONIN, SNUFFER, TWINS } from './specs';
import PhantomFine from './PhantomFine.svelte';
import GenericBoss from './GenericBoss.svelte';
import InkBlot from './fx/InkBlot.svelte';
import StarImpact from './fx/StarImpact.svelte';
import FineNotice from './fx/FineNotice.svelte';
import InkSplat from './fx/InkSplat.svelte';
import DueDateDesert from './scenes/DueDateDesert.svelte';
import { DESERT } from './scenes/desert';
import PlainArena from './scenes/PlainArena.svelte';
import { RAIN, MILL, ROOM, CAFE, LOBBY, THEATRE, LOCKERS, STATION, DISPATCH, RECORDS, PROPS, COUNTING, PRESS, COAT, STAGE, LUGGAGE, CARDS, HALL } from './scenes/palettes';
import Ronin from './bosses/Ronin.svelte';
import SlashWave from './fx/bosses/SlashWave.svelte';
import SlashCut from './fx/bosses/SlashCut.svelte';
import RainStation from './scenes/RainStation.svelte';
import Knotmonger from './bosses/Knotmonger.svelte';
import KnotBall from './fx/bosses/KnotBall.svelte';
import NoodleWrap from './fx/bosses/NoodleWrap.svelte';
import NoodleMill from './scenes/NoodleMill.svelte';
import Folio from './bosses/Folio.svelte';
import Bookmark from './fx/bosses/Bookmark.svelte';
import PaperBurst from './fx/bosses/PaperBurst.svelte';
import ReadingRoom from './scenes/ReadingRoom.svelte';
import Snuffer from './bosses/Snuffer.svelte';
import AlarmClock from './fx/bosses/AlarmClock.svelte';
import SmokePuff from './fx/bosses/SmokePuff.svelte';
import AllNightCafe from './scenes/AllNightCafe.svelte';
import Porter from './bosses/Porter.svelte';
import TapeCoil from './fx/bosses/TapeCoil.svelte';
import HatboxDrop from './fx/bosses/HatboxDrop.svelte';
import GrandLobby from './scenes/GrandLobby.svelte';
import Latch from './bosses/Latch.svelte';
import KnockerRing from './fx/bosses/KnockerRing.svelte';
import BellDing from './fx/bosses/BellDing.svelte';
import RevolvingTheatre from './scenes/RevolvingTheatre.svelte';
import Clerk from './bosses/Clerk.svelte';
import GiantKey from './fx/bosses/GiantKey.svelte';
import JammedLock from './fx/bosses/JammedLock.svelte';
import LockerHall from './scenes/LockerHall.svelte';
import Twins from './bosses/Twins.svelte';
import PairedTickets from './fx/bosses/PairedTickets.svelte';
import JamSpark from './fx/bosses/JamSpark.svelte';
import GhostStation from './scenes/GhostStation.svelte';
import Metronome from './bosses/Metronome.svelte';
import ShortSpring from './fx/bosses/ShortSpring.svelte';
import BoingBurst from './fx/bosses/BoingBurst.svelte';
import DispatchOffice from './scenes/DispatchOffice.svelte';
import Archivist from './bosses/Archivist.svelte';
import InkStamp from './fx/bosses/InkStamp.svelte';
import RedBlot from './fx/bosses/RedBlot.svelte';
import RecordsOffice from './scenes/RecordsOffice.svelte';
import Magician from './bosses/Magician.svelte';
import KeyRibbon from './fx/bosses/KeyRibbon.svelte';
import KeyScatter from './fx/bosses/KeyScatter.svelte';
import PropRoom from './scenes/PropRoom.svelte';
import Abacus from './bosses/Abacus.svelte';
import BeadPair from './fx/bosses/BeadPair.svelte';
import SignFlip from './fx/bosses/SignFlip.svelte';
import CountingHouse from './scenes/CountingHouse.svelte';
import Proofreader from './bosses/Proofreader.svelte';
import ProofMark from './fx/bosses/ProofMark.svelte';
import MarkedUp from './fx/bosses/MarkedUp.svelte';
import LetterpressShop from './scenes/LetterpressShop.svelte';
import Attendant from './bosses/Attendant.svelte';
import EmptyHanger from './fx/bosses/EmptyHanger.svelte';
import PunchHoles from './fx/bosses/PunchHoles.svelte';
import CoatCheck from './scenes/CoatCheck.svelte';
import Conjurer from './bosses/Conjurer.svelte';
import SwapTrunk from './fx/bosses/SwapTrunk.svelte';
import DustPuff from './fx/bosses/DustPuff.svelte';
import SingleStage from './scenes/SingleStage.svelte';
import CommentClerk from './bosses/CommentClerk.svelte';
import TagNote from './fx/bosses/TagNote.svelte';
import NoteStuffed from './fx/bosses/NoteStuffed.svelte';
import LeftLuggageRoom from './scenes/LeftLuggageRoom.svelte';
import CardCabinet from './bosses/CardCabinet.svelte';
import QuestionCard from './fx/bosses/QuestionCard.svelte';
import DrawerSlam from './fx/bosses/DrawerSlam.svelte';
import CardCatalogueHall from './scenes/CardCatalogueHall.svelte';
import NestingButlerArt from './bosses/NestingButler.svelte';
import NestedCoat from './fx/bosses/NestedCoat.svelte';
import HooksBare from './fx/bosses/HooksBare.svelte';
import DoormansHall from './scenes/DoormansHall.svelte';
import { DOUBLE_TICKET, STALLED_HOURGLASS, EARLY_HERALD, CROOKED_SCALE, OVERWOUND_WATCH, STUBBORN_SWITCHMAN } from './specs';
import { DELI, WAITING, SQUARE, ASSAY, BENCH, YARD } from './scenes/palettes';
import DoubleTicket from './bosses/DoubleTicket.svelte';
import TicketPair from './fx/bosses/TicketPair.svelte';
import OrderSpike from './fx/bosses/OrderSpike.svelte';
import DeliCounter from './scenes/DeliCounter.svelte';
import StalledHourglass from './bosses/StalledHourglass.svelte';
import SpinGlass from './fx/bosses/SpinGlass.svelte';
import SandPuff from './fx/bosses/SandPuff.svelte';
import WaitingRoom from './scenes/WaitingRoom.svelte';
import EarlyHerald from './bosses/EarlyHerald.svelte';
import SoundCurl from './fx/bosses/SoundCurl.svelte';
import HeraldRing from './fx/bosses/HeraldRing.svelte';
import TownSquare from './scenes/TownSquare.svelte';
import CrookedScale from './bosses/CrookedScale.svelte';
import TileToss from './fx/bosses/TileToss.svelte';
import TiltBurst from './fx/bosses/TiltBurst.svelte';
import AssayOffice from './scenes/AssayOffice.svelte';
import OverwoundWatch from './bosses/OverwoundWatch.svelte';
import Mainspring from './fx/bosses/Mainspring.svelte';
import CogBurst from './fx/bosses/CogBurst.svelte';
import WatchmakersBench from './scenes/WatchmakersBench.svelte';
import StubbornSwitchman from './bosses/StubbornSwitchman.svelte';
import SignalLamp from './fx/bosses/SignalLamp.svelte';
import BufferStop from './fx/bosses/BufferStop.svelte';
import RailYard from './scenes/RailYard.svelte';

/** A travelling attack: what flies, what shows where it lands, and how it moves. */
export interface AttackFx {
  projectile: Component<{ size?: number }>;
  impact: Component<{ size?: number }>;
  /** Flight time (ms). */
  flightMs: number;
  /** Arc height as a share of the distance (0 = straight). */
  arc: number;
  /** Turns of spin during the flight. */
  spin: number;
}

export interface ArenaTheme {
  id: string;
  scene: Component<{ mode?: 'light' | 'dark' }>;
  /** Solid fallback color behind the scene (and what text contrast is checked against). */
  base: { light: string; dark: string };
}

export interface BossArt {
  spec: BossArtSpec;
  component: Component<{ frame?: string; size?: number }>;
  attack: AttackFx;
  arena: ArenaTheme;
}

/** Inkling's own attack, the same in every fight: a flung drop of ink that bursts into a star. */
export const PLAYER_ATTACK: AttackFx = { projectile: InkBlot, impact: StarImpact, flightMs: 420, arc: 0.12, spin: 0 };

const PLAIN: ArenaTheme = { id: 'plain', scene: PlainArena, base: { light: '#f3ead6', dark: '#2c2934' } };

export const BOSS_ART: Record<string, BossArt> = {
  [PHANTOM_FINE.id]: {
    spec: PHANTOM_FINE,
    component: PhantomFine,
    attack: { projectile: FineNotice, impact: InkSplat, flightMs: 480, arc: 0.22, spin: -2 },
    arena: { id: 'due-date-desert', scene: DueDateDesert, base: { light: DESERT.light.sky, dark: DESERT.dark.sky } },
  },
  [RONIN.id]: {
    spec: RONIN,
    component: Ronin,
    // The quick draw: fast and flat, no spin.
    attack: { projectile: SlashWave, impact: SlashCut, flightMs: 300, arc: 0, spin: 0 },
    arena: { id: 'rain-station', scene: RainStation, base: { light: RAIN.light.sky, dark: RAIN.dark.sky } },
  },
  [KNOTMONGER.id]: {
    spec: KNOTMONGER,
    component: Knotmonger,
    attack: { projectile: KnotBall, impact: NoodleWrap, flightMs: 520, arc: 0.3, spin: 1.5 },
    arena: { id: 'noodle-mill', scene: NoodleMill, base: { light: MILL.light.wall, dark: MILL.dark.wall } },
  },
  [FOLIO.id]: {
    spec: FOLIO,
    component: Folio,
    attack: { projectile: Bookmark, impact: PaperBurst, flightMs: 460, arc: 0.18, spin: 2 },
    arena: { id: 'reading-room', scene: ReadingRoom, base: { light: ROOM.light.wall, dark: ROOM.dark.wall } },
  },
  [SNUFFER.id]: {
    spec: SNUFFER,
    component: Snuffer,
    attack: { projectile: AlarmClock, impact: SmokePuff, flightMs: 480, arc: 0.25, spin: 1 },
    arena: { id: 'all-night-cafe', scene: AllNightCafe, base: { light: CAFE.light.wall, dark: CAFE.dark.wall } },
  },
  [PORTER.id]: {
    spec: PORTER,
    component: Porter,
    attack: { projectile: TapeCoil, impact: HatboxDrop, flightMs: 520, arc: 0.45, spin: 2 },
    arena: { id: 'grand-lobby', scene: GrandLobby, base: { light: LOBBY.light.wall, dark: LOBBY.dark.wall } },
  },
  [LATCH.id]: {
    spec: LATCH,
    component: Latch,
    attack: { projectile: KnockerRing, impact: BellDing, flightMs: 470, arc: 0.2, spin: 1 },
    arena: { id: 'revolving-theatre', scene: RevolvingTheatre, base: { light: THEATRE.light.wall, dark: THEATRE.dark.wall } },
  },
  [CLERK.id]: {
    spec: CLERK,
    component: Clerk,
    attack: { projectile: GiantKey, impact: JammedLock, flightMs: 500, arc: 0.15, spin: 1.25 },
    arena: { id: 'locker-hall', scene: LockerHall, base: { light: LOCKERS.light.wall, dark: LOCKERS.dark.wall } },
  },
  [TWINS.id]: {
    spec: TWINS,
    component: Twins,
    attack: { projectile: PairedTickets, impact: JamSpark, flightMs: 440, arc: 0.12, spin: 0.5 },
    arena: { id: 'ghost-station', scene: GhostStation, base: { light: STATION.light.wall, dark: STATION.dark.wall } },
  },
  [METRONOME.id]: {
    spec: METRONOME,
    component: Metronome,
    attack: { projectile: ShortSpring, impact: BoingBurst, flightMs: 380, arc: 0.1, spin: 3 },
    arena: { id: 'dispatch-office', scene: DispatchOffice, base: { light: DISPATCH.light.wall, dark: DISPATCH.dark.wall } },
  },
  [ARCHIVIST.id]: {
    spec: ARCHIVIST,
    component: Archivist,
    attack: { projectile: InkStamp, impact: RedBlot, flightMs: 500, arc: 0.2, spin: 1.5 },
    arena: { id: 'records-office', scene: RecordsOffice, base: { light: RECORDS.light.wall, dark: RECORDS.dark.wall } },
  },
  [MAGICIAN.id]: {
    spec: MAGICIAN,
    component: Magician,
    attack: { projectile: KeyRibbon, impact: KeyScatter, flightMs: 480, arc: 0.3, spin: 1 },
    arena: { id: 'prop-room', scene: PropRoom, base: { light: PROPS.light.wall, dark: PROPS.dark.wall } },
  },
  [ABACUS.id]: {
    spec: ABACUS,
    component: Abacus,
    attack: { projectile: BeadPair, impact: SignFlip, flightMs: 440, arc: 0.1, spin: 0.5 },
    arena: { id: 'counting-house', scene: CountingHouse, base: { light: COUNTING.light.wall, dark: COUNTING.dark.wall } },
  },
  [PROOFREADER.id]: {
    spec: PROOFREADER,
    component: Proofreader,
    attack: { projectile: ProofMark, impact: MarkedUp, flightMs: 420, arc: 0.1, spin: 0 },
    arena: { id: 'letterpress-shop', scene: LetterpressShop, base: { light: PRESS.light.wall, dark: PRESS.dark.wall } },
  },
  [ATTENDANT.id]: {
    spec: ATTENDANT,
    component: Attendant,
    attack: { projectile: EmptyHanger, impact: PunchHoles, flightMs: 480, arc: 0.25, spin: 2 },
    arena: { id: 'coat-check', scene: CoatCheck, base: { light: COAT.light.wall, dark: COAT.dark.wall } },
  },
  [CONJURER.id]: {
    spec: CONJURER,
    component: Conjurer,
    attack: { projectile: SwapTrunk, impact: DustPuff, flightMs: 500, arc: 0.35, spin: 1.5 },
    arena: { id: 'single-stage', scene: SingleStage, base: { light: STAGE.light.wall, dark: STAGE.dark.wall } },
  },
  [COMMENT_CLERK.id]: {
    spec: COMMENT_CLERK,
    component: CommentClerk,
    attack: { projectile: TagNote, impact: NoteStuffed, flightMs: 470, arc: 0.2, spin: 1 },
    arena: { id: 'left-luggage-room', scene: LeftLuggageRoom, base: { light: LUGGAGE.light.wall, dark: LUGGAGE.dark.wall } },
  },
  [CARD_ARCHIVIST.id]: {
    spec: CARD_ARCHIVIST,
    component: CardCabinet,
    attack: { projectile: QuestionCard, impact: DrawerSlam, flightMs: 450, arc: 0.15, spin: 2 },
    arena: { id: 'card-catalogue-hall', scene: CardCatalogueHall, base: { light: CARDS.light.wall, dark: CARDS.dark.wall } },
  },
  [NESTING_BUTLER.id]: {
    spec: NESTING_BUTLER,
    component: NestingButlerArt,
    attack: { projectile: NestedCoat, impact: HooksBare, flightMs: 500, arc: 0.3, spin: 1.5 },
    arena: { id: 'doormans-hall', scene: DoormansHall, base: { light: HALL.light.wall, dark: HALL.dark.wall } },
  },
  // The React bosses.
  [DOUBLE_TICKET.id]: {
    spec: DOUBLE_TICKET,
    component: DoubleTicket,
    attack: { projectile: TicketPair, impact: OrderSpike, flightMs: 440, arc: 0.25, spin: 1.5 },
    arena: { id: 'deli-counter', scene: DeliCounter, base: { light: DELI.light.wall, dark: DELI.dark.wall } },
  },
  [STALLED_HOURGLASS.id]: {
    spec: STALLED_HOURGLASS,
    component: StalledHourglass,
    // The hourglass tumbles slowly: a long, high arc with lots of spin.
    attack: { projectile: SpinGlass, impact: SandPuff, flightMs: 560, arc: 0.4, spin: 3 },
    arena: { id: 'waiting-room', scene: WaitingRoom, base: { light: WAITING.light.wall, dark: WAITING.dark.wall } },
  },
  [EARLY_HERALD.id]: {
    spec: EARLY_HERALD,
    component: EarlyHerald,
    // Sound travels fast and flat.
    attack: { projectile: SoundCurl, impact: HeraldRing, flightMs: 340, arc: 0, spin: 0 },
    arena: { id: 'town-square', scene: TownSquare, base: { light: SQUARE.light.sky, dark: SQUARE.dark.sky } },
  },
  // The Rust bosses.
  [CROOKED_SCALE.id]: {
    spec: CROOKED_SCALE,
    component: CrookedScale,
    attack: { projectile: TileToss, impact: TiltBurst, flightMs: 460, arc: 0.2, spin: 1.5 },
    arena: { id: 'assay-office', scene: AssayOffice, base: { light: ASSAY.light.wall, dark: ASSAY.dark.wall } },
  },
  [OVERWOUND_WATCH.id]: {
    spec: OVERWOUND_WATCH,
    component: OverwoundWatch,
    attack: { projectile: Mainspring, impact: CogBurst, flightMs: 420, arc: 0.15, spin: 2.5 },
    arena: { id: 'watchmakers-bench', scene: WatchmakersBench, base: { light: BENCH.light.wall, dark: BENCH.dark.wall } },
  },
  [STUBBORN_SWITCHMAN.id]: {
    spec: STUBBORN_SWITCHMAN,
    component: StubbornSwitchman,
    attack: { projectile: SignalLamp, impact: BufferStop, flightMs: 480, arc: 0.3, spin: 1 },
    arena: { id: 'rail-yard', scene: RailYard, base: { light: YARD.light.sky, dark: YARD.dark.sky } },
  },
  [GENERIC_BOSS.id]: {
    spec: GENERIC_BOSS,
    component: GenericBoss,
    attack: { projectile: InkBlot, impact: StarImpact, flightMs: 450, arc: 0.15, spin: 0 },
    arena: PLAIN,
  },
};

export const artFor = (key: string | undefined): BossArt => (key && BOSS_ART[key]) || BOSS_ART.generic;
