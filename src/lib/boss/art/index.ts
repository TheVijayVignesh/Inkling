// Boss artwork registry: each boss names its art (Issue.art). An entry pairs the character (a component that draws
// a named frame, plus its animation timing) with the boss's own attack effects (projectile + impact) and its arena
// scene. New bosses add components + a spec here; bosses without art get the generic character and plain arena.
import type { Component } from 'svelte';
import type { BossArtSpec } from './anim';
import { GENERIC_BOSS, PHANTOM_FINE } from './specs';
import PhantomFine from './PhantomFine.svelte';
import GenericBoss from './GenericBoss.svelte';
import InkBlot from './fx/InkBlot.svelte';
import StarImpact from './fx/StarImpact.svelte';
import FineNotice from './fx/FineNotice.svelte';
import InkSplat from './fx/InkSplat.svelte';
import DueDateDesert from './scenes/DueDateDesert.svelte';
import { DESERT } from './scenes/desert';
import PlainArena from './scenes/PlainArena.svelte';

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
  [GENERIC_BOSS.id]: {
    spec: GENERIC_BOSS,
    component: GenericBoss,
    attack: { projectile: InkBlot, impact: StarImpact, flightMs: 450, arc: 0.15, spin: 0 },
    arena: PLAIN,
  },
};

export const artFor = (key: string | undefined): BossArt => (key && BOSS_ART[key]) || BOSS_ART.generic;
