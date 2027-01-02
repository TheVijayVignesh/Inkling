<script lang="ts">
  import AiSetupPanel from './AiSetupPanel.svelte';
  import { settingsDialog } from '../settings.svelte';
  import { currentOpener, returnFocus } from './opener';
  import InkButton from './InkButton.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { PALETTES } from '../theme/palettes';
  import { theme, MODE_PREFS, type ModePref } from '../theme/theme.svelte';
  import { createProgressStore } from '../store/db';
  import { sound } from '../sound/sound.svelte';
  import { devTools } from '../dev.svelte';
  import { progress } from '../progress/progress.svelte';
  import { wardrobe } from '../avatar/wardrobe.svelte';
  import { CHARACTERS, CHARACTER_NAMES } from '../avatar/wardrobe';
  import { backup } from '../store/backup.svelte';
  import { PROXY } from '../hosting';
  import { validateSnapshot, type Snapshot } from '../store/snapshot';
  import { runtimeStored } from '../runner/runtimeStored.svelte';
  import { clearRuntimeCaches, formatBytes, listRuntimeCaches, type RuntimeCacheReport } from '../runner/runtimeCache';

  const MODE_LABEL: Record<ModePref, string> = { light: 'Light', dark: 'Dark', system: 'System' };
  let confirming = $state(false);
  // Once shown (dev build, or the switch is on), the Developer section stays for the session so it can be switched off.
  let devShown = $state(devTools.available || devTools.unlockAll);
  $effect(() => {
    if (devTools.unlockAll) devShown = true;
  });
  let confirmingWardrobe = $state(false);
  let wardrobeBusy = $state(false);
  let wardrobeError = $state<string | null>(null);
  let resetting = $state(false);
  let resetError = $state<string | null>(null);

  async function resetProgress() {
    resetting = true;
    resetError = null;
    try {
      const store = createProgressStore();
      await store.resetProgress();
      await store.close();
      // Every open screen rebuilds from the (now empty) progress data.
      location.reload();
    } catch (e) {
      resetError = `Could not reset: ${e instanceof Error ? e.message : String(e)}`;
      resetting = false;
    }
  }

  // Backups: the status line ages while the dialog is open; "Restore…" asks first (it replaces this browser's progress).
  let tick = $state(0);
  let backingUp = $state(false);
  let restoring = $state(false);
  let confirmingRestore = $state(false);
  let restoreError = $state<string | null>(null);
  let fileError = $state<string | null>(null);
  let pending = $state<{ id?: number; snapshot?: Snapshot; when: number; answers: number } | null>(null);
  let fileInput: HTMLInputElement;
  const when = (t: number) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

  async function backUpNow() {
    backingUp = true;
    await backup.run(true);
    await backup.refreshPoints();
    backingUp = false;
  }

  function askRestore(p: NonNullable<typeof pending>) {
    pending = p;
    restoreError = null;
    confirmingRestore = true;
  }

  async function restore() {
    if (!pending) return;
    restoring = true;
    restoreError = null;
    try {
      await backup.restore(pending.snapshot ?? (await backup.fetchPoint(pending.id!)));
      location.reload();
    } catch (e) {
      restoreError = `Could not restore: ${e instanceof Error ? e.message : String(e)}`;
      restoring = false;
    }
  }

  async function downloadCopy() {
    const url = URL.createObjectURL(new Blob([await backup.copyText()], { type: 'application/json' }));
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const a = Object.assign(document.createElement('a'), { href: url, download: `inkling-progress-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function chooseFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = ''; // the same file can be chosen again
    if (!file) return;
    fileError = null;
    try {
      const snapshot = validateSnapshot(JSON.parse(await file.text()));
      askRestore({ snapshot, when: snapshot.createdAt, answers: snapshot.stores.attempts.length });
    } catch (err) {
      fileError = `Not a progress backup: ${err instanceof SyntaxError ? 'the file is not valid JSON' : err instanceof Error ? err.message : String(err)}.`;
    }
  }

  $effect(() => {
    if (!open || !PROXY) return;
    void backup.refreshPoints();
    const t = setInterval(() => tick++, 30_000);
    return () => clearInterval(t);
  });

  // Downloaded runtimes: read again each time the dialog opens; clearing needs no confirm (it only costs a re-download).
  let runtimeCache = $state<RuntimeCacheReport | null>(null);
  let clearingCache = $state(false);
  let cacheMessage = $state('');
  const anyCached = $derived(runtimeCache?.runtimes.some((r) => r.stored) ?? false);

  async function refreshRuntimeCache() {
    runtimeCache = await listRuntimeCaches();
  }

  async function clearCache() {
    clearingCache = true;
    cacheMessage = '';
    const removed = await clearRuntimeCaches();
    runtimeStored.set('python', false);
    runtimeStored.set('clang', false);
    await refreshRuntimeCache();
    clearingCache = false;
    cacheMessage = removed > 0 && !anyCached ? 'Cleared. They download again the next time you run code.' : 'Could not clear everything: this browser refused. Try again, or clear site data in the browser.';
  }

  $effect(() => {
    if (!open) return;
    cacheMessage = '';
    void refreshRuntimeCache();
  });

  async function resetWardrobe() {
    wardrobeBusy = true;
    wardrobeError = null;
    try {
      await wardrobe.reset();
      confirmingWardrobe = false;
    } catch (e) {
      wardrobeError = `Could not reset: ${e instanceof Error ? e.message : String(e)}`;
    }
    wardrobeBusy = false;
  }

  let { open = $bindable(false) }: { open: boolean } = $props();
  let dialog: HTMLDialogElement;
  let aiSection = $state<HTMLFieldSetElement>();

  let opener: HTMLElement | null = null;
  $effect(() => {
    if (open && !dialog.open) {
      opener = currentOpener();
      dialog.showModal();
      if (settingsDialog.section === 'ai') {
        requestAnimationFrame(() => aiSection?.scrollIntoView({ behavior: 'instant', block: 'start' }));
        settingsDialog.clearSection();
      }
    } else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} aria-labelledby="settings-title" onclose={() => {
    open = false;
    // A lazy route can replace the loading header while Settings is open.
    returnFocus(opener?.matches('[data-tour="settings"]') && !opener.isConnected
      ? document.querySelector<HTMLElement>('header [data-tour="settings"]')
      : opener);
  }}>
  <!-- Sticky, so the dialog can be closed from anywhere in its long scroll. -->
  <div class="head">
    <h2 id="settings-title" class="display">Settings</h2>
    <InkButton variant="secondary" class="x" aria-label="Close settings" data-testid="settings-x" onclick={() => dialog.close()}>
      <span aria-hidden="true">×</span>
    </InkButton>
  </div>

  <fieldset>
    <legend>Appearance</legend>
    <div class="modes">
      {#each MODE_PREFS as m (m)}
        <label class="mode" class:selected={theme.modePref === m}>
          <input type="radio" name="mode" value={m} checked={theme.modePref === m} onchange={() => theme.setMode(m)} />
          <span>{MODE_LABEL[m]}</span>
        </label>
      {/each}
    </div>
    <p class="hint">System follows your device{theme.modePref === 'system' ? ` (now ${theme.mode})` : ''}. Saved on this device.</p>
  </fieldset>

  <fieldset>
    <legend>Color theme</legend>
    <div class="themes">
      {#each PALETTES as p (p.id)}
        <label class="theme" class:selected={theme.paletteId === p.id}>
          <input
            type="radio"
            name="palette"
            value={p.id}
            checked={theme.paletteId === p.id}
            onchange={() => theme.set(p.id)}
          />
          <span
            class="preview"
            aria-hidden="true"
            style:--p-bg={theme.mode === 'dark' ? p.dark.bg : p.bg}
            style:--p-dot={theme.mode === 'dark' ? p.dark.halftone : p.halftone}
            style:--p-reward={theme.mode === 'dark' ? p.dark.reward : p.reward}
            style:--p-info={theme.mode === 'dark' ? p.dark.info : p.info}
          >
            <span class="chip reward"></span>
            <span class="chip info"></span>
          </span>
          <span class="name">{p.name}</span>
        </label>
      {/each}
    </div>
    <p class="hint">Changes the page background and reward/accent colors, in light and dark mode. Saved on this device.</p>
  </fieldset>

  <fieldset>
    <legend>Sound</legend>
    <label class="check">
      <input class="real" type="checkbox" checked={sound.on} onchange={(e) => sound.set(e.currentTarget.checked)} />
      Sound effects (answers, level-ups, boss hits)
    </label>
    <p class="hint">Off by default. Sounds by Kenney (CC0).</p>
  </fieldset>

  {#if devShown}
    <fieldset class="dev">
      <legend>Developer</legend>
      <label class="check">
        <input
          class="real"
          type="checkbox"
          checked={devTools.unlockAll}
          onchange={(e) => {
            devTools.setUnlockAll(e.currentTarget.checked);
            progress.refresh();
          }}
        />
        Unlock all stages and bosses (testing)
      </label>
      <p class="hint">Lifts every mastery gate for playtesting. XP and mastery still count normally. Only in development builds.</p>
    </fieldset>
  {/if}

  <fieldset bind:this={aiSection} data-testid="settings-ai">
    <legend>AI Tutor &amp; Grading</legend>
    {#if open}<AiSetupPanel />{/if}
  </fieldset>

  <fieldset>
    <legend>Character</legend>
    <div class="modes">
      {#each CHARACTERS as c (c)}
        <label class="mode" class:selected={wardrobe.active === c}>
          <input type="radio" name="character" value={c} checked={wardrobe.active === c} data-testid="settings-char-{c}" onchange={() => wardrobe.setActive(c)} />
          <span>{CHARACTER_NAMES[c]}</span>
        </label>
      {/each}
    </div>
    <p class="hint">Shown on the home screen and in boss fights, wearing what you chose in the <a href="#/wardrobe" onclick={() => (open = false)}>Wardrobe</a>. Saved on this device.</p>
    <p class="hint">Start over with the looks: removes every item you bought or earned and takes everything off, for both characters. Earned items come back with their achievements, and the Ink Drops you spent come back to your balance.</p>
    <div><InkButton variant="secondary" data-testid="reset-wardrobe" onclick={() => (confirmingWardrobe = true)}>Reset wardrobe…</InkButton></div>
  </fieldset>

  <fieldset>
    <legend>Progress</legend>
    <p class="hint first">Start over: deletes every answer, XP, levels, mastery, streaks, achievements and review schedules. Themes, settings, pins, open files and the items in your wardrobe stay; your Ink Drop balance restarts at 0.</p>
    <div><InkButton variant="secondary" onclick={() => (confirming = true)}>Reset progress…</InkButton></div>
  </fieldset>

  <fieldset>
    <legend>Backups</legend>
    {#if PROXY}
      <p class="hint first" role="status" data-testid="backup-status" data-state={backup.state}>
        {#key tick}{backup.line}{/key}
      </p>
      <p class="hint">Your progress is copied to a file on this computer (outside the project) a few seconds after it changes, and restored by itself in a browser that has none. It needs <code>pnpm dev</code> running.</p>
    {:else}
      <p class="hint first">Your progress is saved in this browser only. Download a copy to keep it or move it to another browser.</p>
    {/if}
    <div class="row">
      {#if PROXY}<InkButton variant="secondary" data-testid="backup-now" disabled={backingUp} onclick={backUpNow}>{backingUp ? 'Backing up…' : 'Back up now'}</InkButton>{/if}
      <InkButton variant="secondary" data-testid="backup-download" onclick={downloadCopy}>Download a copy</InkButton>
      <InkButton variant="secondary" data-testid="backup-file" onclick={() => fileInput.click()}>Restore from a file…</InkButton>
      <input bind:this={fileInput} type="file" accept="application/json,.json" hidden aria-label="Progress backup file" onchange={chooseFile} />
    </div>
    {#if fileError}<p class="error" role="alert">{fileError}</p>{/if}
    {#if !PROXY}
      <!-- No backup server, so no restore points. -->
    {:else if backup.points.length}
      <h3 id="restore-points">Restore points</h3>
      <ul class="points" aria-labelledby="restore-points" data-testid="restore-points">
        {#each backup.points as p (p.id)}
          <li data-testid="restore-point">
            <span>{when(p.createdAt)} · {p.counts.answers} answer{p.counts.answers === 1 ? '' : 's'}</span>
            <InkButton variant="secondary" aria-label="Restore the backup of {when(p.createdAt)}" onclick={() => askRestore({ id: p.id, when: p.createdAt, answers: p.counts.answers })}>Restore…</InkButton>
          </li>
        {/each}
      </ul>
    {:else}
      <h3 id="restore-points">Restore points</h3>
      <p class="hint">No restore points yet.</p>
    {/if}
  </fieldset>

  <fieldset data-tour="clear-cache">
    <legend>Downloaded runtimes</legend>
    <p class="hint first">The Python runtime and the C and C++ compiler are downloaded the first time you run code and kept in this browser, so the next run starts at once.</p>
    <ul class="runtimes" data-testid="runtime-cache" aria-label="Stored runtimes">
      {#each runtimeCache?.runtimes ?? [] as r (r.id)}
        <li data-runtime={r.id} data-stored={r.stored}>{r.label}: {r.stored ? formatBytes(r.bytes) : 'not downloaded'}</li>
      {/each}
    </ul>
    <div class="row">
      <InkButton variant="secondary" data-testid="clear-cache" disabled={clearingCache || !anyCached} aria-describedby={runtimeCache && (!runtimeCache.available || (!anyCached && !clearingCache)) ? 'clear-cache-why' : undefined} onclick={clearCache}>
        {clearingCache ? 'Clearing…' : 'Clear cache'}
      </InkButton>
    </div>
    {#if runtimeCache && !runtimeCache.available}
      <p class="hint" id="clear-cache-why">This browser does not let the page keep downloads (a private window, or storage is blocked), so there is nothing to clear.</p>
    {:else if runtimeCache && !anyCached && !clearingCache}
      <p class="hint" id="clear-cache-why">Nothing is stored right now.</p>
    {/if}
    <p class="hint" role="status" aria-live="polite" data-testid="clear-cache-status">{cacheMessage}</p>
    <p class="hint">Your progress, wardrobe and settings are not touched.</p>
  </fieldset>

  <p class="prose more">Motion follows your device's reduced-motion setting.</p>
  <form method="dialog">
    <InkButton type="submit">Close</InkButton>
  </form>
</dialog>

<ConfirmDialog
  bind:open={confirming}
  title="Reset all progress?"
  message="This deletes every answer, XP, mastery, streaks, achievements and review schedules on this device. It can't be undone. Themes and settings are kept."
  confirmLabel="Yes, reset progress"
  busy={resetting}
  error={resetError}
  onconfirm={resetProgress}
/>

<ConfirmDialog
  bind:open={confirmingRestore}
  title="Restore this backup?"
  message="This replaces the progress in this browser with the backup of {pending ? when(pending.when) : ''} ({pending?.answers ?? 0} answers). {PROXY ? 'Your current progress is backed up first, so you can come back to it from the restore points.' : 'Download a copy of your current progress first if you want to keep it.'}"
  confirmLabel="Yes, restore"
  busy={restoring}
  error={restoreError}
  onconfirm={restore}
/>

<ConfirmDialog
  bind:open={confirmingWardrobe}
  title="Reset the wardrobe?"
  message="This removes every item you bought or earned and takes everything off, for both characters. The Ink Drops you spent on them come back to your balance. XP is not affected."
  confirmLabel="Yes, reset wardrobe"
  busy={wardrobeBusy}
  error={wardrobeError}
  onconfirm={resetWardrobe}
/>

<style>
  dialog {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 0 20px 16px;
    width: min(560px, calc(100vw - 32px));
  }
  dialog::backdrop {
    background: var(--backdrop);
  }
  .head {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 -20px 12px;
    padding: 12px 20px 8px;
    background: var(--panel);
    border-bottom: var(--border-thin) solid var(--ink);
  }
  .head :global(.x) {
    min-width: 44px;
    padding: 0;
    font-size: 26px;
    line-height: 1;
  }
  h2 {
    margin: 0;
    font-size: 28px;
  }
  fieldset {
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    margin: 0 0 12px;
    padding: 8px 12px 12px;
    scroll-margin-top: 72px;
  }
  legend {
    padding: 0 6px;
    font-size: 16px;
  }
  .modes {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .mode {
    position: relative;
    padding: 6px 16px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .mode:not(.selected):hover,
  .theme:not(.selected):hover {
    background: var(--locked);
    box-shadow: 2px 2px 0 var(--line);
  }
  .mode.selected {
    color: var(--on-fill);
    background: var(--reward);
    box-shadow: var(--shadow-small);
  }
  .mode:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }
  input.real {
    position: static;
    opacity: 1;
    width: 18px;
    height: 18px;
  }
  .hint.first {
    margin: 0 0 8px;
  }
  .themes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 10px;
  }
  .theme {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 6px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
    font-size: 14px;
  }
  .theme.selected {
    box-shadow: var(--shadow-small);
    border-width: var(--border);
    padding: 4px;
  }
  .theme:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  /* Visually hidden but still a real, keyboard-operable radio. */
  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  .preview {
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 4px;
    height: 44px;
    padding: 5px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background:
      radial-gradient(var(--p-dot) 20%, transparent 21%) 0 0 / 10px 10px,
      var(--p-bg);
  }
  .chip {
    width: 18px;
    height: 18px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .chip.reward {
    color: var(--on-fill);
    background: var(--p-reward);
  }
  .chip.info {
    color: var(--on-fill);
    background: var(--p-info);
  }
  .name {
    line-height: 1.2;
  }
  .hint {
    margin: 8px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .more {
    margin: 0 0 12px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 8px;
  }
  h3 {
    margin: 12px 0 0;
    font-size: 16px;
  }
  .points {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    max-height: 180px;
    overflow-y: auto;
  }
  .points li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 6px 0;
    border-top: var(--border-thin) solid var(--line);
    font-size: 14px;
  }
  .runtimes {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 14px;
  }
  .runtimes li {
    padding: 4px 0;
    border-top: var(--border-thin) solid var(--line);
  }
  .runtimes li:last-child {
    border-bottom: var(--border-thin) solid var(--line);
  }
  .error {
    margin: 8px 0 0;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--error-fill);
    font-size: 14px;
  }
</style>
