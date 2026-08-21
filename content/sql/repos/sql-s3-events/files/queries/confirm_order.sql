UPDATE booking_order bo SET status='confirmed',hold_expires_at=NULL
WHERE bo.order_id=$1 AND bo.customer_id=$2 AND bo.status='held'
  AND bo.hold_expires_at > now()
  AND EXISTS (SELECT 1 FROM payment p WHERE p.order_id=bo.order_id AND p.state='settled')
RETURNING bo.order_id,bo.status;
