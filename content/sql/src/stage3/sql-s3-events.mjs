export default {
  "id": "sql-s3-events",
  "stage": 3,
  "sizeTier": "medium",
  "briefing": {
    "about": "The database behind an event-booking site, in layers. The migrations create events, seats, booking orders (held, confirmed or cancelled, with a hold expiry time), the seats in each order and provider payments, add constraints and indexes, then add one event, two seats and one held order. PL/pgSQL functions reserve a seat, expire old holds and record a payment, and a trigger writes to an audit table when an order's status is updated. `queries/` holds what the application runs with bound `$1` and `$2` values. A view lists seats by checking their orders, a report sums sales, a maintenance query looks for double bookings, and `security/` sets up a customer role and row-level security.",
    "files": [
      {
        "path": "README.md",
        "role": "The project's own notes on its layers."
      },
      {
        "path": "functions/expire_holds.sql",
        "role": "`expire_holds`: cancels held orders whose hold has run out, and returns how many."
      },
      {
        "path": "functions/record_payment.sql",
        "role": "`record_payment`: stores or updates a provider payment, and confirms the order once settled."
      },
      {
        "path": "functions/reserve_seats.sql",
        "role": "`reserve_seat`: locks a seat, checks it is free, then creates a held order for it."
      },
      {
        "path": "maintenance/reconcile.sql",
        "role": "Lists seats with more than one live reservation."
      },
      {
        "path": "migrations/001_schema.sql",
        "role": "Creates the event, seat, order, order-seat and payment tables."
      },
      {
        "path": "migrations/002_constraints.sql",
        "role": "Adds a rule linking confirmed orders to hold expiry, and four indexes."
      },
      {
        "path": "migrations/003_seed.sql",
        "role": "Adds one published event, two seats and one held order."
      },
      {
        "path": "queries/cancel_order.sql",
        "role": "Cancels a customer's held order."
      },
      {
        "path": "queries/confirm_order.sql",
        "role": "Confirms a customer's held order when its hold is live and a payment has settled."
      },
      {
        "path": "queries/search_events.sql",
        "role": "Lists published events from a given time, with a seat count."
      },
      {
        "path": "queries/start_checkout.sql",
        "role": "A transaction that locks an order and reads its seats."
      },
      {
        "path": "reports/event_sales.sql",
        "role": "Orders and booked value for one event."
      },
      {
        "path": "security/policies.sql",
        "role": "Row-level security so customers see only their own orders and order seats."
      },
      {
        "path": "security/roles.sql",
        "role": "Creates the `ticket_customer` role and grants it access."
      },
      {
        "path": "triggers/order_audit.sql",
        "role": "An audit table, and a trigger that records order status updates in it."
      },
      {
        "path": "views/available_seats.sql",
        "role": "The `available_seats` view: seats without a blocking order."
      }
    ],
    "lessons": [
      "sql-routines",
      "sql-dml",
      "sql-constraints",
      "sql-views",
      "sql-joins",
      "sql-subqueries",
      "sql-time",
      "sql-locks",
      "sql-rls",
      "sql-app"
    ],
    "lookFor": [
      "A seat is taken for as long as some order holds it. Compare how each place that asks \"is this seat taken?\" defines it.",
      "Time decides a lot here. Note each comparison with `now()` or a given time, and what happens at the exact moment a hold runs out.",
      "Follow a settlement from `record_payment` through the order update to the trigger and the view, naming each object on the way.",
      "`IS DISTINCT FROM` and `ON CONFLICT ... WHERE` both decide when nothing should happen. Work out when each one skips.",
      "Read the README as a set of claims, then check each claim against the files."
    ]
  },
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
        "correct": 1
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
      "prompt": "A provider settlement arrives for a held order. Start at the routine that receives the settlement and end at the seat availability report. A step is a function, trigger function, table or view on the path; list each once, in the order it runs or is read, and leave out side tables such as payment and order_audit.",
      "file": "triggers/order_audit.sql",
      "answerKey": {
        "steps": [
          {
            "file": "functions/record_payment.sql",
            "name": "record_payment"
          },
          {
            "file": "migrations/001_schema.sql",
            "name": "booking_order"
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
