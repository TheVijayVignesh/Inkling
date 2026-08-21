BEGIN;
SELECT order_id,status,hold_expires_at FROM booking_order
WHERE order_id=$1 AND customer_id=$2 FOR UPDATE;
SELECT seat_id,price FROM order_seat WHERE order_id=$1 ORDER BY seat_id;
COMMIT;
