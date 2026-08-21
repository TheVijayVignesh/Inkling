-- Daily ledger projection: separate posting eligibility, daily grain and windows.
CREATE TEMP VIEW ledger_daily AS
WITH posted AS (
    SELECT
        account_id,
        entry_id,
        posted_at AT TIME ZONE 'UTC' AS posted_utc,
        amount
    FROM entry
    WHERE status = 'posted'
), dated AS (
    SELECT
        account_id,
        entry_id,
        posted_utc::date AS ledger_day,
        amount
    FROM posted
), daily AS (
    SELECT
        account_id,
        ledger_day,
        sum(amount) AS day_amount,
        count(entry_id) AS entry_count
    FROM dated
    GROUP BY account_id, ledger_day
), running AS (
    SELECT
        account_id,
        ledger_day,
        day_amount,
        entry_count,
        sum(day_amount) OVER (
            PARTITION BY account_id
            ORDER BY ledger_day
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS balance
    FROM daily
), shares AS (
    SELECT
        account_id,
        ledger_day,
        day_amount,
        entry_count,
        balance,
        sum(day_amount) OVER (PARTITION BY ledger_day) AS all_account_movement
    FROM running
), with_prior_day AS (
    SELECT
        account_id,
        ledger_day,
        day_amount,
        entry_count,
        balance,
        all_account_movement,
        lag(balance) OVER (PARTITION BY account_id ORDER BY ledger_day) AS prior_balance
    FROM shares
), report_rows AS (
    SELECT
        account_id,
        ledger_day,
        day_amount,
        entry_count,
        balance,
        prior_balance,
        all_account_movement,
        CASE WHEN prior_balance IS NULL THEN day_amount
             ELSE balance - prior_balance END AS balance_change
    FROM with_prior_day
)
SELECT account_id, ledger_day, day_amount, entry_count, balance,
       prior_balance, balance_change,
       round(100.0 * day_amount / nullif(all_account_movement, 0), 1) AS day_share
FROM report_rows;
