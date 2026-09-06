export default {
  "id": "sql-s2-queue",
  "stage": 2,
  "sizeTier": "file",
  "briefing": {
    "about": "A support dashboard for ticket queues. `setup/seed.sql` creates `agent`, with an `active` flag, and `ticket`, with a queue, a priority, who claimed it and when, and when it closed, then adds three agents and four tickets. `queries/report.sql` defines a view, `queue_dashboard`, as a chain of CTEs. It picks the tickets still in play, then aggregates them twice: once per queue for the backlog figures, and once per queue and agent for the claims. A left join puts the two together, missing claims get default values, and a window count shows how many staff rows each queue has.",
    "files": [
      {
        "path": "setup/seed.sql",
        "role": "Creates `agent` and `ticket` and adds sample rows."
      },
      {
        "path": "queries/report.sql",
        "role": "Defines the `queue_dashboard` view: backlog per queue, claims per agent, joined."
      }
    ],
    "lessons": [
      "sql-joins",
      "sql-null",
      "sql-aggregate",
      "sql-windows",
      "sql-cte"
    ],
    "lookFor": [
      "The same tickets feed two aggregations with different filters and joins. Compare which tickets each one counts.",
      "An inner join drops rows with no match; a left join keeps them with `NULL`s. Note which kind each join is and who it can drop.",
      "`count(*) FILTER (...)` and `max` work within each group. Read the `GROUP BY` before you predict a figure.",
      "The final join can repeat a queue's totals on several rows. Count the rows a queue produces before you read its numbers."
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
        "sql-aggregate"
      ],
      "prompt": "A ticket assigned to a former staff member still adds to the queue backlog, but it is absent from that staff member’s claim total. In report.sql, click the line responsible for that difference.",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "answerKey": {
        "file": "queries/report.sql",
        "range": [
          30,
          30
        ]
      },
      "verify": {
        "mutation": {"line": 30, "text": "    WHERE true"},
        "check": {"sql": "INSERT INTO ticket VALUES (24,'sales',2,3,'2026-03-02+00',NULL); SELECT open_count || '/' || count(*) FILTER (WHERE agent_name = 'Inactive') FROM queue_dashboard WHERE queue = 'sales' GROUP BY open_count;", "output": "2/0"}
      }
    },
    {
      "key": "q2",
      "type": "mcq",
      "concepts": [
        "sql-joins",
        "sql-aggregate"
      ],
      "prompt": "After ticket 20 is reprioritized to 7, what billing backlog count and maximum urgency does the dashboard show?",
      "file": "queries/report.sql",
      "difficulty": 2,
      "hints": [],
      "choices": ["2|5","1|5","2|7","1|7"],
      "answerKey": {
        "correct": 2
      },
      "verify": {
        "checks": [
          {
            "sql": "UPDATE ticket SET priority=7 WHERE ticket_id=20; SELECT open_count||'|'||urgent_priority FROM queue_dashboard WHERE queue='billing' LIMIT 1;",
            "output": "2|7"
          }
        ]
      }
    },
    {
      "key": "q3",
      "type": "short_answer",
      "concepts": [
        "sql-null",
        "sql-joins"
      ],
      "prompt": "How many rows does the final dashboard return for billing in the fixture?",
      "file": "queries/report.sql",
      "difficulty": 3,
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
            "sql": "SELECT count(*) FROM queue_dashboard WHERE queue='billing';",
            "output": "1"
          }
        ]
      }
    },
    {
      "key": "q4",
      "type": "multi_select",
      "concepts": [
        "sql-null",
        "sql-aggregate",
        "sql-joins"
      ],
      "prompt": "Which statements are true about ticket 20, ticket 22, and the final join?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "choices": ["The claims CTE counts closed tickets.","Ticket 22 contributes to sales open_count and to Rin’s active claim count.","A queue with no active claim is removed by the final join.","Ticket 20 contributes to billing open_count despite having no agent."],
      "answerKey": {
        "correct": [1,3]
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT count(*) FROM ticket WHERE ticket_id=20 AND closed_at IS NULL AND claimed_by IS NULL;",
            "output": "1"
          },
          {
            "sql": "SELECT count(*) FROM ticket t JOIN agent a ON a.agent_id=t.claimed_by WHERE ticket_id=22 AND t.queue='sales' AND t.closed_at IS NULL AND a.active AND a.name='Rin';",
            "output": "1"
          },
          {
            "sql": "SELECT count(*) FROM ticket WHERE ticket_id=23 AND closed_at IS NULL;",
            "output": "0"
          },
          {
            "sql": "SELECT count(*) FROM queue_dashboard WHERE queue='billing';",
            "output": "1"
          }
        ]
      }
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-aggregate",
        "sql-null"
      ],
      "prompt": "Explain why backlog totals and claim counts can disagree, tracing the rows through the two aggregations.",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "task": "explain-file",
      "rubric": [
        {
          "id": "backlog",
          "point": "Explains that eligible filters closed tickets before queue_totals counts the backlog.",
          "weight": 2
        },
        {
          "id": "claims",
          "point": "Explains that claims joins a ticket to an agent and applies the active-agent predicate at a separate grain.",
          "weight": 2
        },
        {
          "id": "display",
          "point": "Explains how the final left join and coalesce preserve a queue without a staffed claim row.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "backlog": "queries/report.sql:3-19 — eligible rows feed the one-row-per-queue aggregate",
          "claims": "queries/report.sql:20-31 — claims joins the agent relation and filters active agents",
          "display": "queries/report.sql:32-68 — the dashboard left joins the aggregates and supplies a display label"
        }
      }
    }
  ],
  "symbols": [
    {
      "file": "queries/report.sql",
      "name": "queue_dashboard",
      "kind": "view",
      "range": [
        2,
        68
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "eligible",
      "kind": "cte",
      "range": [
        3,
        11
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "queue_totals",
      "kind": "cte",
      "range": [
        12,
        19
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "claims",
      "kind": "cte",
      "range": [
        20,
        31
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "staffed",
      "kind": "cte",
      "range": [
        32,
        43
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "queue_ranked",
      "kind": "cte",
      "range": [
        54,
        65
      ]
    }
  ]
};
