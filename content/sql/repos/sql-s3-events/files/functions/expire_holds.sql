CREATE OR REPLACE FUNCTION expire_holds(p_now timestamptz) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE v_count integer;
BEGIN
  UPDATE booking_order SET status='cancelled'
  WHERE status='held' AND hold_expires_at <= p_now;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
