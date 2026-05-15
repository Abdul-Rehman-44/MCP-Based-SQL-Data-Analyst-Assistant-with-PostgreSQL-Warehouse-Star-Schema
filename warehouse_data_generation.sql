-- Warehouse Data Generation Script
-- Run this after applying the schema to populate the retail_dw warehouse.

SET search_path TO retail_dw;

-- 1) Date dimension: 2024-01-01 to 2026-12-31
INSERT INTO dim_date (
    date_key, full_date, day_of_week, day_name, day_of_month, week_of_year,
    month_number, month_name, quarter_number, year_number, is_weekend,
    fiscal_year, fiscal_quarter
)
SELECT
    TO_CHAR(d::date, 'YYYYMMDD')::int AS date_key,
    d::date AS full_date,
    EXTRACT(ISODOW FROM d)::smallint,
    TRIM(TO_CHAR(d, 'Day')),
    EXTRACT(DAY FROM d)::smallint,
    EXTRACT(WEEK FROM d)::smallint,
    EXTRACT(MONTH FROM d)::smallint,
    TRIM(TO_CHAR(d, 'Month')),
    EXTRACT(QUARTER FROM d)::smallint,
    EXTRACT(YEAR FROM d)::smallint,
    CASE WHEN EXTRACT(ISODOW FROM d) IN (6,7) THEN TRUE ELSE FALSE END,
    CASE WHEN EXTRACT(MONTH FROM d) >= 7 THEN EXTRACT(YEAR FROM d)::smallint + 1 ELSE EXTRACT(YEAR FROM d)::smallint END,
    (((EXTRACT(MONTH FROM d)::int + 5) % 12) / 3 + 1)::smallint
FROM generate_series(DATE '2024-01-01', DATE '2026-12-31', INTERVAL '1 day') d
ON CONFLICT (date_key) DO NOTHING;

-- 2) Stores: 10 stores across multiple regions
INSERT INTO dim_store (store_code, store_name, store_type, city, region, opening_date, manager_name, floor_area_sqft)
VALUES
    ('STR-001','Lahore Emporium','Mall','Lahore','Punjab','2021-03-15','Ayesha Khan',25000),
    ('STR-002','Karachi Clifton','High Street','Karachi','Sindh','2020-08-20','Bilal Ahmed',22000),
    ('STR-003','Islamabad Blue Area','Flagship','Islamabad','Capital','2019-11-05','Sara Malik',30000),
    ('STR-004','Peshawar Saddar','High Street','Peshawar','KPK','2022-02-01','Hamza Ali',18000),
    ('STR-005','Quetta Cantt','High Street','Quetta','Balochistan','2022-07-10','Zara Shah',16000),
    ('STR-006','Faisalabad D-Ground','Mall','Faisalabad','Punjab','2021-12-12','Usman Raza',21000),
    ('STR-007','Multan Gulgasht','High Street','Multan','Punjab','2023-01-20','Hina Noor',17000),
    ('STR-008','Hyderabad Latifabad','High Street','Hyderabad','Sindh','2023-05-25','Kashif Memon',16500),
    ('STR-009','Rawalpindi Saddar','Mall','Rawalpindi','Punjab','2020-04-18','Nida Farooq',23000),
    ('STR-010','Sialkot Cantt','High Street','Sialkot','Punjab','2024-01-10','Danish Butt',15000)
ON CONFLICT (store_code) DO NOTHING;

-- 3) Payment methods
INSERT INTO dim_payment_method (payment_method_code, payment_method_name, payment_provider, is_digital)
VALUES
    ('CASH','Cash','In-store cash',FALSE),
    ('CARD','Debit/Credit Card','Bank POS',TRUE),
    ('WALLET','Mobile Wallet','JazzCash/EasyPaisa demo',TRUE),
    ('BANK','Bank Transfer','Online banking',TRUE),
    ('BNPL','Buy Now Pay Later','BNPL demo provider',TRUE)
ON CONFLICT (payment_method_code) DO NOTHING;

-- 4) Promotions: 50 sample campaigns
INSERT INTO dim_promotion (promotion_code, promotion_name, promotion_type, channel, discount_percent, start_date, end_date)
SELECT
    'PROMO-' || LPAD(gs::text, 3, '0'),
    'Campaign ' || gs,
    (ARRAY['Seasonal','Clearance','Loyalty','Flash Sale','Bundle'])[1 + (gs % 5)],
    (ARRAY['Store','Web','App','Omni-channel'])[1 + (gs % 4)],
    (ARRAY[5,10,15,20,25])[1 + (gs % 5)]::numeric,
    DATE '2024-01-01' + ((gs * 17) % 900),
    DATE '2024-01-01' + ((gs * 17) % 900) + 21
