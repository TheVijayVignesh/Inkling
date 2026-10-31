<script lang="ts">
  // A portrait: the scene behind, the character standing on its floor, the frame over the edge. 4:5 box (160 × 200
  // art units). Used by the Wardrobe preview, its tiles and cards. Without a scene or frame it is just the character.
  import type { Snippet } from 'svelte';
  import Scene from './Scene.svelte';
  import Frame from './Frame.svelte';

  let { scene, frame, width, children }: { scene?: string; frame?: string; width: number; children: Snippet } = $props();
  const uid = $props.id();
</script>

<div class="portrait" class:scened={!!scene} class:framed={!!scene || !!frame} style:width="{width}px" style:height="{(width * 200) / 160}px" data-scene={scene} data-frame={frame}>
  {#if scene}<svg class="layer" viewBox="0 0 160 200" aria-hidden="true"><Scene id={scene} uid="{uid}-s" /></svg>{/if}
  <div class="who">{@render children()}</div>
  {#if frame}<svg class="layer top" viewBox="0 0 160 200" aria-hidden="true"><Frame id={frame} /></svg>{/if}
</div>

<style>
  .portrait {
    position: relative;
    flex: none;
    display: flex;
    justify-content: center;
    align-items: flex-end;
  }
  .portrait.framed {
    overflow: hidden;
    border-radius: 4px;
  }
  /* The scene is the backdrop: no dark-mode spotlight disc on top of it. */
  .scened :global(.mascot) {
    background: none !important;
  }
  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .top {
    z-index: 2;
    pointer-events: none;
  }
  .who {
    position: relative;
    z-index: 1;
    /* The character's ground line (y 171 of 180) meets the scene floor (y 182 of 200). */
    margin-bottom: 4%;
    display: flex;
    justify-content: center;
  }
</style>
