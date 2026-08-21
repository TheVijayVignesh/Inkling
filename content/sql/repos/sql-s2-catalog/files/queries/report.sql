-- Faceted catalog search; keep JSON extraction and price classification together.
CREATE TEMP VIEW catalog_search AS
WITH active_products AS (
    SELECT
        product_id,
        title,
        price,
        attrs,
        attrs ->> 'color' AS color,
        attrs -> 'tags' AS tags
    FROM product
    WHERE retired_at IS NULL
), matching_products AS (
    SELECT *
    FROM active_products
    WHERE attrs @> '{"color":"blue"}'::jsonb
), classified AS (
    SELECT
        product_id,
        title,
        price,
        color,
        tags,
        CASE
            WHEN price IS NULL THEN 'unpriced'
            WHEN price < 15 THEN 'budget'
            ELSE 'standard'
        END AS price_band,
        coalesce(jsonb_array_length(tags), 0) AS tag_count
    FROM matching_products
), priced AS (
    SELECT
        product_id,
        title,
        price,
        color,
        price_band,
        tag_count
    FROM classified
    WHERE price IS NOT NULL
), ranked AS (
    SELECT
        product_id,
        title,
        price,
        color,
        price_band,
        tag_count,
        row_number() OVER (ORDER BY price, product_id) AS result_position
    FROM priced
), facet_totals AS (
    SELECT
        color,
        count(*) AS matching_color_count,
        min(price) AS lowest_matching_price
    FROM ranked
    GROUP BY color
), enriched AS (
    SELECT
        r.product_id,
        r.title,
        r.color,
        r.price_band,
        r.tag_count,
        r.result_position,
        f.matching_color_count,
        f.lowest_matching_price
    FROM ranked AS r
    JOIN facet_totals AS f USING (color)
)
SELECT product_id, title, color, price_band, tag_count,
       result_position, matching_color_count, lowest_matching_price
FROM enriched;
