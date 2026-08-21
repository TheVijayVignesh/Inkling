WITH live_seats AS (
 SELECT os.seat_id, count(*) AS reservations
 FROM order_seat os JOIN booking_order bo USING(order_id)
 WHERE bo.status IN ('held','confirmed')
   AND (bo.hold_expires_at IS NULL OR bo.hold_expires_at > now())
 GROUP BY os.seat_id
)
SELECT seat_id,reservations FROM live_seats WHERE reservations > 1
ORDER BY seat_id;
