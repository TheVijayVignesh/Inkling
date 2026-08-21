SELECT e.event_id,e.title,e.starts_at,count(s.seat_id) AS seat_count
FROM event e LEFT JOIN seat s USING(event_id)
WHERE e.published AND e.starts_at >= $1::timestamptz
GROUP BY e.event_id
ORDER BY e.starts_at,e.event_id;