FROM generate_series(1,50) gs
ON CONFLICT (promotion_code) DO NOTHING;

-- 5) Customers: 100,000 synthetic customers
INSERT INTO dim_customer (customer_code, full_name, gender, age_band, city, region, loyalty_tier, registration_date, email_hash, phone_hash)
SELECT
    'CUST-' || LPAD(gs::text, 7, '0'),
    'Customer ' || gs,
    (ARRAY['Male','Female','Other/Unknown'])[1 + (gs % 3)],
    (ARRAY['18-24','25-34','35-44','45-54','55+'])[1 + (gs % 5)],
    (ARRAY['Lahore','Karachi','Islamabad','Peshawar','Quetta','Faisalabad','Multan','Hyderabad','Rawalpindi','Sialkot'])[1 + (gs % 10)],
    (ARRAY['Punjab','Sindh','Capital','KPK','Balochistan'])[1 + (gs % 5)],
    (ARRAY['Bronze','Silver','Gold','Platinum'])[1 + (gs % 4)],
    DATE '2021-01-01' + (gs % 1400),
    md5('customer-email-' || gs),
    md5('customer-phone-' || gs)
FROM generate_series(1,100000) gs
ON CONFLICT (customer_code) DO NOTHING;

-- 6) Products: 10 categories x 10 subcategories x 100 products = 10,000 products
-- Subcategory names per assignment Section 4.2 (100 named subcategories).
WITH subcategories(category_id, category_name, subcategory_id, subcategory_name) AS (
    VALUES
    (1,'Electronics',1,'Laptops'),(1,'Electronics',2,'Smartphones'),(1,'Electronics',3,'Tablets'),(1,'Electronics',4,'Cameras'),(1,'Electronics',5,'Headphones'),(1,'Electronics',6,'Smart Watches'),(1,'Electronics',7,'Networking'),(1,'Electronics',8,'Gaming Consoles'),(1,'Electronics',9,'Printers'),(1,'Electronics',10,'Storage Devices'),
    (2,'Home & Kitchen',11,'Cookware'),(2,'Home & Kitchen',12,'Appliances'),(2,'Home & Kitchen',13,'Furniture'),(2,'Home & Kitchen',14,'Bedding'),(2,'Home & Kitchen',15,'Lighting'),(2,'Home & Kitchen',16,'Decor'),(2,'Home & Kitchen',17,'Cleaning'),(2,'Home & Kitchen',18,'Kitchen Tools'),(2,'Home & Kitchen',19,'Bathroom'),(2,'Home & Kitchen',20,'Garden'),
    (3,'Fashion',21,'Men Shirts'),(3,'Fashion',22,'Men Shoes'),(3,'Fashion',23,'Women Dresses'),(3,'Fashion',24,'Women Shoes'),(3,'Fashion',25,'Kids Wear'),(3,'Fashion',26,'Watches'),(3,'Fashion',27,'Bags'),(3,'Fashion',28,'Jewelry'),(3,'Fashion',29,'Winter Wear'),(3,'Fashion',30,'Activewear'),
    (4,'Health & Beauty',31,'Skincare'),(4,'Health & Beauty',32,'Haircare'),(4,'Health & Beauty',33,'Makeup'),(4,'Health & Beauty',34,'Fragrance'),(4,'Health & Beauty',35,'Personal Care'),(4,'Health & Beauty',36,'Vitamins Demo'),(4,'Health & Beauty',37,'Fitness Care'),(4,'Health & Beauty',38,'Oral Care'),(4,'Health & Beauty',39,'Grooming'),(4,'Health & Beauty',40,'Baby Care'),
    (5,'Sports & Outdoors',41,'Cricket'),(5,'Sports & Outdoors',42,'Football'),(5,'Sports & Outdoors',43,'Gym Equipment'),(5,'Sports & Outdoors',44,'Cycling'),(5,'Sports & Outdoors',45,'Camping'),(5,'Sports & Outdoors',46,'Running'),(5,'Sports & Outdoors',47,'Swimming'),(5,'Sports & Outdoors',48,'Yoga'),(5,'Sports & Outdoors',49,'Hiking'),(5,'Sports & Outdoors',50,'Sportswear'),
    (6,'Books & Stationery',51,'Textbooks'),(6,'Books & Stationery',52,'Novels'),(6,'Books & Stationery',53,'Reference'),(6,'Books & Stationery',54,'Notebooks'),(6,'Books & Stationery',55,'Pens'),(6,'Books & Stationery',56,'Art Supplies'),(6,'Books & Stationery',57,'Office Paper'),(6,'Books & Stationery',58,'Exam Prep'),(6,'Books & Stationery',59,'Magazines'),(6,'Books & Stationery',60,'Educational Toys'),
    (7,'Toys & Games',61,'Board Games'),(7,'Toys & Games',62,'Puzzles'),(7,'Toys & Games',63,'Action Figures'),(7,'Toys & Games',64,'Dolls'),(7,'Toys & Games',65,'STEM Toys'),(7,'Toys & Games',66,'Outdoor Toys'),(7,'Toys & Games',67,'Video Games'),(7,'Toys & Games',68,'Infant Toys'),(7,'Toys & Games',69,'Building Blocks'),(7,'Toys & Games',70,'Remote Control'),
    (8,'Automotive',71,'Car Care'),(8,'Automotive',72,'Motorbike Parts'),(8,'Automotive',73,'Tyres'),(8,'Automotive',74,'Oils'),(8,'Automotive',75,'Accessories'),(8,'Automotive',76,'Tools'),(8,'Automotive',77,'Batteries'),(8,'Automotive',78,'Lights'),(8,'Automotive',79,'Interior'),(8,'Automotive',80,'Safety'),
    (9,'Grocery',81,'Rice & Grains'),(9,'Grocery',82,'Snacks'),(9,'Grocery',83,'Beverages'),(9,'Grocery',84,'Dairy'),(9,'Grocery',85,'Frozen Foods'),(9,'Grocery',86,'Breakfast'),(9,'Grocery',87,'Spices'),(9,'Grocery',88,'Canned Food'),(9,'Grocery',89,'Personal Household'),(9,'Grocery',90,'Organic'),
    (10,'Office & Industrial',91,'Desks'),(10,'Office & Industrial',92,'Chairs'),(10,'Office & Industrial',93,'Filing'),(10,'Office & Industrial',94,'Monitors'),(10,'Office & Industrial',95,'Projectors'),(10,'Office & Industrial',96,'Cables'),(10,'Office & Industrial',97,'Packaging'),(10,'Office & Industrial',98,'Safety Gear'),(10,'Office & Industrial',99,'Lab Supplies'),(10,'Office & Industrial',100,'Industrial Tools')
), products AS (
    SELECT sc.category_name, sc.subcategory_name,
           ((sc.subcategory_id - 1) * 100 + p.product_no) AS product_seq,
           p.product_no
    FROM subcategories sc CROSS JOIN generate_series(1,100) p(product_no)
)
INSERT INTO dim_product (
    product_code, product_name, category_name, subcategory_name, brand_name, supplier_name,
    unit_size, color, standard_cost, list_price, launch_date, is_active, effective_start_date, current_flag
)
SELECT
    'PROD-' || LPAD(product_seq::text, 6, '0'),
    subcategory_name || ' Product ' || LPAD(product_no::text, 3, '0'),
    category_name,
    subcategory_name,
    'Brand ' || (1 + product_seq % 50),
    'Supplier ' || (1 + product_seq % 150),
    (ARRAY['Small','Medium','Large','Pack','Single Unit'])[1 + (product_seq % 5)],
    (ARRAY['Black','White','Blue','Red','Green','Silver','Mixed'])[1 + (product_seq % 7)],
    ROUND((50 + random() * 5000)::numeric, 2),
    ROUND((80 + random() * 8000)::numeric, 2),
    DATE '2023-01-01' + (product_seq % 1000),
    TRUE,
    DATE '2024-01-01',
    TRUE
