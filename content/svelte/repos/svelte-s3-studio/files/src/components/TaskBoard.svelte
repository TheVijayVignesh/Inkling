<script>
  import TaskColumn from "./TaskColumn.svelte";
  let { tasks = [], onannounce } = $props();
  let openTasks = $derived(tasks.filter((task) => task.state === "open"));
  let doneTasks = $derived(tasks.filter((task) => task.state === "done"));
</script>
<section aria-label="Task board">
  <TaskColumn title="Open" tasks={openTasks} onannounce={onannounce} />
  <TaskColumn title="Done" tasks={doneTasks} onannounce={onannounce} />
</section>
<style>section { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }</style>
