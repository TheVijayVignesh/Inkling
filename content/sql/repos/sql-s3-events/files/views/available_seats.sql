CREATE OR REPLACE VIEW available_seats AS
SELECT s.event_id,s.seat_id,s.section,s.seat_label
FROM seat AS s
WHERE NOT EXISTS (
 SELECT 1 FROM order_seat os JOIN booking_order bo USING(order_id)
 WHERE os.seat_id=s.seat_id AND bo.status IN ('held','confirmed')
   AND (bo.hold_expires_at IS NULL OR bo.hold_expires_at > now())
);
