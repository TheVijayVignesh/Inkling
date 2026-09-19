INSERT INTO event(event_id,title,starts_at,published) VALUES (1,'Night Market','2026-12-01 18:00+00',true);
INSERT INTO seat(seat_id,event_id,section,seat_label) VALUES (1,1,'A','A-1'),(2,1,'A','A-2');
INSERT INTO booking_order(order_id,customer_id,status,hold_expires_at) VALUES (10,7,'held','2026-10-14 12:10+00');
INSERT INTO order_seat(order_id,seat_id,price) VALUES (10,1,25.00);

DO $$ BEGIN
    PERFORM setval(pg_get_serial_sequence('event', 'event_id'), 1);
    PERFORM setval(pg_get_serial_sequence('seat', 'seat_id'), 2);
    PERFORM setval(pg_get_serial_sequence('booking_order', 'order_id'), 10);
END $$;