FROM products
ON CONFLICT (product_code) DO NOTHING;

-- 7) Fact sales lines
-- Assignment default: 2,500,000 rows. For high-scale demo, change 2500000 to 5000000 below.
INSERT INTO fact_sales_line (
    order_id, order_line_number, date_key, product_key, store_key, customer_key,
    promotion_key, payment_method_key, order_timestamp, quantity_sold, unit_price,
    gross_sales_amount, discount_amount, net_sales_amount, cost_amount, profit_amount, tax_amount
)
WITH source_rows AS (
    SELECT
        gs,
        (1 + ((gs * 7919) % 10000))::bigint AS product_key,
        (1 + ((gs * 17) % 10))::smallint AS store_key,
        (1 + ((gs * 104729) % 100000))::bigint AS customer_key,
        (1 + ((gs * 7) % 5))::smallint AS payment_method_key,
        (1 + ((gs * 13) % 5))::int AS quantity_sold,
        ((gs * 19) % 1096)::int AS day_offset,
        ((gs * 23) % 24)::int AS hh,
        ((gs * 29) % 60)::int AS mi,
        ((gs * 31) % 60)::int AS ss,
        CASE WHEN (gs % 100) < 35 THEN (1 + ((gs * 37) % 50)) ELSE NULL END::int AS promotion_key
    FROM generate_series(1,2500000) gs
)
SELECT
    100000000 + ((src.gs - 1) / 3) AS order_id,
    (1 + ((src.gs - 1) % 3))::smallint AS order_line_number,
    dd.date_key,
    dp.product_key,
    src.store_key,
    src.customer_key,
    pr.promotion_key,
    src.payment_method_key,
    dd.full_date + make_interval(hours => src.hh, mins => src.mi, secs => src.ss) AS order_timestamp,
    src.quantity_sold,
    dp.list_price,
    ROUND((src.quantity_sold * dp.list_price)::numeric, 2) AS gross_sales_amount,
    ROUND((src.quantity_sold * dp.list_price * COALESCE(pr.discount_percent,0) / 100)::numeric, 2) AS discount_amount,
    ROUND((src.quantity_sold * dp.list_price * (1 - COALESCE(pr.discount_percent,0) / 100))::numeric, 2) AS net_sales_amount,
    ROUND((src.quantity_sold * dp.standard_cost)::numeric, 2) AS cost_amount,
    ROUND((src.quantity_sold * dp.list_price * (1 - COALESCE(pr.discount_percent,0) / 100) - src.quantity_sold * dp.standard_cost)::numeric, 2) AS profit_amount,
    ROUND((src.quantity_sold * dp.list_price * 0.05)::numeric, 2) AS tax_amount
