import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pack = JSON.parse(readFileSync(new URL('../sql/pack.json', import.meta.url), 'utf8'));
const seed = `
CREATE TABLE member (member_id bigint PRIMARY KEY, email text UNIQUE, active boolean NOT NULL DEFAULT true, profile jsonb DEFAULT '{}'::jsonb, display_name text);
INSERT INTO member(member_id,email,profile,display_name) VALUES (1,'a@example.test','{"active":true,"tier":"gold"}','A'),(2,'b@example.test','{"active":false}','B');
CREATE TABLE purchase (purchase_id bigint PRIMARY KEY, member_id bigint REFERENCES member, total numeric(10,2), created_at timestamptz, paid_at timestamptz);
INSERT INTO purchase VALUES (101,1,10.00,'2026-01-01 10:00+00','2026-01-01 10:00+00'),(102,1,12.00,'2026-01-02 10:00+00',NULL),(103,2,7.00,'2026-01-03 10:00+00','2026-01-03 10:00+00');
CREATE TABLE payment (payment_id bigint PRIMARY KEY, member_id bigint, paid_at timestamptz, amount numeric(10,2));
INSERT INTO payment VALUES (1,1,'2026-01-01 10:00+00',10),(2,1,'2026-01-02 10:00+00',12);
CREATE TABLE account (account_id bigint PRIMARY KEY, balance numeric NOT NULL, active boolean NOT NULL DEFAULT true);
INSERT INTO account VALUES (1,100,true),(2,20,false);
CREATE TABLE folder (id bigint PRIMARY KEY, parent_id bigint);
INSERT INTO folder VALUES (1,NULL),(2,1),(3,2);
CREATE TABLE trial_member(member_id bigint);
CREATE TABLE paid_member(member_id bigint);
INSERT INTO trial_member VALUES (1),(2); INSERT INTO paid_member VALUES (2),(3);
CREATE TABLE note(note_id bigint PRIMARY KEY, owner_id bigint, body text);
INSERT INTO note VALUES (1,1,'hello');
`;
const specialSetup = {
  'sql-relations': '',
  'sql-migrations': `CREATE TABLE member (member_id bigint PRIMARY KEY, email text NOT NULL);`,
};
const errors = [];
for (const lesson of pack.lessons) {
  const id = lesson.conceptId;
  let snippet = lesson.snippet;
  // Lesson-only comments are safe for psql; bind the application placeholder as a prepared parameter.
  if (id === 'sql-app') snippet = `PREPARE inkling_q(bigint) AS SELECT purchase_id, total FROM purchase WHERE member_id = $1 ORDER BY created_at DESC; EXECUTE inkling_q(1);`;
  const setup = Object.hasOwn(specialSetup, id) ? specialSetup[id] : seed;
  const source = `DROP SCHEMA IF EXISTS inkling_case CASCADE; CREATE SCHEMA inkling_case; SET search_path TO inkling_case; ${setup}\n${snippet}\n`;
  try {
    execFileSync('psql', ['-X','-v','ON_ERROR_STOP=1','-h','/private/tmp','-p','55432','-U','postgres','-d','postgres','-Atq'], { input: source, encoding: 'utf8', stdio: ['pipe','pipe','pipe'] });
  } catch (error) {
    errors.push(`${id}: ${error.stderr?.toString().trim() || error.message}`);
  }
}
const stage2Schemas = {
 'sql-s2-member-rollup': `CREATE TABLE purchase(purchase_id bigint PRIMARY KEY,member_id bigint,total numeric,created_at timestamptz,paid_at timestamptz,cancelled_at timestamptz); INSERT INTO purchase VALUES (1,1,30,'2026-01-03+00',NULL,NULL),(2,1,10,'2026-01-05+00','2026-01-05+00',NULL);`,
 'sql-s2-unpaid-invoices': `CREATE TABLE invoice(invoice_id bigint PRIMARY KEY,member_id bigint,issued_at date,due_at date,amount numeric,voided_at timestamptz); INSERT INTO invoice VALUES(1,1,'2025-01-01','2025-01-15',20,NULL); CREATE TABLE payment(payment_id bigint PRIMARY KEY,invoice_id bigint,settled_at timestamptz);`,
 'sql-s2-ledger-window': `CREATE TABLE ledger_entry(entry_id bigint PRIMARY KEY,account_id bigint,posted_at timestamptz,memo text,amount numeric,entry_kind text,reversed_by bigint); INSERT INTO ledger_entry VALUES(1,10,'2026-01-02+00','open',100,'credit',NULL),(2,10,'2026-01-03+00','buy',-20,'debit',NULL);`,
 'sql-s2-json-profile': `CREATE TABLE member(member_id bigint PRIMARY KEY,profile jsonb,deleted_at timestamptz); INSERT INTO member VALUES(1,'{"preferences":{"digest":"weekly","hour":8}}',NULL),(2,'{}',NULL);`,
 'sql-s2-payment-write': `CREATE TABLE payment(payment_id bigserial PRIMARY KEY,provider_ref text UNIQUE,member_id bigint,amount numeric(10,2),provider_state text,observed_at timestamptz); INSERT INTO payment(provider_ref,member_id,amount,provider_state,observed_at) VALUES('provider-1',1,4,'pending','2026-01-01+00');`,
 'sql-s2-membership': `CREATE TABLE member(member_id bigint PRIMARY KEY,display_name text,created_at timestamptz,disabled_at timestamptz); INSERT INTO member VALUES(1,'A','2026-01-01+00',NULL),(2,'B','2026-01-02+00',NULL); CREATE TABLE account(account_id bigint PRIMARY KEY,member_id bigint,account_type text,closed_at timestamptz); INSERT INTO account VALUES(10,1,'checking',NULL),(11,2,'saving','2026-02-01+00');`,
};
for (const repoId of pack.repoIds.filter((id) => id.startsWith('sql-s2-'))) {
  const repo = JSON.parse(readFileSync(resolve('content/sql/repos', repoId, 'repo.json'), 'utf8'));
  let snippet = readFileSync(resolve('content/sql/repos', repoId, 'files', repo.symbols[0].file), 'utf8');
  const replacements = {
    'sql-s2-member-rollup': [[/\$1/g, "'2026-01-01 00:00:00+00'::timestamptz"]],
    'sql-s2-ledger-window': [[/\$1/g,'10'],[/\$2/g,"'2026-01-01 00:00:00+00'"],[/\$3/g,"'2026-02-01 00:00:00+00'"]],
    'sql-s2-payment-write': [[/\$1/g,"'provider-1'"],[/\$2/g,'1'],[/\$3/g,'5.50'],[/\$4/g,"'succeeded'"],[/\$5/g,"'2026-01-02 00:00:00+00'"]],
  }[repoId] ?? [];
  for (const [pattern, value] of replacements) snippet = snippet.replace(pattern, value);
  const source = `DROP SCHEMA IF EXISTS inkling_case CASCADE; CREATE SCHEMA inkling_case; SET search_path TO inkling_case; ${stage2Schemas[repoId]}\n${snippet}\n`;
  try {
    execFileSync('psql', ['-X','-v','ON_ERROR_STOP=1','-h','/private/tmp','-p','55432','-U','postgres','-d','postgres','-Atq'], { input: source, encoding: 'utf8', stdio: ['pipe','pipe','pipe'] });
  } catch (error) {
    errors.push(`${repoId}: ${error.stderr?.toString().trim() || error.message}`);
  }
}
const stage3Files = {
 'sql-s3-stock':['migrations/001_schema.sql','migrations/002_seed.sql','functions/record_movement.sql','views/reorder_queue.sql'],
 'sql-s3-enrollment':['migrations/001_schema.sql','migrations/002_seed.sql','functions/record_review.sql','reports/decision_audit.sql'],
 'sql-s3-subscriptions':['migrations/001_schema.sql','migrations/002_seed.sql','queries/create_invoice.sql','views/account_balance.sql'],
 'sql-s3-events':['migrations/001_schema.sql','migrations/002_constraints.sql','migrations/003_seed.sql','functions/reserve_seats.sql','functions/expire_holds.sql','functions/record_payment.sql','triggers/order_audit.sql','views/available_seats.sql','queries/search_events.sql','queries/start_checkout.sql','queries/confirm_order.sql','queries/cancel_order.sql','reports/event_sales.sql','security/roles.sql','security/policies.sql','maintenance/reconcile.sql'],
};
for (const [repoId, files] of Object.entries(stage3Files)) {
  let statements = '';
  for (const file of files) {
    let query = readFileSync(resolve('content/sql/repos',repoId,'files',file),'utf8');
    const params = repoId === 'sql-s3-subscriptions' && file === 'queries/create_invoice.sql'
      ? [[/\$1/g,"'2026-02-01'"],[/\$2/g,"'2026-03-01'"]]
      : repoId === 'sql-s3-events' && file === 'queries/search_events.sql' ? [[/\$1/g,"'2026-01-01 00:00:00+00'::timestamptz"]]
      : repoId === 'sql-s3-events' && ['queries/start_checkout.sql','queries/confirm_order.sql','queries/cancel_order.sql'].includes(file) ? [[/\$1/g,'10'],[/\$2/g,'7']]
      : repoId === 'sql-s3-events' && file === 'reports/event_sales.sql' ? [[/\$1/g,'1']]
      : [];
    for (const [pattern,value] of params) query=query.replace(pattern,value);
    statements += `\n${query}\n`;
  }
  const source = `DROP SCHEMA IF EXISTS inkling_case CASCADE; CREATE SCHEMA inkling_case; SET search_path TO inkling_case;\n${statements}`;
  try {
    execFileSync('psql', ['-X','-v','ON_ERROR_STOP=1','-h','/private/tmp','-p','55432','-U','postgres','-d','postgres','-Atq'], { input: source, encoding: 'utf8', stdio: ['pipe','pipe','pipe'] });
  } catch (error) {
    errors.push(`${repoId}: ${error.stderr?.toString().trim() || error.message}`);
  }
}
execFileSync('psql', ['-X','-v','ON_ERROR_STOP=1','-h','/private/tmp','-p','55432','-U','postgres','-d','postgres','-c','DROP SCHEMA IF EXISTS inkling_case CASCADE'], { stdio: 'ignore' });
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`PostgreSQL ${execFileSync('psql',['-X','-h','/private/tmp','-p','55432','-U','postgres','-d','postgres','-Atc','show server_version'],{encoding:'utf8'}).trim()}: ${pack.lessons.length} lesson snippets, ${Object.keys(stage2Schemas).length} Stage 2 query files, and ${Object.keys(stage3Files).length} Stage 3 codebases executed successfully against isolated schema/seed data.`);
}
