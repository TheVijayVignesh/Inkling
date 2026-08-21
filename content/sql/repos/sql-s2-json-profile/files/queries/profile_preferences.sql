-- Profiles with an enabled digest preference
-- Missing preference keys are treated as disabled by the caller.
WITH preference_rows AS (
    SELECT
        m.member_id,
        m.profile,
        m.profile -> 'preferences' AS preferences
    FROM member AS m
    WHERE m.deleted_at IS NULL
),
selected AS (
    SELECT
        p.member_id,
        p.preferences,
        p.preferences ->> 'digest' AS digest_mode
    FROM preference_rows AS p
    WHERE p.profile @> '{"preferences":{"digest":"weekly"}}'::jsonb
),
normalized AS (
    SELECT
        s.member_id,
        s.digest_mode,
        coalesce((s.preferences ->> 'hour')::integer, 9) AS send_hour
    FROM selected AS s
)
SELECT
    n.member_id,
    n.digest_mode,
    n.send_hour
FROM normalized AS n
ORDER BY n.send_hour, n.member_id;
-- Operational metrics are recorded outside this query file.
-- Result formatting is handled by the application layer.
-- Keep parameter types aligned with the API contract.
-- Deployment and migration ordering are documented separately.
-- The calling service applies its statement timeout policy.
-- Retry and cancellation behavior belong to the caller.
-- Query plans should be reviewed after major data growth.
-- Access to this report is restricted by the application role.
-- The surrounding transaction boundary is managed by the service.
