export default {
  "id": "sql-s3-enrollment",
  "stage": 3,
  "sizeTier": "small",
  "briefing": {
    "about": "A review workflow for course applications. The migrations create two tables, `application_record` and `application_review`, with constraints on what each may hold, then add two applications and three reviews. `record_application_review` is a PL/pgSQL function that inserts one review and returns its new id. `decision_audit` is a view that counts each application's reviews, accepts and declines in a CTE and joins those counts onto the applications. The README says how the pieces are meant to fit together.",
    "files": [
      {
        "path": "README.md",
        "role": "The project's own notes on the intended flow."
      },
      {
        "path": "functions/record_review.sql",
        "role": "`record_application_review`: inserts one review and returns its id."
      },
      {
        "path": "migrations/001_schema.sql",
        "role": "Creates the application and review tables and their constraints."
      },
      {
        "path": "migrations/002_seed.sql",
        "role": "Adds two applications and three reviews, then a `DO` block calls `setval` on one sequence."
      },
      {
        "path": "reports/audit_report.sql",
        "role": "The `decision_audit` view: review counts per application joined onto the applications."
      }
    ],
    "lessons": [
      "sql-constraints",
      "sql-routines",
      "sql-dml",
      "sql-aggregate",
      "sql-joins",
      "sql-cte",
      "sql-views",
      "sql-null",
      "sql-migrations",
      "sql-relations"
    ],
    "lookFor": [
      "`001_schema.sql` puts rules on most columns and one on the pair `(application_id, reviewer)`. For each `CHECK`, `UNIQUE`, `REFERENCES` and `DEFAULT`, write down one insert it accepts and one it refuses.",
      "`002_seed.sql` inserts some rows with an id and some without, then a `DO` block calls `setval`. An identity column takes its next number from a sequence; find which columns do and which sequence is moved.",
      "`record_application_review` declares a variable, inserts a row and stores its id with `RETURNING ... INTO`. List what it checks before the insert and what it hands back.",
      "In `audit_report.sql` a CTE counts with `count(*) FILTER (WHERE ...)`, and the view reads it with `coalesce` and `JOIN ... USING`. Say what each part reads for an application that has reviews and one that has none.",
      "A trace question lists the functions, tables, CTEs and views the data passes through, once each, in the order it reaches them; a routine comes before the table it writes."
    ]
  },
  "setup": [
    "migrations/001_schema.sql",
    "migrations/002_seed.sql",
    "functions/record_review.sql",
    "reports/audit_report.sql"
  ],
  "symbols": [
    {
      "file": "migrations/001_schema.sql",
      "name": "application_record",
      "kind": "table",
      "range": [
        1,
        7
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "application_review",
      "kind": "table",
      "range": [
        9,
        17
      ]
    },
    {
      "file": "functions/record_review.sql",
      "name": "record_application_review",
      "kind": "function",
      "range": [
        1,
        16
      ]
    },
    {
      "file": "reports/audit_report.sql",
      "name": "review_counts",
      "kind": "cte",
      "range": [
        2,
        9
      ]
    },
    {
      "file": "reports/audit_report.sql",
      "name": "decision_audit",
      "kind": "view",
      "range": [
        1,
        16
      ]
    }
  ],
  "summaryRubric": [
    {
      "id": "records",
      "point": "Distinguishes an application from its reviewer-owned review rows.",
      "weight": 2
    },
    {
      "id": "write",
      "point": "Explains how the function inserts a recommendation and returns its generated key.",
      "weight": 2
    },
    {
      "id": "audit",
      "point": "Explains how filtered counts are joined back to each application.",
      "weight": 2
    }
  ],
  "questions": [
    {
      "key": "q1",
      "type": "mcq",
      "concepts": [
        "sql-aggregate",
        "sql-joins"
      ],
      "prompt": "After the review migration and fixture rows are loaded, what audit summary is reported for application 1?",
      "file": "reports/audit_report.sql",
      "choices": ["pending|1|1|0","accepted|1|1|0","pending|2|1|0","pending|2|0|1"],
      "answerKey": {
        "correct": 2
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT state||'|'||total_reviews||'|'||accepts||'|'||declines FROM decision_audit WHERE application_id=1;",
            "output": "pending|2|1|0"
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
        "sql-routines"
      ],
      "prompt": "After both migrations have run, a new application is inserted with only a learner_email, and the review routine is then called for it with reviewer r3 and recommendation accept. Which application_id did the new application get, and which review_id does the routine return? Write the two numbers separated by one space.",
      "file": "functions/record_review.sql",
      "answerKey": {
        "accept": [
          "3 4",
          "3,4"
        ],
        "match": "text"
      },
      "verify": {
        "checks": [
          {
            "setup": "INSERT INTO application_record(learner_email) VALUES ('new@example.test');",
            "sql": "SELECT application_id || ' ' || record_application_review(application_id,'r3','accept') FROM application_record WHERE learner_email = 'new@example.test';",
            "output": "3 4"
          }
        ]
      },
      "difficulty": 3,
      "hints": []
    },
    {
      "key": "q3",
      "type": "multi_select",
      "concepts": [
        "sql-dml",
        "sql-constraints"
      ],
      "prompt": "Which statements about inserting applications and reviews are true?",
      "file": "migrations/001_schema.sql",
      "choices": ["A review may reference an application id that does not exist.","A new application without an explicit state receives pending.","A recommendation outside accept, decline, or hold is rejected.","The same reviewer may submit twice for one application."],
      "answerKey": {
        "correct": [1,2]
      },
      "verify": {
        "checks": [
          {
            "setup": "INSERT INTO application_record(application_id,learner_email,submitted_at) VALUES(3,'new@example.test','2026-06-01+00');",
            "sql": "SELECT state FROM application_record WHERE application_id=3;",
            "output": "pending"
          },
          {
            "sql": "INSERT INTO application_review(application_id,reviewer,recommendation) VALUES(1,'r3','maybe');",
            "error": "check constraint"
          },
          {
            "sql": "INSERT INTO application_review(application_id,reviewer,recommendation) VALUES(1,'r1','accept');",
            "error": "unique"
          },
          {
            "sql": "INSERT INTO application_review(application_id,reviewer,recommendation) VALUES(99,'r3','accept');",
            "error": "foreign key"
          }
        ]
      },
      "difficulty": 3,
      "hints": []
    },
    {
      "key": "q4",
      "type": "ordered_trace",
      "concepts": [
        "sql-routines",
        "sql-aggregate",
        "sql-constraints"
      ],
      "prompt": "A reviewer records a recommendation. Start at the routine the reviewer calls and end at the audit report. A step is a function, table, CTE or view the data passes through; list each once, in the order the data reaches it, so a routine comes before the table it writes.",
      "file": "reports/audit_report.sql",
      "answerKey": {
        "steps": [
          {
            "file": "functions/record_review.sql",
            "name": "record_application_review"
          },
          {
            "file": "migrations/001_schema.sql",
            "name": "application_review"
          },
          {
            "file": "reports/audit_report.sql",
            "name": "review_counts"
          },
          {
            "file": "reports/audit_report.sql",
            "name": "decision_audit"
          }
        ]
      },
      "verify": {
        "flow": {"sql":"SELECT t::text FROM decision_audit t WHERE application_id = 2;\nSELECT record_application_review(2, 'r3', 'hold') > 0;\nSELECT t::text FROM decision_audit t WHERE application_id = 2;","output":"(2,maya@example.test,accepted,1,1,0)\nt\n(2,maya@example.test,accepted,2,1,0)"}
      },
      "difficulty": 4,
      "hints": []
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-routines",
        "sql-aggregate",
        "sql-joins",
        "sql-constraints"
      ],
      "prompt": "Explain how reviewer identity and recommendation constraints protect the write path and how the resulting grouped counts reach the audit view, including why zero-review applications are absent.",
      "file": "reports/audit_report.sql",
      "task": "data-flow",
      "graderContext": [
        {
          "file": "migrations/001_schema.sql",
          "name": "application_review"
        },
        {
          "file": "functions/record_review.sql",
          "name": "record_application_review"
        },
        {
          "file": "reports/audit_report.sql",
          "name": "review_counts"
        }
      ],
      "rubric": [
        {
          "id": "integrity",
          "point": "The review row points to an application and is unique per application and reviewer; recommendation is constrained to known values.",
          "weight": 2
        },
        {
          "id": "write",
          "point": "The routine inserts a review and returns its generated review_id.",
          "weight": 2
        },
        {
          "id": "join",
          "point": "The current inner join emits only applications with a grouped review row; changing to a left join with coalesced counts would retain zero-review applications.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "integrity": "migrations/001_schema.sql:9-17 — foreign key, recommendation check and composite uniqueness constrain reviews",
          "write": "functions/record_review.sql:10-14 — the insert captures and returns review_id",
          "join": "reports/audit_report.sql:10-16 — current join requires a review_counts row; the coalesced counts describe the zero-count behavior after a left-join repair"
        }
      },
      "difficulty": 5,
      "hints": []
    },
    {
      "key": "q6",
      "type": "click_line",
      "concepts": [
        "sql-joins"
      ],
      "prompt": "A newly submitted application with no reviews is missing from the audit. In audit_report.sql, click the join responsible.",
      "file": "reports/audit_report.sql",
      "answerKey": {
        "file": "reports/audit_report.sql",
        "range": [
          15,
          15
        ]
      },
      "verify": {
        "fix": {
          "line": 15,
          "text": "LEFT JOIN review_counts AS r USING (application_id)"
        },
        "check": {
          "setup": "INSERT INTO application_record(application_id,learner_email,submitted_at) VALUES(3,'new@example.test','2026-06-01+00');",
          "sql": "SELECT application_id||'|'||learner_email||'|'||state||'|'||total_reviews||'|'||accepts||'|'||declines FROM decision_audit WHERE application_id=3;",
          "output": "3|new@example.test|pending|0|0|0"
        }
      },
      "difficulty": 5,
      "hints": []
    }
  ]
};
