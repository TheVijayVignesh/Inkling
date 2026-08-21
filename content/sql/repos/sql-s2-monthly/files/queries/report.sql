-- Finance extract: customer-month figures with an optional regional comparison.
CREATE TEMP VIEW monthly_report AS
WITH invoice_rows AS (
    SELECT
        c.customer_id,
        c.name,
        c.region,
        i.invoice_id,
        i.issued_at AT TIME ZONE 'UTC' AS issued_utc,
        i.total,
        i.state
    FROM customer AS c
    LEFT JOIN invoice AS i
      ON i.customer_id = c.customer_id
), month_rows AS (
    SELECT
        date_trunc('month', issued_utc)::date AS month_start,
        customer_id,
        name,
        region,
        invoice_id,
        total,
        state
    FROM invoice_rows
), monthly AS (
    SELECT
        month_start,
        customer_id,
        name,
        region,
        count(invoice_id) AS invoice_count,
        count(total) AS priced_count,
        sum(total) FILTER (WHERE state = 'paid') AS paid_total,
        sum(total) FILTER (WHERE state = 'open') AS open_total
    FROM month_rows
    GROUP BY month_start, customer_id, name, region
), regional AS (
    SELECT
        month_start,
        region,
        sum(coalesce(paid_total, 0)) AS region_paid_total,
        sum(invoice_count) AS region_invoice_count
    FROM monthly
    WHERE month_start IS NOT NULL
    GROUP BY month_start, region
), display_rows AS (
    SELECT
        m.customer_id,
        m.name,
        m.region,
        m.month_start,
        m.invoice_count,
        m.priced_count,
        coalesce(m.paid_total, 0)::numeric(9,2) AS paid_total,
        coalesce(m.open_total, 0)::numeric(9,2) AS open_total,
        coalesce(r.region_paid_total, 0)::numeric(9,2) AS region_paid_total,
        r.region_invoice_count
    FROM monthly AS m
    LEFT JOIN regional AS r
      ON r.month_start = m.month_start
     AND r.region IS NOT DISTINCT FROM m.region
)
SELECT customer_id, name, region, month_start, invoice_count, priced_count,
       paid_total, open_total, region_paid_total, region_invoice_count
FROM display_rows
WHERE month_start IS NOT NULL;
