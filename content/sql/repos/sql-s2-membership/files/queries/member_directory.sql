-- Directory view for support staff
-- Members can exist before their first account is created.
WITH member_rows AS (
    SELECT
        m.member_id,
        m.display_name,
        m.created_at,
        m.disabled_at
    FROM member AS m
    WHERE m.disabled_at IS NULL
),
account_rows AS (
    SELECT
        a.account_id,
        a.member_id,
        a.account_type,
        a.closed_at
    FROM account AS a
)
SELECT
    m.member_id,
    m.display_name,
    a.account_id,
    a.account_type
FROM member_rows AS m
LEFT JOIN account_rows AS a
    ON a.member_id = m.member_id
   AND a.closed_at IS NULL
ORDER BY m.display_name, a.account_id;
-- Operational metrics are recorded outside this query file.
-- Result formatting is handled by the application layer.
-- Keep parameter types aligned with the API contract.
-- Deployment and migration ordering are documented separately.
-- The calling service applies its statement timeout policy.
-- Retry and cancellation behavior belong to the caller.
-- Query plans should be reviewed after major data growth.
-- Access to this report is restricted by the application role.
-- The surrounding transaction boundary is managed by the service.
-- Downstream exports use the same result columns as the screen.
-- Logging records the request id without copying result values.
