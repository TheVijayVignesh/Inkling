<script lang="ts">
  // The encounter: the learner's character (Inkling, or Shadow with its weapon's attack) and its lives (left) face the boss with BOSS HP beside it (right), in the boss's own arena
  // scene. Each blow is choreographed: the attacker's pose, a projectile flying across, the impact (effect, the
  // target's reaction, the HP or lives change and the sound). Nothing moves between blows. Reduced motion: no flight,
  // the outcome shows at once. Collapsible to a slim strip; the choice is remembered on this device.
  import { onDestroy, untrack } from 'svelte';
  import type { Component } from 'svelte';
  import { BossHPBar, Mascot } from '../ui';
  import type { BossFight, Exchange } from './fight.svelte';
  import { RULES } from '../progress/rules';
  import BossSprite from './art/BossSprite.svelte';
  import LivesHearts from './LivesHearts.svelte';
  import { artFor, PLAYER_ATTACK, type AttackFx } from './art';
  import type { BossAnimState } from './art/anim';
  import { theme } from '../theme/theme.svelte';
  import { sound } from '../sound/sound.svelte';
  import { wardrobe } from '../avatar/wardrobe.svelte';
  import { attackPoseAt, mountSet, RIDE } from '../avatar/shadow/poses';
  import { attackMs, strikeMs, strikePose } from '../avatar/shadow/strike';
  import type { ShadowOutfit } from '../avatar/shadow/catalog';
  import type { ShadowPose } from '../avatar/shadow/rig';

  let { fight }: { fight: BossFight } = $props();
  // svelte-ignore state_referenced_locally
  const art = artFor(fight.issue.art);
  const Scene = art.arena.scene;
  const KEY = 'inkling.arena.collapsed.v1';

  // What the arena shows: lags the real state until each blow lands.
  // svelte-ignore state_referenced_locally
  let shownHp = $state(fight.state.hp);
  // svelte-ignore state_referenced_locally
  let shownLives = $state(fight.state.stamina);
  // svelte-ignore state_referenced_locally
  let bossPose = $state<{ pose: BossAnimState; nonce: number }>({
    pose: fight.state.hp <= 0 ? 'defeated' : fight.state.stamina === 0 ? 'victory' : 'idle',
    nonce: 0,
  });
  let mascotAnim = $state<{ kind: 'punch' | 'strike' | 'hurt'; key: number } | null>(null);
  // Shadow's attack playback: the pose of the moment (undefined = its stance) and the aura flare.
  let shadowFrame = $state<ShadowPose | undefined>();
  let flare = $state(false);
  let pow = $state<{ amount: number; key: number } | null>(null);

  interface Flight {
    id: number;
    by: 'player' | 'boss';
    fx: AttackFx;
    from: { x: number; y: number };
    to: { x: number; y: number };
    done: () => void;
  }
  interface Burst {
    id: number;
    by: 'player' | 'boss';
    impact: Component<{ size?: number }>;
    at: { x: number; y: number };
  }
  let flights = $state<Flight[]>([]);
  let bursts = $state<Burst[]>([]);
  let seq = 0;

  let arenaEl: HTMLElement;
  let mascotEl: HTMLElement;
  let bossEl: HTMLElement;

  let collapsed = $state(read());
  /**
   * The character's size. A mount draws Shadow smaller inside the same box (the mount needs the room), so a rider gets
   * a box grown by the mount's scale (the rider stays the size of a standing Shadow), and a quarter more again so the
   * mount holds its own beside a 190 px boss (the arena has the height).
   */
  const RIDER_BOOST = 1.25;
  const riding = $derived(wardrobe.active === 'shadow' ? mountSet(wardrobe.shadowOutfit) : undefined);
  /**
   * Phones: the side-by-side row (character, hearts, VS, name, HP bar, a 190 px boss) is wider than the screen and the
   * boss was cut off. Narrow arenas stack each side (figure over its info) and draw both figures smaller.
   */
  const NARROW = '(max-width: 600px)';
  let narrow = $state(typeof matchMedia === 'function' && matchMedia(NARROW).matches);
  $effect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(NARROW);
    const on = () => (narrow = mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  });
  const mascotSize = $derived(collapsed ? 40 : Math.round((narrow ? 72 : 96) * (riding ? RIDER_BOOST / RIDE[riding].scale : 1)));
  /** Shadow's weapon reaches past its box (the box is the body): keep that reach clear of the hearts beside it. */
  const reach = $derived(wardrobe.active === 'shadow' && wardrobe.shadowOutfit.weapon && !narrow ? Math.round(mascotSize * 0.3) : 0);
  /** The fox's nine tails fan out behind it, past its box: keep them on screen at the arena's left edge. */
  const tails = $derived(riding === 'ninja' && !collapsed ? Math.round(mascotSize * 0.22) : 0);
  function read() {
    try {
      return globalThis.localStorage?.getItem(KEY) === '1';
    } catch {
      return false;
    }
  }
  function toggle() {
    collapsed = !collapsed;
    try {
      globalThis.localStorage?.setItem(KEY, collapsed ? '1' : '0');
    } catch {
      // Not remembered; fine.
    }
  }

  const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const wait = (ms: number) =>
    new Promise<void>((r) => {
      const t = setTimeout(() => {
        timers.delete(t);
        r();
      }, ms);
      timers.add(t);
    });
  let raf = 0;
  let destroyed = false;
  onDestroy(() => {
    destroyed = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(raf);
  });

  /** Plays Shadow's whole attack; resolves when it is back in its stance (with a timer fallback for hidden tabs). */
  function swing(o: ShadowOutfit): Promise<void> {
    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        cancelAnimationFrame(raf);
        shadowFrame = undefined;
        flare = false;
        resolve();
      };
      const t0 = performance.now();
      flare = true;
      const step = (now: number) => {
        const { pose, done } = attackPoseAt(o, now - t0);
        if (done) return finish();
        shadowFrame = pose;
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      wait(attackMs(o) + 250).then(finish);
    });
  }
  /** Reduced motion: the strike frame for the length of the reaction, then the stance. */
  function holdStrike(o: ShadowOutfit): Promise<void> {
    shadowFrame = strikePose(o);
    flare = true;
    return wait(150).then(() => {
      shadowFrame = undefined;
      flare = false;
    });
  }

  /** A point on an element, relative to the arena (fx = share of width from the left, fy from the top). */
  function point(el: HTMLElement, fx: number, fy: number) {
    const a = arenaEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - a.left + r.width * fx, y: r.top - a.top + r.height * fy };
  }

  /** Launches a projectile and resolves when it arrives (with a timer fallback if animations are throttled). */
  function fly(by: 'player' | 'boss', fx: AttackFx, from: { x: number; y: number }, to: { x: number; y: number }) {
    return new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        flights = flights.filter((f) => f.id !== id);
        resolve();
      };
      const id = ++seq;
      flights = [...flights, { id, by, fx, from, to, done }];
      wait(fx.flightMs + 250).then(done);
    });
  }

  /** Svelte action: moves a projectile along a shallow arc with the Web Animations API. */
  function launch(node: HTMLElement, f: Flight) {
    const half = { x: node.offsetWidth / 2, y: node.offsetHeight / 2 };
    const dist = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
    // Arc height: a share of the distance, but never higher than a quarter of the arena (it must stay in view).
    const lift = Math.min(dist * f.fx.arc, arenaEl.clientHeight * 0.25);
    const frames = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const x = f.from.x + (f.to.x - f.from.x) * t - half.x;
      const y = f.from.y + (f.to.y - f.from.y) * t - 4 * lift * t * (1 - t) - half.y;
      return { transform: `translate(${x}px, ${y}px) rotate(${f.fx.spin * 360 * t}deg)`, offset: t };
    });
    const anim = node.animate(frames, { duration: f.fx.flightMs, easing: 'ease-in', fill: 'forwards' });
    anim.finished.then(f.done, f.done);
    return { destroy: () => anim.cancel() };
  }

  function burst(by: 'player' | 'boss', impact: Component<{ size?: number }>, at: { x: number; y: number }) {
    const id = ++seq;
    bursts = [...bursts, { id, by, impact, at }];
    wait(520).then(() => (bursts = bursts.filter((b) => b.id !== id)));
  }

  async function play(e: Exchange) {
    const still = reducedMotion();
    let swung: Promise<void> | null = null;
    if (e.by === 'player') {
      if (wardrobe.active === 'shadow') {
        // Shadow strikes with its weapon; the hit lands at the strike frame.
        const outfit = wardrobe.shadowOutfit;
        mascotAnim = { kind: 'strike', key: e.id };
        swung = still ? holdStrike(outfit) : swing(outfit);
        if (!still) await wait(strikeMs(outfit));
      } else {
        mascotAnim = { kind: 'punch', key: e.id };
        if (!still) {
          await wait(110);
          await fly('player', PLAYER_ATTACK, point(mascotEl, 0.85, 0.42), point(bossEl, 0.42, 0.38));
        }
      }
      // Impact on the boss.
      shownHp = e.hp;
      pow = { amount: e.amount, key: e.id };
      bossPose = { pose: e.ending === 'defeated' ? 'defeated' : 'hurt', nonce: bossPose.nonce + 1 };
      sound.play('hit');
      if (!still) burst('player', PLAYER_ATTACK.impact, point(bossEl, 0.42, 0.38));
      await wait(still ? 150 : 420);
      await swung;
    } else {
      bossPose = { pose: 'attack', nonce: bossPose.nonce + 1 };
      if (!still) {
        await wait(160); // the wind-up, then the throw on the slam
        await fly('boss', art.attack, point(bossEl, 0.14, 0.62), point(mascotEl, 0.5, 0.45));
      }
      // Impact on Inkling.
      shownLives = e.lives;
      mascotAnim = { kind: 'hurt', key: e.id };
      sound.play('stamina');
      if (!still) burst('boss', art.attack.impact, point(mascotEl, 0.5, 0.45));
      if (e.ending === 'victory') {
        await wait(still ? 150 : 480);
        bossPose = { pose: 'victory', nonce: bossPose.nonce + 1 };
      }
      await wait(still ? 150 : 420);
    }
  }

  // Play blows in order as they arrive; afterwards the bars always match the real state.
  let played = untrack(() => fight.exchanges.length);
  let busy = false;
  async function pump() {
    if (busy || destroyed) return;
    busy = true;
    fight.animating = true;
    while (!destroyed && played < fight.exchanges.length) await play(fight.exchanges[played++]);
    busy = false;
    fight.animating = false;
    if (destroyed) return;
    shownHp = fight.state.hp;
    shownLives = fight.state.stamina;
    if (fight.state.over) sound.play('fight-end');
  }
  $effect(() => {
    void fight.exchanges.length;
    untrack(pump);
  });
