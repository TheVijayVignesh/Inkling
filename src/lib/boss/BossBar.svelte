<script lang="ts">
  // Fight header above the workspace: boss name, HP, stamina, and the fighting mascot. One-shot animations play
  // here (never on or above the editor): a punch and a "POW! −n" burst on damage, a flinch and a breaking heart on
  // stamina loss. The reduced-motion setting cuts them to nothing.
  import { BossHPBar, Mascot } from '../ui';
  import type { BossFight } from './fight.svelte';
  import { AVAILABLE_HP } from './engine';
  import { RULES } from '../progress/rules';
  import BossSprite from './art/BossSprite.svelte';
  import { artFor } from './art';

  let { fight }: { fight: BossFight } = $props();
  const st = $derived(fight.state);
  const hearts = $derived(Array.from({ length: RULES.boss.stamina }, (_, i) => i < st.stamina));
  // Which one-shot animation the mascot plays (the latest event wins).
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

<section class="boss-bar" aria-label="Boss status" data-testid="boss-bar">
  {#key animKey}
    <span class="mascot {anim ?? ''}" data-anim={anim ?? 'none'}><Mascot pose="fighting" size={58} /></span>
  {/key}
  <div class="who">
    <p class="kicker">Boss fight</p>
    <p class="name display">{fight.issue.title}</p>
  </div>
  <div class="hp">
    <BossHPBar hp={st.hp} name={fight.issue.title} width="220px" />
    <span class="note">{RULES.boss.hp - AVAILABLE_HP} HP: written objectives arrive in M7</span>
    {#if fight.hit}
      {#key fight.hit.nonce}
        <span class="pow display" data-testid="pow" aria-hidden="true">POW! −{fight.hit.amount}</span>
      {/key}
    {/if}
  </div>
  <div class="boss-art">
    <BossSprite art={artFor(fight.issue.art)} pose={fight.bossPose.pose} nonce={fight.bossPose.nonce} size={92} />
  </div>
  <div class="stamina" data-testid="stamina">
    <span class="hearts" aria-hidden="true">
      {#each hearts as full, i (i)}
        {#key full ? `f${i}` : `e${i}-${i === st.stamina ? fight.hurt : 0}`}
          <svg class="heart" class:empty={!full} class:broke={!full && i === st.stamina && fight.hurt > 0} viewBox="0 0 24 22" width="24" height="22">
            <path
              d="M12 21 C5 15 1 11 1 6.5 A5.5 5.5 0 0 1 12 4 A5.5 5.5 0 0 1 23 6.5 C23 11 19 15 12 21 Z"
              fill={full ? 'var(--boss)' : 'none'}
              stroke="var(--ink)"
              stroke-width="2"
              stroke-dasharray={full ? undefined : '3 2'}
            />
          </svg>
        {/key}
      {/each}
    </span>
    <span class="label">Stamina {st.stamina} of {RULES.boss.stamina}</span>
  </div>
</section>

<style>
  .boss-bar {
    position: relative;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 22px;
    padding: 2px 14px;
    background: var(--panel);
    border-bottom: var(--border) solid var(--ink);
  }
  .mascot {
    display: inline-block;
    transform-origin: 50% 90%;
  }
  .mascot.punch {
    animation: punch 320ms ease-out;
  }
  .mascot.hurt {
    animation: hurt 420ms ease-in-out;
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
  @keyframes hurt {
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
  .who p {
    margin: 0;
  }
  .kicker {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--muted);
  }
  .name {
    font-size: 26px;
    line-height: 1;
  }
  .hp {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .note {
    font-size: 12px;
    color: var(--muted);
  }
  /* Comic burst: ink text on a reward-colored starburst (never red text). */
  .pow {
    position: absolute;
    left: 232px;
    top: -4px;
    padding: 8px 14px;
    font-size: 22px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--ink);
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
  .boss-art {
    margin-left: auto;
    order: 10;
  }
  .stamina {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .hearts {
    display: flex;
    gap: 4px;
  }
  .heart.broke {
    animation: heartbreak 450ms ease-out;
  }
  @keyframes heartbreak {
    0% {
      transform: scale(1.4) rotate(-12deg);
    }
    60% {
      transform: scale(0.9) rotate(6deg);
    }
    100% {
      transform: none;
    }
  }
  .label {
    font-size: 14px;
  }
</style>
