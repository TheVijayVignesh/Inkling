CREATE TABLE account (account_id bigint PRIMARY KEY, label text NOT NULL);
CREATE TABLE entry (entry_id bigint PRIMARY KEY, account_id bigint NOT NULL REFERENCES account, posted_at timestamptz NOT NULL, amount numeric(10,2) NOT NULL, status text NOT NULL CHECK(status IN ('posted','pending')));
INSERT INTO account VALUES(1,'Operating'),(2,'Reserve');
INSERT INTO entry VALUES(1,1,'2026-04-01+00',100,'posted'),(2,1,'2026-04-02+00',-30,'posted'),(3,1,'2026-04-02+00',50,'pending'),(4,2,'2026-04-01+00',20,'posted');
