<script>
  import QueueToolbar from "./components/QueueToolbar.svelte";
  import TicketList from "./components/TicketList.svelte";
  import QueueSummary from "./components/QueueSummary.svelte";
  let tickets = $state([{ id: 1, subject: "Reset access", priority: "high" }, { id: 2, subject: "Update address", priority: "normal" }]);
  let filter = $state("all");
  let visible = $derived(filter === "all" ? tickets : tickets.filter((ticket) => ticket.priority === filter));
  function removeTicket(id) { tickets = tickets.filter((ticket) => ticket.id !== id); }
  function chooseFilter(value) { filter = value; }
</script>
<main>
  <h1>Intake desk</h1>
  <QueueToolbar current={filter} onchange={chooseFilter} />
  <TicketList items={visible} onremove={removeTicket} />
  <QueueSummary items={tickets} />
</main>
<style>main { max-width: 48rem; margin: auto; } h1 { font-size: 1.5rem; }</style>
