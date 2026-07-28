<script lang="ts">
  import IdeShell from '../lib/ide/IdeShell.svelte';
  import { PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import { createContentLoader } from '../lib/content/loader';
  import type { Repo } from '../lib/types';

  // M2 shell only: panes hold placeholders. File tree, CodeMirror, search and pins arrive in M3.
  let repo = $state<Repo | null>(null);
  let error = $state<string | null>(null);

  createContentLoader()
    .loadRepo('js', 'sample-counter')
    .then((r) => (repo = r))
    .catch((e) => (error = e instanceof Error ? e.message : String(e)));

  const firstFile = $derived(repo ? Object.keys(repo.files)[0] : null);
  const lines = $derived(repo && firstFile ? repo.files[firstFile].replace(/\n$/, '').split('\n') : []);
</script>

<div class="page">
  <TopBar>
    <h1 class="screen-title display">The Study</h1>
  </TopBar>
  <main class="main">
    <IdeShell>
      {#snippet left()}
        <PaperPanel title="Files" level={2} as="nav" fill compact>
          {#if repo}
            <ul class="tree">
              {#each Object.keys(repo.files) as f}
                <li><span class="file" class:active={f === firstFile}>{f}</span></li>
              {/each}
            </ul>
          {/if}
          <p class="note">Placeholder. Real tree and outline in M3.</p>
        </PaperPanel>
      {/snippet}

      {#snippet center()}
        <PaperPanel title={firstFile ?? 'Editor'} level={2} fill compact>
          <div class="editor-box" data-testid="editor-box">
            {#if error}
              <p role="alert">{error}</p>
            {:else}
              <!-- Plain read-only preview; CodeMirror 6 replaces this in M3. -->
              <pre><code>{#each lines as line, i}<span class="ln" aria-hidden="true">{i + 1}</span>{line}
{/each}</code></pre>
            {/if}
          </div>
        </PaperPanel>
      {/snippet}

      {#snippet right()}
        <PaperPanel title="Task" level={2} as="aside" fill compact>
          <p class="prose">Placeholder. Issue, question, notes, hints and the answer form go here.</p>
        </PaperPanel>
      {/snippet}

      {#snippet bottom()}
        <PaperPanel title="Search · Pins · Console" level={2} fill compact>
          <p class="note">Placeholder. Search results, pinned locations and the JS console arrive in M3–M4.</p>
        </PaperPanel>
      {/snippet}
    </IdeShell>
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
  .tree {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .file {
    display: block;
    padding: 2px 8px;
    border: var(--border-thin) solid transparent;
    border-radius: var(--radius);
  }
  .file.active {
    background: var(--reward);
    border-color: var(--ink);
  }
  .note {
    color: var(--muted);
    font-size: 14px;
    margin: 8px 0 0;
  }
  /* The editor is never decorated: no texture, filters or animation. */
  .editor-box {
    height: 100%;
    overflow: auto;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--panel);
  }
  pre {
    margin: 0;
    padding: 8px 0;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: var(--code-size);
    line-height: 1.5;
  }
  .ln {
    display: inline-block;
    width: 5ch;
    padding: 0 1.5ch 0 0.5ch;
    text-align: right;
    color: var(--muted);
    user-select: none;
  }
</style>
