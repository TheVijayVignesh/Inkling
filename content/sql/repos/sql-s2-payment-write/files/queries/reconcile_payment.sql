-- Store the latest provider state for one external payment reference
-- The application binds all values; it does not interpolate SQL text.
WITH incoming AS (
    SELECT
        $1::text AS provider_ref,
        $2::bigint AS member_id,
        $3::numeric(10,2) AS amount,
        $4::text AS provider_state,
        $5::timestamptz AS observed_at
),
written AS (
    INSERT INTO payment (provider_ref, member_id, amount, provider_state, observed_at)
    SELECT provider_ref, member_id, amount, provider_state, observed_at
    FROM incoming
    ON CONFLICT (provider_ref) DO UPDATE
    SET provider_state = EXCLUDED.provider_state,
        observed_at = EXCLUDED.observed_at
    WHERE payment.observed_at <= EXCLUDED.observed_at
    RETURNING payment_id, provider_ref, member_id, provider_state, observed_at
)
SELECT
    w.payment_id,
    w.provider_ref,
    w.member_id,
    w.provider_state,
    w.observed_at
FROM written AS w;
-- Product-specific presentation rules remain in the client.
-- The caller owns request validation and authorization.
-- Connection settings are supplied by the service configuration.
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
