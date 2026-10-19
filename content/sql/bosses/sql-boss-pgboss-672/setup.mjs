// The database sql-boss-pgboss-672's console starts with: the pgboss schema exactly as src/plans.ts builds it
// (create(schema, version, options), transpiled and run in Node here), a queue with a 10-second retry delay and
// backoff, and one active job about to fail. Read by content/tools/build-bosses.mjs; `generate` returns the files it
// writes into the repo's files/.
import { createRequire } from 'node:module';
import ts from 'typescript';

const SCHEMA = 'pgboss';
const FILE = 'inkling-setup/schema.generated.sql';

export default {
  setup: [FILE],
  generate: ({ files }) => {
    const js = ts.transpile(files['src/plans.ts'], { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
    const mod = { exports: {} };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, createRequire(import.meta.url));
    const plans = mod.exports;
    const version = JSON.parse(files['package.json']).pgboss.schema; // as contractor.ts reads it
    const queue = plans.createQueue(SCHEMA, 'work', { policy: 'standard', retryDelay: 10, retryBackoff: true, retryDelayMax: 100, retryLimit: 3 });
    return {
      [FILE]: `-- The schema src/plans.ts creates (create('${SCHEMA}', ${version}, { createSchema: true })), then a queue named 'work'
-- (createQueue) with a retry delay of 10 seconds, backoff on and a limit of 3 retries, and one active job in it.
${plans.create(SCHEMA, version, { createSchema: true }).trim()}
${queue.trim().replace(/;$/, '')};
INSERT INTO ${SCHEMA}.job_common (name, state, retry_limit, retry_count, retry_delay, retry_backoff, retry_delay_max, started_on, start_after)
VALUES ('work','active',3,0,10,true,100,now(),now()-interval '1 second');
`,
    };
  },
};
