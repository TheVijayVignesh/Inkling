CREATE OR REPLACE FUNCTION record_stock_movement(
    p_item_id bigint,
    p_delta integer,
    p_source text
) RETURNS bigint
LANGUAGE plpgsql AS $$
DECLARE
    v_event_id bigint;
    v_quantity integer;
BEGIN
    IF p_delta = 0 THEN
        RAISE EXCEPTION 'movement must change stock';
    END IF;

    INSERT INTO stock_event(item_id, delta, source)
    VALUES (p_item_id, p_delta, p_source)
    RETURNING event_id INTO v_event_id;

    RETURN v_event_id;
END;
$$;
