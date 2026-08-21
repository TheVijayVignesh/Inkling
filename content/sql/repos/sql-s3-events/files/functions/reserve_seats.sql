CREATE OR REPLACE FUNCTION reserve_seat(p_customer bigint,p_seat bigint,p_price numeric) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE v_order bigint;
BEGIN
  PERFORM 1 FROM seat WHERE seat_id=p_seat FOR UPDATE;
  IF EXISTS (SELECT 1 FROM order_seat os JOIN booking_order bo USING(order_id) WHERE os.seat_id=p_seat AND bo.status IN ('held','confirmed') AND (bo.hold_expires_at IS NULL OR bo.hold_expires_at > now())) THEN
    RAISE EXCEPTION 'seat unavailable';
  END IF;
  INSERT INTO booking_order(customer_id,status,hold_expires_at) VALUES(p_customer,'held',now()+interval '12 minutes') RETURNING order_id INTO v_order;
  INSERT INTO order_seat(order_id,seat_id,price) VALUES(v_order,p_seat,p_price);
  RETURN v_order;
END;
$$;
