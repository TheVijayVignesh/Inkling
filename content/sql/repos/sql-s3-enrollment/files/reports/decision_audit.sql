CREATE OR REPLACE TEMP VIEW decision_audit AS
WITH review_counts AS (
    SELECT application_id,
           count(*) AS total_reviews,
           count(*) FILTER (WHERE recommendation = 'accept') AS accepts,
           count(*) FILTER (WHERE recommendation = 'decline') AS declines
    FROM application_review
    GROUP BY application_id
)
SELECT a.application_id, a.learner_email, a.state,
       coalesce(r.total_reviews, 0) AS total_reviews,
       coalesce(r.accepts, 0) AS accepts,
       coalesce(r.declines, 0) AS declines
FROM application_record AS a
JOIN review_counts AS r USING (application_id)
ORDER BY a.submitted_at, a.application_id;
