<script lang="ts">
  import { currentOpener, returnFocus } from './opener';
  // Modal confirmation for destructive actions. Cancel has focus first; Escape cancels.
  import InkButton from './InkButton.svelte';

  interface Props {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    busy?: boolean;
    error?: string | null;
    onconfirm: () => void;
  }
  let { open = $bindable(false), title, message, confirmLabel, busy = false, error = null, onconfirm }: Props = $props();
  let dialog: HTMLDialogElement;
  const id = $props.id();

  let opener: HTMLElement | null = null;
  $effect(() => {
    if (open && !dialog.open) {
      opener = currentOpener();
      dialog.showModal();
    } else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} role="alertdialog" aria-labelledby="{id}-t" aria-describedby="{id}-m" onclose={() => {
    open = false;
    returnFocus(opener);
  }}>
  <h2 id="{id}-t" class="display">{title}</h2>
  <p id="{id}-m" class="prose">{message}</p>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <div class="actions">
    <!-- svelte-ignore a11y_autofocus -->
    <InkButton variant="secondary" autofocus disabled={busy} onclick={() => (open = false)}>Cancel</InkButton>
    <button type="button" class="danger" disabled={busy} onclick={onconfirm}>{busy ? 'Working…' : confirmLabel}</button>
  </div>
</dialog>

<style>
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
  h2 {
    margin: 0 0 8px;
    font-size: 26px;
  }
  p {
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
  /* Boss red fill, dark bold text (4.53:1), so the destructive choice reads as one. */
  .danger {
    font: inherit;
    font-family: var(--font-ui);
    font-weight: 700;
    color: var(--on-fill);
    background: var(--boss);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 8px 14px;
    cursor: pointer;
  }
  .danger:disabled {
    cursor: progress;
  }
</style>
