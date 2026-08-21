CREATE OR REPLACE VIEW reorder_queue AS
WITH on_hand AS (
    SELECT
        i.item_id,
        i.sku,
        i.item_name,
        i.reorder_point,
        coalesce(sum(e.delta), 0) AS quantity
    FROM stock_item AS i
    LEFT JOIN stock_event AS e ON e.item_id = i.item_id
    WHERE i.active
    GROUP BY i.item_id
)
SELECT item_id, sku, item_name, quantity, reorder_point
FROM on_hand
WHERE quantity <= reorder_point
ORDER BY quantity, sku;
