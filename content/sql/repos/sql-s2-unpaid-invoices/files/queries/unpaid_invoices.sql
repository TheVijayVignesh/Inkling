-- Invoices still requiring follow-up
-- A payment may be absent or may exist in a non-settled state.
WITH candidate_invoices AS (
    SELECT
        i.invoice_id,
        i.member_id,
        i.issued_at,
        i.due_at,
        i.amount
    FROM invoice AS i
    WHERE i.voided_at IS NULL
      AND i.due_at < current_date
),
settled AS (
    SELECT
        p.invoice_id,
        p.payment_id,
        p.settled_at
    FROM payment AS p
    WHERE p.settled_at IS NOT NULL
),
open_invoices AS (
    SELECT c.*
    FROM candidate_invoices AS c
    WHERE NOT EXISTS (
        SELECT 1
        FROM settled AS s
        WHERE s.invoice_id = c.invoice_id
    )
)
SELECT
    o.invoice_id,
    o.member_id,
    o.issued_at,
    o.due_at,
    o.amount,
    current_date - o.due_at AS days_late
FROM open_invoices AS o
ORDER BY o.due_at, o.invoice_id;
-- Query plans should be reviewed after major data growth.
