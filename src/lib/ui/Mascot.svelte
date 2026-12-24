<script lang="ts">
  // The learner's character wherever the mascot appears: Inkling (the ink-drop mascot, v3) or Shadow (the silhouette
  // fighter), in the outfit worn in the Wardrobe. Both are decorative (aria-hidden); the screens say the same in text.
  // `character` and `outfit` override the saved choice (the Wardrobe previews either character); `frame` and `flare`
  // are Shadow's attack playback (the boss fight). `portrait` stands the character in its worn scene and frame (portrait
  // slots, bought in the Market) when it wears either; the character keeps its `size` and the portrait grows around it.
  import type { MascotPose } from '../home/model';
  import Character from '../avatar/art/Character.svelte';
  import Shadow from '../avatar/shadow/Shadow.svelte';
  import type { Outfit } from '../avatar/catalog';
  import type { ShadowOutfit } from '../avatar/shadow/catalog';
  import type { ShadowPose } from '../avatar/shadow/rig';
  import { wardrobe } from '../avatar/wardrobe.svelte';
  import Portrait from '../avatar/art/portrait/Portrait.svelte';
  import type { Character as CharacterId } from '../avatar/wardrobe';

  let {
    pose = 'idle',
    size = 96,
    character,
    outfit,
    frame,
    flare = false,
    portrait = false,
    scenery = true,
  }: {
    pose?: MascotPose;
    size?: number;
    character?: CharacterId;
    outfit?: Outfit | ShadowOutfit;
    frame?: ShadowPose;
    flare?: boolean;
    portrait?: boolean;
    /** False where the page is the scene (the boss arena): a mount's own backdrop is left out. */
    scenery?: boolean;
  } = $props();

  wardrobe.ensure();
  const who = $derived(character ?? wardrobe.active);
  const worn = $derived(outfit ?? wardrobe.state.equipped[who]);
  /** Scene and frame worn by the shown character (both characters' outfits carry them). */
  const scene = $derived(portrait ? (worn as Outfit).scene : undefined);
  const border = $derived(portrait ? (worn as Outfit).frame : undefined);
  /** The Wardrobe's proportion: the character is 0.78 of the portrait's width. */
  const PORTRAIT_SCALE = 0.78;
</script>

{#snippet who_()}
  {#if who === 'shadow'}
    <Shadow {pose} {size} outfit={worn as ShadowOutfit} {frame} {flare} {scenery} />
  {:else}
    <Character {pose} {size} outfit={worn as Outfit} />
  {/if}
{/snippet}

{#if scene || border}
  <Portrait {scene} frame={border} width={Math.round(size / PORTRAIT_SCALE)}>{@render who_()}</Portrait>
{:else}
  {@render who_()}
{/if}
