INSERT INTO subscription(subscription_id, member_id, started_on, monthly_amount)
VALUES (1, 42, '2026-01-01', 19.00);

INSERT INTO invoice(subscription_id, cycle_start, cycle_end, amount)
VALUES (1, '2026-01-01', '2026-02-01', 19.00);

INSERT INTO payment(invoice_id, amount, settled_at)
VALUES (1, 10.00, '2026-01-10+00');

DO $$ BEGIN PERFORM setval(pg_get_serial_sequence('subscription', 'subscription_id'), 1); END $$;
