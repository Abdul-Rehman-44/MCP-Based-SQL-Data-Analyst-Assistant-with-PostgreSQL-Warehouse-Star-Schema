-- Assignment-style entrypoint: populate warehouse (dimensions + facts)
-- Prerequisites: schema/init_dw.sql applied to retail_dw_db
-- Run from repository root:
--   psql -U postgres -d retail_dw_db -f schema/generate_data.sql
\set ON_ERROR_STOP on
\ir ../warehouse_data_generation.sql
