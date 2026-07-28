<script lang="ts">
  import InkButton from './InkButton.svelte';

  let { open = $bindable(false) }: { open: boolean } = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} aria-labelledby="settings-title" onclose={() => (open = false)}>
  <h2 id="settings-title" class="display">Settings</h2>
  <p class="prose">
    Placeholder. Provider quotas, sound, reduced motion and theme arrive with the homepage work.
  </p>
  <form method="dialog">
    <InkButton type="submit">Close</InkButton>
  </form>
</dialog>

<style>
  dialog {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 16px 20px;
    max-width: min(440px, calc(100vw - 32px));
  }
  dialog::backdrop {
    background: rgb(17 17 17 / 0.45);
  }
  h2 {
    margin: 0 0 8px;
    font-size: 28px;
  }
</style>
