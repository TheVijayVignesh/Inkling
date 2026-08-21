export async function loadJob(id, repository) {
  const job = await repository.fetchJob(id);
  if (!job) throw new RangeError("Unknown job");
  return job;
}

export function executeJob(job) {
  const outcome = job.payload.length >= 6 ? "review" : "ready";
  return { ...job, outcome };
}

export function jobLabel(job) {
  return job.id + ":" + job.outcome;
}

export function isReview(job) {
  return job.outcome === "review";
}

export function payloadSize(job) {
  return job.payload.length;
}

export function copyJob(job) {
  return { ...job };
}
