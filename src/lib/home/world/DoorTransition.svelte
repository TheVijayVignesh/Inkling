<script lang="ts">
  // The door between the map and a track page. Lives above the router (App.svelte), so the page can open and lay out
  // behind it. It mounts the moment an island is chosen and follows the map's camera (travel.ts, same start time,
  // same frame clock): laid exactly over the door drawn on the landmark, it fades in while that door is still small
  // and crisp, the wall round it takes over from the landmark as the camera nears, and at the end of the travel it
  // fills the screen. Then the route changes behind the closed door, a beat, the latch lets go, the door opens slowly
  // and with weight, and the view walks through the doorway onto the page. A click or any key skips to the page.
  // Decorative (aria-hidden); the page's own heading takes focus as on any route change.
  import { onMount, untrack } from 'svelte';
  import DoorArt from './DoorArt.svelte';
  import { doorway, type DoorVisit } from './doorway.svelte';
  import { DESIGN_W, DOOR_MS, DOORS, openingPath, openingRect, surround, throughScale } from './doors';
  import { travelAt } from './travel';

  let { visit }: { visit: DoorVisit } = $props();
  const spec = $derived(DOORS[visit.id]);
  const tr = $derived(visit.travel);
  const pace = $derived(tr?.pace ?? 1);

  // The window size the travel was worked out for (the layer is keyed per visit), then the window's own on resize.
  let W = $state(untrack(() => visit.travel?.W) ?? (typeof innerWidth === 'number' ? innerWidth : 1280));
  let H = $state(untrack(() => visit.travel?.H) ?? (typeof innerHeight === 'number' ? innerHeight : 800));
  let phase = $state<'travel' | 'shut' | 'latch' | 'open'>('travel');
  let through = $state(false);
  const o = $derived(openingRect(spec, W, H));
  const u = $derived(H / 100);
  const dh = $derived(DESIGN_W / spec.aspect);
  const two = $derived(spec.motion === 'swing' || spec.motion === 'slide');
  const front = $derived(visit.id === 'react');
  const ring = $derived(surround(visit.id, o));
  const hole = $derived(openingPath(spec, o));
  // Far enough that the doorway holds the screen well before the end of the walk (swung leaves stand along the jambs,
  // so a little further for them): nothing of the wall is left to fade.
  const push = $derived(throughScale(spec, o, W, H) * (spec.motion === 'slide' || spec.motion === 'rise' ? 1.35 : 1.6));
  const ms = (n: number) => `${Math.round(n / pace)}ms`;

  let sceneEl: HTMLDivElement;
  let doorEls: Element[] = $state([]);
  let wallEl: SVGSVGElement;

  const wait = (n: number) => new Promise<void>((r) => setTimeout(r, n / pace));
  const frame = () => new Promise<number>((r) => requestAnimationFrame(r));

  let gone = false;
  let opened = false;
  function go() {
    if (opened) return;
    opened = true;
    location.hash = visit.href;
  }
  function end() {
    if (gone) return;
    gone = true;
    doorway.finish();
  }

  /** The track page is mounted and laid out behind the door: the map is gone, a heading is there, no loading panel, fonts in. */
  async function pageReady() {
    const t0 = performance.now();
    while (performance.now() - t0 < DOOR_MS.maxWait) {
      await frame();
      const map = document.querySelector('[data-testid="mainland-map"]');
      const h1 = document.querySelector('main h1');
      if (!map && h1 && !document.querySelector('.route-loading')) break;
    }
    await document.fonts?.ready;
    await frame();
    await frame();
  }

  const fade = (els: Element[], a: number) => {
    for (const el of els) {
      const st = (el as HTMLElement).style;
      st.opacity = a >= 1 ? '1' : a.toFixed(3);
      st.visibility = a <= 0 ? 'hidden' : 'visible';
    }
  };

  /** Follow the map's camera until it arrives (resolves at the end of the travel, or at once without one). */
  function follow(): Promise<void> {
    const t = tr;
    if (!t) return wait(200);
    return new Promise((done) => {
      const step = (now: number) => {
        if (gone) return done();
        const at = travelAt(t, now);
        if (at.t >= 1) {
          sceneEl.style.transform = '';
          fade(doorEls.filter(Boolean), 1);
          fade([wallEl], 1);
          return done();
        }
        sceneEl.style.transform = `translate(${at.o.x}px, ${at.o.y}px) scale(${at.o.k})`;
        fade(doorEls.filter(Boolean), at.door);
        fade([wallEl], at.wall);
        requestAnimationFrame(step);
      };
      step(performance.now());
    });
  }

  onMount(() => {
    const skip = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      go();
      end();
    };
    const resize = () => {
      W = innerWidth;
      H = innerHeight;
    };
    addEventListener('resize', resize);
    const arm = setTimeout(() => {
      addEventListener('pointerdown', skip, true);
      addEventListener('keydown', skip, true);
    });
    (async () => {
      await follow();
      if (gone) return;
      // Arrived: the door fills the screen. Open the page behind it, hold the beat, let the latch go, open.
      phase = 'shut';
      const t = performance.now();
      go();
      await pageReady();
      if (gone) return;
      const hold = (DOOR_MS.beat - DOOR_MS.latch) / pace - (performance.now() - t);
      if (hold > 0) await new Promise((r) => setTimeout(r, hold));
      phase = 'latch';
      await wait(DOOR_MS.latch);
      phase = 'open';
      await wait(DOOR_MS.throughAt);
      through = true;
      await wait(DOOR_MS.through + 30);
      end();
    })();
    return () => {
      clearTimeout(arm);
      removeEventListener('resize', resize);
      removeEventListener('pointerdown', skip, true);
      removeEventListener('keydown', skip, true);
      go();
    };
  });
