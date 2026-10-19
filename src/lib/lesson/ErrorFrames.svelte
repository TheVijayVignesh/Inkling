<script lang="ts">
  // Where an uncaught error was thrown: the repo file and line (a link in The Study), then what called it.
  import type { Frame } from '../runner/stack';
  let { frames, onopen }: { frames: Frame[]; /** Show a repo file and line in the editor. */ onopen?: (file: string, line: number) => void } = $props();
</script>

{#if frames.length}
  <ul class="where" aria-label="Where the error was thrown" data-testid="run-where">
    {#each frames as f}
      <li>
        at {f.fn ? `${f.fn} ` : ''}({#if !f.file}your code, line {f.line}{:else if onopen}<button type="button" onclick={() => onopen(f.file!, f.line)}>{f.file}:{f.line}</button>{:else}{f.file}:{f.line}{/if})
      </li>
    {/each}
  </ul>
{/if}

<style>
  .where {
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
  }
  button {
    all: unset;
    cursor: pointer;
    text-decoration: underline;
  }
  button:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }
</style>
