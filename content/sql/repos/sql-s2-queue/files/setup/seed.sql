CREATE TABLE agent (agent_id bigint PRIMARY KEY, name text NOT NULL, active boolean NOT NULL);
CREATE TABLE ticket (ticket_id bigint PRIMARY KEY, queue text NOT NULL, priority int NOT NULL, claimed_by bigint REFERENCES agent, claimed_at timestamptz, closed_at timestamptz);
INSERT INTO agent VALUES(1,'Rin',true),(2,'Sol',true),(3,'Inactive',false);
INSERT INTO ticket VALUES(20,'billing',1,NULL,NULL,NULL),(21,'billing',5,NULL,NULL,NULL),(22,'sales',4,1,'2026-03-01+00',NULL),(23,'billing',3,NULL,NULL,'2026-03-01+00'),(24,'sales',2,3,'2026-03-02+00',NULL);
