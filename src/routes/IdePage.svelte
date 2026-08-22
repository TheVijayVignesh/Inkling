<script lang="ts">
  import { track, trackOf } from '../lib/track.svelte';
  import Workspace from '../lib/ide/Workspace.svelte';
  import TaskPanel from '../lib/ide/TaskPanel.svelte';
  import { Study } from '../lib/ide/study.svelte';
  import { loadSession } from '../lib/ide/session';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore } from '../lib/store/db';
  import { router } from '../lib/router.svelte';
  import type { Question } from '../lib/types';

  // The Study opens ?repo=<id>; without one, the active track's first repo (the engine tests' fixture pack keeps its
  // multi-file default).
  const DEFAULT_REPO = 'sample-shop';

  const loader = createContentLoader();
  const store = createProgressStore();

  let repoIds = $state<string[]>([]);
  let questions = $state<Question[]>([]);
  let study = $state<Study | null>(null);
  let error = $state<string | null>(null);

  const repoId = $derived(router.query.repo ?? '');

  function selectQuestion(id: string | null) {
    const params = new URLSearchParams({ repo: study?.repo.id ?? repoId, ...(id ? { q: id } : {}) });
    location.hash = `#/ide?${params}`;
  }

  async function load(requested: string) {
    study = null;
    error = null;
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
    <h1 class="screen-title display">The Study</h1>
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
          <TaskPanel study={s} {store} {questions} selectedId={router.query.q ?? null} onselect={selectQuestion} />
        {/snippet}
      </Workspace>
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
  .screen-title {
    margin: 0 auto 0 0;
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
