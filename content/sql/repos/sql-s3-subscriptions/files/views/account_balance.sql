CREATE OR REPLACE VIEW invoice_balance AS
WITH paid AS (
    SELECT invoice_id, sum(amount) AS paid_amount
    FROM payment
    WHERE settled_at IS NOT NULL
    GROUP BY invoice_id
)
SELECT i.invoice_id, i.subscription_id, i.cycle_start,
       i.amount AS invoice_amount,
       coalesce(p.paid_amount, 0)::numeric(10,2) AS paid_amount,
       i.amount - coalesce(p.paid_amount, 0)::numeric(10,2) AS balance
FROM invoice AS i
JOIN paid AS p USING (invoice_id);
