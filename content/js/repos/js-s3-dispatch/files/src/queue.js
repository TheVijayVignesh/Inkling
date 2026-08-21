import { executeJob, loadJob } from "./jobs.js";
import { formatReport } from "./report.js";

export function createQueue(repository) {
  async function run(ids) {
    const reports = await Promise.all(ids.map(async (id) => {
      const job = await loadJob(id, repository);
      const completed = executeJob(job);
      return formatReport(completed);
    }));
    return reports;
  }

  function size(ids) {
    return ids.length;
  }

  return { run, size };
}

export function isEmpty(ids) {
  return ids.length === 0;
}
