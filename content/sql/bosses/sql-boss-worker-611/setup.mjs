// The database sql-boss-worker-611's console starts with: the graphile_worker schema from the snapshot's own pg_dump
// (__tests__/schema.sql, run as it is: the runner skips function-body checks for a restore script) plus two locked
// rows (a job and its queue, both locked by 'worker-1') to query.
// Read by content/tools/build-bosses.mjs; `generate` returns the extra files it writes into the repo's files/.
export default {
  setup: ['__tests__/schema.sql', 'inkling-setup/sample-data.sql'],
  generate: () => ({
    'inkling-setup/sample-data.sql': `-- Sample data for the console: one task, a queue and a job locked by 'worker-1'.
-- The job's id comes from the jobs sequence, which has reached 3000000000.
INSERT INTO graphile_worker._private_tasks (identifier) VALUES ('send_email');
INSERT INTO graphile_worker._private_job_queues (queue_name, locked_at, locked_by) VALUES ('mailer', now(), 'worker-1');
SELECT setval('graphile_worker.jobs_id_seq1', 2999999999);
INSERT INTO graphile_worker._private_jobs (task_id, job_queue_id, payload, locked_at, locked_by)
SELECT t.id, q.id, '{"to":"ari@example.com"}', now(), 'worker-1'
FROM graphile_worker._private_tasks t, graphile_worker._private_job_queues q
WHERE t.identifier = 'send_email' AND q.queue_name = 'mailer';
`,
  }),
};
