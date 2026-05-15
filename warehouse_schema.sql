-- ============================================================================
-- GEN-AI Assignment 3: MCP-Based SQL Data Analyst Assistant
-- PostgreSQL Data Warehouse Star Schema DDL
-- ============================================================================
-- File: warehouse_schema.sql
-- Purpose: Create the complete retail data warehouse schema
-- Run this FIRST before running warehouse_data_generation.sql
-- ============================================================================

-- ─── Create Schema ──────────────────────────────────────────────────────────
CREATE SCHEMA IF NOT EXISTS retail_dw;
SET search_path TO retail_dw;

-- ============================================================================
-- DIMENSION TABLES
-- ============================================================================

-- ─── Dimension: Date ────────────────────────────────────────────────────────
-- Date key uses YYYYMMDD format (e.g., 20240115 for 2024-01-15)
CREATE TABLE IF NOT EXISTS dim_date (
    date_key              INTEGER PRIMARY KEY,
    full_date             DATE NOT NULL UNIQUE,
    day_of_week           SMALLINT NOT NULL,
    day_name              VARCHAR(10) NOT NULL,
    day_of_month          SMALLINT NOT NULL,
    week_of_year          SMALLINT NOT NULL,
    month_number          SMALLINT NOT NULL,
    month_name            VARCHAR(12) NOT NULL,
    quarter_number        SMALLINT NOT NULL,
    year_number           SMALLINT NOT NULL,
    is_weekend            BOOLEAN NOT NULL,
    fiscal_year           SMALLINT NOT NULL,
    fiscal_quarter        SMALLINT NOT NULL
);

-- ─── Dimension: Product ────────────────────────────────────────────────────
-- Denormalized product hierarchy (category and subcategory in same table)
CREATE TABLE IF NOT EXISTS dim_product (
    product_key           BIGSERIAL PRIMARY KEY,
    product_code          VARCHAR(30) NOT NULL UNIQUE,
    product_name          VARCHAR(150) NOT NULL,
    category_name         VARCHAR(80) NOT NULL,
    subcategory_name      VARCHAR(80) NOT NULL,
    brand_name            VARCHAR(80) NOT NULL,
    supplier_name         VARCHAR(120) NOT NULL,
    unit_size             VARCHAR(40),
    color                 VARCHAR(40),
    standard_cost         NUMERIC(12,2) NOT NULL,
    list_price            NUMERIC(12,2) NOT NULL,
    launch_date           DATE NOT NULL,
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    effective_start_date  DATE NOT NULL DEFAULT DATE '2024-01-01',
    effective_end_date    DATE,
    current_flag          BOOLEAN NOT NULL DEFAULT TRUE
);

-- ─── Dimension: Store ──────────────────────────────────────────────────────
-- 10 stores across multiple regions
CREATE TABLE IF NOT EXISTS dim_store (
    store_key             SMALLSERIAL PRIMARY KEY,
    store_code            VARCHAR(20) NOT NULL UNIQUE,
    store_name            VARCHAR(120) NOT NULL,
    store_type            VARCHAR(40) NOT NULL,
    city                  VARCHAR(80) NOT NULL,
    region                VARCHAR(80) NOT NULL,
    country               VARCHAR(80) NOT NULL DEFAULT 'Pakistan',
    opening_date          DATE NOT NULL,
    manager_name          VARCHAR(100),
    floor_area_sqft       INTEGER
);

-- ─── Dimension: Customer ───────────────────────────────────────────────────
-- 100,000 synthetic customers
CREATE TABLE IF NOT EXISTS dim_customer (
    customer_key          BIGSERIAL PRIMARY KEY,
    customer_code         VARCHAR(30) NOT NULL UNIQUE,
    full_name             VARCHAR(120) NOT NULL,
    gender                VARCHAR(20),
    age_band              VARCHAR(20),
    city                  VARCHAR(80),
    region                VARCHAR(80),
    loyalty_tier          VARCHAR(30),
    registration_date     DATE NOT NULL,
    email_hash            VARCHAR(80),
    phone_hash            VARCHAR(80),
    current_flag          BOOLEAN NOT NULL DEFAULT TRUE
);

