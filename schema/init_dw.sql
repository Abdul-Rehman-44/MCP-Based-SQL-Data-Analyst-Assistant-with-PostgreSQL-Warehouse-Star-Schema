-- Assignment-style entrypoint: Kimball retail_dw DDL
-- Run from repository root:
--   psql -U postgres -d retail_dw_db -f schema/init_dw.sql
\set ON_ERROR_STOP on
\ir ../warehouse_schema.sql
