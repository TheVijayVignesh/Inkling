import { readFileSync } from 'node:fs';

// The repo's own invoice statement, run with its two placeholders filled in, so the keys below test the real file.
const INVOICE = readFileSync(new URL('../../repos/sql-s3-subscriptions/files/queries/create_invoice.sql', import.meta.url), 'utf8').trim().replace(/;$/, '');
const bill = (from, to) => `DO $q$ BEGIN EXECUTE '${INVOICE.replace(/'/g, "''")}' USING '${from}'::date, '${to}'::date; END $q$;`;

export default {
  "id": "sql-s3-subscriptions",
  "stage": 3,
  "sizeTier": "small",
  "briefing": {
    "about": "Monthly billing for subscriptions. The migrations create `subscription`, `invoice` and `payment` (with an optional `settled_at` time), then add one subscription, one invoice and one payment. `queries/create_invoice.sql` is a parameterised query: given a cycle's start and end as placeholders `$1` and `$2` (see sql-app), it invoices every subscription active in that cycle, and says what to do when that cycle has already been invoiced. The `invoice_balance` view totals the qualifying payments for each invoice and works out what is still owed. The README says how a caller is meant to use them.",
    "files": [
      {
        "path": "README.md",
        "role": "The project's own notes on the intended flow."
      },
      {
        "path": "migrations/001_schema.sql",
        "role": "Creates the subscription, invoice and payment tables and their constraints."
      },
      {
        "path": "migrations/002_seed.sql",
        "role": "Adds one subscription, its first invoice and one payment."
      },
      {
        "path": "queries/create_invoice.sql",
        "role": "Invoices the subscriptions active in a cycle, given its dates as `$1` and `$2`."
      },
      {
        "path": "views/account_balance.sql",
        "role": "The `invoice_balance` view: qualifying payments per invoice and the balance left."
      }
    ],
    "lessons": [
      "sql-dml",
      "sql-constraints",
      "sql-null",
      "sql-aggregate",
      "sql-joins",
      "sql-views",
      "sql-cte",
      "sql-time",
      "sql-app",
      "sql-migrations",
      "sql-expressions"
    ],
    "lookFor": [
      "`create_invoice.sql` is an `INSERT ... SELECT`: it adds one invoice row for each subscription its `WHERE` keeps. For a subscription whose start or end date equals a cycle date, write down what each comparison returns.",
      "`ON CONFLICT (subscription_id, cycle_start) DO UPDATE` relies on a constraint in `001_schema.sql`. Find it, then list the columns `SET` rewrites; `EXCLUDED` is the row the insert proposed.",
      "In `account_balance.sql`, read the `paid` CTE and say which `payment` rows it adds up. Then read how the outer `SELECT` combines `invoice` with `paid`: the join, `coalesce(a, b)` and the `::numeric(10,2)` casts.",
      "A trace question lists the query files, tables, CTEs and views the data passes through, once each, in the order it reaches them; a query comes before the table it writes."
    ]
  },
  "setup": [
    "migrations/001_schema.sql",
    "migrations/002_seed.sql",
    "views/account_balance.sql"
  ],
  "symbols": [
    {
      "file": "migrations/001_schema.sql",
      "name": "subscription",
      "kind": "table",
      "range": [
        1,
        7
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "invoice",
      "kind": "table",
      "range": [
        9,
        17
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "payment",
      "kind": "table",
      "range": [
        19,
        24
      ]
    },
    {
      "file": "views/account_balance.sql",
      "name": "invoice_balance",
      "kind": "view",
      "range": [
        1,
        13
      ]
    },
    {
      "file": "views/account_balance.sql",
      "name": "paid",
      "kind": "cte",
      "range": [
        2,
        7
      ]
    }
  ],
  "summaryRubric": [
    {
      "id": "cycle",
      "point": "Explains how subscriptions are eligible for a requested billing cycle and invoices are unique by cycle start.",
      "weight": 2
    },
    {
      "id": "payments",
      "point": "Distinguishes settled payment aggregation from raw payment rows.",
      "weight": 2
    },
    {
      "id": "balance",
      "point": "Explains how invoice amount minus settled payments produces the displayed balance.",
      "weight": 2
    }
  ],
  "questions": [
    {
      "key": "q1",
      "type": "mcq",
      "concepts": [
        "sql-aggregate",
        "sql-views",
        "sql-null"
      ],
      "prompt": "After an unsettled 5.00 payment is added beside the seeded settled payment, what balance does the view show?",
      "file": "views/account_balance.sql",
      "choices": ["19.00|10.00|19.00","19.00|10.00|9.00","19.00|0.00|19.00","10.00|19.00|-9.00"],
      "answerKey": {
        "correct": 1
      },
      "verify": {
        "checks": [
          {
            "setup": "INSERT INTO payment(invoice_id,amount,settled_at) VALUES(1,5,NULL);",
            "sql": "SELECT invoice_amount||'|'||paid_amount||'|'||balance FROM invoice_balance WHERE invoice_id=1;",
            "output": "19.00|10.00|9.00"
          }
        ]
      },
      "difficulty": 2,
      "hints": []
    },
    {
      "key": "q2",
      "type": "short_answer",
      "concepts": [
        "sql-dml",
        "sql-constraints"
      ],
      "prompt": "The subscription's monthly_amount is changed to 21, and the invoice statement is run again for the same subscription and cycle start. What amount is stored on that invoice afterwards?",
      "file": "queries/create_invoice.sql",
      "answerKey": {
        "accept": [
          "21.00"
        ],
        "match": "number"
      },
      "verify": {
        "checks": [
          {
            "setup": "UPDATE subscription SET monthly_amount=21 WHERE subscription_id=1;",
            "sql": bill('2026-01-01', '2026-02-01') + " SELECT amount FROM invoice WHERE subscription_id=1 AND cycle_start='2026-01-01';",
            "output": "21.00"
          }
        ]
      },
      "difficulty": 2,
      "hints": []
    },
    {
      "key": "q3",
      "type": "multi_select",
      "concepts": [
        "sql-dml",
        "sql-constraints",
        "sql-null"
      ],
      "prompt": "Which statements about the invoice statement and the payments behind the balance are true?",
      "file": "queries/create_invoice.sql",
      "choices": ["After the invoice statement runs twice for the same subscription and cycle start, the invoice table holds two rows for that pair.","A subscription starting on 2026-03-01 is excluded from a cycle ending that date.","A subscription ending on 2026-02-01 overlaps a cycle beginning that date.","A payment with settled_at NULL contributes to paid_amount."],
      "answerKey": {
        "correct": [1,2]
      },
      "verify": {
        "checks": [
          {
            "sql": bill('2026-01-01', '2026-02-01') + " " + bill('2026-01-01', '2026-02-01') + " SELECT count(*) FROM invoice WHERE subscription_id=1 AND cycle_start='2026-01-01';",
            "output": "1"
          },
          {
            "setup": "INSERT INTO subscription(subscription_id,member_id,started_on,ended_on,monthly_amount) VALUES(2,50,'2026-03-01',NULL,15);",
            "sql": bill('2026-02-01', '2026-03-01') + " SELECT count(*) FROM invoice WHERE subscription_id=2;",
            "output": "0"
          },
          {
            "setup": "INSERT INTO subscription(subscription_id,member_id,started_on,ended_on,monthly_amount) VALUES(3,51,'2026-01-01','2026-02-01',15);",
            "sql": bill('2026-02-01', '2026-03-01') + " SELECT count(*) FROM invoice WHERE subscription_id=3;",
            "output": "1"
          },
          {
            "setup": "INSERT INTO payment(invoice_id,amount,settled_at) VALUES(1,5,NULL);",
            "sql": "SELECT paid_amount FROM invoice_balance WHERE invoice_id=1;",
            "output": "10.00"
          }
        ]
      },
      "difficulty": 4,
      "hints": []
    },
    {
      "key": "q4",
      "type": "ordered_trace",
      "concepts": [
        "sql-joins",
        "sql-dml",
        "sql-views",
        "sql-cte",
        "sql-aggregate"
      ],
      "prompt": "A monthly charge is billed. Start at the query that bills the charge and end at the account balance report. A step is a query file, table, CTE or view the charge flows through; list each once, in order (a query comes before the table it writes), and leave out the payment table and the CTE that sums it, which are fed by payments, not by the charge.",
      "file": "views/account_balance.sql",
      "answerKey": {
        "steps": [
          {
            "file": "queries/create_invoice.sql"
          },
          {
            "file": "migrations/001_schema.sql",
            "name": "invoice"
          },
          {
            "file": "views/account_balance.sql",
            "name": "invoice_balance"
          }
        ]
      },
      "verify": {
        "flow": {"sql":"PREPARE ci(date, date) AS INSERT INTO invoice (subscription_id, cycle_start, cycle_end, amount)\nSELECT s.subscription_id, $1::date, $2::date, s.monthly_amount\nFROM subscription AS s\nWHERE s.started_on < $2::date\n  AND (s.ended_on IS NULL OR s.ended_on >= $1::date)\nON CONFLICT (subscription_id, cycle_start) DO UPDATE\nSET cycle_end = EXCLUDED.cycle_end,\n    amount = EXCLUDED.amount\nRETURNING invoice_id, subscription_id, cycle_start, amount;\nEXECUTE ci('2026-02-01', '2026-03-01');\nINSERT INTO payment(invoice_id, amount, settled_at) SELECT invoice_id, 5.00, '2026-02-10+00' FROM invoice WHERE cycle_start = '2026-02-01';\nSELECT string_agg(t::text, ' ' ORDER BY t::text) FROM invoice_balance t;","output":"2|1|2026-02-01|19.00\n(1,1,2026-01-01,19.00,10.00,9.00) (2,1,2026-02-01,19.00,5.00,14.00)"}
      },
      "difficulty": 4,
      "hints": []
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-dml",
        "sql-aggregate",
        "sql-views",
        "sql-cte",
        "sql-null"
      ],
      "prompt": "Explain how invoice creation and payment rows flow into the account balance, including the difference between settled and unsettled payments.",
      "file": "views/account_balance.sql",
      "task": "data-flow",
      "graderContext": [
        {
          "file": "migrations/001_schema.sql",
          "name": "invoice"
        },
        {
          "file": "queries/create_invoice.sql"
        },
        {
          "file": "views/account_balance.sql",
          "name": "paid"
        }
      ],
      "rubric": [
        {
          "id": "eligibility",
          "point": "The insert-select uses the requested cycle boundaries to include overlapping subscriptions and updates the existing cycle row on conflict.",
          "weight": 2
        },
        {
          "id": "paid",
          "point": "Only payment rows with a non-NULL settled_at are summed by invoice_id.",
          "weight": 2
        },
        {
          "id": "balance",
          "point": "The current inner join returns only invoices having at least one settled-payment aggregate row; COALESCE defaults a NULL amount only after a row joins and does not preserve invoices with no settled payment.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "eligibility": "queries/create_invoice.sql:1-9 — date overlap predicates feed an upsert keyed by subscription and cycle start",
          "paid": "views/account_balance.sql:2-7 — payment rows require settled_at and are grouped by invoice",
          "balance": "views/account_balance.sql:8-13 — the result starts with invoice rows but the inner join drops any invoice without a paid CTE row; COALESCE cannot restore it"
        }
      },
      "difficulty": 5,
      "hints": []
    },
    {
      "key": "q6",
      "type": "click_line",
      "concepts": [
        "sql-null",
        "sql-joins"
      ],
      "prompt": "An invoice with no settled payment is missing from the balance listing. In views/account_balance.sql, click the join responsible.",
      "file": "views/account_balance.sql",
      "answerKey": {
        "file": "views/account_balance.sql",
        "range": [
          13,
          13
        ]
      },
      "verify": {
        "fix": {
          "line": 13,
          "text": "LEFT JOIN paid AS p USING (invoice_id);"
        },
        "check": {
          "setup": "INSERT INTO invoice(subscription_id,cycle_start,cycle_end,amount) VALUES(1,'2026-02-01','2026-03-01',19);",
          "sql": "SELECT invoice_amount||'|'||paid_amount||'|'||balance FROM invoice_balance WHERE cycle_start='2026-02-01';",
          "output": "19.00|0.00|19.00"
        }
      },
      "difficulty": 5,
      "hints": []
    }
  ]
};
