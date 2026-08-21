SELECT e.event_id,e.title,count(DISTINCT bo.order_id) AS orders,
       coalesce(sum(os.price),0) AS booked_value
FROM event e LEFT JOIN seat s USING(event_id)
LEFT JOIN order_seat os USING(seat_id)
LEFT JOIN booking_order bo USING(order_id)
WHERE e.event_id=$1 AND (bo.status='confirmed' OR bo.order_id IS NULL)
GROUP BY e.event_id;
