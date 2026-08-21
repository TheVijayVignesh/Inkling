const jobs = new Map([
  [1, { id: 1, payload: "cocoa" }],
  [2, { id: 2, payload: "silver" }],
]);

export function fetchJob(id) {
  return Promise.resolve(jobs.get(id));
}

export function saveResult(id, result) {
  jobs.set(id, { ...jobs.get(id), result });
  return jobs.get(id);
}

export function jobIds() {
  return [...jobs.keys()];
}

export function hasJob(id) {
  return jobs.has(id);
}

export function jobCount() {
  return jobs.size;
}
