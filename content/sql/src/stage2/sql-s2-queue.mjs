export default {
  "id": "sql-s2-queue",
  "stage": 2,
  "sizeTier": "file",
  "briefing": {
    "about": "A support dashboard for ticket queues. `setup/seed.sql` creates `agent`, with an `active` flag, and `ticket`, with a queue, a priority, who claimed it and when, and when it closed, then adds three agents and five tickets. `queries/report.sql` defines a view, `queue_dashboard`, as a chain of CTEs. It picks the tickets still in play, then aggregates them twice: once per queue for the backlog figures, and once per queue and agent for the claims. A left join puts the two together, missing claims get default values, and a window count shows how many rows each queue produces.",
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
      "sql-cte",
      "sql-views"
    ],
    "lookFor": [
      "`eligible` reads `ticket` once, and both `queue_totals` and `claims` read `eligible`. Write down the `GROUP BY` of each and which tickets each one counts.",
      "`claims` joins `eligible` to `agent` and then has a `WHERE` of its own. List every condition a ticket must meet to reach `claims`, and whether it sits in `ON` or `WHERE`.",
      "`staffed` joins `queue_totals` to `claims` with `LEFT JOIN ... USING (queue)`, and `display_rows` uses `coalesce(a, b)` (first non-NULL). Count the rows each queue produces at that point.",
      "`count(*) FILTER (WHERE ...)`, `max(...)` and `count(*) OVER (PARTITION BY queue)` each work on a different set of rows. For each one, name the set.",
      "Follow each ticket in `setup/seed.sql` through every CTE and write down which CTEs keep it."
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
        "check": {"sql": "SELECT open_count || '/' || count(*) FILTER (WHERE agent_name = 'Inactive') FROM queue_dashboard WHERE queue = 'sales' GROUP BY open_count;", "output": "2/0"}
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
          "point": "Explains that queue_totals counts every open ticket of a queue, including tickets nobody has claimed, while claims keeps only tickets that match an agent, so unclaimed tickets add to the backlog but to no claim count.",
          "weight": 2
        },
        {
          "id": "inactive",
          "point": "Explains that the active-agent predicate in claims drops tickets held by an inactive agent from the claim figures, while queue_totals still counts them.",
          "weight": 2
        },
        {
          "id": "display",
          "point": "Explains that the two aggregates have different grains (per queue, and per queue and agent) and that the final LEFT JOIN keeps a queue with no claim row, with coalesce supplying only the placeholder label and the zero.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "backlog": "queries/report.sql:3-19 — queue_totals counts every eligible ticket of a queue, claimed or not, in one row per queue; claims (20-31) inner joins agent on claimed_by, so a NULL claimed_by never matches",
          "inactive": "queries/report.sql:30 — WHERE a.active removes the inactive agent's claim rows; the same ticket (seed ticket 24) is still counted at line 15",
          "display": "queries/report.sql:32-53 — queue_totals left joins claims (one row per queue and agent) and display_rows applies coalesce only to the claim columns after the join"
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
      "name": "display_rows",
      "kind": "cte",
      "range": [
        44,
        53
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
