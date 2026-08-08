<script lang="ts">
  import BossSprite from '../lib/boss/art/BossSprite.svelte';
  import PhantomFine, { FRAMES as PF_FRAMES } from '../lib/boss/art/PhantomFine.svelte';
  import { BOSS_ART } from '../lib/boss/art';
  import { BOSS_STATES, type BossAnimState } from '../lib/boss/art/anim';
  const phantom = BOSS_ART['phantom-fine'];
  let bossPose = $state<BossAnimState>('idle');
  let bossNonce = $state(0);
  import { InkButton, PaperPanel, ComicBadge, XPBar, BossHPBar, Mascot, LockNote } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';

  // Demo values only; real XP and HP come from the progress and boss engines (M5, M6).
  const XP_FOR_LEVEL = 200;
  let xp = $state(70);
  let hp = $state(100);
  let presses = $state(0);

  const swatches = [
    ['--bg', 'Page / reward'],
    ['--halftone', 'Halftone dots'],
    ['--panel', 'Panel'],
    ['--ink', 'Ink'],
    ['--boss', 'Boss HP fill'],
    ['--info', 'Secondary'],
    ['--keyword', 'Code keyword'],
    ['--muted', 'Captions'],
    ['--locked', 'Locked fill'],
  ] as const;
</script>

<TopBar />
<main>
  <h1 class="display">Component gallery</h1>

  <div class="grid">
    <PaperPanel title="InkButton">
      <div class="row">
        <InkButton onclick={() => presses++}>Primary</InkButton>
        <InkButton variant="secondary" onclick={() => presses++}>Secondary</InkButton>
        <InkButton disabled>Disabled</InkButton>
      </div>
      <p class="caption" data-testid="press-count">Pressed {presses} times</p>
    </PaperPanel>

    <PaperPanel title="ComicBadge">
      <div class="row">
        <ComicBadge>Reward</ComicBadge>
        <ComicBadge tone="info">Info</ComicBadge>
        <ComicBadge tone="boss">Boss</ComicBadge>
        <ComicBadge tone="plain">Plain</ComicBadge>
        <ComicBadge tilt>New!</ComicBadge>
      </div>
    </PaperPanel>

    <PaperPanel title="XPBar">
      <div class="stack">
        <XPBar level={1} xp={0} xpForLevel={XP_FOR_LEVEL} />
        <XPBar level={3} xp={xp} xpForLevel={XP_FOR_LEVEL} totalXp={1240 + xp} />
        <XPBar level={9} xp={XP_FOR_LEVEL} xpForLevel={XP_FOR_LEVEL} />
      </div>
      <div class="row">
        <InkButton onclick={() => (xp = Math.min(XP_FOR_LEVEL, xp + 40))}>+40 XP</InkButton>
        <InkButton variant="secondary" onclick={() => (xp = 0)}>Reset</InkButton>
      </div>
    </PaperPanel>

    <PaperPanel title="BossHPBar">
      <div class="stack">
        <BossHPBar name="Demo boss" {hp} />
        <BossHPBar name="Defeated boss" hp={0} />
      </div>
      <div class="row">
        <InkButton onclick={() => (hp = Math.max(0, hp - 30))}>Hit −30</InkButton>
        <InkButton variant="secondary" onclick={() => (hp = 100)}>Heal</InkButton>
      </div>
    </PaperPanel>

    <PaperPanel title="PaperPanel" level={2}>
      {#snippet actions()}
        <ComicBadge tone="info">Action slot</ComicBadge>
      {/snippet}
      <p class="prose">
        Lesson and issue text uses Atkinson Hyperlegible Next. UI text uses Comic Neue bold; headings use Bangers.
      </p>
      <pre class="code">const total = items.reduce((a, b) => a + b, 0);</pre>
    </PaperPanel>

    <PaperPanel title="Mascot poses (draft v2, needs approval)">
      <ul class="poses">
        {#each ['idle', 'cheering', 'thinking', 'sleeping', 'fighting'] as const as pose}
          <li><Mascot {pose} size={120} /><span class="caption">{pose}</span></li>
        {/each}
      </ul>
    </PaperPanel>

    <PaperPanel title="Boss art: The Phantom Fine" data-testid="boss-art-preview">
      <div class="boss-preview">
        <BossSprite art={phantom} pose={bossPose} nonce={bossNonce} size={180} loopIdle />
        <div class="boss-buttons" role="group" aria-label="Play a boss animation">
          {#each BOSS_STATES as st}
            <button type="button" onclick={() => ((bossPose = st), bossNonce++)}>{st}</button>
          {/each}
        </div>
      </div>
      <ul class="frames" aria-label="Every frame">
        {#each PF_FRAMES as f}
          <li><PhantomFine frame={f} size={110} /><span class="caption">{f}</span></li>
        {/each}
      </ul>
    </PaperPanel>

    <PaperPanel title="Locked card" locked>
      <p class="prose">Locked content stays visible and dimmed; text stays ink for contrast.</p>
      <LockNote requirement="Master Stage 1 at 80%" />
    </PaperPanel>

    <PaperPanel title="Tokens">
      <ul class="swatches">
        {#each swatches as [token, use]}
          <li>
            <span class="chip" style:background="var({token})" aria-hidden="true"></span>
            <code>{token}</code>
            <span class="caption">{use}</span>
          </li>
        {/each}
      </ul>
    </PaperPanel>
  </div>
</main>

<style>
  .boss-preview {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
  }
  .boss-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .boss-buttons button {
    font: inherit;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 4px 10px;
    cursor: pointer;
  }
  .frames {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .frames li {
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: 12px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 4px;
  }
  main {
    max-width: 1100px;
    margin: 0 auto;
    padding: 16px 16px 40px;
  }
  h1 {
    font-size: 40px;
    margin: 8px 0 16px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
    gap: 24px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 8px;
  }
  .caption {
    color: var(--muted);
    font-size: 14px;
    margin: 0;
  }
  .code {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: var(--code-size);
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    padding: 8px;
    margin: 0;
    overflow-x: auto;
  }
  .poses {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .poses li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .swatches {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 6px;
  }
  .swatches li {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .chip {
    width: 28px;
    height: 20px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
</style>