-- ─── Dimension: Promotion ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dim_promotion (
    promotion_key         SERIAL PRIMARY KEY,
    promotion_code        VARCHAR(30) NOT NULL UNIQUE,
    promotion_name        VARCHAR(120) NOT NULL,
    promotion_type        VARCHAR(40) NOT NULL,
    channel               VARCHAR(40) NOT NULL,
    discount_percent      NUMERIC(5,2) NOT NULL,
    start_date            DATE NOT NULL,
    end_date              DATE NOT NULL
);

-- ─── Dimension: Payment Method ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dim_payment_method (
    payment_method_key    SMALLSERIAL PRIMARY KEY,
    payment_method_code   VARCHAR(20) NOT NULL UNIQUE,
    payment_method_name   VARCHAR(60) NOT NULL,
    payment_provider      VARCHAR(80),
    is_digital            BOOLEAN NOT NULL
);

-- ============================================================================
-- FACT TABLES
-- ============================================================================

-- ─── Fact: Sales Line ──────────────────────────────────────────────────────
-- Main transactional fact: 2.5M rows
-- Grain: One row per product line in an order
CREATE TABLE IF NOT EXISTS fact_sales_line (
    sales_line_id         BIGSERIAL PRIMARY KEY,
    order_id              BIGINT NOT NULL,
    order_line_number     SMALLINT NOT NULL,
    date_key              INTEGER NOT NULL REFERENCES dim_date(date_key),
    product_key           BIGINT NOT NULL REFERENCES dim_product(product_key),
    store_key             SMALLINT NOT NULL REFERENCES dim_store(store_key),
    customer_key          BIGINT NOT NULL REFERENCES dim_customer(customer_key),
    promotion_key         INTEGER REFERENCES dim_promotion(promotion_key),
    payment_method_key    SMALLINT NOT NULL REFERENCES dim_payment_method(payment_method_key),
    order_timestamp       TIMESTAMP NOT NULL,
    quantity_sold         INTEGER NOT NULL CHECK (quantity_sold > 0),
    unit_price            NUMERIC(12,2) NOT NULL,
    gross_sales_amount    NUMERIC(14,2) NOT NULL,
    discount_amount       NUMERIC(14,2) NOT NULL DEFAULT 0,
    net_sales_amount      NUMERIC(14,2) NOT NULL,
    cost_amount           NUMERIC(14,2) NOT NULL,
    profit_amount         NUMERIC(14,2) NOT NULL,
    tax_amount            NUMERIC(14,2) NOT NULL DEFAULT 0,
    load_batch_id         INTEGER NOT NULL DEFAULT 1,
    created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(order_id, order_line_number)
);

-- ─── Fact: Inventory Daily Snapshot ────────────────────────────────────────
-- Periodic snapshot fact: Daily stock-on-hand by product and store
CREATE TABLE IF NOT EXISTS fact_inventory_daily_snapshot (
    inventory_snapshot_id BIGSERIAL PRIMARY KEY,
    date_key              INTEGER NOT NULL REFERENCES dim_date(date_key),
    product_key           BIGINT NOT NULL REFERENCES dim_product(product_key),
    store_key             SMALLINT NOT NULL REFERENCES dim_store(store_key),
    opening_stock_qty     INTEGER NOT NULL,
    received_qty          INTEGER NOT NULL DEFAULT 0,
    sold_qty              INTEGER NOT NULL DEFAULT 0,
    closing_stock_qty     INTEGER NOT NULL,
    stockout_flag         BOOLEAN NOT NULL,
    UNIQUE(date_key, product_key, store_key)
);

