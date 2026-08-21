ALTER TABLE booking_order ADD CONSTRAINT confirmed_has_no_expiry CHECK (status <> 'confirmed' OR hold_expires_at IS NULL);
CREATE INDEX booking_order_customer_created_idx ON booking_order(customer_id, created_at DESC);
CREATE INDEX booking_order_expiry_idx ON booking_order(hold_expires_at) WHERE status = 'held';
CREATE INDEX order_seat_seat_idx ON order_seat(seat_id);
CREATE INDEX payment_order_state_idx ON payment(order_id, state);
