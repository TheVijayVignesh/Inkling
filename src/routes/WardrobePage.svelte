<script lang="ts">
  // The Wardrobe: your character stands large on a pedestal in the middle. Tap an item to open its card (story, Try,
  // Buy). Try puts an item, or a whole Shadow set, on the pedestal figure without buying or wearing it. Ink Drops are
  // 1 per 10 XP earned, in any track; nothing here changes XP, levels or grading. State words, never colour alone.
  import { InkButton, Mascot, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { wardrobe } from '../lib/avatar/wardrobe.svelte';
  import { CHARACTERS, CHARACTER_NAMES, SET_PIECE_SLOTS, ownsFullSet, shopItem, type Character, type ShopItem } from '../lib/avatar/wardrobe';
  import { CATALOG, SLOTS, SLOT_LABELS } from '../lib/avatar/catalog';
  import { SET_NAMES, SHADOW_CATALOG, shadowItem, type Attack, type ShadowSet, type ShadowSlot } from '../lib/avatar/shadow/catalog';
  import { LORE } from '../lib/avatar/lore';
  import { playAttack, strikePose } from '../lib/avatar/shadow/strike';
  import { mountSet } from '../lib/avatar/shadow/poses';
  import type { ShadowOutfit } from '../lib/avatar/shadow/catalog';
  import type { ShadowPose } from '../lib/avatar/shadow/rig';
  import { onDestroy } from 'svelte';
  import type { MascotPose } from '../lib/home/model';
  import { currentOpener, returnFocus } from '../lib/ui/opener';

  progress.ensure();
  wardrobe.ensure();

  const active = $derived(wardrobe.active);
  const owned = $derived(wardrobe.owned);
  const balance = $derived(wardrobe.balance);

  const POSES: { id: MascotPose; label: string }[] = [
    { id: 'idle', label: 'Idle' },
    { id: 'cheering', label: 'Victory' },
    { id: 'sleeping', label: 'Rest' },
    { id: 'fighting', label: 'Fight' },
  ];
  let pose = $state<MascotPose>('idle');
  // Fight plays the real attack: Shadow's weapon attack from its stance, Inkling's punch. Click again to replay.
  let frame = $state<ShadowPose | undefined>();
  let flare = $state(false);
  let punch = $state(0);
  let swing: { cancel: () => void } | null = null;
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pick(p: MascotPose) {
    swing?.cancel();
    pose = p;
    if (p !== 'fighting') return;
    if (active === 'inkling') punch++;
    else if (still()) {
      frame = strikePose(shown as ShadowOutfit);
      flare = true;
      setTimeout(() => ((frame = undefined), (flare = false)), 400);
    } else {
      flare = true;
      const a = playAttack(shown as ShadowOutfit, (f) => (frame = f));
      swing = a;
      a.done.then(() => ((flare = false), swing === a && (swing = null)));
    }
  }
  onDestroy(() => swing?.cancel());

  const SHADOW_SLOT_LABELS: Record<ShadowSlot, { name: string; none: string }> = {
    head: { name: 'Head', none: 'Bare head' },
    armour: { name: 'Armour', none: 'Bare chest' },
    gauntlets: { name: 'Gauntlets', none: 'Bare hands' },
    boots: { name: 'Boots', none: 'Bare feet' },
    weapon: { name: 'Weapon', none: 'Fists' },
    mount: { name: 'Mount', none: 'On foot' },
  };
  const SHADOW_SLOT_ORDER: ShadowSlot[] = ['head', 'armour', 'gauntlets', 'boots', 'weapon', 'mount'];
  const ATTACK_NAMES: Record<Attack, string> = { punch: 'punch', slash: 'slash', thrust: 'thrust', smash: 'smash', cleave: 'cleave', 'double-stab': 'double stab', sweep: 'sweep' };
  const slotName = (it: ShopItem) => (it.character === 'inkling' ? SLOT_LABELS[it.slot as keyof typeof SLOT_LABELS].name : SHADOW_SLOT_LABELS[it.slot as ShadowSlot].name);

  const worn = $derived(wardrobe.state.equipped[active] as Record<string, string | undefined>);
  const wearing = $derived(
    active === 'inkling'
      ? SLOTS.map((s) => ({ slot: s as string, label: SLOT_LABELS[s].name, none: SLOT_LABELS[s].none }))
      : SHADOW_SLOT_ORDER.map((s) => ({ slot: s as string, label: SHADOW_SLOT_LABELS[s].name, none: SHADOW_SLOT_LABELS[s].none })),
  );

  // ---- trying on (preview only: nothing is bought or worn) ----
  let trial = $state<Record<string, string>>({});
  let stage: HTMLElement | undefined = $state();
  const trialIds = $derived(Object.values(trial));
  const shown = $derived({ ...worn, ...trial });
  const shownKey = $derived(JSON.stringify(shown) + active);
  /** A worn mount with its own ground (river, hell, the fox's shadow) replaces the pedestal; the cloud floats above it. */
  const ownGround = $derived.by(() => {
    if (active !== 'shadow') return false;
    const s = mountSet(shown as ShadowOutfit);
    return !!s && s !== 'wukong';
  });
  const toStage = () => stage?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  function toggleTry(item: ShopItem) {
    if (trial[item.slot] === item.id) {
      const { [item.slot]: _, ...rest } = trial;
      trial = rest;
    } else trial = { ...trial, [item.slot]: item.id };
    toStage();
  }
  function trySet(set: ShadowSet) {
    const next = { ...trial };
    for (const it of SHADOW_CATALOG.filter((i) => i.set === set)) next[it.slot] = it.id;
    trial = next;
    toStage();
  }
  const setTried = (set: ShadowSet) => SHADOW_CATALOG.filter((i) => i.set === set).every((i) => trial[i.slot] === i.id);
  const stopTrying = () => (trial = {});

  // A mount can be tried only with all four pieces of its set on (worn, or being tried); one you own is never blocked.
  const fullSetOn = (set: ShadowSet) => {
    const on = shown as Record<string, string | undefined>;
    return SET_PIECE_SLOTS.every((slot) => SHADOW_CATALOG.some((i) => i.set === set && i.slot === slot && i.id === on[slot]));
  };
  const setOf = (item: ShopItem) => shadowItem(item.id)?.set;
  const tryBlocked = (item: ShopItem) => {
    const set = item.slot === 'mount' && active === 'shadow' ? setOf(item) : undefined;
    return !!set && trial[item.slot] !== item.id && !owned.has(item.id) && !fullSetOn(set);
  };
  /** Buying a mount needs all four pieces of its set owned (the rule is enforced in buy()). */
  const buyBlocked = (item: ShopItem) => {
    const set = item.slot === 'mount' ? setOf(item) : undefined;
    return !!set && !ownsFullSet(set, owned);
  };
  // Shown inline above the card's buttons until the next action.
  let notice = $state('');
  function onTry(item: ShopItem) {
    if (tryBlocked(item)) {
      const set = SET_NAMES[setOf(item)!];
      notice = `To preview ${item.name}, wear or try all four ${set} pieces first. Use "Try the whole set" in the ${set} section.`;
      return;
    }
    notice = '';
    toggleTry(item);
  }
  function untry(slot: string) {
    const { [slot]: _, ...rest } = trial;
    trial = rest;
  }

  // ---- items ----
  type CardState = 'equipped' | 'owned' | 'buyable' | 'short' | 'locked';
  function stateOf(item: ShopItem): CardState {
    if ((wardrobe.state.equipped[item.character] as Record<string, string | undefined>)[item.slot] === item.id) return 'equipped';
    if (owned.has(item.id)) return 'owned';
    if (item.price === null) return 'locked';
    return balance >= item.price ? 'buyable' : 'short';
  }
  // A mount shows only with its set's armour, so its picture wears that armour too.
  const thumb = (item: ShopItem) => (item.requires ? { armour: item.requires, [item.slot]: item.id } : { [item.slot]: item.id });

  const inklingBySlot = SLOTS.map((s) => ({ slot: s, label: SLOT_LABELS[s].name, items: CATALOG.filter((i) => i.slot === s).map((i) => shopItem(i.id)!) }));
  // Heavenbreaker (Wukong) comes last, and its fifth item is the Somersault (the cloud).
  const SET_ORDER: ShadowSet[] = ['dragon', 'devil', 'ninja', 'wukong'];
  const shadowBySet = SET_ORDER.map((s) => ({ set: s, items: SHADOW_CATALOG.filter((i) => i.set === s).map((i) => shopItem(i.id)!) }));
  const shadowWeapons = SHADOW_CATALOG.filter((i) => i.slot === 'weapon').map((i) => shopItem(i.id)!);

  // ---- the item card ----
  let openId = $state<string | null>(null);
  const card = $derived(openId ? shopItem(openId)! : null);
  const cardState = $derived(card ? stateOf(card) : null);
  let confirming = $state(false);
  let cardError = $state<string | null>(null);
  let busy = $state(false);
  let dialog: HTMLDialogElement;
  let opener: HTMLElement | null = null;
  function openCard(item: ShopItem) {
    opener = currentOpener();
    openId = item.id;
    confirming = false;
    cardError = null;
    notice = '';
    dialog.showModal();
  }
  async function confirmBuy() {
    if (!card) return;
    busy = true;
    const r = await wardrobe.buy(card.id).catch(() => null);
    busy = false;
    if (r?.ok) confirming = false;
    else cardError = r ? (r.reason === 'poor' ? 'Not enough Ink Drops.' : 'You already own this.') : 'Could not save the purchase.';
  }
  let status = $state('');
  async function wear(item: ShopItem) {
    await wardrobe.wear(item.id);
    // What you wear replaces what you were only trying in that slot.
    const { [item.slot]: _, ...rest } = trial;
    trial = rest;
    status = `${item.name} equipped.`;
  }
  async function takeOff(slot: string, name: string) {
    await wardrobe.takeOff(active, slot);
    status = `${name} taken off.`;
  }
  async function choose(c: Character) {
    await wardrobe.setActive(c);
    swing?.cancel();
    pose = 'idle';
    trial = {};
    status = `${CHARACTER_NAMES[c]} is now in use.`;
  }
</script>

{#snippet tile(item: ShopItem)}
  {@const st = stateOf(item)}
  <li>
    <button
      type="button"
      class="tile"
      class:worn={st === 'equipped'}
      class:locked={st === 'locked'}
      class:trying={trial[item.slot] === item.id}
      data-testid="item-{item.id}"
      data-state={st}
      data-trying={trial[item.slot] === item.id}
      aria-label="{item.name}: {st === 'equipped' ? 'equipped' : st === 'owned' ? 'owned' : st === 'locked' ? 'locked' : `${item.price} Ink Drops`}"
      onclick={() => openCard(item)}
    >
      <span class="pic"><Mascot character={item.character} pose="idle" outfit={thumb(item)} size={84} /></span>
      <span class="name">{item.name}</span>
      <span class="state">
        {#if st === 'equipped'}Equipped
        {:else if st === 'owned'}Owned
        {:else if st === 'locked'}Locked
        {:else}{item.price} Ink Drops{/if}
        {#if st === 'short'}<br />Need {item.price! - balance} more{/if}
        {#if trial[item.slot] === item.id}<br />Trying{/if}
      </span>
    </button>
  </li>
{/snippet}

<TopBar><HeaderProgress /></TopBar>
<main data-testid="wardrobe">
  <h1 class="display">Wardrobe</h1>
  <p class="lead">Earn 1 Ink Drop for every 10 XP, in any track. Tap an item to see its story, try it on, or buy it. Looks only: XP, levels and grading never change.</p>

  <div class="layout">
    <div class="aside">
    <div class="switch" role="radiogroup" aria-label="Character">
      {#each CHARACTERS as c (c)}
        <label class="choice" class:selected={active === c}>
          <input type="radio" name="wardrobe-character" value={c} checked={active === c} data-testid="char-{c}" onchange={() => choose(c)} />
          <span class="cname">{CHARACTER_NAMES[c]}</span>
          <span class="sub">{active === c ? 'In use' : c === 'inkling' ? 'The ink-drop mascot' : 'The silhouette fighter'}</span>
        </label>
      {/each}
    </div>
    <section class="center" aria-label="Preview" bind:this={stage}>
      <div class="stage" data-testid="wardrobe-preview">
        {#key shownKey}
          <div class="figure">
            {#key punch}<div class:punch={punch > 0 && pose === 'fighting'}><Mascot character={active} {pose} outfit={shown} size={280} {frame} {flare} /></div>{/key}
          </div>
        {/key}
        {#if !ownGround}<div class="pedestal" aria-hidden="true"><div class="rim"></div><div class="top"></div></div>{/if}
      </div>
      <div class="poses" role="group" aria-label="Preview pose">
        {#each POSES as p (p.id)}
          <button type="button" class="pose" aria-pressed={pose === p.id} data-testid="pose-{p.id}" onclick={() => pick(p.id)}>{p.label}</button>
        {/each}
      </div>
      {#if trialIds.length}
        <p class="trying" data-testid="trying">
          Trying on: {trialIds.map((id) => shopItem(id)?.name).join(', ')}.
          <InkButton variant="secondary" data-testid="stop-trying" onclick={stopTrying}>Stop trying</InkButton>
        </p>
      {/if}
    </section>

    {#if wardrobe.error}
      <p class="error" role="alert">Your wardrobe couldn’t load. Reload the page to try again.</p>
    {:else if !wardrobe.loaded}
      <p class="loading" role="status">Loading your wardrobe…</p>
    {:else}
    <PaperPanel title="Wearing" level={2}>
      <p class="balance" data-testid="wardrobe-balance"><strong>{balance}</strong> Ink Drops to spend</p>
      <ul class="wearing" data-testid="wearing">
        {#each wearing as w (w.slot)}
          <li data-slot={w.slot}>
            <span class="slot">{w.label}</span>
            {#if trial[w.slot]}
              <span>{shopItem(trial[w.slot])?.name} <em class="tag">Trying</em></span>
              <InkButton variant="secondary" aria-label="Stop trying {shopItem(trial[w.slot])?.name}" data-testid="untry-{w.slot}" onclick={() => untry(w.slot)}>Remove</InkButton>
            {:else if worn[w.slot]}
              <span>{shopItem(worn[w.slot]!)?.name}</span>
              <InkButton variant="secondary" aria-label="Take off {shopItem(worn[w.slot]!)?.name}" data-testid="takeoff-{w.slot}" onclick={() => takeOff(w.slot, shopItem(worn[w.slot]!)?.name ?? w.label)}>Take off</InkButton>
            {:else}
              <span class="none">{w.none}</span>
            {/if}
          </li>
        {/each}
      </ul>
      <p class="sr" role="status" aria-live="polite">{status}</p>
    </PaperPanel>
    {/if}

    </div>
    <div class="shop">
    {#if wardrobe.error || !wardrobe.loaded}
      <PaperPanel title="Items" level={2}><p class="loading">{wardrobe.error ? 'Items are unavailable.' : 'Loading items…'}</p></PaperPanel>
    {:else if active === 'inkling'}
      <PaperPanel title="Inkling's items" level={2}>
        <div class="slotgrid">
      {#each inklingBySlot as g (g.slot)}
          <section class="group" aria-labelledby="slot-{g.slot}">
            <h3 id="slot-{g.slot}" class="display">{g.label}</h3>
            <ul class="tiles">{#each g.items as item (item.id)}{@render tile(item)}{/each}</ul>
          </section>
        {/each}
        </div>
      </PaperPanel>
    {:else}
      <PaperPanel title="Shadow's items" level={2}>
        {#each shadowBySet as g (g.set)}
          <section class="group" aria-labelledby="set-{g.set}">
            <div class="grouphead">
              <h3 id="set-{g.set}" class="display">{SET_NAMES[g.set]}</h3>
              <InkButton variant="secondary" data-testid="tryset-{g.set}" aria-pressed={setTried(g.set)} onclick={() => trySet(g.set)}>
                {setTried(g.set) ? 'Trying the set' : 'Try the whole set'}
              </InkButton>
            </div>
            <ul class="tiles">{#each g.items as item (item.id)}{@render tile(item)}{/each}</ul>
          </section>
        {/each}
        <section class="group" aria-labelledby="weapons">
          <h3 id="weapons" class="display">Weapons</h3>
          <ul class="tiles">{#each shadowWeapons as item (item.id)}{@render tile(item)}{/each}</ul>
        </section>
      </PaperPanel>
    {/if}
    </div>
  </div>
</main>

<dialog
  bind:this={dialog}
  aria-labelledby="card-title"
  data-testid="item-card"
  onclose={() => {
    notice = '';
    openId = null;
    confirming = false;
    returnFocus(opener);
  }}
>
  {#if card}
    <div class="cardhead">
      <span class="cardpic"><Mascot character={card.character} pose="idle" outfit={thumb(card)} size={120} /></span>
      <div>
        <h2 id="card-title" class="display">{card.name}</h2>
        <p class="meta">
          {slotName(card)}{#if shadowItem(card.id)?.set} · {SET_NAMES[shadowItem(card.id)!.set!]}{/if}
          {#if shadowItem(card.id)?.attack} · Attack: {ATTACK_NAMES[shadowItem(card.id)!.attack!]}{/if}
        </p>
        <p class="stateline" data-testid="card-state">
          {#if cardState === 'equipped'}<strong>Equipped</strong>
          {:else if cardState === 'owned'}<strong>Owned</strong>
          {:else if cardState === 'locked'}<strong>Locked</strong>
          {:else}<strong>{card.price} Ink Drops</strong>{#if cardState === 'short'}{' · '}Need {card.price! - balance} more{/if}{/if}
        </p>
      </div>
    </div>
    <p class="lore" data-testid="card-lore">{LORE[card.id] ?? card.description}</p>
    {#if card.slot === 'mount'}
      <p class="req" id="mount-note" data-testid="card-mount-note">Own all four {SET_NAMES[setOf(card)!]} pieces (head piece, armour, gauntlets and boots) to buy this mount. To preview it, wear or try the whole set first.</p>
    {:else if card.requires}<p class="req" data-testid="card-needs">Needs the {shadowItem(card.requires)?.name} to show.</p>{/if}
    {#if cardState === 'locked'}<p class="req">{card.description}</p>{/if}

    {#if confirming}
      <p class="prose" data-testid="buy-text" role="alert">Buy {card.name} for {card.price} Ink Drops? You have {balance}; after buying you will have {balance - (card.price ?? 0)}.</p>
      {#if cardError}<p class="error" role="alert">{cardError}</p>{/if}
      <div class="actions">
        <!-- svelte-ignore a11y_autofocus -->
        <InkButton variant="secondary" autofocus disabled={busy} onclick={() => (confirming = false)}>Not yet</InkButton>
        <InkButton disabled={busy} data-testid="card-confirm" onclick={confirmBuy}>{busy ? 'Buying…' : `Buy for ${card.price}`}</InkButton>
      </div>
    {:else}
      <p class="notice" id="try-notice" role="status" data-testid="try-notice">{notice}</p>
      <div class="actions">
        <InkButton variant="secondary" data-testid="card-close" onclick={() => dialog.close()}>Close</InkButton>
        <InkButton variant="secondary" class="try" aria-pressed={trial[card.slot] === card.id} aria-disabled={tryBlocked(card)} aria-describedby={tryBlocked(card) ? 'try-notice' : undefined} data-testid="card-try" onclick={() => onTry(card!)}>
          {trial[card.slot] === card.id ? 'Stop trying' : 'Try'}
        </InkButton>
        {#if cardState === 'buyable' || cardState === 'short'}
          <InkButton
            disabled={cardState === 'short' || buyBlocked(card)}
            aria-describedby={buyBlocked(card) ? 'mount-note' : undefined}
            data-testid="card-buy"
            onclick={() => ((confirming = true), (notice = ''))}>Buy</InkButton>
        {:else if cardState === 'owned'}
          <InkButton data-testid="card-wear" onclick={() => wear(card!)}>Wear</InkButton>
        {:else if cardState === 'equipped'}
          <InkButton data-testid="card-takeoff" onclick={() => takeOff(card!.slot, card!.name)}>Take off</InkButton>
        {/if}
      </div>
    {/if}
  {/if}
</dialog>

<style>
  main {
    max-width: 1560px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  h1 {
    margin: 0;
  }
  .lead {
    margin: 0;
    max-width: 62ch;
    padding: 6px 10px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .switch {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    width: 100%;
  }
  .choice {
    position: relative;
    flex: 1 1 150px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
    min-height: 44px;
  }
  .choice:hover {
    box-shadow: 2px 2px 0 var(--line);
  }
  .choice.selected {
    color: var(--on-fill);
    background: var(--reward);
    border-width: var(--border);
    padding: 6px 10px;
    box-shadow: var(--shadow-small);
  }
  .choice:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .choice input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  .cname {
    font-weight: 700;
    font-size: 18px;
  }
  .sub {
    font-size: 14px;
  }

  /* Two columns: the character on its pedestal (stays in view while you browse) and the store beside it. */
  .layout {
    display: grid;
    grid-template-columns: minmax(340px, 440px) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
  }
  .aside {
    position: sticky;
    top: 12px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: calc(100vh - 24px);
    overflow-y: auto;
    padding: 2px 6px 8px 2px;
  }
  .shop {
    min-width: 0;
  }
  .center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .stage {
    position: relative;
    width: 100%;
    max-width: 380px;
    height: 380px;
    display: flex;
    justify-content: center;
    align-items: flex-end;
  }
  .figure {
    position: relative;
    z-index: 2;
    margin-bottom: 50px;
    animation: change 380ms ease-out;
  }
  /* A quick pop when the outfit changes, like stepping out from behind a curtain. */
  @keyframes change {
    0% {
      transform: scale(0.94);
      filter: brightness(2.2);
    }
    100% {
      transform: none;
      filter: none;
    }
  }
  .punch {
    transform-origin: 50% 90%;
    animation: punch 360ms ease-out;
  }
  @keyframes punch {
    0% {
      transform: none;
    }
    35% {
      transform: translateX(22px) rotate(8deg) scale(1.06);
    }
    100% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .figure,
    .punch {
      animation: none;
    }
  }
  .pedestal {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 300px;
    height: 96px;
    transform: translateX(-50%);
  }
  .pedestal .top {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 56px;
    border-radius: 50%;
    background:
      radial-gradient(var(--halftone) 20%, transparent 22%) 0 0 / 8px 8px,
      var(--reward);
    border: var(--border) solid var(--ink);
    z-index: 1;
  }
  .pedestal .rim {
    position: absolute;
    left: 0;
    right: 0;
    top: 28px;
    height: 56px;
    border-radius: 0 0 50% 50% / 0 0 100% 100%;
    background: var(--panel);
    border: var(--border) solid var(--ink);
    box-shadow: var(--shadow-small);
    z-index: 0;
  }
  .poses {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  .pose {
    font: inherit;
    font-weight: 700;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 14px;
    min-height: 44px;
    cursor: pointer;
  }
  .pose[aria-pressed='true'] {
    color: var(--on-fill);
    background: var(--info);
    border-width: var(--border);
    padding: 4px 12px;
  }
  .pose:hover {
    box-shadow: 2px 2px 0 var(--line);
  }
  .pose:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .trying {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 0;
    padding: 6px 10px;
    text-align: center;
    background: var(--panel);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .loading {
    margin: 0;
    padding: 6px 8px;
    background: var(--locked);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .balance {
    margin: 0;
    font-size: 18px;
  }
  .wearing {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }
  .wearing li {
    display: grid;
    grid-template-columns: 84px 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
    border-bottom: 1px dashed var(--muted);
    min-height: 48px;
  }
  .tag {
    font-size: 13px;
    font-style: normal;
    font-weight: 700;
    padding: 0 6px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .slot,
  .none {
    color: var(--muted);
    font-size: 14px;
  }
  .sr {
    margin: 0;
    font-size: 14px;
    min-height: 1em;
  }

  .group {
    margin-bottom: 14px;
  }
  /* Inkling has few items per slot: lay the slots out in columns so the store fills the width. */
  .slotgrid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr));
    column-gap: 24px;
  }
  .grouphead {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .group h3 {
    margin: 8px 0 4px;
    font-size: 22px;
  }
  .tiles {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 10px;
  }
  .tile {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 8px 6px;
    font: inherit;
    color: var(--ink);
    text-align: center;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .tile:hover {
    box-shadow: var(--shadow-small);
  }
  .tile:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .tile.worn {
    border-width: var(--border);
    padding: 6px 4px;
    box-shadow: var(--shadow-small);
  }
  .tile.trying {
    border-style: dashed;
    border-width: var(--border);
    padding: 6px 4px;
  }
  .tile.locked {
    background: var(--locked);
    border-style: dashed;
  }
  .name {
    font-weight: 700;
    font-size: 15px;
    line-height: 1.15;
  }
  .state {
    font-size: 14px;
    color: var(--muted);
  }

  dialog {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 16px 20px;
    width: min(480px, calc(100vw - 32px));
  }
  dialog::backdrop {
    background: var(--backdrop);
  }
  .cardhead {
    display: flex;
    gap: 14px;
    align-items: center;
  }
  .cardhead h2 {
    margin: 0;
    font-size: 26px;
  }
  .meta,
  .stateline {
    margin: 2px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .stateline {
    color: var(--ink);
    font-size: 16px;
  }
  .lore {
    margin: 12px 0 8px;
    font-size: 16px;
    line-height: 1.45;
  }
  dialog :global(.ink-button.try[aria-disabled='true']) {
    cursor: not-allowed;
    color: var(--ink);
    background: var(--panel);
    border-style: dashed;
  }
  .notice {
    margin: 8px 0 0;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--locked);
  }
  /* Kept in the DOM while empty so the message is announced when it appears. */
  .notice:empty {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .req {
    margin: 0 0 8px;
    font-size: 14px;
    color: var(--muted);
  }
  dialog p.prose {
    margin: 0 0 10px;
  }
  .error {
    margin: 0 0 10px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--error-fill);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 8px;
  }
  @media (max-width: 900px) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
    .aside {
      position: static;
      max-height: none;
      overflow: visible;
    }
    .stage {
      height: 340px;
    }
  }
</style>
