<script>
  import DayFilter from "./components/DayFilter.svelte";
  import ShiftList from "./components/ShiftList.svelte";
  import ShiftTotals from "./components/ShiftTotals.svelte";
  let shifts = $state([{id:1,day:"Mon",person:"Ari",hours:4},{id:2,day:"Tue",person:"Mina",hours:6}]);
  let day = $state("all");
  let shown = $derived(day === "all" ? shifts : shifts.filter((shift) => shift.day === day));
  function chooseDay(value) { day = value; }
</script>
<main>
  <h1>Weekly schedule</h1>
  <DayFilter current={day} onchange={chooseDay} />
  <ShiftList shifts={shown} />
  <ShiftTotals shifts={shifts} />
</main>
