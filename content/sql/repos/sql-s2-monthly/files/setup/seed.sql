CREATE TABLE customer (customer_id bigint PRIMARY KEY, name text NOT NULL, region text);
CREATE TABLE invoice (invoice_id bigint PRIMARY KEY, customer_id bigint NOT NULL REFERENCES customer, issued_at timestamptz NOT NULL, total numeric(9,2) NOT NULL CHECK(total>=0), state text NOT NULL);
INSERT INTO customer VALUES (1,'Asha','west'),(2,'Bo',NULL),(3,'Cy','east');
INSERT INTO invoice VALUES (10,1,'2026-01-31 20:00+00',30,'paid'),(11,1,'2026-02-01 01:00+00',10,'open'),(12,3,'2026-02-15 12:00+00',25,'paid');
