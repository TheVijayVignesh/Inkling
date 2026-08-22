<script>
  import { invalidate } from '$app/navigation';
  let { data } = $props();
  const keys = ['app:tasks', '/api/tasks', '/api/tasks?status=open', '/tasks'];
</script>
<p id="runs">{data.runs}</p>
{#each keys as key, i}<button id="k{i}" onclick={() => invalidate(key)}>{key}</button>{/each}