FROM source_rows src
JOIN dim_product dp ON dp.product_key = src.product_key
JOIN dim_date dd ON dd.full_date = DATE '2024-01-01' + src.day_offset
LEFT JOIN dim_promotion pr ON pr.promotion_key = src.promotion_key
ON CONFLICT (order_id, order_line_number) DO NOTHING;

-- 8) Returns: 1% of sales lines
INSERT INTO fact_returns (original_sales_line_id, date_key, product_key, store_key, customer_key, returned_quantity, refund_amount, return_reason)
SELECT
    sales_line_id,
    date_key,
    product_key,
    store_key,
    customer_key,
    1,
    LEAST(net_sales_amount, unit_price),
    (ARRAY['Damaged','Wrong item','Late delivery','Changed mind','Quality issue'])[1 + (sales_line_id % 5)]
FROM fact_sales_line
WHERE sales_line_id % 100 = 0
  AND NOT EXISTS (
      SELECT 1 FROM fact_returns fr WHERE fr.original_sales_line_id = fact_sales_line.sales_line_id
  );

-- 9) Inventory daily snapshot (sampled to keep on-disk size manageable).
--    Assignment recommends top 1,000 products × 10 stores × 1,096 days ≈ 11M rows
--    which fits on most academic laptops. For low-RAM machines reduce LIMIT to 100.
INSERT INTO fact_inventory_daily_snapshot (date_key, product_key, store_key, opening_stock_qty, received_qty, sold_qty, closing_stock_qty, stockout_flag)
SELECT
    dd.date_key,
    dp.product_key,
    ds.store_key,
    100 + (random()*200)::int AS opening_stock_qty,
    (random()*50)::int AS received_qty,
    (random()*30)::int AS sold_qty,
    GREATEST(0, 100 + (random()*200)::int + (random()*50)::int - (random()*30)::int) AS closing_stock_qty,
    CASE WHEN random() < 0.03 THEN TRUE ELSE FALSE END AS stockout_flag
FROM dim_date dd
CROSS JOIN (SELECT product_key FROM dim_product ORDER BY product_key LIMIT 1000) dp
CROSS JOIN dim_store ds
ON CONFLICT (date_key, product_key, store_key) DO NOTHING;
