# 📊 PostgreSQL Data Warehouse Setup Guide

**GEN-AI Assignment 3 — MCP-Based SQL Data Analyst Assistant**

---

## **Table of Contents**
1. [Prerequisites](#prerequisites)
2. [PostgreSQL Installation](#postgresql-installation)
3. [Database & Schema Setup](#database--schema-setup)
4. [Data Generation](#data-generation)
5. [Verification](#verification)
6. [Read-Only User Setup](#read-only-user-setup)
7. [Troubleshooting](#troubleshooting)

---

## **Prerequisites**

- **Operating System:** Windows 10+, macOS, or Linux
- **PostgreSQL:** Version 12 or higher
- **Python:** 3.8+ (for MCP server)
- **Disk Space:** Minimum 10 GB (for 2.5M row fact table)
- **RAM:** Minimum 4 GB

**Installation Time:** ~30-45 minutes

---

## **PostgreSQL Installation**

### **Windows**

1. **Download PostgreSQL:**
   - Go to [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/)
   - Download PostgreSQL 14 or 15 (latest stable version)

2. **Run Installer:**
   - Execute the downloaded `.exe` file
   - Choose installation directory (default: `C:\Program Files\PostgreSQL\15`)
   - Set password for `postgres` superuser (remember this!)
   - Select port (default: `5432`)
   - Disable stack builder (if not needed)

3. **Verify Installation:**
   ```powershell
   # Open PowerShell and run:
   psql --version
   # Expected output: psql (PostgreSQL) 15.x
   ```

4. **Add to PATH (if needed):**
   ```powershell
   # Add PostgreSQL bin folder to system PATH
   # Control Panel → System → Advanced System Settings → Environment Variables
   # Add: C:\Program Files\PostgreSQL\15\bin
   ```

### **macOS**

```bash
# Using Homebrew
brew install postgresql@15
brew services start postgresql@15
psql --version
```

### **Linux (Ubuntu/Debian)**

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres psql --version
```

---

## **Database & Schema Setup**

### **Step 1: Connect to PostgreSQL**

```bash
# Windows (PowerShell)
psql -U postgres

# macOS/Linux
sudo -u postgres psql
```

When prompted, enter the `postgres` superuser password.

### **Step 2: Create Database**

```sql
-- Inside psql terminal
CREATE DATABASE retail_dw_db
  WITH OWNER postgres
  ENCODING 'UTF8'
  TEMPLATE template0;

-- Verify creation
\l
-- Look for 'retail_dw_db' in the list
```

### **Step 3: Connect to New Database**

```sql
-- Inside psql terminal
\c retail_dw_db

-- Verify connection
SELECT current_database();
-- Output should show: retail_dw_db
```

### **Step 4: Create Schema**

```sql
CREATE SCHEMA IF NOT EXISTS retail_dw;
SET search_path TO retail_dw;

-- Verify schema
\dn
-- Should show 'retail_dw' in the list
```

---

## **Running DDL Script**

### **Option 1: From Command Line**

```bash
# Navigate to project folder
cd c:\Users\User\Downloads\retail_analyst

# Connect and run DDL script
psql -U postgres -d retail_dw_db -f warehouse_schema.sql
```

### **Option 2: From Inside psql**

```sql
-- Inside psql terminal connected to retail_dw_db
\i warehouse_schema.sql

-- Verify tables were created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'retail_dw'
ORDER BY table_name;
```

**Expected Output (9 tables):**
```
 table_name                       
----------------------------------
 dim_customer
 dim_date
 dim_payment_method
 dim_product
 dim_promotion
 dim_store
 fact_inventory_daily_snapshot
 fact_returns
 fact_sales_line
(9 rows)
```

### **Step 5: Verify Indexes**

```sql
SELECT indexname 
FROM pg_indexes 
WHERE schemaname = 'retail_dw'
ORDER BY indexname;

-- Should show 12+ indexes
```

---

## **Data Generation**

### **Step 1: Load Date Dimension**

```bash
psql -U postgres -d retail_dw_db -f warehouse_data_generation.sql
```

**Expected Output:** ~400,000 rows inserted (date + dimensions)

**Time:** 2-3 minutes

### **Step 2: Verify Dimension Tables**

```sql
-- Connect to database
psql -U postgres -d retail_dw_db

-- Check row counts
SELECT 'dim_date' as table_name, COUNT(*) as row_count FROM retail_dw.dim_date
UNION ALL
SELECT 'dim_product', COUNT(*) FROM retail_dw.dim_product
UNION ALL
SELECT 'dim_store', COUNT(*) FROM retail_dw.dim_store
UNION ALL
SELECT 'dim_customer', COUNT(*) FROM retail_dw.dim_customer
UNION ALL
SELECT 'dim_promotion', COUNT(*) FROM retail_dw.dim_promotion
UNION ALL
SELECT 'dim_payment_method', COUNT(*) FROM retail_dw.dim_payment_method
ORDER BY table_name;
```

**Expected Row Counts:**
```
 table_name          | row_count
---------------------+-----------
 dim_customer        |    100000
 dim_date            |      1096
 dim_payment_method  |         5
 dim_product         |     10000
 dim_promotion       |        50
 dim_store           |        10
```

### **Step 3: Generate Sales Facts**

**For Testing (Quick Load):**

If you want to test quickly with fewer rows, modify `warehouse_data_generation.sql`:

```sql
-- Change this line (line ~200):
FROM generate_series(1,2500000) gs

-- To this for testing:
FROM generate_series(1,10000) gs
```

Then run:
```bash
psql -U postgres -d retail_dw_db -f warehouse_data_generation.sql
```

**Time:** 1-2 minutes (for 10K rows)

**For Final Submission (Full Load):**

Keep original script as-is (2.5M rows).

**Time:** 5-10 minutes (depends on hardware)

### **Step 4: Verify Fact Tables**

```sql
SELECT 'fact_sales_line' as table_name, COUNT(*) as row_count 
FROM retail_dw.fact_sales_line
UNION ALL
SELECT 'fact_returns', COUNT(*) FROM retail_dw.fact_returns
UNION ALL
SELECT 'fact_inventory_daily_snapshot', COUNT(*) 
FROM retail_dw.fact_inventory_daily_snapshot
ORDER BY table_name;
```

**Expected Row Counts (for full load):**
```
 table_name                      | row_count
---------------------------------+-----------
 fact_inventory_daily_snapshot   |    109600
 fact_returns                    |     25000
 fact_sales_line                 |   2500000
```

---

## **Verification**

### **Run Verification Script**

```bash
psql -U postgres -d retail_dw_db -f warehouse_verification.sql
```

This will run comprehensive checks:
- ✅ Table counts
- ✅ Constraint validation
- ✅ Foreign key integrity
- ✅ Data quality metrics
- ✅ Sample queries

### **Manual Verification**

```sql
-- Sample queries to verify data quality

-- 1. Check date range
SELECT MIN(full_date), MAX(full_date) FROM retail_dw.dim_date;
-- Should show: 2024-01-01 to 2026-12-31

-- 2. Check stores by region
SELECT region, COUNT(*) FROM retail_dw.dim_store 
GROUP BY region ORDER BY region;

-- 3. Check product hierarchy
SELECT category_name, COUNT(*) FROM retail_dw.dim_product 
GROUP BY category_name ORDER BY category_name;

-- 4. Check sales totals
SELECT 
  COUNT(*) as total_transactions,
  SUM(quantity_sold) as total_units,
  SUM(net_sales_amount) as total_revenue
FROM retail_dw.fact_sales_line;

-- 5. Check returns
SELECT COUNT(*) as total_returns FROM retail_dw.fact_returns;
```

---

## **Read-Only User Setup**

### **Security Best Practice**

The MCP server should NOT use the `postgres` superuser account. Instead, use a read-only role.

### **Step 1: Create Read-Only Role**

The script `warehouse_schema.sql` already includes this, but here's the manual command:

```sql
-- Connect as postgres superuser
psql -U postgres -d retail_dw_db

-- Create read-only role
CREATE ROLE mcp_readonly LOGIN PASSWORD 'mcp_pass123';

-- Grant access
GRANT USAGE ON SCHEMA retail_dw TO mcp_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA retail_dw TO mcp_readonly;

-- Future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA retail_dw 
  GRANT SELECT ON TABLES TO mcp_readonly;

-- Verify
SELECT * FROM pg_roles WHERE rolname = 'mcp_readonly';
```

### **Step 2: Test Read-Only User**

```bash
# Login as read-only user
psql -U mcp_readonly -d retail_dw_db

# Try SELECT (should work)
SELECT COUNT(*) FROM retail_dw.fact_sales_line;

# Try INSERT (should fail)
INSERT INTO retail_dw.dim_store VALUES (...);
-- ERROR: permission denied for schema retail_dw
```

### **Step 3: Update MCP Server Config**

Update `mcp_server.py`:

```python
DB_CONFIG = {
    "host":     "localhost",
    "port":     5432,
    "dbname":   "retail_dw_db",
    "user":     "mcp_readonly",      # ← Use read-only user
    "password": "mcp_pass123"        # ← Use read-only password
}
```

---

## **Running the System**

### **Start MCP Server**

```bash
cd c:\Users\User\Downloads\retail_analyst

# Option 1: Direct Python
python mcp_server.py

# Option 2: With MCP wrapper
mcp_server.py
```

**Expected Output:**
```
INFO:mcp_server:MCP Server started on port 5000
INFO:mcp_server:Resources: retail://schema/tables, retail://semantic/model, ...
INFO:mcp_server:Tools: validate_sql, run_readonly_query, get_table_info, ...
```

### **Start Streamlit UI**

In a new terminal:

```bash
cd c:\Users\User\Downloads\retail_analyst

streamlit run ui.py
```

**Browser opens:** `http://localhost:8501`

---

## **Troubleshooting**

### **Problem: "connection refused"**

```
Error: could not connect to server: Connection refused
```

**Solution:**

```bash
# Check if PostgreSQL service is running
# Windows:
Get-Service PostgreSQL*

# macOS:
brew services list

# Linux:
sudo systemctl status postgresql

# Start if stopped:
# Windows: Services → PostgreSQL → Start
# macOS: brew services start postgresql@15
# Linux: sudo systemctl start postgresql
```

### **Problem: "database does not exist"**

```
Error: FATAL: database "retail_dw_db" does not exist
```

**Solution:**

```bash
# Verify database exists
psql -U postgres -c "\l"

# If missing, create it
psql -U postgres -c "CREATE DATABASE retail_dw_db;"
```

### **Problem: "permission denied"**

```
Error: permission denied for schema retail_dw
```

**Solution:**

```bash
# Grant permissions
psql -U postgres -d retail_dw_db -c "GRANT USAGE ON SCHEMA retail_dw TO mcp_readonly;"
```

### **Problem: Data generation is slow**

For testing, reduce data volume:

```sql
-- Modify warehouse_data_generation.sql
-- Change 2500000 to 100000 or 10000
-- Generate and test first, then re-run with full scale

-- Clear data first (optional)
psql -U postgres -d retail_dw_db -f warehouse_truncate.sql
```

### **Problem: Port 5432 already in use**

```bash
# Change PostgreSQL port in postgresql.conf
# Windows: C:\Program Files\PostgreSQL\15\data\postgresql.conf
# Edit: port = 5433  (change from 5432)

# Then update DB_CONFIG in mcp_server.py:
DB_CONFIG = {
    "port": 5433  # ← Changed to new port
}
```

---

## **Performance Tuning**

For better query performance, adjust PostgreSQL settings:

```sql
-- Connect as postgres
psql -U postgres -d retail_dw_db

-- Check current settings
SHOW shared_buffers;
SHOW work_mem;
SHOW query_timeout;
```

### **Recommended Settings for 2.5M rows:**

```sql
-- Edit postgresql.conf and restart PostgreSQL
shared_buffers = 256MB          # Increase for large datasets
work_mem = 64MB                 # Memory per operation
random_page_cost = 1.1         # For SSD storage
effective_cache_size = 1024MB   # Total available RAM
```

---

## **Quick Start Checklist**

- [ ] PostgreSQL installed and running
- [ ] Database `retail_dw_db` created
- [ ] Schema `retail_dw` created
- [ ] `warehouse_schema.sql` executed (tables + indexes created)
- [ ] `warehouse_data_generation.sql` executed (data loaded)
- [ ] `warehouse_verification.sql` executed and passed
- [ ] Read-only role `mcp_readonly` created
- [ ] MCP server `DB_CONFIG` updated with correct credentials
- [ ] `mcp_server.py` runs without errors
- [ ] `ui.py` opens in browser without errors

---

## **Next Steps**

1. ✅ Verify all data is loaded correctly
2. ✅ Test sample queries (see [Verification](#verification) section)
3. ✅ Run MCP server and test via UI
4. ✅ Run evaluation tests (see `test_questions_bank.yml`)
5. ✅ Generate evaluation metrics (see `run_evaluation.py`)

---

## **Support**

If you encounter issues:

1. Check the [Troubleshooting](#troubleshooting) section above
2. Verify PostgreSQL is running and accessible
3. Check database and schema exist
4. Review MCP server logs for error messages
5. Ensure all SQL files are in the project directory

---

**Last Updated:** May 7, 2026  
**PostgreSQL Version:** 12+  
**Python Version:** 3.8+

