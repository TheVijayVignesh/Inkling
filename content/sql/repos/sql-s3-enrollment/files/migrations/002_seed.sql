INSERT INTO application_record(application_id, learner_email, state) VALUES
    (1, 'lee@example.test', 'pending'),
    (2, 'maya@example.test', 'accepted');

INSERT INTO application_review(application_id, reviewer, recommendation) VALUES
    (1, 'r1', 'accept'),
    (1, 'r2', 'hold'),
    (2, 'r1', 'accept');

DO $$ BEGIN PERFORM setval(pg_get_serial_sequence('application_record', 'application_id'), 2); END $$;
