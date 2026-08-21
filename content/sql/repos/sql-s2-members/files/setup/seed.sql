CREATE TABLE member(member_id bigint PRIMARY KEY,email text NOT NULL,joined_at timestamptz NOT NULL,profile jsonb NOT NULL DEFAULT '{}');
CREATE TABLE activity(activity_id bigint PRIMARY KEY,member_id bigint NOT NULL REFERENCES member,occurred_at timestamptz NOT NULL,kind text NOT NULL);
INSERT INTO member VALUES(1,'a@test','2026-05-01+00','{"tier":"gold"}'),(2,'b@test','2026-05-02+00','{}'),(3,'c@test','2026-05-03+00','{"tier":"silver"}');
INSERT INTO activity VALUES(1,1,'2026-05-10+00','login'),(2,1,'2026-05-11+00','purchase'),(3,3,'2026-05-12+00','login');