</script>

{#snippet leaves()}
  {#if two}
    {#each ['left', 'right'] as const as side (side)}
      <div class="leaf {side}">
        <svg viewBox="0 0 300 {dh}" preserveAspectRatio="none" width="100%" height="100%" overflow={visit.id === 'js' ? 'visible' : 'hidden'}><DoorArt id={visit.id} part={side} h={dh} /></svg>
        <i class="shade"></i>
      </div>
    {/each}
  {:else}
    <div class="leaf single">
      <svg viewBox="0 0 600 {dh}" preserveAspectRatio="none" width="100%" height="100%" overflow="hidden"><DoorArt id={visit.id} part="single" h={dh} /></svg>
      <i class="shade"></i>
    </div>
  {/if}
{/snippet}

<div
  class="door-layer {spec.motion}"
  class:follow={!!tr}
  data-door={visit.id}
  data-phase={phase}
  class:through
  aria-hidden="true"
  data-testid="door-layer"
  style="--open:{ms(DOOR_MS.open)};--latch:{ms(DOOR_MS.latch)};--through:{ms(DOOR_MS.through)};--push:{push.toFixed(3)}"
>
  <div class="scene" bind:this={sceneEl}>
    <div class="push" style="transform-origin:{o.x + o.w / 2}px {o.y + o.h / 2}px">
      <div class="opening" bind:this={doorEls[0]} style="left:{o.x}px;top:{o.y}px;width:{o.w}px;height:{o.h}px;perspective:{o.w * 2.2}px">
        {#if visit.id === 'svelte'}<div class="spill light"></div>{/if}
        {#if visit.id === 'rust'}<div class="spill fire"></div>{/if}
        {#if !front}{@render leaves()}{/if}
      </div>
      <svg class="wall" bind:this={wallEl} width={W} height={H} viewBox="0 0 {W} {H}">
        <defs>
          <DoorArt id={visit.id} part="pattern" {u} />
        </defs>
        <!-- The wall reaches far past the screen: while the layer is still shrunk (following the camera in), it must
             cover the whole view, not a screen-sized patch of it. -->
        <path d="M{-4 * W} {-4 * H} H{5 * W} V{5 * H} H{-4 * W} Z {hole}" fill-rule="evenodd" fill="url(#dw-{visit.id})" />
      </svg>
      <svg class="frame" bind:this={doorEls[1]} width={W} height={H} viewBox="0 0 {W} {H}">
        {#if ring}
          <path d={ring.ring} fill={ring.fill} fill-rule="evenodd" stroke="#111" stroke-width={o.h * 0.02} stroke-linejoin="round" />
          <path d={ring.joints} fill="none" stroke="#111" stroke-width={ring.jointW} opacity=".55" />
        {/if}
        <path d={hole} fill="none" stroke="#111" stroke-width={u * 3.2} stroke-linejoin="round" />
        <path d={hole} fill="none" stroke={spec.trim} stroke-width={u * 1.6} stroke-linejoin="round" />
      </svg>
      {#if front}
        <div class="opening front" bind:this={doorEls[2]} style="left:{o.x}px;top:{o.y}px;width:{o.w}px;height:{o.h}px">
          {@render leaves()}
          <div class="rail"></div>
        </div>
      {/if}
      <div class="bits" bind:this={doorEls[3]} style="left:{o.x}px;top:{o.y}px;width:{o.w}px;height:{o.h}px">
        {#each Array.from({ length: 14 }, (_, i) => i) as i (i)}
          <i style="--i:{i};--x:{(i * 37) % 100}%;--d:{(i * 53) % 400}ms"></i>
        {/each}
      </div>
    </div>
  </div>
</div>

<style>
  .door-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    overflow: hidden;
    pointer-events: auto;
    cursor: pointer;
  }
  .scene {
    position: absolute;
    inset: 0;
    transform-origin: 0 0;
  }
  /* Without a travel to follow (another caller), the door simply settles in over the page. */
  .door-layer:not(.follow) .scene {
    animation: appear 0.2s ease-out both;
  }
  @keyframes appear {
    from {
      opacity: 0;
      transform: scale(1.06);
    }
  }
  /* Following the travel: hidden until the door is big enough to take over (travelAt sets the fades). */
  .follow[data-phase='travel'] .opening,
  .follow[data-phase='travel'] .frame,
  .follow[data-phase='travel'] .bits,
  .follow[data-phase='travel'] .wall {
    opacity: 0;
    visibility: hidden;
  }
  .push {
    position: absolute;
    inset: 0;
  }
  .through .push {
    animation: walk var(--through) cubic-bezier(0.45, 0, 0.7, 0.85) forwards;
  }
  @keyframes walk {
    92% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: scale(var(--push));
    }
  }
  .wall,
  .frame {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  .opening,
  .bits {
    position: absolute;
  }
  .opening {
    transform-style: preserve-3d;
  }
  .leaf {
    position: absolute;
    top: 0;
    height: 100%;
    backface-visibility: hidden;
  }
  .leaf svg {
    display: block;
  }
  .leaf.left {
    left: 0;
    width: 50%;
    transform-origin: 0 50%;
  }
  .leaf.right {
    right: 0;
    width: 50%;
    transform-origin: 100% 50%;
  }
  .leaf.single {
    left: 0;
    width: 100%;
    transform-origin: 100% 50%;
  }
  .vault .leaf.single {
    transform-origin: 0 50%;
  }
  /* Shade on a leaf as it turns away from the light (the inside of a doorway is darker). */
  .shade {
    position: absolute;
    inset: 0;
    background: #000;
    opacity: 0;
    pointer-events: none;
  }
  .rise .shade,
  .slide .shade {
    display: none;
  }
  .vault .shade {
    border-radius: 50%;
  }

  /* ---- the beat at the closed door: a nudge, and each door's own catch letting go */
  [data-phase='latch'] .leaf {
    animation: nudge var(--latch) ease-in-out;
  }
  @keyframes nudge {
    40% {
      translate: 0 -0.35%;
    }
    100% {
      translate: 0 0;
    }
  }
  :global(.door-layer .latch) {
    transition: transform var(--latch) ease-in;
  }
  :global(.door-layer:is([data-phase='latch'], [data-phase='open']) .latch) {
    transform: rotate(-80deg);
  }

  /* ---- opening, with weight: a slow start, momentum, and a soft stop fully open */
  [data-phase='open'] .leaf,
  [data-phase='open'] .shade,
  [data-phase='open'] :global(.wheel) {
    animation-duration: var(--open);
    animation-fill-mode: forwards;
  }
  :is(.swing, .swing1, .vault)[data-phase='open'] .shade {
    animation-name: shade;
    animation-timing-function: ease-in;
  }
  @keyframes shade {
    to {
      opacity: 0.45;
    }
  }
  .swing[data-phase='open'] .leaf.left {
    animation-name: swing-l;
  }
  .swing[data-phase='open'] .leaf.right {
    animation-name: swing-r;
  }
  .swing1[data-phase='open'] .leaf.single {
    animation-name: swing-r;
  }
  .vault[data-phase='open'] .leaf.single {
    animation-name: vault-swing;
  }
  .vault[data-phase='open'] :global(.wheel) {
    animation-name: wheel;
  }
  .slide[data-phase='open'] .leaf.left {
    animation-name: slide-l;
  }
  .slide[data-phase='open'] .leaf.right {
    animation-name: slide-r;
  }
  .rise[data-phase='open'] .leaf.single {
    animation-name: rise;
  }
  @keyframes swing-l {
    0% {
      transform: rotateY(0deg);
      animation-timing-function: cubic-bezier(0.6, 0, 0.4, 1);
    }
    88% {
      transform: rotateY(104deg);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: rotateY(100deg);
    }
  }
  @keyframes swing-r {
    0% {
      transform: rotateY(0deg);
      animation-timing-function: cubic-bezier(0.6, 0, 0.4, 1);
    }
    88% {
      transform: rotateY(-104deg);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: rotateY(-100deg);
    }
  }
  /* The vault: the wheel spins the bolts back first, then the round door swings on its hinges. */
  @keyframes wheel {
    0% {
      transform: rotate(0deg);
      animation-timing-function: cubic-bezier(0.5, 0, 0.3, 1);
    }
    34%,
    100% {
      transform: rotate(220deg);
    }
  }
  @keyframes vault-swing {
    0%,
    30% {
      transform: rotateY(0deg);
      animation-timing-function: cubic-bezier(0.6, 0, 0.4, 1);
    }
    90% {
      transform: rotateY(103deg);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: rotateY(100deg);
    }
  }
  /* Barn doors roll on the rail and bump to a stop; stone slabs grind (a slow, uneven start). */
  @keyframes slide-l {
    0% {
      transform: translateX(0);
      animation-timing-function: cubic-bezier(0.55, 0, 0.35, 1);
    }
    90% {
      transform: translateX(-102%);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: translateX(-100%);
    }
  }
  @keyframes slide-r {
    0% {
      transform: translateX(0);
      animation-timing-function: cubic-bezier(0.55, 0, 0.35, 1);
    }
    90% {
      transform: translateX(102%);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: translateX(100%);
    }
  }
  [data-door='py'][data-phase='open'] .leaf.left {
    animation-name: grind-l;
  }
  [data-door='py'][data-phase='open'] .leaf.right {
    animation-name: grind-r;
  }
  @keyframes grind-l {
    0% {
      transform: translate(0, 0);
      animation-timing-function: ease-in;
    }
    10% {
      transform: translate(-3%, 0.3%);
      animation-timing-function: ease-out;
    }
    16% {
      transform: translate(-4%, 0);
      animation-timing-function: cubic-bezier(0.5, 0, 0.3, 1);
    }
    100% {
      transform: translate(-101%, 0);
    }
  }
  @keyframes grind-r {
    0% {
      transform: translate(0, 0);
      animation-timing-function: ease-in;
    }
    10% {
      transform: translate(3%, 0.3%);
      animation-timing-function: ease-out;
    }
    16% {
      transform: translate(4%, 0);
      animation-timing-function: cubic-bezier(0.5, 0, 0.3, 1);
    }
    100% {
      transform: translate(101%, 0);
    }
  }
  /* The portcullis: the chains take the weight (a small catch), then it winches up out of sight. */
  @keyframes rise {
    0% {
      transform: translateY(0);
      animation-timing-function: ease-in;
    }
    8% {
      transform: translateY(-2.5%);
      animation-timing-function: ease-out;
    }
    13% {
      transform: translateY(-2%);
      animation-timing-function: cubic-bezier(0.45, 0, 0.3, 1);
    }
    100% {
      transform: translateY(-104%);
    }
  }

  /* ---- secondary details */
  .front .rail {
    position: absolute;
    left: -70%;
    width: 240%;
    top: -7.5%;
    height: 7%;
    box-sizing: border-box;
    background: #3a3a40;
    border: max(2px, 0.6vh) solid #111;
    border-radius: 6px;
  }
  /* Light or fire showing at the seam as the latch lets go; it is gone before the gap is wide (it must not tint the page). */
  .spill {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
    /* Behind the leaves in the doorway's 3D space (same plane would let it sort in front). */
    transform: translateZ(-2px);
  }
  .light {
    background: radial-gradient(ellipse 22% 60% at 8% 55%, rgb(255 246 176 / 0.85), rgb(255 246 176 / 0) 100%);
  }
  .fire {
    background: radial-gradient(ellipse 14% 55% at 50% 58%, rgb(255 170 80 / 0.75), rgb(255 120 60 / 0) 100%);
  }
  [data-phase='latch'] .spill {
    opacity: 1;
    transition: opacity var(--latch) ease-out;
  }
  [data-phase='open'] .spill {
    animation: spill var(--open) linear forwards;
  }
  @keyframes spill {
    0% {
      opacity: 1;
    }
    12% {
      opacity: 0.8;
    }
    30%,
    100% {
      opacity: 0;
    }
  }
  .bits {
    pointer-events: none;
  }
  .bits i {
    position: absolute;
    left: var(--x);
    bottom: 1%;
    width: 1.2%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #e9d8a6;
    border: 1px solid #111;
    opacity: 0;
  }
  [data-phase='open'] .bits i {
    animation: dust 1s ease-out var(--d) forwards;
  }
  @keyframes dust {
    0% {
      opacity: 0;
      transform: translate(0, 0) scale(0.6);
    }
    20% {
      opacity: 0.9;
    }
    100% {
      opacity: 0;
      transform: translate(calc((var(--i) - 7) * 6px), -30px) scale(1.4);
    }
  }
  /* The mine drops grit from the lintel; the forge throws sparks up; the barn sheds hay. */
  [data-door='c'] .bits i,
  [data-door='react'] .bits i {
    top: 0;
    bottom: auto;
  }
  [data-door='c'] .bits i {
    background: #7a7468;
  }
  [data-door='c'][data-phase='open'] .bits i,
  [data-door='react'][data-phase='open'] .bits i {
    animation-name: grit;
  }
  @keyframes grit {
    0% {
      opacity: 0;
      transform: translateY(0);
    }
    15% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translateY(260px);
    }
  }
  [data-door='rust'] .bits i {
    background: #ffd84a;
    border-color: #e63946;
    width: 0.8%;
    bottom: 10%;
  }
  [data-door='rust'][data-phase='open'] .bits i {
    animation-name: spark;
  }
  @keyframes spark {
    0% {
      opacity: 0;
      transform: translate(0, 0);
    }
    20% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(calc((var(--i) - 7) * 10px), -220px);
    }
  }
  [data-door='react'] .bits i {
    border-radius: 1px;
    width: 2.4%;
    aspect-ratio: 5;
    background: #e9c46a;
    top: 2%;
  }
  [data-door='svelte'] .bits i,
  [data-door='sql'] .bits i {
    display: none;
  }
</style>
