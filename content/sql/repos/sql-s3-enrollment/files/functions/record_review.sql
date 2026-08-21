CREATE OR REPLACE FUNCTION record_application_review(
    p_application_id bigint,
    p_reviewer text,
    p_recommendation text
) RETURNS bigint
LANGUAGE plpgsql AS $$
DECLARE
    v_review_id bigint;
BEGIN
    INSERT INTO application_review(application_id, reviewer, recommendation)
    VALUES (p_application_id, p_reviewer, p_recommendation)
    RETURNING review_id INTO v_review_id;

    RETURN v_review_id;
END;
$$;
