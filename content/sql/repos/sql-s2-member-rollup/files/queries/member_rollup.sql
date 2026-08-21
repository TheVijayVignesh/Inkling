-- Member purchase rollup for the monthly account summary
-- Caller supplies a reporting month and its next-month boundary.
WITH eligible AS (
    SELECT
        p.purchase_id,
        p.member_id,
        p.total,
        p.created_at,
        p.paid_at
    FROM purchase AS p
    WHERE p.created_at >= date_trunc('month', $1::timestamptz)
      AND p.created_at < date_trunc('month', $1::timestamptz) + interval '1 month'
      AND p.cancelled_at IS NULL
),
member_totals AS (
    SELECT
        e.member_id,
        count(*) AS purchase_count,
        sum(e.total) AS gross_total,
        count(e.paid_at) AS paid_count,
        max(e.created_at) AS latest_purchase
    FROM eligible AS e
    GROUP BY e.member_id
    HAVING sum(e.total) >= 25.00
),
ranked AS (
    SELECT
        m.member_id,
        m.purchase_count,
        m.gross_total,
        m.paid_count,
        m.latest_purchase,
        dense_rank() OVER (ORDER BY m.gross_total DESC) AS spend_rank
    FROM member_totals AS m
)
SELECT
    r.member_id,
    r.purchase_count,
    r.gross_total,
    r.paid_count,
    r.latest_purchase,
    r.spend_rank
FROM ranked AS r
ORDER BY r.gross_total DESC, r.member_id;
