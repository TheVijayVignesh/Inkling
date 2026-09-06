<script lang="ts">
  import { track, trackOf } from '../lib/track.svelte';
  import Workspace from '../lib/ide/Workspace.svelte';
  import TaskPanel from '../lib/ide/TaskPanel.svelte';
  import RepoBriefingDialog from '../lib/ide/RepoBriefing.svelte';
  import { briefingSeen, markBriefingSeen } from '../lib/ide/briefing';
  import { Study } from '../lib/ide/study.svelte';
  import { loadSession } from '../lib/ide/session';
  import TopBar from '../lib/ui/TopBar.svelte';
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
  let error = $state<string | null>(null);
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
    error = null;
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
        const files = Object.keys(s.repo.files).sort();
        const entry = files.find((f) => /(^|\/)(index|main)\.[jt]s$|(^|\/)App\.svelte$/.test(f)) ?? files[0];
        if (entry) s.goTo({ file: entry, line: 1 }, false);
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
      error = e instanceof Error ? e.message : String(e);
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
      {#if briefing}<button type="button" class="briefing" onclick={() => (briefingOpen = true)}>Briefing</button>{/if}
    </div>
    <HeaderProgress />
  </TopBar>
  <main class="main">
    {#if error}
      <p role="alert" class="error">Could not open the repo: {error}</p>
    {:else if !study}
      <p class="loading">Loading…</p>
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
  .briefing {
    font: inherit;
    font-family: var(--font-ui);
    font-weight: 700;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 4px 12px;
    cursor: pointer;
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
  .error,
  .loading {
    margin: 16px;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    display: inline-block;
  }
</style>
