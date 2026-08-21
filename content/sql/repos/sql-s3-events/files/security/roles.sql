DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='ticket_customer') THEN CREATE ROLE ticket_customer NOLOGIN; END IF;
END $$;
GRANT SELECT ON event,seat,available_seats TO ticket_customer;
GRANT SELECT,INSERT,UPDATE ON booking_order,order_seat TO ticket_customer;
