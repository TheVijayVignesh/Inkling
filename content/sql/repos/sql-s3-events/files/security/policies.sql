ALTER TABLE booking_order ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_owns_order ON booking_order
USING (customer_id = current_setting('app.customer_id',true)::bigint)
WITH CHECK (customer_id = current_setting('app.customer_id',true)::bigint);
ALTER TABLE order_seat ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_sees_order_seats ON order_seat
USING (EXISTS (SELECT 1 FROM booking_order bo WHERE bo.order_id=order_seat.order_id));
