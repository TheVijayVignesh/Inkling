// Shadow art registry: catalogue id → component. Gear components take `{ part, side }` and draw only on the body
// parts they cover; weapons take `{ grip }` and draw in weapon-local coordinates (../rig.ts).
import type { Component } from 'svelte';
import type { Part, Side } from '../rig';
import DragonHelm from './dragon-helm.svelte';
import DragonArmour from './dragon-armour.svelte';
import DragonGauntlets from './dragon-gauntlets.svelte';
import DragonBoots from './dragon-boots.svelte';
import DevilHelm from './devil-helm.svelte';
import DevilArmour from './devil-armour.svelte';
import DevilGauntlets from './devil-gauntlets.svelte';
import DevilBoots from './devil-boots.svelte';
import WukongCirclet from './wukong-circlet.svelte';
import WukongArmour from './wukong-armour.svelte';
import WukongGauntlets from './wukong-gauntlets.svelte';
import WukongBoots from './wukong-boots.svelte';
import NinjaHood from './ninja-hood.svelte';
import NinjaArmour from './ninja-armour.svelte';
import NinjaGauntlets from './ninja-gauntlets.svelte';
import NinjaBoots from './ninja-boots.svelte';
import Sword from './sword.svelte';
import Daggers from './daggers.svelte';
import Staff from './staff.svelte';
import Hammer from './hammer.svelte';
import Halberd from './halberd.svelte';
import Scythe from './scythe.svelte';

export const GEAR_ART: Record<string, Component<{ part: Part; side: Side }>> = {
  'dragon-helm': DragonHelm,
  'dragon-armour': DragonArmour,
  'dragon-gauntlets': DragonGauntlets,
  'dragon-boots': DragonBoots,
  'devil-helm': DevilHelm,
  'devil-armour': DevilArmour,
  'devil-gauntlets': DevilGauntlets,
  'devil-boots': DevilBoots,
  'wukong-helm': WukongCirclet,
  'wukong-armour': WukongArmour,
  'wukong-gauntlets': WukongGauntlets,
  'wukong-boots': WukongBoots,
  'ninja-helm': NinjaHood,
  'ninja-armour': NinjaArmour,
  'ninja-gauntlets': NinjaGauntlets,
  'ninja-boots': NinjaBoots,
};

export const WEAPON_ART: Record<string, Component<{ grip?: 'main' | 'off' }>> = {
  sword: Sword,
  daggers: Daggers,
  staff: Staff,
  hammer: Hammer,
  halberd: Halberd,
  scythe: Scythe,
};
