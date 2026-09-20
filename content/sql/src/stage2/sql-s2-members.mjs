export default {
  "id": "sql-s2-members",
  "stage": 2,
  "sizeTier": "file",
  "briefing": {
    "about": "A member engagement export. `setup/seed.sql` creates `member`, with a JSONB `profile` that may hold a tier, and `activity`, a log of logins and purchases, then adds three members and three events. `queries/report.sql` defines a view, `member_lifecycle`, as a chain of CTEs: it counts each member's recent logins and purchases, joins those counts onto the members, ranks members by purchases within each tier, and gives each one an engagement band. Several later CTEs only pass the columns along.",
    "files": [
      {
        "path": "setup/seed.sql",
        "role": "Creates `member` (with a JSONB profile) and `activity`, and adds sample rows."
      },
      {
        "path": "queries/report.sql",
        "role": "Defines the `member_lifecycle` view: activity counts, the join, the tier rank and the band."
      }
    ],
    "lessons": [
      "sql-joins",
      "sql-null",
      "sql-aggregate",
      "sql-windows",
      "sql-jsonb",
      "sql-cte",
      "sql-expressions",
      "sql-time",
      "sql-views"
    ],
    "lookFor": [
      "`recent_activity` filters and groups `activity` before any join, and `member_facts` joins its output to `member`. Read the join type and `USING (member_id)`, and what `coalesce(a, b)` (first non-NULL) fills in.",
      "In `member_facts`, find where `tier` is read out of the JSON `profile`, and the type that arrow returns.",
      "`count(*) FILTER (WHERE ...)` counts only the rows that pass its condition. Find each `count` and `max` in `recent_activity` and the rows each one sees, including the date test above them.",
      "`ranked` has `rank() OVER (PARTITION BY tier ORDER BY purchases DESC)`. For each seed member write down the partition it lands in and the number `rank()` gives it.",
      "`display_rows`, `engagement` and `report_rows` mostly pass columns along. Find the one among them that adds a new column, and what it is computed from."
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
        "sql-joins",
        "sql-null",
        "sql-aggregate"
      ],
      "prompt": "A newly registered member with no activity still appears in the engagement export with zero event counts. In report.sql, click the line that allows this row to appear.",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "answerKey": {
        "file": "queries/report.sql",
        "range": [
          24,
          24
        ]
      },
      "verify": {
        "mutation": {"line": 24, "text": "    JOIN recent_activity AS r USING (member_id)"},
        "check": {"sql": "SELECT md5(string_agg(t::text, ';' ORDER BY t::text)) FROM member_lifecycle t;", "output": "9d8bd93f62c703acde670cb51ba57549"}
      }
    },
    {
      "key": "q2",
      "type": "mcq",
      "concepts": [
        "sql-windows",
        "sql-aggregate",
        "sql-joins"
      ],
      "prompt": "After member 2 is moved to the gold tier and makes one purchase on 2026-05-15, how many gold members share rank 1?",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "choices": ["2","3","1","∅"],
      "answerKey": {
        "correct": 0
      },
      "verify": {
        "checks": [
          {
            "sql": "UPDATE member SET profile=profile||'{\"tier\":\"gold\"}'::jsonb WHERE member_id=2; INSERT INTO activity VALUES(4,2,'2026-05-15+00','purchase'); SELECT count(*) FROM member_lifecycle WHERE tier='gold' AND purchase_rank=1;",
            "output": "2"
          }
        ]
      }
    },
    {
      "key": "q3",
      "type": "short_answer",
      "concepts": [
        "sql-null",
        "sql-jsonb"
      ],
      "prompt": "What tier value does the report show for member 2? Write NULL if there is no value.",
      "file": "queries/report.sql",
      "difficulty": 3,
      "hints": [],
      "answerKey": {
        "accept": [
          "∅",
          "NULL",
          "(null)",
          "NULL value",
          "SQL NULL",
          "it returns NULL",
          "returns NULL"
        ],
        "match": "text"
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT profile->>'tier' FROM member WHERE member_id=2;",
            "output": "∅"
          }
        ]
      }
    },
    {
      "key": "q4",
      "type": "multi_select",
      "concepts": [
        "sql-joins",
        "sql-aggregate",
        "sql-null",
        "sql-windows",
        "sql-jsonb"
      ],
      "prompt": "Which statements match the fixture and a new member with a missing tier and no activity?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "choices": ["A new no-tier member ties with member 2 at purchase_rank 1.","Member 2 remains in the report with zero counts.","Member 2 has a last_seen timestamp from the latest activity overall.","Member 1 rank is based on purchase count, not login count."],
      "answerKey": {
        "correct": [0,1,3]
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT count(*) FROM member_lifecycle WHERE member_id=2 AND logins=0 AND purchases=0;",
            "output": "1"
          },
          {
            "sql": "SELECT last_seen IS NULL FROM member_lifecycle WHERE member_id=2;",
            "output": "t"
          },
          {
            "sql": "SELECT purchase_rank FROM member_lifecycle WHERE member_id=1;",
            "output": "1"
          },
          {
            "sql": "SELECT count(*) FROM member_lifecycle WHERE tier IS NULL;",
            "output": "1"
          },
          {
            "setup": "INSERT INTO member VALUES(4,'d@test','2026-05-04+00','{}');",
            "sql": "SELECT count(*) FROM member_lifecycle WHERE tier IS NULL AND purchase_rank=1;",
            "output": "2"
          }
        ]
      }
    },
    {
      "key": "q5",
      "type": "short_answer",
      "concepts": [
        "sql-windows",
        "sql-jsonb"
      ],
      "prompt": "With the seeded members only, how many are placed in the NULL tier partition after the tier is read from the profile as text?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "answerKey": {
        "accept": [
          "1"
        ],
        "match": "number"
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT count(*) FROM member_lifecycle WHERE tier IS NULL;",
            "output": "1"
          }
        ]
      }
    }
  ],
  "symbols": [
    {
      "file": "queries/report.sql",
      "name": "member_lifecycle",
      "kind": "view",
      "range": [
        2,
        80
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "recent_activity",
      "kind": "cte",
      "range": [
        3,
        12
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "member_facts",
      "kind": "cte",
      "range": [
        13,
        24
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "ranked",
      "kind": "cte",
      "range": [
        25,
        36
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "engagement",
      "kind": "cte",
      "range": [
        49,
        63
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "report_rows",
      "kind": "cte",
      "range": [
        64,
        77
      ]
    }
  ]
};
