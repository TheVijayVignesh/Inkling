<script lang="ts">
  import { track, trackOf } from '../lib/track.svelte';
  import Workspace from '../lib/ide/Workspace.svelte';
  import TaskPanel from '../lib/ide/TaskPanel.svelte';
  import RepoBriefingDialog from '../lib/ide/RepoBriefing.svelte';
  import { briefingSeen, markBriefingSeen } from '../lib/ide/briefing';
  import { Study } from '../lib/ide/study.svelte';
  import { loadSession } from '../lib/ide/session';
  import { defaultEntry } from '../lib/ide/entry';
  import TopBar from '../lib/ui/TopBar.svelte';
  import { InkButton } from '../lib/ui';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore } from '../lib/store/db';
  import { router } from '../lib/router.svelte';
  import type { Question, RepoBriefing } from '../lib/types';

  // The Study opens ?repo=<id>; without one, the active track's first repo (the engine tests' fixture pack keeps its
  // multi-file default).
  const DEFAULT_REPO = 'sample-shop';

  const loader = createContentLoader();
  const store = createProgressStore();

  let repoIds = $state<string[]>([]);
  let questions = $state<Question[]>([]);
  let study = $state<Study | null>(null);
  let failed = $state(false);
  let briefing = $state<RepoBriefing | null>(null);
  let briefingLessons = $state<{ id: string; title: string }[]>([]);
  let briefingOpen = $state(false);

  const repoId = $derived(router.query.repo ?? '');

  function selectQuestion(id: string | null) {
    const params = new URLSearchParams({ repo: study?.repo.id ?? repoId, ...(id ? { q: id } : {}) });
    location.hash = `#/ide?${params}`;
  }

  async function load(requested: string) {
    study = null;
    failed = false;
    briefing = null;
    briefingOpen = false;
    try {
      const t = requested ? trackOf(requested) : track.current;
      track.set(t);
      const pack = await loader.loadPack(t);
      // Boss repos are only explored inside their fight.
      const bossOnly = new Set(pack.issues.map((i) => i.repoId).filter((r) => !pack.questions.some((q) => q.codeRef?.repoId === r)));
      repoIds = pack.repoIds.filter((r) => !bossOnly.has(r));
      const id = requested || (repoIds.includes(DEFAULT_REPO) ? DEFAULT_REPO : (repoIds[0] ?? ''));
      questions = pack.questions.filter((q) => q.codeRef?.repoId === id);
      if (!repoIds.includes(id)) throw new Error(`Unknown repo "${id}"`);
      const s = new Study(await loader.loadRepo(t, id), store);
      await s.loadPins();
      const saved = loadSession(s.repo.id, s.repo.files);
      if (saved) s.restore(saved);
      else {
        const entry = defaultEntry(Object.keys(s.repo.files), s.repo.build);
        // Loading can finish after the learner has already opened Settings or moved to the header.
        const focus = !document.activeElement?.closest('header, dialog');
        if (entry) s.goTo({ file: entry, line: 1, focus }, false);
      }
      study = s;
      // The briefing comes first on a repo's first visit, before any exercise (also when a question is linked).
      briefing = pack.briefings?.[id] ?? null;
      briefingLessons = (briefing?.lessons ?? []).flatMap((c) => {
        const l = pack.lessons.find((x) => x.conceptId === c);
        return l ? [{ id: l.id, title: pack.concepts.find((x) => x.id === c)?.title ?? c }] : [];
      });
      if (briefing && !briefingSeen(id)) {
        briefingOpen = true;
        markBriefingSeen(id);
      }
    } catch (e) {
      console.error('Could not open the repo', e);
      failed = true;
    }
  }

  $effect(() => {
    load(repoId);
  });
</script>

<div class="page">
  <TopBar>
    <div class="screen-head">
      <h1 class="screen-title display">The Study</h1>
      <!-- In the header so the briefing can be reopened at any point, whatever the panes show. -->
      {#if briefing}<InkButton size="sm" onclick={() => (briefingOpen = true)}>Briefing</InkButton>{/if}
    </div>
    <HeaderProgress />
  </TopBar>
  <main class="main">
    {#if failed}
      <div class="notice" role="alert">
        <p>We couldn’t open this repo. Check your connection and try again, or head back to the start.</p>
        <div class="actions">
          <InkButton size="sm" onclick={() => load(repoId)}>Retry</InkButton>
          <a href="#/">Back to Home</a>
        </div>
      </div>
    {:else if !study}
      <p class="notice" role="status">Loading the repo…</p>
    {:else}
      {@const s = study}
      <Workspace study={s} {repoIds} rightTitle="Task">
        {#snippet right()}
          <TaskPanel
            study={s}
            {store}
            {questions}
            selectedId={router.query.q ?? null}
            onselect={selectQuestion}
          />
        {/snippet}
      </Workspace>
      {#if briefing}
        <RepoBriefingDialog
          bind:open={briefingOpen}
          repoId={s.repo.id}
          {briefing}
          lessons={briefingLessons}
          onopenfile={(file) => s.goTo({ file, line: 1 })}
        />
      {/if}
    {/if}
  </main>
</div>

<style>
  .page {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .screen-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-right: auto;
  }
  .screen-title {
    margin: 0;
    font-size: 24px;
    line-height: 1;
  }
  .main {
    flex: 1;
    min-height: 0;
  }
  .notice {
    margin: 16px;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    display: inline-block;
  }
  .notice p {
    margin: 0 0 8px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
</style>
