export function formatReport(job) {
  return job.id + "=" + job.outcome;
}

export function formatMany(jobs) {
  return jobs.map((job) => formatReport(job));
}

export function countReviews(jobs) {
  return jobs.filter((job) => job.outcome === "review").length;
}

export function summary(jobs) {
  return { count: jobs.length, reviews: countReviews(jobs) };
}

export function hasReports(value) {
  return Array.isArray(value) && value.length > 0;
}
