export default {
  "id": "sql-s3-events",
  "stage": 3,
  "sizeTier": "medium",
  "setup": [
    "migrations/001_schema.sql",
    "migrations/002_constraints.sql",
    "migrations/003_seed.sql",
    "triggers/order_audit.sql",
    "functions/expire_holds.sql",
    "functions/record_payment.sql",
    "functions/reserve_seats.sql",
    "views/available_seats.sql"
  ],
  "symbols": [
    {
      "file": "migrations/001_schema.sql",
      "name": "event",
      "kind": "table",
      "range": [
        1,
        1
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "seat",
      "kind": "table",
      "range": [
        2,
        2
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "booking_order",
      "kind": "table",
      "range": [
        3,
        3
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "order_seat",
      "kind": "table",
      "range": [
        4,
        4
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "payment",
      "kind": "table",
      "range": [
        5,
        5
      ]
    },
    {
      "file": "functions/expire_holds.sql",
      "name": "expire_holds",
      "kind": "function",
      "range": [
        1,
        9
      ]
    },
    {
      "file": "functions/record_payment.sql",
      "name": "record_payment",
      "kind": "function",
      "range": [
        1,
        13
      ]
    },
    {
      "file": "functions/reserve_seats.sql",
      "name": "reserve_seat",
      "kind": "function",
      "range": [
        1,
        12
      ]
    },
    {
      "file": "views/available_seats.sql",
      "name": "available_seats",
      "kind": "view",
      "range": [
        1,
        8
      ]
    },
    {
      "file": "triggers/order_audit.sql",
      "name": "audit_order_status",
      "kind": "function",
      "range": [
        2,
        9
      ]
    }
  ],
  "summaryRubric": [
    {
      "id": "reservation",
      "point": "Explains how orders associate customers with seats and hold expiry timestamps.",
      "weight": 2
    },
    {
      "id": "availability",
      "point": "Explains how active booking states affect the seat availability view.",
      "weight": 2
    },
    {
      "id": "payment",
      "point": "Explains how a settled provider event confirms a held order and triggers audit history.",
      "weight": 2
    }
  ],
  "questions": [
    {
      "key": "q1",
      "type": "mcq",
      "concepts": [
        "sql-joins"
      ],
      "prompt": "With a search cutoff of 2026-11-01, which published event and seat count does the search query return?",
      "file": "queries/search_events.sql",
      "choices": ["Night Market|1","Night Market|2","Night Market|0","No event|0"],
      "answerKey": {
        "correct": 3
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT e.title||'|'||count(s.seat_id) FROM event e LEFT JOIN seat s USING(event_id) WHERE e.published AND e.starts_at >= '2026-11-01'::timestamptz GROUP BY e.event_id;",
            "output": "Night Market|2"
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
      "prompt": "The expiry worker runs at 2026-10-14 12:20 UTC. How many seeded holds whose deadline is 12:10 UTC does it cancel?",
      "file": "functions/expire_holds.sql",
      "answerKey": {
        "accept": [
          "1"
        ],
        "match": "number"
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT expire_holds('2026-10-14 12:20+00');",
            "output": "1"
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
        "sql-routines",
        "sql-constraints"
      ],
      "prompt": "Which outcomes follow from the seeded hold expiry and status-audit trigger?",
      "file": "triggers/order_audit.sql",
      "choices": ["The expiry worker cancels an order whose hold deadline has passed.","Updating an order to its existing status creates a status audit row.","The trigger records a status transition from held to cancelled.","A confirmed order may retain a non-NULL hold expiry."],
      "answerKey": {
        "correct": [0,2]
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT expire_holds('2026-10-14 12:20+00'); SELECT status FROM booking_order WHERE order_id=10;",
            "output": "1\ncancelled"
          },
          {
            "sql": "UPDATE booking_order SET status='cancelled' WHERE order_id=10; SELECT old_status||'|'||new_status FROM order_audit WHERE order_id=10;",
            "output": "held|cancelled"
          },
          {
            "sql": "UPDATE booking_order SET status='held' WHERE order_id=10; SELECT count(*) FROM order_audit WHERE order_id=10;",
            "output": "0"
          },
          {
            "sql": "INSERT INTO booking_order(customer_id,status,hold_expires_at) VALUES(3,'confirmed','2026-10-14 12:20+00');",
            "error": "confirmed_has_no_expiry"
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
        "sql-routines",
        "sql-dml",
        "sql-views",
        "sql-constraints"
      ],
      "prompt": "A provider settlement arrives for a held order. Start at the table that holds the order and end at the seat availability report; add each object it passes through, in order.",
      "file": "triggers/order_audit.sql",
      "answerKey": {
        "steps": [
          {
            "file": "migrations/001_schema.sql",
            "name": "booking_order"
          },
          {
            "file": "functions/record_payment.sql",
            "name": "record_payment"
          },
          {
            "file": "triggers/order_audit.sql",
            "name": "audit_order_status"
          },
          {
            "file": "views/available_seats.sql",
            "name": "available_seats"
          }
        ]
      },
      "verify": {
        "flow": {"sql":"SELECT count(*) FROM available_seats WHERE seat_id = 1;\nSELECT record_payment(10, 'prov-1', 25.00, 'settled', now()) > 0;\nSELECT status FROM booking_order WHERE order_id = 10;\nSELECT string_agg(old_status || '>' || new_status, ',') FROM order_audit WHERE order_id = 10;\nSELECT count(*) FROM available_seats WHERE seat_id = 1;","output":"1\nt\nconfirmed\nheld>confirmed\n0"}
      },
      "difficulty": 4,
      "hints": []
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-routines",
        "sql-views",
        "sql-constraints"
      ],
      "prompt": "Explain the reservation and settlement path, then state what the availability view actually reports for a seat on a live hold as written.",
      "file": "functions/record_payment.sql",
      "task": "data-flow",
      "graderContext": [
        {
          "file": "functions/reserve_seats.sql",
          "name": "reserve_seat"
        },
        {
          "file": "functions/record_payment.sql",
          "name": "record_payment"
        },
        {
          "file": "triggers/order_audit.sql",
          "name": "audit_order_status"
        },
        {
          "file": "views/available_seats.sql",
          "name": "available_seats"
        }
      ],
      "rubric": [
        {
          "id": "hold",
          "point": "Reservation locks a seat row, creates a held order with an expiry, and attaches the seat to that order.",
          "weight": 2
        },
        {
          "id": "settlement",
          "point": "For p_state = settled, record_payment confirms a still-held order and clears hold_expires_at to satisfy the confirmed_has_no_expiry check; it does not compare the hold deadline with the current time.",
          "weight": 2
        },
        {
          "id": "audit",
          "point": "The status trigger records distinct old/new states; as written, the availability view excludes confirmed orders but not live held orders, so a live held seat remains visible.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "hold": "functions/reserve_seats.sql:4-10 — the seat is locked before the held order and order-seat row are created",
          "settlement": "functions/record_payment.sql:8-10 — the settled branch confirms a held order and clears expiry without testing the expiry time",
          "audit": "triggers/order_audit.sql:2-10 — distinct status changes create an audit row; views/available_seats.sql:4-8 — the current filter excludes confirmed only, leaving live held orders visible"
        }
      },
      "difficulty": 5,
      "hints": []
    },
    {
      "key": "q6",
      "type": "click_line",
      "concepts": [
        "sql-joins",
        "sql-views"
      ],
      "prompt": "A seat attached to a live reservation appears in the public export. In the availability query, click the line responsible.",
      "file": "queries/search_events.sql",
      "answerKey": {
        "file": "views/available_seats.sql",
        "range": [
          6,
          6
        ]
      },
      "verify": {
        "fix": {
          "line": 6,
          "text": " WHERE os.seat_id=s.seat_id AND bo.status IN ('held','confirmed')"
        },
        "check": {
          "sql": "SELECT seat_label FROM available_seats ORDER BY seat_label;",
          "output": "A-2",
          "setup": "UPDATE booking_order SET hold_expires_at='infinity' WHERE order_id=10;"
        }
      },
      "difficulty": 5,
      "hints": []
    }
  ]
};
