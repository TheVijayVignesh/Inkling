import { fetchJob } from "./store.js";
import { createQueue } from "./queue.js";
import { formatMany } from "./report.js";

export async function main() {
  const queue = createQueue({ fetchJob });
  const reports = await queue.run([1, 2]);
  console.log(reports.join("|"));
  return reports;
}

export async function preview(ids) {
  const queue = createQueue({ fetchJob });
  const jobs = await Promise.all(ids.map((id) => fetchJob(id)));
  return formatMany(jobs.filter(Boolean));
}

export function runMain() {
  return main();
}
