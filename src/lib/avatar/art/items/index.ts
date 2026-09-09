// Item art registry: catalogue id → component. Every component draws in its slot's local coordinates (../rig.ts) and
// takes no props. A later per-pose tweak would add a `pose` prop here and in Character.svelte.
import type { Component } from 'svelte';
import type { ItemId } from '../../catalog';
import HatNewsboy from './hat-newsboy.svelte';
import HatPropeller from './hat-propeller.svelte';
import HatCrown from './hat-crown.svelte';
import EyesSpectacles from './eyes-spectacles.svelte';
import EyesMonocle from './eyes-monocle.svelte';
import EyesStars from './eyes-stars.svelte';
import NeckPolka from './neck-polka.svelte';
import NeckStripes from './neck-stripes.svelte';
import NeckScarf from './neck-scarf.svelte';
import GlovesStriped from './gloves-striped.svelte';
import GlovesStars from './gloves-stars.svelte';
import GlovesBoxing from './gloves-boxing.svelte';
import ShoesSpats from './shoes-spats.svelte';
import ShoesHightops from './shoes-hightops.svelte';
import ShoesSkates from './shoes-skates.svelte';
import HeldPencil from './held-pencil.svelte';
import HeldMagnifier from './held-magnifier.svelte';
import HeldQuill from './held-quill.svelte';

export const ITEM_ART: Record<ItemId, Component> = {
  'hat-newsboy': HatNewsboy,
  'hat-propeller': HatPropeller,
  'hat-crown': HatCrown,
  'eyes-spectacles': EyesSpectacles,
  'eyes-monocle': EyesMonocle,
  'eyes-stars': EyesStars,
  'neck-polka': NeckPolka,
  'neck-stripes': NeckStripes,
  'neck-scarf': NeckScarf,
  'gloves-striped': GlovesStriped,
  'gloves-stars': GlovesStars,
  'gloves-boxing': GlovesBoxing,
  'shoes-spats': ShoesSpats,
  'shoes-hightops': ShoesHightops,
  'shoes-skates': ShoesSkates,
  'held-pencil': HeldPencil,
  'held-magnifier': HeldMagnifier,
  'held-quill': HeldQuill,
};