</script>

<section
  class="arena"
  class:collapsed
  class:narrow
  aria-label="Boss fight"
  data-testid="boss-bar"
  data-arena={art.arena.id}
  id="boss-arena"
  bind:this={arenaEl}
  style:background-color={art.arena.base[theme.mode]}
>
  <Scene mode={theme.mode} />

  <div class="side player" aria-label="You">
    <span class="mascot-wrap" bind:this={mascotEl} style:margin-right={reach ? `${reach}px` : undefined} style:margin-left={tails ? `${tails}px` : undefined}>
      {#key mascotAnim?.key}
        <span class="mascot {mascotAnim?.kind ?? ''}" data-anim={mascotAnim?.kind ?? 'none'}><Mascot pose="fighting" size={mascotSize} frame={shadowFrame} {flare} scenery={false} /></span>
      {/key}
    </span>
    <div class="info">
      <p class="tag">You</p>
      <LivesHearts lives={shownLives} max={RULES.boss.stamina} size={collapsed || narrow ? 20 : 28} />
      {#if !collapsed}<p class="caption">Lives</p>{/if}
    </div>
  </div>

  <span class="vs display" aria-hidden="true">VS</span>

  <div class="side boss" aria-label="Boss">
    <div class="info">
      {#if !collapsed}<p class="tag">Boss</p>{/if}
      <p class="name display">{fight.issue.title}</p>
      <BossHPBar hp={shownHp} name={fight.issue.title} width={narrow ? '124px' : collapsed ? '160px' : '230px'} />
    </div>
    <div class="stage" bind:this={bossEl}>
      <BossSprite {art} pose={bossPose.pose} nonce={bossPose.nonce} size={collapsed ? 52 : narrow ? 112 : 190} />
      {#if pow}
        {#key pow.key}
          <span class="pow display" data-testid="pow" aria-hidden="true">POW! −{pow.amount}</span>
        {/key}
      {/if}
    </div>
  </div>

  <!-- Projectiles and impacts, above both sides. -->
  <div class="fx" aria-hidden="true">
    {#each flights as f (f.id)}
      {@const P = f.fx.projectile}
      <div class="flight" data-testid="projectile" data-by={f.by} use:launch={f}><P size={collapsed ? 22 : 34} /></div>
    {/each}
    {#each bursts as b (b.id)}
      {@const I = b.impact}
      <div class="burst" data-testid="impact" data-by={b.by} style:left="{b.at.x}px" style:top="{b.at.y}px"><I size={collapsed ? 44 : 84} /></div>
    {/each}
  </div>

  <button type="button" class="toggle" aria-expanded={!collapsed} aria-controls="boss-arena" onclick={toggle}>
    {collapsed ? 'Show arena ▾' : 'Hide arena ▴'}
  </button>
</section>

<style>
  .arena {
    position: relative;
    display: grid;
    grid-template-columns: auto auto 1fr;
    align-items: stretch;
    border-bottom: var(--border) solid var(--ink);
    overflow: hidden;
    isolation: isolate;
  }
  .side {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
  }
  .player {
    padding-right: 26px;
  }
  .boss {
    justify-content: flex-end;
  }
  .info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .boss .info {
    align-items: flex-end;
    text-align: right;
  }
  .tag {
    margin: 0;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .caption,
  .note {
    margin: 0;
    font-size: 12px;
  }
  .name {
    margin: 0;
    font-size: 28px;
    line-height: 1;
  }
  .vs {
    position: relative;
    z-index: 1;
    align-self: center;
    margin: 0 -6px;
    font-size: 28px;
    line-height: 1;
    padding: 8px 10px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--ink);
    clip-path: polygon(0 18%, 18% 0, 50% 12%, 82% 0, 100% 18%, 90% 50%, 100% 82%, 82% 100%, 50% 88%, 18% 100%, 0 82%, 10% 50%);
  }
  .stage,
  .mascot-wrap {
    position: relative;
    display: inline-block;
  }
  .fx {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
  }
  .flight {
    position: absolute;
    left: 0;
    top: 0;
    line-height: 0;
    will-change: transform;
  }
  .burst {
    position: absolute;
    line-height: 0;
    transform: translate(-50%, -50%);
  }
  .toggle {
    position: absolute;
    top: 6px;
    left: 50%;
    transform: translateX(-50%);
    font: inherit;
    font-size: 12px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 1px 8px;
    cursor: pointer;
    z-index: 4;
  }
  .collapsed .side {
    padding: 4px 12px;
  }
  .collapsed .player {
    padding-right: 22px;
  }
  .collapsed .name {
    font-size: 20px;
  }
  .collapsed .boss .info {
    flex-direction: row;
    align-items: center;
    gap: 10px;
  }
  .collapsed .vs {
    font-size: 18px;
    padding: 4px 6px;
  }
  .collapsed .toggle {
    top: 50%;
    transform: translate(-50%, -50%);
  }
  .mascot {
    display: inline-block;
    transform-origin: 50% 90%;
  }
  .mascot.punch {
    animation: punch 320ms ease-out;
  }
  .mascot.hurt {
    animation: flinch 420ms ease-in-out;
  }
  @keyframes punch {
    0% {
      transform: none;
    }
    35% {
      transform: translateX(14px) rotate(9deg) scale(1.08);
    }
    100% {
      transform: none;
    }
  }
  @keyframes flinch {
    0%,
    100% {
      transform: none;
    }
    20% {
      transform: translateX(-8px) rotate(-9deg);
    }
    45% {
      transform: translateX(6px) rotate(5deg);
    }
    70% {
      transform: translateX(-3px) rotate(-2deg);
    }
  }
  /* Comic burst over the boss: dark text on a reward starburst (never red text). */
  .pow {
    position: absolute;
    left: 6%;
    top: 0;
    padding: 8px 14px;
    font-size: 24px;
    color: #111111;
    background: var(--reward);
    border: 2px solid #111111;
    clip-path: polygon(0 20%, 12% 0, 30% 14%, 50% 0, 66% 14%, 88% 0, 100% 24%, 92% 50%, 100% 78%, 84% 100%, 62% 86%, 44% 100%, 26% 86%, 8% 100%, 0 76%, 8% 50%);
    pointer-events: none;
    opacity: 0;
    animation: pow 1000ms ease-out;
  }
  @keyframes pow {
    0% {
      opacity: 0;
      transform: scale(0.4) rotate(-8deg);
    }
    25% {
      opacity: 1;
      transform: scale(1.12) rotate(-4deg);
    }
    80% {
      opacity: 1;
      transform: scale(1) rotate(-4deg);
    }
    100% {
      opacity: 0;
      transform: scale(1) rotate(-4deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .mascot.punch,
    .mascot.hurt,
    .pow {
      animation: none;
    }
  }
  @media (max-width: 900px) {
    .note {
      display: none;
    }
  }
  /* Phones (see `narrow`): each side is a column, figure first, names and bars smaller; the toggle sits clear above. */
  .narrow:not(.collapsed) {
    grid-template-columns: 1fr auto 1fr;
    padding-top: 30px;
  }
  .narrow:not(.collapsed) .side {
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    padding: 6px 8px;
    min-width: 0;
  }
  .narrow:not(.collapsed) .boss {
    flex-direction: column-reverse;
  }
  .narrow:not(.collapsed) .info,
  .narrow:not(.collapsed) .boss .info {
    align-items: center;
    text-align: center;
  }
  .narrow:not(.collapsed) .name {
    font-size: 18px;
  }
  .narrow:not(.collapsed) .vs {
    font-size: 20px;
    padding: 4px 6px;
  }
  .narrow.collapsed .name {
    font-size: 15px;
  }
  .narrow.collapsed .tag {
    display: none;
  }
</style>
