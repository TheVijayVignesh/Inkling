# Event booking database

This database supports event discovery, seat holds, checkout, settlement, and support reporting.

## Layers
- Migrations define events, seats, orders, and payments.
- Functions reserve seats and expire stale holds.
- Triggers record order state changes.
- Views and reports expose availability and sales.
- Policies restrict customer-owned order rows.

The application binds values and wraps checkout writes in a transaction.
