<script lang="ts">
  // The encounter header: the player's side (Inkling and its lives) faces the boss's side (the boss, its name and
  // BOSS HP right beside it) across a VS burst. Collapsible to a slim strip to give the code more room; the choice
  // is remembered on this device. One-shot reactions only: nothing here moves while you read.
  import { BossHPBar, Mascot } from '../ui';
  import type { BossFight } from './fight.svelte';
  import { AVAILABLE_HP } from './engine';
  import { RULES } from '../progress/rules';
  import BossSprite from './art/BossSprite.svelte';
  import LivesHearts from './LivesHearts.svelte';
  import { artFor } from './art';

  let { fight }: { fight: BossFight } = $props();
  const st = $derived(fight.state);
  const KEY = 'inkling.arena.collapsed.v1';

  let collapsed = $state(read());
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

  // Inkling's one-shot reaction (punch on damage dealt, flinch on a life lost); the latest event wins.
  let anim = $state<'punch' | 'hurt' | null>(null);
  let animKey = $state(0);
  $effect(() => {
    if (fight.hit) {
      anim = 'punch';
      animKey++;
    }
  });
  $effect(() => {
    if (fight.hurt) {
      anim = 'hurt';
      animKey++;
    }
  });
</script>

<section class="arena" class:collapsed aria-label="Boss fight" data-testid="boss-bar" id="boss-arena">
  <div class="side player" aria-label="You">
    {#key animKey}
      <span class="mascot {anim ?? ''}" data-anim={anim ?? 'none'}><Mascot pose="fighting" size={collapsed ? 40 : 96} /></span>
    {/key}
    <div class="info">
      <p class="tag">You</p>
      <LivesHearts lives={st.stamina} max={RULES.boss.stamina} size={collapsed ? 20 : 28} />
      {#if !collapsed}<p class="caption">Lives</p>{/if}
    </div>
  </div>

  <span class="vs display" aria-hidden="true">VS</span>

  <div class="side boss" aria-label="Boss">
    <div class="info">
      {#if !collapsed}<p class="tag">Boss</p>{/if}
      <p class="name display">{fight.issue.title}</p>
      <BossHPBar hp={st.hp} name={fight.issue.title} width={collapsed ? '160px' : '230px'} />
      {#if !collapsed}<span class="note">{RULES.boss.hp - AVAILABLE_HP} HP: written objectives arrive in M7</span>{/if}
    </div>
    <div class="stage">
      <BossSprite art={artFor(fight.issue.art)} pose={fight.bossPose.pose} nonce={fight.bossPose.nonce} size={collapsed ? 52 : 190} />
      {#if fight.hit}
        {#key fight.hit.nonce}
          <span class="pow display" data-testid="pow" aria-hidden="true">POW! −{fight.hit.amount}</span>
        {/key}
      {/if}
    </div>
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
    background: var(--panel);
    border-bottom: var(--border) solid var(--ink);
    min-height: 0;
  }
  .side {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
  }
  .player {
    padding-right: 26px;
  }
  .info {
    display: flex;
    flex-direction: column;
    gap: 2px;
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
    color: var(--muted);
  }
  .vs {
    align-self: center;
    margin: 0 -6px;
    z-index: 1;
    font-size: 28px;
    line-height: 1;
    padding: 8px 10px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--ink);
    clip-path: polygon(0 18%, 18% 0, 50% 12%, 82% 0, 100% 18%, 90% 50%, 100% 82%, 82% 100%, 50% 88%, 18% 100%, 0 82%, 10% 50%);
  }
  /* The boss's side: a dark ink stage with halftone dots, in both modes, so the paper creature looms out of it.
     Text and outlines on it switch to light ink locally. */
  .boss {
    --ink: #f3ecd9;
    --muted: #bab19f;
    justify-content: flex-end;
    color: var(--ink);
    background:
      radial-gradient(#2e2b38 20%, transparent 21%) 0 0 / 10px 10px,
      #17151d;
    border-left: var(--border) solid #111111;
  }
  .boss .info {
    align-items: flex-end;
    text-align: right;
  }
  .name {
    margin: 0;
    font-size: 28px;
    line-height: 1;
  }
  .stage {
    position: relative;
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
    z-index: 2;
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
    40% {
      transform: translateX(12px) rotate(8deg) scale(1.08);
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
      transform: translateX(-7px) rotate(-8deg);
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
    left: 10%;
    top: 4%;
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
  @media (max-width: 900px) {
    .note {
      display: none;
    }
  }
</style>
