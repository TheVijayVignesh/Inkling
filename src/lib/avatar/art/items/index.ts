// Item art registry: catalogue id → component. Every component draws in its slot's local coordinates (../rig.ts) and
// takes no props. A later per-pose tweak would add a `pose` prop here and in Character.svelte.
import type { Component } from 'svelte';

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
import Eyes3D from './eyes-3d.svelte';
import EyesGoggles from './eyes-goggles.svelte';
import EyesHeart from './eyes-heart.svelte';
import EyesPatch from './eyes-patch.svelte';
import GlovesGarden from './gloves-garden.svelte';
import GlovesGold from './gloves-gold.svelte';
import GlovesLab from './gloves-lab.svelte';
import HatBeret from './hat-beret.svelte';
import HatDeerstalker from './hat-deerstalker.svelte';
import HatFlower from './hat-flower.svelte';
import HatLaurel from './hat-laurel.svelte';
import HatParty from './hat-party.svelte';
import HatTophat from './hat-tophat.svelte';
import HatTricorn from './hat-tricorn.svelte';
import HatWizard from './hat-wizard.svelte';
import HeldBalloon from './held-balloon.svelte';
import HeldBook from './held-book.svelte';
import HeldDuck from './held-duck.svelte';
import HeldLantern from './held-lantern.svelte';
import HeldNet from './held-net.svelte';
import HeldSpyglass from './held-spyglass.svelte';
import HeldUmbrella from './held-umbrella.svelte';
import HeldWand from './held-wand.svelte';
import HeldWrench from './held-wrench.svelte';
import NeckLei from './neck-lei.svelte';
import NeckMedal from './neck-medal.svelte';
import NeckPendant from './neck-pendant.svelte';
import NeckTie from './neck-tie.svelte';
import ShoesCowboy from './shoes-cowboy.svelte';
import ShoesRain from './shoes-rain.svelte';
import ShoesSlippers from './shoes-slippers.svelte';
import ShoesWinged from './shoes-winged.svelte';

export const ITEM_ART: Record<string, Component> = {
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
  'eyes-3d': Eyes3D,
  'eyes-goggles': EyesGoggles,
  'eyes-heart': EyesHeart,
  'eyes-patch': EyesPatch,
  'gloves-garden': GlovesGarden,
  'gloves-gold': GlovesGold,
  'gloves-lab': GlovesLab,
  'hat-beret': HatBeret,
  'hat-deerstalker': HatDeerstalker,
  'hat-flower': HatFlower,
  'hat-laurel': HatLaurel,
  'hat-party': HatParty,
  'hat-tophat': HatTophat,
  'hat-tricorn': HatTricorn,
  'hat-wizard': HatWizard,
  'held-balloon': HeldBalloon,
  'held-book': HeldBook,
  'held-duck': HeldDuck,
  'held-lantern': HeldLantern,
  'held-net': HeldNet,
  'held-spyglass': HeldSpyglass,
  'held-umbrella': HeldUmbrella,
  'held-wand': HeldWand,
  'held-wrench': HeldWrench,
  'neck-lei': NeckLei,
  'neck-medal': NeckMedal,
  'neck-pendant': NeckPendant,
  'neck-tie': NeckTie,
  'shoes-cowboy': ShoesCowboy,
  'shoes-rain': ShoesRain,
  'shoes-slippers': ShoesSlippers,
  'shoes-winged': ShoesWinged,
};
