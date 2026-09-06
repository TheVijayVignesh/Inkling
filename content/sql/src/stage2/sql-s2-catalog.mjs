export default {
  "id": "sql-s2-catalog",
  "stage": 2,
  "sizeTier": "file",
  "briefing": {
    "about": "The search behind a shop's product catalogue. `setup/seed.sql` creates one `product` table, where each product's colour and tags live in a JSONB column called `attrs`, and inserts four sample products. `queries/report.sql` defines a view, `catalog_search`, as a chain of CTEs. Each CTE reads the one before it: together they narrow the products down, give each a price band and a tag count, number the results by price, and work out per-colour totals, which the last step joins back onto every row.",
    "files": [
      {
        "path": "setup/seed.sql",
        "role": "Creates the `product` table with a JSONB `attrs` column and a GIN index, then adds four products."
      },
      {
        "path": "queries/report.sql",
        "role": "Defines the `catalog_search` view: the chain of CTEs from all products to the final rows."
      }
    ],
    "lessons": [
      "sql-jsonb",
      "sql-null",
      "sql-expressions",
      "sql-cte",
      "sql-windows",
      "sql-aggregate",
      "sql-joins"
    ],
    "lookFor": [
      "A row can drop out at any CTE. To explain a missing product, follow it one step at a time and find the first filter it fails.",
      "`->` and `->>` both read from JSON but return different types. Keep track of which one feeds each later step.",
      "`@>` asks whether one JSON value contains another. Decide which `attrs` objects pass that test, and why.",
      "`NULL` is not a value you can compare. Watch how each `WHERE` and `CASE` treats a product with no price."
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
        "sql-jsonb",
        "sql-null"
      ],
      "prompt": "The old blue mug is cheaper than the current mug, yet it never appears in the catalog search. In report.sql, click the line responsible for its omission.",
      "file": "setup/seed.sql",
      "difficulty": 2,
      "hints": [],
      "answerKey": {
        "file": "queries/report.sql",
        "range": [
          12,
          12
        ]
      },
      "verify": {
        "mutation": {"line": 12, "text": "    WHERE true"},
        "check": {"sql": "SELECT string_agg(product_id::text, ',' ORDER BY product_id) FROM catalog_search;", "output": "1"}
      }
    },
    {
      "key": "q2",
      "type": "mcq",
      "concepts": [
        "sql-jsonb"
      ],
      "prompt": "Set product 2 (Lamp) to color blue with tags ['home','gift'] and price 14. What result position and tag count does it receive?",
      "file": "setup/seed.sql",
      "difficulty": 2,
      "hints": [],
      "choices": ["2|2","1|2","No matching result","2|1"],
      "answerKey": {
        "correct": 0
      },
      "verify": {
        "checks": [
          {
            "sql": "UPDATE product SET attrs=attrs||'{\"color\":\"blue\",\"tags\":[\"home\",\"gift\"]}'::jsonb, price=14 WHERE product_id=2; SELECT result_position||'|'||tag_count FROM catalog_search WHERE product_id=2;",
            "output": "2|2"
          }
        ]
      }
    },
    {
      "key": "q3",
      "type": "short_answer",
      "concepts": [
        "sql-jsonb"
      ],
      "prompt": "What value does attrs->>'color' return for product 4, whose attrs object has no color key?",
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
            "sql": "SELECT attrs->>'color' FROM product WHERE product_id=4;",
            "output": "∅"
          }
        ]
      }
    },
    {
      "key": "q4",
      "type": "multi_select",
      "concepts": [
        "sql-jsonb",
        "sql-null"
      ],
      "prompt": "Which product rows satisfy candidates before the price filter?",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "choices": ["The active Mug.","The retired Old mug.","The active Lamp.","Only retired rows satisfy the active blue-product filter."],
      "answerKey": {
        "correct": [0]
      },
      "verify": {
        "checks": [
          {
            "sql": "SELECT product_id FROM product WHERE retired_at IS NULL AND attrs @> '{\"color\":\"blue\"}'::jsonb ORDER BY product_id;",
            "output": "1"
          }
        ]
      }
    },
    {
      "key": "q5",
      "type": "free_text",
      "concepts": [
        "sql-jsonb",
        "sql-null"
      ],
      "prompt": "Describe how JSONB containment, scalar extraction, the CASE expression, and SQL NULL handling shape this search result.",
      "file": "queries/report.sql",
      "difficulty": 4,
      "hints": [],
      "task": "explain-file",
      "rubric": [
        {
          "id": "filter",
          "point": "Explains how the active predicate and JSONB containment select matching products.",
          "weight": 2
        },
        {
          "id": "shape",
          "point": "Explains the difference between text extraction for color and JSONB extraction for tags.",
          "weight": 2
        },
        {
          "id": "null",
          "point": "Explains how the CASE labels an unknown price and how the later price predicate affects displayed rows.",
          "weight": 2
        }
      ],
      "verify": {
        "evidence": {
          "filter": "queries/report.sql:3-16 — active rows are narrowed by JSONB object containment",
          "shape": "queries/report.sql:3-10 — ->> returns text while -> keeps the tags value as JSONB",
          "null": "queries/report.sql:17-40 — price NULL is classified before priced rows are ranked"
        }
      }
    }
  ],
  "symbols": [
    {
      "file": "queries/report.sql",
      "name": "catalog_search",
      "kind": "view",
      "range": [
        2,
        73
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "active_products",
      "kind": "cte",
      "range": [
        3,
        12
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "matching_products",
      "kind": "cte",
      "range": [
        13,
        16
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "classified",
      "kind": "cte",
      "range": [
        17,
        30
      ]
    },
    {
      "file": "queries/report.sql",
      "name": "ranked",
      "kind": "cte",
      "range": [
        41,
        50
      ]
    }
  ]
};
