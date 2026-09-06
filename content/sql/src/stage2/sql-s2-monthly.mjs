export default {
  "id": "sql-s2-monthly",
  "stage": 2,
  "sizeTier": "file",
  "briefing": {
    "about": "A finance report of invoice totals per customer and month. `setup/seed.sql` creates `customer`, with an optional region, and `invoice`, with a total, an issue time and a state such as `paid` or `open`, then adds three customers and three invoices. `queries/report.sql` defines a view, `monthly_report`, as a chain of CTEs: it joins customers to their invoices, turns each issue time into a UTC month, totals each customer's month, works out regional totals for comparison, and joins those back onto each row.",
    "files": [
      {
        "path": "setup/seed.sql",
        "role": "Creates `customer` and `invoice` and adds sample rows."
      },
      {
        "path": "queries/report.sql",
        "role": "Defines the `monthly_report` view: the CTE chain from customers and invoices to monthly rows."
      }
    ],
    "lessons": [
      "sql-joins",
      "sql-null",
      "sql-aggregate",
      "sql-time",
      "sql-cte",
      "sql-expressions"
    ],
    "lookFor": [
      "An outer join keeps rows with no match and fills the gaps with `NULL`. Follow such a row through every later CTE and check whether it survives.",
      "`count` and `sum` treat `NULL` and empty groups in their own ways. Note where `coalesce` steps in, and what the value is before it does.",
      "Months are cut in UTC. Work out which month a timestamp near midnight with an offset lands in.",
      "`IS NOT DISTINCT FROM` matches two `NULL`s where `=` does not. Think about why the regional join needs it."
    ]
  },
  "setup": [
    "setup/seed.sql",
    "queries/report.sql"
  ],
  "questions": [
    {
      "key": "q1",
      "type": "click_line",
      "concepts": [
        "sql-aggregate",
        "sql-null",
        "sql-joins"
      ],
      "prompt": "Finance analysts say customers without invoices vanish; in report.sql, locate the report condition that removes their grouped row.",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "answerKey": {
        "file": "queries/report.sql",
        "range": [
          66,
          66
        ]
      },
      "verify": {
        "fix": {
          "line": 66,
          "text": "; -- WHERE month_start IS NOT NULL"
        },
        "check": {
          "sql": "SELECT customer_id||'|'||coalesce(name,'∅')||'|'||coalesce(region,'∅')||'|'||coalesce(month_start::text,'∅')||'|'||invoice_count||'|'||priced_count||'|'||paid_total||'|'||open_total||'|'||coalesce(region_paid_total::text,'∅')||'|'||coalesce(region_invoice_count::text,'∅') FROM monthly_report ORDER BY month_start NULLS LAST,customer_id;",
          "output": "1|Asha|west|2026-01-01|1|1|30.00|0.00|30.00|1\n1|Asha|west|2026-02-01|1|1|0.00|10.00|0.00|1\n3|Cy|east|2026-02-01|1|1|25.00|0.00|25.00|1\n2|Bo|∅|∅|0|0|0.00|0.00|0.00|∅"
        }
      }
    },
    {
      "key": "q2",
      "type": "mcq",
      "concepts": [
        "sql-time",
        "sql-aggregate"
      ],
      "prompt": "For customer 1 (Asha), insert a March 1, 2026 open invoice for 8.00 and correct it to 9.00. What invoice count and open total does March show?",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "choices": ["1|8.00","1|9.00","1|0.00","2|9.00"],
      "answerKey": {
        "correct": 1
      },
      "verify": {
        "checks": [
          {
            "sql": "INSERT INTO invoice VALUES(99,1,'2026-03-01+00',8,'open'); UPDATE invoice SET total=9 WHERE invoice_id=99; SELECT invoice_count||'|'||open_total FROM monthly_report WHERE customer_id=1 AND month_start='2026-03-01';",
            "output": "1|9.00"
          }
        ]
      }
    },
    {
      "key": "q3",
      "type": "short_answer",
      "concepts": [
        "sql-time",
        "sql-null"
      ],
      "prompt": "For customer 1, what does the uncoalesced paid FILTER sum return for the UTC February bucket?",
      "file": "queries/report.sql",
      "difficulty": 3,
      "hints": [],
      "answerKey": {
        "accept": [
          "∅",
          "NULL",
          "(null)"
        ],
        "match": "text"
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT sum(total) FILTER (WHERE state='paid') FROM invoice WHERE customer_id=1 AND date_trunc('month',issued_at AT TIME ZONE 'UTC')::date='2026-02-01';",
            "output": "∅"
          }
        ]
      }
    },
    {
      "key": "q4",
      "type": "multi_select",
      "concepts": [
        "sql-time",
        "sql-null",
        "sql-aggregate",
        "sql-joins"
      ],
      "prompt": "Which statements match the no-invoice customer, an open-only month, and the UTC month boundary?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "choices": ["The no-invoice row has count(invoice_id)=0 before the outer filter.","A month with only open invoices has paid_total displayed as 0.00.","The no-invoice row survives the outer WHERE.","A timestamp of 2026-03-01 00:30+01 falls in the 2026-02 UTC bucket."],
      "answerKey": {
        "correct": [0,1,3]
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT count(i.invoice_id) FROM customer c LEFT JOIN invoice i USING(customer_id) WHERE c.customer_id=2 GROUP BY c.customer_id;",
            "output": "0"
          },
          {
            "sql": "SELECT EXISTS(SELECT 1 FROM monthly_report WHERE customer_id=2);",
            "output": "f"
          },
          {
            "sql": "INSERT INTO invoice VALUES(99,1,'2026-03-01+00',8,'open'); SELECT paid_total FROM monthly_report WHERE invoice_count=1 AND customer_id=1 AND month_start='2026-03-01';",
            "output": "0.00"
          },
          {
            "sql": "INSERT INTO invoice VALUES(98,1,'2026-03-01 00:30+01',8,'open'); SELECT month_start||'|'||invoice_count||'|'||open_total FROM monthly_report WHERE customer_id=1 AND month_start='2026-02-01';",
            "output": "2026-02-01|2|18.00"
          }
        ]
      }
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-joins",
        "sql-aggregate",
        "sql-time"
      ],
      "prompt": "Explain how the report turns invoice rows into monthly customer totals, including how missing values and the time-zone boundary affect the result.",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "task": "explain-file",
      "rubric": [
        {
          "id": "bucket",
          "point": "Explains why timestamps are converted to UTC before truncating to a month.",
          "weight": 2
        },
        {
          "id": "grain",
          "point": "Explains how the customer left join and invoice_id count shape a no-invoice customer group.",
          "weight": 2
        },
        {
          "id": "filter",
          "point": "Explains why the outer month predicate removes that group and what the filtered sums display.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "bucket": "queries/report.sql:4-23 — issued_at is converted to UTC before the monthly date bucket is computed",
          "grain": "queries/report.sql:4-35 — customer is the preserved side and invoice_id is counted after null extension",
          "filter": "queries/report.sql:63-66 — display rows are selected and month_start is required"
        }
      }
    }
  ],
  "symbols": [
    {
      "file": "queries/report.sql",
      "name": "monthly_report",
      "kind": "view",
      "range": [
        2,
        66
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "invoice_rows",
      "kind": "cte",
      "range": [
        3,
        14
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "monthly",
      "kind": "cte",
      "range": [
        25,
        36
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "regional",
      "kind": "cte",
      "range": [
        37,
        45
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "display_rows",
      "kind": "cte",
      "range": [
        46,
        62
      ]
    }
  ]
};
