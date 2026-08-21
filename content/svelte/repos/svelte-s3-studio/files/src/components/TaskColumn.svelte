<script>
  import TaskCard from "./TaskCard.svelte";
  let { title, tasks = [], onannounce } = $props();
</script>
<section>
  <h3>{title} <small>{tasks.length}</small></h3>
  {#each tasks as task (task.id)}
    <TaskCard {task} {onannounce} />
  {/each}
</section>
<style>section { background: #f6f6f6; padding: 0.75rem; } h3 { margin-top: 0; } small { color: #555; }</style>
