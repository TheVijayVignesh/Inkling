CREATE TABLE product (product_id bigint PRIMARY KEY, title text NOT NULL, price numeric(8,2), attrs jsonb NOT NULL DEFAULT '{}', retired_at timestamptz);
CREATE INDEX product_attrs_gin ON product USING gin(attrs);
INSERT INTO product VALUES(1,'Mug',12.50,'{"color":"blue","tags":["gift","kitchen"]}',NULL),(2,'Lamp',NULL,'{"color":"amber","tags":["home"]}',NULL),(3,'Old mug',8,'{"color":"blue","tags":[]}','2025-01-01+00'),(4,'Unlabeled item',4,'{}',NULL);
