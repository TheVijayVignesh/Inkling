export default {
  "id": "sql-s3-stock",
  "stage": 3,
  "sizeTier": "small",
  "briefing": {
    "about": "A stock tracker for a warehouse. The migrations create `stock_item` (each item's SKU, name, reorder point and an `active` flag) and `stock_event`, a log of signed changes to an item's quantity, then add two items and three events. `record_stock_movement` is a PL/pgSQL function that writes one event and returns its id. The `reorder_queue` view works out each active item's quantity on hand from its events and lists the items that need reordering, lowest quantity first. The README says how the application is meant to use them.",
    "files": [
      {
        "path": "README.md",
        "role": "The project's own notes on the intended flow."
      },
      {
        "path": "functions/record_movement.sql",
        "role": "`record_stock_movement`: checks the change, inserts one event and returns its id."
      },
      {
        "path": "migrations/001_schema.sql",
        "role": "Creates the item and event tables and their constraints."
      },
      {
        "path": "migrations/002_seed.sql",
        "role": "Adds two items and three stock events, then a `DO` block calls `setval` on one sequence."
      },
      {
        "path": "views/reorder_queue.sql",
        "role": "The `reorder_queue` view: quantity on hand per active item, filtered to those to reorder."
      }
    ],
    "lessons": [
      "sql-routines",
      "sql-constraints",
      "sql-dml",
      "sql-aggregate",
      "sql-joins",
      "sql-views",
      "sql-cte",
      "sql-migrations",
      "sql-null"
    ],
    "lookFor": [
      "Quantity is not a column. In `reorder_queue.sql`, read `on_hand` from `FROM` to `GROUP BY` and write down what one of its rows stands for, which rows it starts from and which it joins in.",
      "`coalesce(a, b)` gives its first non-NULL argument, and `GROUP BY i.item_id` groups by the table's primary key. For each seed item, follow the `WHERE`, the join and the sum, then the view's own filter.",
      "`record_stock_movement` takes three parameters, inserts with `RETURNING ... INTO` (store the new id in a variable) and returns it. List each statement in the order it runs.",
      "Compare the rules in `001_schema.sql` (`CHECK`, `NOT NULL`, `REFERENCES`) with the tests inside the function. List which values each place accepts and which it refuses.",
      "A trace question lists the functions, tables, CTEs and views the data passes through, once each, in the order it reaches them; a routine comes before the table it writes."
    ]
  },
  "setup": [
    "migrations/001_schema.sql",
    "migrations/002_seed.sql",
    "views/reorder_queue.sql",
    "functions/record_movement.sql"
  ],
  "symbols": [
    {
      "file": "migrations/001_schema.sql",
      "name": "stock_item",
      "kind": "table",
      "range": [
        1,
        7
      ]
    },
    {
      "file": "migrations/001_schema.sql",
      "name": "stock_event",
      "kind": "table",
      "range": [
        9,
        15
      ]
    },
    {
      "file": "views/reorder_queue.sql",
      "name": "reorder_queue",
      "kind": "view",
      "range": [
        1,
        17
      ]
    },
    {
      "file": "views/reorder_queue.sql",
      "name": "on_hand",
      "kind": "cte",
      "range": [
        2,
        13
      ]
    },
    {
      "file": "functions/record_movement.sql",
      "name": "record_stock_movement",
      "kind": "function",
      "range": [
        1,
        21
      ]
    }
  ],
  "summaryRubric": [
    {
      "id": "storage",
      "point": "Identifies the item master and append-only movement rows as the sources of quantity.",
      "weight": 2
    },
    {
      "id": "calculation",
      "point": "Explains that the view groups movement deltas by item and compares quantity with the reorder point.",
      "weight": 2
    },
    {
      "id": "write",
      "point": "Explains how the routine inserts a delta and returns the generated event key.",
      "weight": 2
    }
  ],
  "questions": [
    {
      "key": "q1",
      "type": "mcq",
      "concepts": [
        "sql-aggregate",
        "sql-joins",
        "sql-views"
      ],
      "prompt": "After the inventory migration and seed are loaded, which SKU appears in the reorder queue with its current quantity?",
      "file": "views/reorder_queue.sql",
      "choices": ["PAD-02|4","Both SKUs|21","PEN-01|17","PAD-02|5"],
      "answerKey": {
        "correct": 0
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT sku||'|'||quantity FROM reorder_queue ORDER BY sku;",
            "output": "PAD-02|4"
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
        "sql-routines",
        "sql-aggregate"
      ],
      "prompt": "A receiving clerk records a movement of -2 for item 2 through the database routine. What quantity does the queue view then expose for that item?",
      "file": "functions/record_movement.sql",
      "answerKey": {
        "accept": [
          "2"
        ],
        "match": "number"
      },
      "verify": {
        "checks": [
          {
            "sql": "DO $$ BEGIN PERFORM record_stock_movement(2,-2,'cycle-count'); END $$; SELECT quantity FROM reorder_queue WHERE item_id=2;",
            "output": "2"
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
        "sql-aggregate",
        "sql-joins",
        "sql-constraints",
        "sql-cte"
      ],
      "prompt": "Which outcomes match an active item with no ledger entries, movement aggregation, and the zero-delta integrity rule?",
      "file": "views/reorder_queue.sql",
      "choices": ["Adding a movement of -1 to item 1 changes its quantity from 17 to 16.","An inactive item is included in the queue.","The table accepts a zero delta.","A new active item with reorder point 0 appears with quantity 0."],
      "answerKey": {
        "correct": [0,3]
      },
      "verify": {
        "checks": [
          {
            "sql": "INSERT INTO stock_item(item_id,sku,item_name,reorder_point) VALUES(3,'CLIP-03','Clip',0); SELECT quantity FROM reorder_queue WHERE item_id=3;",
            "output": "0"
          },
          {
            "sql": "INSERT INTO stock_item(item_id,sku,item_name,reorder_point,active) VALUES(4,'OLD-04','Retired',100,false); SELECT count(*) FROM reorder_queue WHERE item_id=4;",
            "output": "0"
          },
          {
            "sql": "INSERT INTO stock_event(item_id,delta,source) VALUES(1,-1,'pick'); SELECT sum(delta) FROM stock_event WHERE item_id=1;",
            "output": "16"
          },
          {
            "sql": "INSERT INTO stock_event(item_id,delta,source) VALUES(1,0,'bad');",
            "error": "check constraint"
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
        "sql-dml",
        "sql-routines",
        "sql-views",
        "sql-constraints",
        "sql-cte"
      ],
      "prompt": "A clerk records a stock change. Start at the routine the clerk calls and end at the replenishment report. A step is a function, table, CTE or view the data passes through; list each once, in the order the data reaches it, so a routine comes before the table it writes.",
      "file": "views/reorder_queue.sql",
      "answerKey": {
        "steps": [
          {
            "file": "functions/record_movement.sql",
            "name": "record_stock_movement"
          },
          {
            "file": "migrations/001_schema.sql",
            "name": "stock_event"
          },
          {
            "file": "views/reorder_queue.sql",
            "name": "on_hand"
          },
          {
            "file": "views/reorder_queue.sql",
            "name": "reorder_queue"
          }
        ]
      },
      "verify": {
        "flow": {"sql":"SELECT coalesce((SELECT t::text FROM reorder_queue t WHERE item_id = 1), 'not queued');\nSELECT record_stock_movement(1, -15, 'pick') > 0;\nSELECT coalesce((SELECT t::text FROM reorder_queue t WHERE item_id = 1), 'not queued');","output":"not queued\nt\n(1,PEN-01,\"Blue pen\",2,12)"}
      },
      "difficulty": 4,
      "hints": []
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-aggregate",
        "sql-cte",
        "sql-views"
      ],
      "prompt": "Explain how one recorded movement reaches the reorder result. Include the row grain in the view and the effect of an active item with no movement rows.",
      "file": "views/reorder_queue.sql",
      "task": "data-flow",
      "graderContext": [
        {
          "file": "migrations/001_schema.sql",
          "name": "stock_event"
        },
        {
          "file": "functions/record_movement.sql",
          "name": "record_stock_movement"
        },
        {
          "file": "views/reorder_queue.sql",
          "name": "on_hand"
        }
      ],
      "rubric": [
        {
          "id": "write",
          "point": "The routine inserts a signed delta tied to the item key and returns the new event identifier.",
          "weight": 2
        },
        {
          "id": "grain",
          "point": "The view groups event deltas at one row per active item and treats a missing sum as zero.",
          "weight": 2
        },
        {
          "id": "threshold",
          "point": "The outer filter includes quantity equal to or below the item reorder point.",
          "weight": 1
        }
      ],
      "verify": {
        "evidence": {
          "write": "functions/record_movement.sql:14-18 — insert returns the generated event id and the function returns it",
          "grain": "views/reorder_queue.sql:2-13 — the CTE starts from active items, left joins events and groups by item key",
          "threshold": "views/reorder_queue.sql:14-17 — the result filters quantity against reorder_point"
        }
      },
      "difficulty": 5,
      "hints": []
    },
    {
      "key": "q6",
      "type": "click_line",
      "concepts": [
        "sql-dml",
        "sql-routines",
        "sql-constraints"
      ],
      "prompt": "A pick of 30 units succeeds even though item 1 has only 17 on hand. In functions/record_movement.sql, click the statement that writes the movement.",
      "file": "functions/record_movement.sql",
      "answerKey": {
        "file": "functions/record_movement.sql",
        "range": [
          15,
          17
        ]
      },
      "verify": {
        "fix": {
          "line": 15,
          "text": "    PERFORM 1 FROM stock_item WHERE item_id=p_item_id FOR UPDATE;\n    SELECT coalesce(sum(delta),0) INTO v_quantity FROM stock_event WHERE item_id=p_item_id;\n    IF v_quantity + p_delta < 0 THEN\n        RAISE EXCEPTION 'insufficient stock';\n    END IF;\n    INSERT INTO stock_event(item_id, delta, source)"
        },
        "check": {
          "sql": "SELECT record_stock_movement(1,-18,'pick');",
          "error": "insufficient stock"
        }
      },
      "difficulty": 5,
      "hints": []
    }
  ]
};
