<script lang="ts">
  // Developer gallery for boss artwork (/gallery/bosses): each boss in its own arena with Inkling, a button per
  // animation state, a throw that flies its projectile and lands its impact, and every frame side by side.
  import BossSprite from '../lib/boss/art/BossSprite.svelte';
  import { BOSS_ART, type BossArt } from '../lib/boss/art';
  import { BOSS_STATES, framesOf, type BossAnimState } from '../lib/boss/art/anim';
  import { Mascot } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import { theme } from '../lib/theme/theme.svelte';
  import { router } from '../lib/router.svelte';

  const only = $derived(router.query.boss);
  const entries = $derived(Object.values(BOSS_ART).filter((a) => a.spec.id !== 'generic' && (!only || a.spec.id === only)));
  const frameSize = $derived(only ? Number(router.query.s ?? 420) : 150);
  let mode = $state<'light' | 'dark' | null>(null);
  const shownMode = $derived(mode ?? theme.mode);
  let poses = $state<Record<string, { pose: BossAnimState; nonce: number }>>({});
  let throws = $state<Record<string, number>>({});
  let impacts = $state<Record<string, number>>({});

  function playState(id: string, pose: BossAnimState) {
    poses[id] = { pose, nonce: (poses[id]?.nonce ?? 0) + 1 };
  }
  function throwIt(art: BossArt) {
    playState(art.spec.id, 'attack');
    setTimeout(() => (throws[art.spec.id] = (throws[art.spec.id] ?? 0) + 1), 160);
  }
  function fly(node: HTMLElement, art: BossArt) {
    const arena = node.parentElement!;
    const w = arena.clientWidth;
    const h = arena.clientHeight;
    const from = { x: w * 0.72, y: h * 0.55 };
    const to = { x: w * 0.16, y: h * 0.5 };
    const half = { x: node.offsetWidth / 2, y: node.offsetHeight / 2 };
    const lift = Math.min(Math.hypot(to.x - from.x, to.y - from.y) * art.attack.arc, h * 0.25);
    const frames = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      transform: `translate(${from.x + (to.x - from.x) * t - half.x}px, ${from.y + (to.y - from.y) * t - 4 * lift * t * (1 - t) - half.y}px) rotate(${art.attack.spin * 360 * t}deg)`,
      offset: t,
    }));
    const anim = node.animate(frames, { duration: art.attack.flightMs, easing: 'ease-in', fill: 'forwards' });
    anim.finished.then(() => {
      node.style.visibility = 'hidden';
      impacts[art.spec.id] = (impacts[art.spec.id] ?? 0) + 1;
    });
  }
</script>

<TopBar />
<main>
  <h1 class="display">Boss gallery</h1>
  <div class="modes" role="group" aria-label="Arena lighting">
    <button type="button" aria-pressed={mode === null} onclick={() => (mode = null)}>Follow theme</button>
    <button type="button" aria-pressed={mode === 'light'} onclick={() => (mode = 'light')}>Day</button>
    <button type="button" aria-pressed={mode === 'dark'} onclick={() => (mode = 'dark')}>Night</button>
  </div>
  {#each entries as art (art.spec.id)}
    {@const Scene = art.arena.scene}
    {@const Art = art.component}
    <section class="boss" data-testid="gallery-boss" data-boss={art.spec.id}>
      <h2 class="display">{art.spec.name}</h2>
      <div class="arena" style:background-color={art.arena.base[shownMode]} data-arena={art.arena.id}>
        <Scene mode={shownMode} />
        <span class="mascot"><Mascot pose="fighting" size={96} /></span>
        <span class="sprite"><BossSprite {art} pose={poses[art.spec.id]?.pose ?? 'idle'} nonce={poses[art.spec.id]?.nonce ?? 0} size={190} /></span>
        {#key throws[art.spec.id]}
          {#if throws[art.spec.id]}
            {@const P = art.attack.projectile}
            <div class="flight" use:fly={art}><P size={34} /></div>
          {/if}
        {/key}
        {#key impacts[art.spec.id]}
          {#if impacts[art.spec.id]}
            {@const I = art.attack.impact}
            <div class="burst"><I size={84} /></div>
          {/if}
        {/key}
      </div>
      <div class="buttons" role="group" aria-label="Play an animation for {art.spec.name}">
        <button type="button" onclick={() => throwIt(art)}>Throw</button>
        {#each BOSS_STATES as st}
          <button type="button" onclick={() => playState(art.spec.id, st)}>{st}</button>
        {/each}
      </div>
      <ul class="frames" aria-label="Every frame of {art.spec.name}">
        {#each ['idle', 'attack-windup', ...framesOf(art.spec).filter((f) => f !== 'idle' && f !== 'attack-windup')] as f}
          <li><Art frame={f} size={frameSize} /><span class="caption">{f}</span></li>
        {/each}
      </ul>
    </section>
  {/each}
</main>

<style>
  main {
    max-width: 1100px;
    margin: 0 auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .modes,
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .arena {
    position: relative;
    height: 280px;
    border: var(--border-thick, 3px) solid var(--ink);
    border-radius: 10px;
    overflow: hidden;
  }
  .mascot {
    position: absolute;
    left: 10%;
    bottom: 22px;
  }
  .sprite {
    position: absolute;
    right: 8%;
    bottom: 8px;
  }
  .flight {
    position: absolute;
    left: 0;
    top: 0;
    line-height: 0;
    z-index: 2;
  }
  .burst {
    position: absolute;
    left: 16%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 3;
    line-height: 0;
  }
  .frames {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .frames li {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--panel);
    border: 2px solid var(--ink);
    border-radius: 8px;
    padding: 6px;
  }
  .caption {
    font-size: 13px;
  }
</style>
