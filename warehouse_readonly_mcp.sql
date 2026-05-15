-- ============================================================================
-- GEN-AI Assignment 3: Read-only PostgreSQL role for MCP / analytics clients
-- ============================================================================
-- Run as a superuser (e.g. postgres) AFTER creating database retail_dw_db
-- and applying warehouse_schema.sql + warehouse_data_generation.sql.
-- Default password matches sample .env (DB_PASSWORD=mcp_pass123). Change for production.
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcp_readonly') THEN
    ALTER ROLE mcp_readonly LOGIN PASSWORD 'mcp_pass123';
  ELSE
    CREATE ROLE mcp_readonly LOGIN PASSWORD 'mcp_pass123';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE retail_dw_db TO mcp_readonly;
GRANT USAGE ON SCHEMA retail_dw TO mcp_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA retail_dw TO mcp_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA retail_dw GRANT SELECT ON TABLES TO mcp_readonly;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA retail_dw TO mcp_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA retail_dw GRANT USAGE, SELECT ON SEQUENCES TO mcp_readonly;

SELECT 'mcp_readonly role ready — SELECT-only on retail_dw' AS status;
