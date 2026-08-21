INSERT INTO invoice (subscription_id, cycle_start, cycle_end, amount)
SELECT s.subscription_id, $1::date, $2::date, s.monthly_amount
FROM subscription AS s
WHERE s.started_on < $2::date
  AND (s.ended_on IS NULL OR s.ended_on >= $1::date)
ON CONFLICT (subscription_id, cycle_start) DO UPDATE
SET cycle_end = EXCLUDED.cycle_end,
    amount = EXCLUDED.amount
RETURNING invoice_id, subscription_id, cycle_start, amount;
