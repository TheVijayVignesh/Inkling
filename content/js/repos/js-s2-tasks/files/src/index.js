// Runs a set of jobs in order, records failures, and always closes each task.
export async function runOne(task, handlers, log = []) {
  let result;
  try {
    result = await handlers.execute(task);
    log.push({ id: task.id, state: "done" });
    return { id: task.id, result };
  } catch (error) {
    log.push({ id: task.id, state: "failed" });
    if (handlers.onError) handlers.onError(error, task);
    return { id: task.id, error: error.message };
  } finally {
    if (handlers.close) await handlers.close(task);
  }
}

export async function runBatch(tasks, handlers) {
  const log = [];
  const results = [];
  for (const task of tasks) results.push(await runOne(task, handlers, log));
  return { results, log };
}

export function countFailures(results) {
  return results.filter((result) => "error" in result).length;
}

export function successfulIds(results) {
  return results.filter((result) => !("error" in result)).map((result) => result.id);
}

export async function runConcurrent(tasks, execute) {
  return Promise.all(tasks.map(async (task) => ({ id: task.id, result: await execute(task) })));
}

export async function retry(task, execute, attempts = 2) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try { return await execute(task); }
    catch (error) { lastError = error; }
  }
  throw lastError;
}

export function formatResult(result) {
  return "error" in result ? `${result.id}:error` : `${result.id}:${result.result}`;
}

export function auditStates(log) {
  return log.reduce((map, entry) => map.set(entry.id, entry.state), new Map());
}

export function createHandlers(execute) {
  let closed = 0;
  return { execute, close: async () => { closed += 1; }, closed: () => closed };
}

export async function runWithSummary(tasks, handlers) {
  const outcome = await runBatch(tasks, handlers);
  return { ...outcome, failures: countFailures(outcome.results), completedIds: successfulIds(outcome.results) };
}

export function terminalState(result) {
  if ('error' in result) return 'failed';
  return result.result == null ? 'empty' : 'done';
}

export async function mapSettled(tasks, execute) {
  const settled = await Promise.allSettled(tasks.map((task) => execute(task)));
  return settled.map((item, index) => ({ id: tasks[index].id, state: item.status, value: item.status === 'fulfilled' ? item.value : item.reason.message }));
}

export function failureMessages(results) {
  return results.filter((result) => 'error' in result).map((result) => `${result.id}:${result.error}`);
}

export function canRetry(result, limit) {
  return 'error' in result && limit > 0;
}
