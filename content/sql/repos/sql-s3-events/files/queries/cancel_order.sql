UPDATE booking_order SET status='cancelled'
WHERE order_id=$1 AND customer_id=$2 AND status='held'
RETURNING order_id,status;
