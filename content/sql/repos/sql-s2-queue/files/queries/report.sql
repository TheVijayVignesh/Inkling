-- Support dashboard separates eligible backlog from the staffed claim view.
CREATE TEMP VIEW queue_dashboard AS
WITH eligible AS (
    SELECT
        t.ticket_id,
        t.queue,
        t.priority,
        t.claimed_by,
        t.claimed_at
    FROM ticket AS t
    WHERE t.closed_at IS NULL
), queue_totals AS (
    SELECT
        queue,
        count(*) AS open_count,
        max(priority) AS urgent_priority,
        count(*) FILTER (WHERE claimed_by IS NULL) AS unassigned_count
    FROM eligible
    GROUP BY queue
), claims AS (
    SELECT
        e.queue,
        a.agent_id,
        a.name AS agent_name,
        count(*) AS claimed_count,
        max(e.claimed_at) AS latest_claim
    FROM eligible AS e
    JOIN agent AS a
      ON a.agent_id = e.claimed_by
    WHERE a.active
    GROUP BY e.queue, a.agent_id, a.name
), staffed AS (
    SELECT
        q.queue,
        q.open_count,
        q.urgent_priority,
        q.unassigned_count,
        c.agent_id,
        c.agent_name,
        c.claimed_count,
        c.latest_claim
    FROM queue_totals AS q
    LEFT JOIN claims AS c USING (queue)
), display_rows AS (
    SELECT
        queue,
        open_count,
        urgent_priority,
        unassigned_count,
        coalesce(agent_name, 'unassigned') AS agent_name,
        coalesce(claimed_count, 0) AS claimed_count,
        latest_claim
    FROM staffed
), queue_ranked AS (
    SELECT
        queue,
        open_count,
        urgent_priority,
        unassigned_count,
        agent_name,
        claimed_count,
        latest_claim,
        count(*) OVER (PARTITION BY queue) AS displayed_staff_rows
    FROM display_rows
)
SELECT queue, open_count, urgent_priority, unassigned_count,
       agent_name, claimed_count, latest_claim, displayed_staff_rows
FROM queue_ranked;