-- ─── Fact: Returns ─────────────────────────────────────────────────────────
-- Transaction fact: Returned product lines
CREATE TABLE IF NOT EXISTS fact_returns (
    return_id             BIGSERIAL PRIMARY KEY,
    original_sales_line_id BIGINT REFERENCES fact_sales_line(sales_line_id),
    date_key              INTEGER NOT NULL REFERENCES dim_date(date_key),
    product_key           BIGINT NOT NULL REFERENCES dim_product(product_key),
    store_key             SMALLINT NOT NULL REFERENCES dim_store(store_key),
    customer_key          BIGINT NOT NULL REFERENCES dim_customer(customer_key),
    returned_quantity     INTEGER NOT NULL CHECK (returned_quantity > 0),
    refund_amount         NUMERIC(14,2) NOT NULL,
    return_reason         VARCHAR(100) NOT NULL
);

-- ============================================================================
-- INDEXES — Performance optimization for analytical queries
-- ============================================================================

-- Fact Sales Line indexes
CREATE INDEX IF NOT EXISTS idx_fact_sales_date 
    ON fact_sales_line(date_key);

CREATE INDEX IF NOT EXISTS idx_fact_sales_product 
    ON fact_sales_line(product_key);

CREATE INDEX IF NOT EXISTS idx_fact_sales_store 
    ON fact_sales_line(store_key);

CREATE INDEX IF NOT EXISTS idx_fact_sales_customer 
    ON fact_sales_line(customer_key);

CREATE INDEX IF NOT EXISTS idx_fact_sales_promo 
    ON fact_sales_line(promotion_key);

CREATE INDEX IF NOT EXISTS idx_fact_sales_payment 
    ON fact_sales_line(payment_method_key);

CREATE INDEX IF NOT EXISTS idx_fact_sales_order_ts 
    ON fact_sales_line(order_timestamp);

-- Dimension indexes
CREATE INDEX IF NOT EXISTS idx_product_category_subcategory 
    ON dim_product(category_name, subcategory_name);

CREATE INDEX IF NOT EXISTS idx_store_region_city 
    ON dim_store(region, city);

CREATE INDEX IF NOT EXISTS idx_customer_region_city 
    ON dim_customer(region, city);

-- Inventory indexes
CREATE INDEX IF NOT EXISTS idx_inventory_date_store_product 
    ON fact_inventory_daily_snapshot(date_key, store_key, product_key);

-- Returns indexes
CREATE INDEX IF NOT EXISTS idx_returns_date_product 
    ON fact_returns(date_key, product_key);

CREATE INDEX IF NOT EXISTS idx_returns_customer 
    ON fact_returns(customer_key);

-- ============================================================================
-- READ-ONLY DATABASE ROLE (For MCP Server Security)
-- ============================================================================

-- Create read-only role for MCP server (if it doesn't exist)
-- IMPORTANT: Change 'mcp_pass123' to a secure password!
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcp_readonly') THEN
    CREATE ROLE mcp_readonly LOGIN PASSWORD 'mcp_pass123';
  END IF;
END
$$;

-- Grant schema access
GRANT USAGE ON SCHEMA retail_dw TO mcp_readonly;

-- Grant SELECT on all tables
GRANT SELECT ON ALL TABLES IN SCHEMA retail_dw TO mcp_readonly;

-- Grant future table access
ALTER DEFAULT PRIVILEGES IN SCHEMA retail_dw 
    GRANT SELECT ON TABLES TO mcp_readonly;

-- ============================================================================
-- SCHEMA VERIFICATION
-- ============================================================================

-- Verify schema creation
SELECT 
    schemaname,
    COUNT(*) as table_count
FROM pg_tables
WHERE schemaname = 'retail_dw'
GROUP BY schemaname;

-- ============================================================================
-- END OF DDL SCRIPT
-- ============================================================================
-- Next: Run warehouse_data_generation.sql to populate tables
-- Then: Run warehouse_verification.sql to verify data quality
-- ============================================================================
