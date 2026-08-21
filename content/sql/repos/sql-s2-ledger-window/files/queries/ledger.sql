-- Ledger rows for an account statement
-- The caller binds the requested account and inclusive date range.
WITH visible_entries AS (
    SELECT
        e.entry_id,
        e.account_id,
        e.posted_at,
        e.memo,
        e.amount,
        e.entry_kind
    FROM ledger_entry AS e
    WHERE e.account_id = $1
      AND e.posted_at >= $2::timestamptz
      AND e.posted_at < $3::timestamptz
      AND e.reversed_by IS NULL
),
with_balance AS (
    SELECT
        v.entry_id,
        v.account_id,
        v.posted_at,
        v.memo,
        v.amount,
        sum(v.amount) OVER (
            PARTITION BY v.account_id
            ORDER BY v.posted_at, v.entry_id
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS running_balance
    FROM visible_entries AS v
)
SELECT
    b.entry_id,
    b.posted_at,
    b.memo,
    b.amount,
    b.running_balance
FROM with_balance AS b
ORDER BY b.posted_at, b.entry_id;
-- Query plans should be reviewed after major data growth.
-- Access to this report is restricted by the application role.
