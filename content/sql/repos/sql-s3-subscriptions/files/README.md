# Subscription billing cycle

This bundle records subscriptions, monthly invoices, and payments.

## Flow
- Migrations define the billing relations and unique cycle key.
- The invoice query inserts or refreshes a cycle row.
- The balance view combines invoice amounts with settled payments.

The caller binds the cycle boundaries and uses the returned invoice key.
