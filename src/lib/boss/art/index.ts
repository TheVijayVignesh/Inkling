// Boss artwork registry: each boss names its art (Issue.art); the art pairs a component that draws a named frame
// with its animation timing. New bosses add a component + spec here; bosses without art get the generic one.
import type { Component } from 'svelte';
import type { BossArtSpec } from './anim';
import { GENERIC_BOSS, PHANTOM_FINE } from './specs';
import PhantomFine from './PhantomFine.svelte';
import GenericBoss from './GenericBoss.svelte';

export interface BossArt {
  spec: BossArtSpec;
  component: Component<{ frame?: string; size?: number }>;
}

export const BOSS_ART: Record<string, BossArt> = {
  [PHANTOM_FINE.id]: { spec: PHANTOM_FINE, component: PhantomFine },
  [GENERIC_BOSS.id]: { spec: GENERIC_BOSS, component: GenericBoss },
};

export const artFor = (key: string | undefined): BossArt => (key && BOSS_ART[key]) || BOSS_ART.generic;
