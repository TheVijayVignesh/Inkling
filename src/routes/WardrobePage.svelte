<script lang="ts">
  // The Wardrobe: pick Inkling or Shadow, see it in its outfit, and spend Ink Drops (1 per 10 XP earned, all tracks) on
  // cosmetic items. Nothing here changes XP, grading or any gate. State words, not colour alone: Equipped, Owned, price,
  // "Need N more", Locked with the reason.
  import { InkButton, Mascot, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { wardrobe } from '../lib/avatar/wardrobe.svelte';
  import { CHARACTERS, CHARACTER_NAMES, shopItem, type Character, type ShopItem } from '../lib/avatar/wardrobe';
  import { CATALOG, SLOTS, SLOT_LABELS, type Outfit } from '../lib/avatar/catalog';
  import { AURA, SET_NAMES, SHADOW_CATALOG, SHADOW_SETS, shadowItem, type Attack, type ShadowOutfit, type ShadowSet, type ShadowSlot } from '../lib/avatar/shadow/catalog';
  import { fullSet, onCloud } from '../lib/avatar/shadow/poses';
  import type { MascotPose } from '../lib/home/model';
  import { currentOpener, returnFocus } from '../lib/ui/opener';

  progress.ensure();
  wardrobe.ensure();

  const active = $derived(wardrobe.active);
  const owned = $derived(wardrobe.owned);
  const balance = $derived(wardrobe.balance);

  // ---- preview ----
  const POSES: { id: MascotPose; label: string }[] = [
    { id: 'idle', label: 'Idle' },
    { id: 'cheering', label: 'Victory' },
    { id: 'sleeping', label: 'Rest' },
    { id: 'fighting', label: 'Fight' },
  ];
  let pose = $state<MascotPose>('idle');

  // ---- what each character's slots are called ----
  const SHADOW_SLOT_LABELS: Record<ShadowSlot, { name: string; none: string }> = {
    head: { name: 'Head', none: 'Bare head' },
    armour: { name: 'Armour', none: 'Bare chest' },
    gauntlets: { name: 'Gauntlets', none: 'Bare hands' },
    boots: { name: 'Boots', none: 'Bare feet' },
    weapon: { name: 'Weapon', none: 'Fists' },
    mount: { name: 'Mount', none: 'On foot' },
  };
  const SHADOW_SLOT_ORDER: ShadowSlot[] = ['head', 'armour', 'gauntlets', 'boots', 'weapon', 'mount'];
  const ATTACK_NAMES: Record<Attack, string> = {
    punch: 'punch',
    slash: 'slash',
    thrust: 'thrust',
    smash: 'smash',
    cleave: 'cleave',
    'double-stab': 'double stab',
    sweep: 'sweep',
  };
  const SET_TEXT: Record<ShadowSet, { armour: string; aura: string }> = {
    dragon: { armour: 'Rests kneeling. Victory: raises the weapon and roars.', aura: 'azure' },
    devil: { armour: 'Rests on a throne of bones. Victory: laughs, arms wide.', aura: 'crimson' },
    wukong: { armour: 'Rests meditating. Victory: crane stance, weapon overhead.', aura: 'gold' },
    ninja: { armour: 'Rests crouching. Victory: hand raised before the face.', aura: 'purple' },
  };

  /** The slot rows of the "Wearing" list for the character in use. */
  const wearing = $derived(
    active === 'inkling'
      ? SLOTS.map((s) => ({ slot: s as string, label: SLOT_LABELS[s].name, none: SLOT_LABELS[s].none, id: (wardrobe.inklingOutfit as Outfit)[s] }))
      : SHADOW_SLOT_ORDER.map((s) => ({ slot: s as string, label: SHADOW_SLOT_LABELS[s].name, none: SHADOW_SLOT_LABELS[s].none, id: (wardrobe.shadowOutfit as ShadowOutfit)[s] })),
  );
  const aura = $derived(active === 'shadow' ? fullSet(wardrobe.shadowOutfit) : undefined);
  const weapon = $derived(shadowItem(wardrobe.shadowOutfit.weapon));
  const cloudHidden = $derived(!!wardrobe.shadowOutfit.mount && !onCloud(wardrobe.shadowOutfit));

  // ---- cards ----
  type CardState = 'equipped' | 'owned' | 'buyable' | 'short' | 'locked';
  function stateOf(item: ShopItem): CardState {
    const worn = (wardrobe.state.equipped[item.character] as Record<string, string | undefined>)[item.slot] === item.id;
    if (worn) return 'equipped';
    if (owned.has(item.id)) return 'owned';
    if (item.price === null) return 'locked';
    return balance >= item.price ? 'buyable' : 'short';
  }
  /** A figure wearing only this item, for the card picture. */
  function thumb(item: ShopItem): { outfit: Outfit | ShadowOutfit; pose: MascotPose } {
    if (item.id === 'wukong-cloud') return { outfit: { armour: 'wukong-armour', mount: item.id }, pose: 'idle' };
    return { outfit: { [item.slot]: item.id }, pose: 'idle' };
  }

  const inklingBySlot = SLOTS.map((s) => ({ slot: s, label: SLOT_LABELS[s].name, items: CATALOG.filter((i) => i.slot === s).map((i) => shopItem(i.id)!) }));
  const shadowBySet = SHADOW_SETS.map((s) => ({ set: s, items: SHADOW_CATALOG.filter((i) => i.set === s && i.slot !== 'mount').map((i) => shopItem(i.id)!) }));
  const shadowWeapons = SHADOW_CATALOG.filter((i) => i.slot === 'weapon').map((i) => shopItem(i.id)!);
  const cloud = shopItem('wukong-cloud')!;

  // ---- buying ----
  let buying = $state<ShopItem | null>(null);
  let buyError = $state<string | null>(null);
  let busy = $state(false);
  let dialog: HTMLDialogElement;
  let opener: HTMLElement | null = null;
  function ask(item: ShopItem) {
    opener = currentOpener();
    buying = item;
    buyError = null;
    dialog.showModal();
  }
  async function confirmBuy() {
    if (!buying) return;
    busy = true;
    const r = await wardrobe.buy(buying.id).catch(() => null);
    busy = false;
    if (r?.ok) dialog.close();
    else buyError = r ? (r.reason === 'poor' ? 'Not enough Ink Drops.' : 'You already own this.') : 'Could not save the purchase.';
  }
  let status = $state('');
  async function wear(item: ShopItem) {
    await wardrobe.wear(item.id);
    status = `${item.name} equipped.`;
  }
  async function takeOff(slot: string, name: string) {
    await wardrobe.takeOff(active, slot);
    status = `${name} taken off.`;
  }
  async function choose(c: Character) {
    await wardrobe.setActive(c);
    pose = 'idle';
    status = `${CHARACTER_NAMES[c]} is now in use.`;
  }
</script>

{#snippet card(item: ShopItem)}
  {@const st = stateOf(item)}
  {@const t = thumb(item)}
  <li class="card" class:locked={st === 'locked'} class:worn={st === 'equipped'} data-testid="item-{item.id}" data-state={st}>
    <span class="pic"><Mascot character={item.character} pose={t.pose} outfit={t.outfit} size={72} /></span>
    <div class="text">
      <h4>{item.name}</h4>
      <p class="desc">{item.description}</p>
      {#if item.character === 'shadow' && shadowItem(item.id)?.attack}<p class="desc">Attack: {ATTACK_NAMES[shadowItem(item.id)!.attack!]}.</p>{/if}
      {#if item.requires}<p class="desc">Needs Monkey King mail.</p>{/if}
      <p class="state">
        {#if st === 'equipped'}<strong>Equipped</strong>
        {:else if st === 'owned'}<strong>Owned</strong>
        {:else if st === 'locked'}<strong>Locked</strong>: {item.description}
        {:else}<strong>{item.price} Ink Drops</strong>{#if st === 'short'}{' · '}Need {item.price! - balance} more{/if}{/if}
      </p>
    </div>
    <div class="act">
      {#if st === 'equipped'}
        <InkButton variant="secondary" aria-label="Take off {item.name}" data-testid="takeoff-{item.id}" onclick={() => takeOff(item.slot, item.name)}>Take off</InkButton>
      {:else if st === 'owned'}
        <InkButton variant="secondary" aria-label="Wear {item.name}" data-testid="wear-{item.id}" onclick={() => wear(item)}>Wear</InkButton>
      {:else if st === 'buyable' || st === 'short'}
        <InkButton aria-label="Buy {item.name}" data-testid="buy-{item.id}" disabled={st === 'short'} onclick={() => ask(item)}>Buy</InkButton>
      {/if}
    </div>
  </li>
{/snippet}

<TopBar><HeaderProgress /></TopBar>
<main data-testid="wardrobe">
  <h1 class="display">Wardrobe</h1>
  <p class="prose lead">
    Earn 1 Ink Drop for every 10 XP, in any track, and spend them on looks for your character. Cosmetic only: buying never changes your XP, levels or grading.
  </p>

  <div class="top">
    <PaperPanel title="Your character" level={2}>
      <div class="switch" role="radiogroup" aria-label="Character">
        {#each CHARACTERS as c (c)}
          <label class="choice" class:selected={active === c}>
            <input type="radio" name="wardrobe-character" value={c} checked={active === c} data-testid="char-{c}" onchange={() => choose(c)} />
            <span class="name">{CHARACTER_NAMES[c]}</span>
            <span class="sub">{c === 'inkling' ? 'The ink-drop mascot' : 'The silhouette fighter'}{active === c ? ' · in use' : ''}</span>
          </label>
        {/each}
      </div>

      <div class="preview">
        <div class="stage" data-testid="wardrobe-preview"><Mascot character={active} {pose} size={200} /></div>
        <div class="poses" role="group" aria-label="Preview pose">
          {#each POSES as p (p.id)}
            <button type="button" class="pose" aria-pressed={pose === p.id} onclick={() => (pose = p.id)}>{p.label}</button>
          {/each}
        </div>
      </div>
    </PaperPanel>

    <PaperPanel title="Wearing" level={2}>
      <p class="balance" data-testid="wardrobe-balance"><strong>{balance}</strong> Ink Drops to spend</p>
      <ul class="wearing" data-testid="wearing">
        {#each wearing as w (w.slot)}
          <li data-slot={w.slot}>
            <span class="slot">{w.label}</span>
            {#if w.id}
              <span class="item">{shopItem(w.id)?.name}</span>
              <InkButton variant="secondary" aria-label="Take off {shopItem(w.id)?.name}" data-testid="takeoff-{w.slot}" onclick={() => takeOff(w.slot, shopItem(w.id!)?.name ?? w.label)}>Take off</InkButton>
            {:else}
              <span class="item none">{w.none}</span>
            {/if}
          </li>
        {/each}
      </ul>
      {#if active === 'shadow'}
        <p class="note" data-testid="shadow-notes">
          {#if weapon}Attack in boss fights: {ATTACK_NAMES[weapon.attack!]}.{:else}No weapon: fists.{/if}
          {#if aura} Full {SET_NAMES[aura]} set: {SET_TEXT[aura].aura} aura on.{:else} Wear all four pieces of one set for its aura.{/if}
          {#if cloudHidden} The Somersault Cloud only shows with the Monkey King mail.{/if}
        </p>
      {/if}
      <p class="sr" role="status" aria-live="polite">{status}</p>
    </PaperPanel>
  </div>

  {#if active === 'inkling'}
    <PaperPanel title="Inkling's store" level={2}>
      {#each inklingBySlot as g (g.slot)}
        <section class="group" aria-labelledby="slot-{g.slot}">
          <h3 id="slot-{g.slot}" class="display">{g.label}</h3>
          <ul class="cards">{#each g.items as item (item.id)}{@render card(item)}{/each}</ul>
        </section>
      {/each}
    </PaperPanel>
  {:else}
    <PaperPanel title="Shadow's store" level={2}>
      {#each shadowBySet as g (g.set)}
        <section class="group" aria-labelledby="set-{g.set}">
          <h3 id="set-{g.set}" class="display">{SET_NAMES[g.set]}</h3>
          <p class="setnote">
            The armour decides the moves: {SET_TEXT[g.set].armour} All four pieces together add a <span class="swatch" style:background={AURA[g.set]} aria-hidden="true"></span>{SET_TEXT[g.set].aura} aura that flares when attacking.
          </p>
          <ul class="cards">{#each g.items as item (item.id)}{@render card(item)}{/each}</ul>
        </section>
      {/each}
      <section class="group" aria-labelledby="weapons">
        <h3 id="weapons" class="display">Weapons</h3>
        <p class="setnote">A weapon changes Shadow's stance and its boss-fight attack. Never damage or grading.</p>
        <ul class="cards">{#each shadowWeapons as item (item.id)}{@render card(item)}{/each}</ul>
      </section>
      <section class="group" aria-labelledby="cloud">
        <h3 id="cloud" class="display">Somersault Cloud</h3>
        <p class="setnote">You can buy it any time, but it only shows with the Monkey King mail.</p>
        <ul class="cards">{@render card(cloud)}</ul>
      </section>
    </PaperPanel>
  {/if}
</main>

<dialog
  bind:this={dialog}
  role="alertdialog"
  aria-labelledby="buy-title"
  aria-describedby="buy-text"
  data-testid="buy-dialog"
  onclose={() => {
    buying = null;
    returnFocus(opener);
  }}
>
  <h2 id="buy-title" class="display">Buy {buying?.name}?</h2>
  <p id="buy-text" class="prose">
    {#if buying}
      Price {buying.price} Ink Drops. You have {balance}; after buying you will have {balance - (buying.price ?? 0)}.
    {/if}
  </p>
  {#if buyError}<p class="error" role="alert">{buyError}</p>{/if}
  <div class="actions">
    <!-- svelte-ignore a11y_autofocus -->
    <InkButton variant="secondary" autofocus disabled={busy} onclick={() => dialog.close()}>Cancel</InkButton>
    <InkButton disabled={busy} data-testid="confirm-buy" onclick={confirmBuy}>{busy ? 'Buying…' : `Buy for ${buying?.price ?? ''}`}</InkButton>
  </div>
</dialog>

<style>
  main {
    max-width: 1180px;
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
  .top {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }
  .switch {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .choice {
    position: relative;
    flex: 1 1 150px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
    min-height: 44px;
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
  .name {
    font-weight: 700;
    font-size: 18px;
  }
  .sub {
    font-size: 14px;
  }
  .preview {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .stage {
    display: flex;
    justify-content: center;
    padding: 8px;
    min-height: 240px;
    align-items: flex-end;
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
  .pose:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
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
    grid-template-columns: 96px 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
    border-bottom: 1px dashed var(--muted);
    min-height: 48px;
  }
  .slot {
    color: var(--muted);
    font-size: 14px;
  }
  .item.none {
    color: var(--muted);
  }
  .note,
  .setnote {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .sr {
    margin: 0;
    font-size: 14px;
    min-height: 1em;
  }
  .group {
    margin-bottom: 12px;
  }
  .group h3 {
    margin: 8px 0 4px;
    font-size: 22px;
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    margin-right: 4px;
    border: 1.5px solid var(--ink);
    border-radius: 50%;
    vertical-align: -1px;
  }
  .cards {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }
  .card {
    display: grid;
    grid-template-columns: 76px 1fr;
    grid-template-areas:
      'pic text'
      'act act';
    gap: 4px 10px;
    padding: 8px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .card.worn {
    border-width: var(--border);
    padding: 6px;
    box-shadow: var(--shadow-small);
  }
  .card.locked {
    background: var(--locked);
    border-style: dashed;
  }
  .pic {
    grid-area: pic;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .text {
    grid-area: text;
    min-width: 0;
  }
  .act {
    grid-area: act;
  }
  h4 {
    margin: 0;
    font-size: 17px;
  }
  .desc {
    margin: 2px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .state {
    margin: 4px 0 0;
    font-size: 15px;
  }
  dialog {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 16px 20px;
    width: min(460px, calc(100vw - 32px));
  }
  dialog::backdrop {
    background: var(--backdrop);
  }
  dialog h2 {
    margin: 0 0 8px;
    font-size: 26px;
  }
  dialog p {
    margin: 0 0 12px;
  }
  .error {
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--error-fill);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
  }
  @media (max-width: 760px) {
    .top {
      grid-template-columns: minmax(0, 1fr);
    }
    .wearing li {
      grid-template-columns: 84px 1fr auto;
    }
  }
</style>
