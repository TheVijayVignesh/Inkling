-- Member lifecycle extract; event rollups feed a tier-relative purchase rank.
CREATE TEMP VIEW member_lifecycle AS
WITH recent_activity AS (
    SELECT
        member_id,
        count(*) FILTER (WHERE kind = 'login') AS logins,
        count(*) FILTER (WHERE kind = 'purchase') AS purchases,
        max(occurred_at) AS last_seen,
        count(*) AS event_count
    FROM activity
    WHERE occurred_at >= timestamptz '2026-05-01 00:00+00'
    GROUP BY member_id
), member_facts AS (
    SELECT
        m.member_id,
        m.email,
        m.joined_at,
        m.profile ->> 'tier' AS tier,
        coalesce(r.logins, 0) AS logins,
        coalesce(r.purchases, 0) AS purchases,
        coalesce(r.event_count, 0) AS event_count,
        r.last_seen
    FROM member AS m
    LEFT JOIN recent_activity AS r USING (member_id)
), ranked AS (
    SELECT
        member_id,
        email,
        joined_at,
        tier,
        logins,
        purchases,
        event_count,
        last_seen,
        rank() OVER (PARTITION BY tier ORDER BY purchases DESC) AS purchase_rank
    FROM member_facts
), display_rows AS (
    SELECT
        member_id,
        email,
        joined_at,
        tier,
        logins,
        purchases,
        event_count,
        last_seen,
        purchase_rank
    FROM ranked
), engagement AS (
    SELECT
        member_id,
        email,
        joined_at,
        tier,
        logins,
        purchases,
        event_count,
        last_seen,
        purchase_rank,
        CASE WHEN purchases > 0 THEN 'buyer'
             WHEN logins > 0 THEN 'visitor'
             ELSE 'quiet' END AS engagement_band
    FROM display_rows
), report_rows AS (
    SELECT
        member_id,
        email,
        joined_at,
        tier,
        logins,
        purchases,
        event_count,
        last_seen,
        purchase_rank,
        engagement_band
    FROM engagement
)
SELECT member_id, email, joined_at, tier, logins, purchases,
       event_count, last_seen, purchase_rank, engagement_band
FROM report_rows;
