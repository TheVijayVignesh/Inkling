<script lang="ts">
  // A Stage 2–3 repo's briefing: what the code does, a file map, the Stage 1 lessons it builds on and what to look
  // for. Opens on entering the repo (first visit) and from the "Briefing" button in The Study's header. Escape closes it.
  import type { RepoBriefing } from '../types';
  import { currentOpener, returnFocus } from '../ui/opener';
  import InkButton from '../ui/InkButton.svelte';
  import InlineText from '../lesson/InlineText.svelte';

  interface Props {
    open: boolean;
    repoId: string;
    briefing: RepoBriefing;
    /** The briefing's lessons, resolved: lesson id and concept title. */
    lessons: { id: string; title: string }[];
    onopenfile: (path: string) => void;
  }
  let { open = $bindable(false), repoId, briefing, lessons, onopenfile }: Props = $props();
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

<dialog bind:this={dialog} aria-labelledby="{id}-t" data-testid="repo-briefing" onclose={() => {
    open = false;
    // The close event is queued. A learner may already be typing in the exercise.
    if (document.activeElement === document.body || dialog.contains(document.activeElement)) returnFocus(opener);
  }}>
  <header>
    <!-- Focus starts on the title so reading starts at the top; Tab reaches the files, lessons and the action. -->
    <!-- svelte-ignore a11y_autofocus -->
    <h2 id="{id}-t" class="display" tabindex="-1" autofocus>Briefing</h2>
    <p class="repo">{repoId}</p>
  </header>

  <section aria-labelledby="{id}-about">
    <h3 id="{id}-about">What the code does</h3>
    <p class="prose"><InlineText text={briefing.about} /></p>
  </section>

  <section aria-labelledby="{id}-files">
    <h3 id="{id}-files">Files</h3>
    <ul class="files">
      {#each briefing.files as f (f.path)}
        <li>
          <button type="button" class="path" onclick={() => (onopenfile(f.path), (open = false))}>
            {f.path}<span class="visually-hidden">: open in the editor</span>
          </button>
          <span class="prose role"><InlineText text={f.role} /></span>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="{id}-lessons">
    <h3 id="{id}-lessons">Lessons it builds on</h3>
    <ul class="lessons">
      {#each lessons as l (l.id)}<li><a href="#/lesson?id={l.id}" onclick={() => (open = false)}>{l.title}</a></li>{/each}
    </ul>
  </section>

  <section aria-labelledby="{id}-look">
    <h3 id="{id}-look">What to look for</h3>
    <ul class="prose look">
      {#each briefing.lookFor as p, i (i)}<li><InlineText text={p} /></li>{/each}
    </ul>
  </section>

  <div class="actions">
    <InkButton onclick={() => (open = false)}>Start the exercises</InkButton>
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
    width: min(640px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px);
    overflow-y: auto;
  }
  /* The Study's panes can make the page wider than a phone screen, and a centred dialog would then sit partly off
     screen: on narrow screens it is pinned to the top left instead (vw and dvh follow the screen here). */
  @media (max-width: 671px) {
    dialog {
      inset: 16px auto auto 0;
      margin: 0 16px;
      width: calc(100vw - 32px);
    }
  }
  dialog::backdrop {
    background: var(--backdrop);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    margin-bottom: 4px;
  }
  h2 {
    outline: none;
    margin: 0;
    font-size: 30px;
    line-height: 1;
  }
  .repo {
    margin: 0;
    font-family: var(--font-code);
    font-size: 14px;
    color: var(--muted);
  }
  section {
    margin-top: 14px;
  }
  h3 {
    margin: 0 0 6px;
    font-family: var(--font-ui);
    font-size: 17px;
  }
  p {
    margin: 0;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .files {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .files li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
  }
  .path {
    font-family: var(--font-code);
    font-size: 14px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 1px 6px;
    cursor: pointer;
    overflow-wrap: anywhere;
    text-align: left;
  }
  .path:hover {
    background: var(--info);
    color: var(--on-fill);
  }
  .role {
    flex: 1 1 220px;
    font-size: 15px;
  }
  .lessons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
  }
  .lessons a {
    color: var(--ink);
    font-weight: 700;
  }
  .look {
    list-style: disc;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 18px;
  }
</style>
