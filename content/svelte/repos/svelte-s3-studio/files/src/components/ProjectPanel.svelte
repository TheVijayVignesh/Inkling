<script>
  import ProjectHeader from "./ProjectHeader.svelte";
  import ProjectOverview from "./ProjectOverview.svelte";
  import TaskBoard from "./TaskBoard.svelte";
  import ActivityFeed from "./ActivityFeed.svelte";
  import EmptyState from "./EmptyState.svelte";
  import ProjectFooter from "./ProjectFooter.svelte";
  let { project, onannounce } = $props();
</script>
<main>
  {#if project}
    <ProjectHeader {project} />
    <ProjectOverview {project} />
    <TaskBoard tasks={project.tasks} onannounce={onannounce} />
    <ActivityFeed {project} />
    <ProjectFooter {project} />
  {:else}
    <EmptyState />
  {/if}
</main>
<style>main { flex: 1; min-width: 0; } </style>
