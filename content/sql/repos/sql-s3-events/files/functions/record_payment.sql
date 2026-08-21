CREATE OR REPLACE FUNCTION record_payment(p_order bigint,p_ref text,p_amount numeric,p_state text,p_seen timestamptz) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE v_id bigint;
BEGIN
  INSERT INTO payment(order_id,provider_ref,amount,state,observed_at) VALUES(p_order,p_ref,p_amount,p_state,p_seen)
  ON CONFLICT(provider_ref) DO UPDATE SET state=EXCLUDED.state, observed_at=EXCLUDED.observed_at
  WHERE payment.observed_at <= EXCLUDED.observed_at
  RETURNING payment_id INTO v_id;
  IF p_state='settled' THEN
    UPDATE booking_order SET status='confirmed', hold_expires_at=NULL WHERE order_id=p_order AND status='held';
  END IF;
  RETURN v_id;
END;
$$;
