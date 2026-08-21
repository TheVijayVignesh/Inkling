INSERT INTO stock_item (item_id, sku, item_name, reorder_point) VALUES
    (1, 'PEN-01', 'Blue pen', 12),
    (2, 'PAD-02', 'Grid pad', 5);

INSERT INTO stock_event (item_id, delta, source) VALUES
    (1, 20, 'opening'),
    (1, -3, 'pick'),
    (2, 4, 'opening');

DO $$ BEGIN PERFORM setval(pg_get_serial_sequence('stock_item', 'item_id'), 2); END $$;
