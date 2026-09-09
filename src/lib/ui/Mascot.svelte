<script lang="ts">
  // The learner's character wherever the mascot appears: Inkling (the ink-drop mascot, v3) or Shadow (the silhouette
  // fighter), in the outfit worn in the Wardrobe. Both are decorative (aria-hidden); the screens say the same in text.
  // `character` and `outfit` override the saved choice (the Wardrobe previews either character); `frame` and `flare`
  // are Shadow's attack playback (the boss fight).
  import type { MascotPose } from '../home/model';
  import Character from '../avatar/art/Character.svelte';
  import Shadow from '../avatar/shadow/Shadow.svelte';
  import type { Outfit } from '../avatar/catalog';
  import type { ShadowOutfit } from '../avatar/shadow/catalog';
  import type { ShadowPose } from '../avatar/shadow/rig';
  import { wardrobe } from '../avatar/wardrobe.svelte';
  import type { Character as CharacterId } from '../avatar/wardrobe';

  let {
    pose = 'idle',
    size = 96,
    character,
    outfit,
    frame,
    flare = false,
  }: {
    pose?: MascotPose;
    size?: number;
    character?: CharacterId;
    outfit?: Outfit | ShadowOutfit;
    frame?: ShadowPose;
    flare?: boolean;
  } = $props();

  wardrobe.ensure();
  const who = $derived(character ?? wardrobe.active);
  const worn = $derived(outfit ?? wardrobe.state.equipped[who]);
</script>

{#if who === 'shadow'}
  <Shadow {pose} {size} outfit={worn as ShadowOutfit} {frame} {flare} />
{:else}
  <Character {pose} {size} outfit={worn as Outfit} />
{/if}
