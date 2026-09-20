export default {
  "id": "sql-s2-ledger",
  "stage": 2,
  "sizeTier": "file",
  "briefing": {
    "about": "A daily ledger for two accounts. `setup/seed.sql` creates `account` and `entry`, and adds two accounts and four entries; each entry has an amount, a time and a status of `posted` or `pending`. `queries/report.sql` defines a view, `ledger_daily`, as a chain of CTEs. It picks the entries that count, turns each time into a UTC day, adds up each account's amount per day, then uses window functions to work out a running balance, the change from the day before and a share of the day's movement.",
    "files": [
      {
        "path": "setup/seed.sql",
        "role": "Creates `account` and `entry` (posted or pending) and adds sample rows."
      },
      {
        "path": "queries/report.sql",
        "role": "Defines the `ledger_daily` view: the CTE chain from entries to daily report rows."
      }
    ],
    "lessons": [
      "sql-cte",
      "sql-windows",
      "sql-aggregate",
      "sql-time",
      "sql-null",
      "sql-expressions",
      "sql-views"
    ],
    "lookFor": [
      "`report.sql` is one `WITH` of seven CTEs. For each, write down what one of its rows stands for (an entry, or an account on a day) and which columns it adds.",
      "`posted` and `dated` decide which entries are read and which day each belongs to. `AT TIME ZONE 'UTC'` converts an instant to UTC clock time; `::date` keeps only its day.",
      "Three `OVER (...)` clauses sit in `running`, `shares` and `with_prior_day`. For each, read its `PARTITION BY`, `ORDER BY` and frame, and list the rows it can see.",
      "`lag(x)` reads the previous row's x within its partition, and `nullif(a, b)` gives NULL when a equals b. Find each, the inputs it receives and what the `CASE` does with its result."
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
        "sql-windows",
        "sql-cte",
        "sql-aggregate"
      ],
      "prompt": "An account has a 50.00 credit in the transaction feed, but that entry does not change the balance in the daily ledger. In report.sql, click the line responsible for the difference.",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "answerKey": {
        "file": "queries/report.sql",
        "range": [
          10,
          10
        ]
      },
      "verify": {
        "mutation": {"line": 10, "text": "    WHERE true"},
        "check": {"sql": "SELECT md5(string_agg(t::text, ';' ORDER BY t::text)) FROM ledger_daily t;", "output": "daa77f7e27d74d677c2636fd1d59bc65"}
      }
    },
    {
      "key": "q2",
      "type": "mcq",
      "concepts": [
        "sql-windows",
        "sql-aggregate"
      ],
      "prompt": "After the pending entry is posted and corrected to 12.00, what balance does account 1 show for 2026-04-02?",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "choices": ["82.00","150.00","70.00","120.00"],
      "answerKey": {
        "correct": 0
      },
      "verify": {
        "checks": [
          {
            "sql": "UPDATE entry SET status='posted' WHERE entry_id=3; UPDATE entry SET amount=12 WHERE entry_id=3; SELECT balance FROM ledger_daily WHERE account_id=1 AND ledger_day='2026-04-02';",
            "output": "82.00"
          }
        ]
      }
    },
    {
      "key": "q3",
      "type": "short_answer",
      "concepts": [
        "sql-cte",
        "sql-aggregate"
      ],
      "prompt": "How many account/day rows does the daily CTE produce?",
      "file": "queries/report.sql",
      "difficulty": 3,
      "hints": [],
      "answerKey": {
        "accept": [
          "3"
        ],
        "match": "number"
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT count(*) FROM (SELECT account_id,posted_at::date FROM entry WHERE status='posted' GROUP BY account_id,posted_at::date) d;",
            "output": "3"
          }
        ]
      }
    },
    {
      "key": "q4",
      "type": "multi_select",
      "concepts": [
        "sql-windows"
      ],
      "prompt": "Which statements describe the window expressions?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "choices": ["Pending entry 3 participates in the denominator.","The day_share denominator is restricted to the current account.","The balance frame includes the current ledger day.","The balance restarts for each account."],
      "answerKey": {
        "correct": [2,3]
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT day_share FROM ledger_daily WHERE ledger_day='2026-04-01' AND account_id=1;",
            "output": "83.3"
          },
          {
            "sql": "SELECT day_amount FROM ledger_daily WHERE account_id=1 AND ledger_day='2026-04-02';",
            "output": "-30.00"
          },
          {
            "sql": "SELECT day_amount FROM ledger_daily WHERE ledger_day='2026-04-01' ORDER BY account_id;",
            "output": "100.00\n20.00"
          },
          {
            "sql": "SELECT balance FROM ledger_daily WHERE account_id=1 ORDER BY ledger_day;",
            "output": "100.00\n70.00"
          }
        ]
      }
    },
    {
      "key": "q5",
      "type": "short_answer",
      "concepts": [
        "sql-windows",
        "sql-cte"
      ],
      "prompt": "What balance_change does the report show for account 1 on 2026-04-02?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "answerKey": {
        "accept": [
          "-30.00"
        ],
        "match": "number"
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT balance_change FROM ledger_daily WHERE account_id=1 AND ledger_day='2026-04-02';",
            "output": "-30.00"
          }
        ]
      }
    }
  ],
  "symbols": [
    {
      "file": "queries/report.sql",
      "name": "ledger_daily",
      "kind": "view",
      "range": [
        2,
        73
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "posted",
      "kind": "cte",
      "range": [
        3,
        10
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "dated",
      "kind": "cte",
      "range": [
        11,
        17
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "daily",
      "kind": "cte",
      "range": [
        18,
        25
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "running",
      "kind": "cte",
      "range": [
        26,
        37
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "shares",
      "kind": "cte",
      "range": [
        38,
        46
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "with_prior_day",
      "kind": "cte",
      "range": [
        47,
        56
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "report_rows",
      "kind": "cte",
      "range": [
        57,
        69
      ]
    }
  ]
};
