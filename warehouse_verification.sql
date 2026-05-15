-- Warehouse Verification Script
-- Run this in PostgreSQL to verify the retail_dw warehouse setup.

SET search_path TO retail_dw;

-- 1) Tables in retail_dw schema
SELECT 'tables' AS check_type, table_name, table_schema
FROM information_schema.tables
WHERE table_schema = 'retail_dw'
ORDER BY table_name;

-- 2) Column details for key tables
SELECT 'columns' AS check_type, table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'retail_dw'
  AND table_name IN ('dim_date','dim_product','dim_store','dim_customer','fact_sales_line')
ORDER BY table_name, ordinal_position;

-- 3) Row counts for assignment scale
SELECT 'row_count' AS check_type, 'dim_date' AS table_name, COUNT(*) AS value FROM dim_date
UNION ALL
SELECT 'row_count', 'dim_product', COUNT(*) FROM dim_product
UNION ALL
SELECT 'row_count', 'dim_customer', COUNT(*) FROM dim_customer
UNION ALL
SELECT 'row_count', 'dim_store', COUNT(*) FROM dim_store
UNION ALL
SELECT 'row_count', 'fact_sales_line', COUNT(*) FROM fact_sales_line
UNION ALL
SELECT 'row_count', 'fact_returns', COUNT(*) FROM fact_returns
UNION ALL
SELECT 'row_count', 'fact_inventory_daily_snapshot', COUNT(*) FROM fact_inventory_daily_snapshot;

-- 4) Foreign key relationships
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table,
  ccu.column_name AS foreign_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'retail_dw'
ORDER BY tc.table_name, kcu.ordinal_position;

-- 5) Index list and performance indexes
SELECT indexname, tablename, indexdef
FROM pg_indexes
WHERE schemaname = 'retail_dw'
ORDER BY tablename, indexname;

-- 6) Product category counts
SELECT category_name, COUNT(*) AS product_count
FROM dim_product
GROUP BY category_name
ORDER BY category_name;

-- 7) Sample business aggregates
SELECT
  COUNT(DISTINCT order_id) AS total_orders,
  SUM(quantity_sold) AS total_units_sold,
  SUM(net_sales_amount) AS total_net_sales,
  ROUND(100.0 * SUM(CASE WHEN promotion_key IS NOT NULL THEN 1 ELSE 0 END) / NULLIF(COUNT(*),0),2) AS pct_promoted_lines
FROM fact_sales_line;

-- 8) Return metrics
SELECT
  COUNT(*) AS return_rows,
  ROUND(100.0 * COUNT(*) / NULLIF((SELECT COUNT(*) FROM fact_sales_line),0), 4) AS pct_returned_rows
FROM fact_returns;

-- 9) Verify no invalid foreign keys in fact_sales_line
SELECT COUNT(*) AS invalid_fks
FROM fact_sales_line f
LEFT JOIN dim_date d ON f.date_key = d.date_key
LEFT JOIN dim_product p ON f.product_key = p.product_key
LEFT JOIN dim_store s ON f.store_key = s.store_key
LEFT JOIN dim_customer c ON f.customer_key = c.customer_key
LEFT JOIN dim_payment_method pm ON f.payment_method_key = pm.payment_method_key
WHERE d.date_key IS NULL OR p.product_key IS NULL OR s.store_key IS NULL OR c.customer_key IS NULL OR pm.payment_method_key IS NULL;

-- 10) Verify fact_returns references existing sales lines
SELECT COUNT(*) AS invalid_returns
FROM fact_returns r
LEFT JOIN fact_sales_line f ON r.original_sales_line_id = f.sales_line_id
WHERE r.original_sales_line_id IS NOT NULL AND f.sales_line_id IS NULL;

-- 11) Calendar vs facts: rolling "last 12 months" in the app uses latest **sales** date, not only dim_date.max
SELECT
    'date_range' AS check_type,
    (SELECT MIN(d.full_date) FROM fact_sales_line f JOIN dim_date d ON f.date_key = d.date_key) AS min_sales_date,
    (SELECT MAX(d.full_date) FROM fact_sales_line f JOIN dim_date d ON f.date_key = d.date_key) AS max_sales_date,
    (SELECT MIN(full_date) FROM dim_date) AS min_dim_date,
    (SELECT MAX(full_date) FROM dim_date) AS max_dim_date;

-- 12) Orphan date_keys on facts (should be 0)
SELECT COUNT(*) AS orphan_fact_date_keys
FROM fact_sales_line f
LEFT JOIN dim_date d ON f.date_key = d.date_key
WHERE d.date_key IS NULL;

-- 13) Quick regional net sales sanity (should return >0 rows when facts span the window)
SELECT s.region AS group_value, SUM(f.net_sales_amount) AS net_sales
FROM fact_sales_line f
JOIN dim_date d ON f.date_key = d.date_key
JOIN dim_store s ON f.store_key = s.store_key
WHERE d.full_date >= COALESCE(
    LEAST(CURRENT_DATE, (SELECT MAX(dmx.full_date) FROM fact_sales_line fs INNER JOIN dim_date dmx ON fs.date_key = dmx.date_key)),
    LEAST(CURRENT_DATE, (SELECT COALESCE(MAX(d2.full_date), CURRENT_DATE) FROM dim_date d2))
) - INTERVAL '12 months'
  AND d.full_date <= COALESCE(
    LEAST(CURRENT_DATE, (SELECT MAX(dmx.full_date) FROM fact_sales_line fs INNER JOIN dim_date dmx ON fs.date_key = dmx.date_key)),
    LEAST(CURRENT_DATE, (SELECT COALESCE(MAX(d2.full_date), CURRENT_DATE) FROM dim_date d2))
)
GROUP BY s.region
ORDER BY net_sales DESC
LIMIT 20;
