// The database sql-boss-pgboss-535's console starts with: the pgboss schema exactly as src/plans.js builds it
// (create(schema, version), run in Node here), a queue, and the three jobs of the bug report. Read by
// content/tools/build-bosses.mjs; `generate` returns the files it writes into the repo's files/.
import { createRequire } from 'node:module';

const SCHEMA = 'pgboss';
const FILE = 'inkling-setup/schema.generated.sql';

export default {
  setup: [FILE],
  generate: ({ files }) => {
    const mod = { exports: {} };
    new Function('module', 'exports', 'require', files['src/plans.js'])(mod, mod.exports, createRequire(import.meta.url));
    const plans = mod.exports;
    // The snapshot has no version.json (contractor.js reads it); the newest migration in migrationStore.js is the schema version.
    const version = Math.max(...[...files['src/migrationStore.js'].matchAll(/^\s*version: (\d+),/gm)].map((m) => Number(m[1])));
    const queue = plans.createQueue(SCHEMA).replaceAll('$1', "'work'").replace('$2', `'{"policy":"standard"}'`);
    return {
      [FILE]: `-- The schema src/plans.js creates (create('${SCHEMA}', ${version})), then a queue named
-- 'work' (createQueue), and three jobs in it: a retried job and a new job sharing the singleton key 'invoice:7', and a
-- standard-policy job.
${plans.create(SCHEMA, version).trim()}
${queue.trim().replace(/;$/, '')};
INSERT INTO ${SCHEMA}.job (name, state, policy, singleton_key, retry_count, started_on, created_on, start_after)
VALUES
 ('work','retry','singleton','invoice:7',1,now()-interval '2 seconds',now()-interval '3 seconds',now()-interval '2 seconds'),
 ('work','created','singleton','invoice:7',0,NULL,now()-interval '2 seconds',now()-interval '2 seconds'),
 ('work','created','standard',NULL,0,NULL,now()-interval '1 second',now()-interval '1 second');
`,
    };
  },
};
