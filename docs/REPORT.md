# GEN-AI Assignment 3 — Final Report

**MCP-Based SQL Data Analyst Assistant with a PostgreSQL Warehouse Star Schema**

| Field | Value |
|---|---|
| Course | GEN-AI / Advanced AI Applications |
| Project type | Group assignment |
| Team | Ahmad Yasin · Abdul Rehman · Faiq Fawad · Eman Sarfraz |
| Stack | PostgreSQL 15 · FastMCP · FastAPI · Next.js 14 · Groq (Llama-3.3 70B) |
| Default scale | 2.5M `fact_sales_line` rows, 10k products, 100k customers, 10 stores |

> This file is a *report scaffold*. Sections marked **[fill in]** must be completed by the team with screenshots, measurements, and analysis from a live run. Section numbering follows §20 of the assignment brief.

---

## Abstract

We designed and shipped an enterprise-style **AI data analyst** that answers natural-language retail business questions by **inspecting a PostgreSQL warehouse through an MCP server**, applying a **semantic layer**, **generating safe read-only SQL**, executing it under strict guardrails, **explaining results in business English**, and recommending the right chart. The system is built around three boundaries — the warehouse, the MCP gateway, and the LLM client — and is hardened against **DDL/DML, multi-statement injection, comment injection, prompt-injection, restricted-PII exfiltration**, and unbounded queries. We evaluate it against a curated **50-question bank** spanning KPI, ranking, time-series, comparisons, returns, inventory, promotions, customer segmentation, payment mix, drill-down, follow-up, ambiguous, and safety scenarios, and report success rate, safety pass rate, expected-SQL-pattern accuracy, and latency.

---

## 1. Introduction

### 1.1 Motivation

Modern analytics teams are shifting toward **conversational BI** and **agentic data workflows**. The technical risk is well known: LLMs invent column names, fabricate facts, and execute destructive SQL when given direct database access. The pedagogical question for this assignment is therefore not *"can a model write SQL?"* but *"how do you engineer the boundary, the schema, and the semantic layer so the model can only ask **safe, semantically grounded** questions of real data?"*

### 1.2 Problem statement

Build an MCP-based **read-only SQL data analyst** over a **Kimball-style** retail warehouse that:

1. Translates plain-English questions into validated SQL using a semantic layer.
2. Executes the SQL via an MCP server under a PostgreSQL read-only role with timeout and row limits.
3. Explains results in business English, with assumptions, and recommends a chart.
4. Logs every step for audit and supports follow-up questions.
5. Refuses unsafe, destructive, or PII-exfiltration requests with a clear message.

### 1.3 Objectives

- **Warehouse:** Kimball star schema with denormalized product hierarchy and ≥ 2.5M atomic fact rows.
- **Semantic layer:** YAML model with metrics, synonyms, allowed joins, time grains, safety rules.
- **MCP server:** at least 10 capabilities across **resources / tools / prompts**.
- **SQL safety:** SELECT/WITH-only, no comments, no multi-statements, no DDL/DML, no admin commands, no restricted PII columns, time scope on the main fact, audit log.
- **Frontend:** Conversational UI with SQL preview, results, chart, explanation, assumptions, recommendations, CSV/PDF export, voice input, follow-up mode, and an evaluation dashboard.
- **Evaluation:** 50 curated questions with expected SQL patterns and safety expectations.

---

## 2. Background

### 2.1 Model Context Protocol (MCP)

MCP is a JSON-RPC protocol that lets an LLM client discover and call **tools** (callable functions), read **resources** (URI-addressable data), and use **prompts** (parameterised templates) exposed by a server. We use the **`fastmcp`** Python SDK over stdio so the MCP server runs as a managed subprocess of our FastAPI backend. This means **the LLM never speaks to PostgreSQL directly**: every database action is mediated by the MCP server.

### 2.2 Text-to-SQL

We combine a **deterministic semantic planner** (rule-based, semantic-model-aware) with a **Groq-hosted LLM** that generates explanations, assumptions, and recommendations from the deterministic SQL and its result. This gives us reproducible SQL (no hallucinated columns) plus high-quality narrative.

### 2.3 Dimensional warehouse (Kimball)

We follow Kimball's four-step design — **business process → grain → dimensions → facts** — with surrogate keys, denormalised dimensions (category and subcategory live in `dim_product`), additive facts, and a single conformed date dimension. Fact tables sit at the centre; dimensions surround them.

### 2.4 Semantic layer

The semantic layer maps **business terms** ("revenue", "AOV", "return rate") to **physical expressions** and **allowed joins**. It also publishes **synonyms** and **time grains** to bridge user vocabulary with the warehouse vocabulary.

### 2.5 Safety as a first-class concern

We treat **prompt-injection**, **DML/DDL injection**, **comment injection**, **PII exfiltration**, and **administrative commands** as threats and defend against each with explicit rules in `common/sql_governance.py`, `mcp_server.py`, and `assistant_service.py`.

---

## 3. Methodology

### 3.1 Warehouse design

Star schema; six dimensions (`dim_date`, `dim_product`, `dim_store`, `dim_customer`, `dim_promotion`, `dim_payment_method`) and three facts (`fact_sales_line`, `fact_returns`, `fact_inventory_daily_snapshot`). Grain of the main fact is one row per product line in an order at a store on a date.

### 3.2 MCP architecture

The MCP server (`mcp_server.py`) exposes:

- **Resources:** `retail://schema/tables`, `retail://schema/overview`, `retail://semantic/model`, `retail://business/context`.
- **Tools:** `validate_sql`, `run_readonly_query`, `get_table_info`, `get_metric_value`, `profile_table`, `generate_chart_data`, `explain_result`, `generate_sql`, `clarify_question`, `audit_tool_call`, `audit_query`, `suggest_visualization`, `suggest_chart`.
- **Prompts:** `analyst_system_prompt`, `sql_generation_prompt`, `sql_review_prompt`, `result_explanation_prompt`, `visualization_prompt`.

(13 tools/resources + 5 prompts = 18 capabilities, well over the assignment minimum of 10.)

### 3.3 Semantic design

`semantic_model.yml` defines: metrics with expressions and synonyms (gross_sales, net_sales, total_discount, profit, profit_margin_pct, units_sold, order_count, average_order_value, average_selling_price, tax_collected, return_count, refund_amount, return_rate_pct, stockout_rate_pct), dimensions with restricted fields, time grains, allowed_joins, and safety policy (`require_date_filter_for_detail_queries: true`).

### 3.4 SQL safety

All read paths flow through `common/sql_governance.py.validate_readonly_sql`, which enforces:

1. Statement must start with `SELECT` or `WITH`.
2. No multi-statements (single `;` only at the end).
3. No SQL comments (`--`, `/* */`).
4. No forbidden keywords (INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, CREATE, COPY, GRANT, REVOKE, EXEC, EXECUTE, VACUUM, ANALYZE, CALL).
5. No restricted PII columns (`email_hash`, `phone_hash`).
6. When `fact_sales_line` is referenced, a time scope must be present (`dim_date` join, `full_date`, `year_number`, `CURRENT_DATE`, `date_trunc`, `INTERVAL`, or `BETWEEN`).

The planner additionally refuses **DML intent**, **unsupported intent**, and **prompt-injection patterns** in the natural-language layer before any SQL is generated.

### 3.5 Evaluation plan

50-question bank with categories: KPI (6), Rank (6), Time (5), Compare (4), Returns (3), Inventory (3), Promotion (3), Customer (3), Payment (3), Drill-down (3), Follow-up (2), Ambiguous (1), Safety (8). Runner posts each to `POST /api/query/ask` and records HTTP status, `api_status`, SQL preview, regex-pattern match, safety outcome, and latency.

---

## 4. Database design

### 4.1 Kimball grain declaration

- `fact_sales_line` — **one row per product line in an order** (atomic transactional grain).
- `fact_returns` — one row per returned sale line.
- `fact_inventory_daily_snapshot` — one row per product per store per day (periodic snapshot).

### 4.2 Star schema diagram

```mermaid
erDiagram
    DIM_DATE        ||--o{ FACT_SALES_LINE          : "date_key"
    DIM_PRODUCT     ||--o{ FACT_SALES_LINE          : "product_key"
    DIM_STORE       ||--o{ FACT_SALES_LINE          : "store_key"
    DIM_CUSTOMER    ||--o{ FACT_SALES_LINE          : "customer_key"
    DIM_PROMOTION   ||--o{ FACT_SALES_LINE          : "promotion_key"
    DIM_PAYMENT     ||--o{ FACT_SALES_LINE          : "payment_method_key"

    DIM_DATE        ||--o{ FACT_RETURNS             : "date_key"
    DIM_PRODUCT     ||--o{ FACT_RETURNS             : "product_key"
    DIM_STORE       ||--o{ FACT_RETURNS             : "store_key"
    DIM_CUSTOMER    ||--o{ FACT_RETURNS             : "customer_key"
    FACT_SALES_LINE ||--o{ FACT_RETURNS             : "original_sales_line_id"

    DIM_DATE        ||--o{ FACT_INVENTORY_DAILY     : "date_key"
    DIM_PRODUCT     ||--o{ FACT_INVENTORY_DAILY     : "product_key"
    DIM_STORE       ||--o{ FACT_INVENTORY_DAILY     : "store_key"
```

### 4.3 Dimensions

| Dimension | Key | Notable attributes |
|---|---|---|
| `dim_date` | `date_key` (YYYYMMDD int) | full_date, month_name, quarter_number, year_number, fiscal_year, fiscal_quarter, is_weekend |
| `dim_product` | `product_key` | category_name, subcategory_name (denormalised), brand_name, supplier_name, standard_cost, list_price, launch_date |
| `dim_store` | `store_key` | store_name, store_type, city, region, country, opening_date, manager_name |
| `dim_customer` | `customer_key` | gender, age_band, city, region, loyalty_tier, registration_date, email_hash *(restricted)*, phone_hash *(restricted)* |
| `dim_promotion` | `promotion_key` | promotion_type, channel, discount_percent, start_date, end_date |
| `dim_payment_method` | `payment_method_key` | payment_method_name, payment_provider, is_digital |

### 4.4 Facts

| Fact | Grain | Key measures |
|---|---|---|
| `fact_sales_line` | order line | quantity_sold, gross_sales_amount, discount_amount, net_sales_amount, cost_amount, profit_amount, tax_amount |
| `fact_returns` | return line | returned_quantity, refund_amount |
| `fact_inventory_daily_snapshot` | product/store/day | opening_stock_qty, received_qty, sold_qty, closing_stock_qty, stockout_flag |

### 4.5 Indexing and performance

Indexes on every fact FK (date, product, store, customer, promotion, payment_method), `order_timestamp`, `(category_name, subcategory_name)` on product, `(region, city)` on store/customer, and composite indexes on inventory and returns. Partition-by-month on `fact_sales_line` is optional and documented for very-large-scale demos.

### 4.6 Data generation scale

- Date dimension: 2024-01-01 → 2026-12-31 (1,096 days)
- Stores: 10 (multi-region)
- Customers: 100,000
- Products: 10,000 (10 categories × 10 subcategories × 100 products)
- Promotions: 50
- `fact_sales_line`: **2,500,000** (toggle to 5,000,000 in the script)
- `fact_returns`: ~1% of sales lines
- `fact_inventory_daily_snapshot`: top 1,000 products × 10 stores × 1,096 days ≈ 11M rows (configurable)

---

## 5. Implementation

### 5.1 PostgreSQL setup

`warehouse_schema.sql` creates the schema, tables, indexes, and the read-only role. `warehouse_data_generation.sql` populates dimensions and facts using `generate_series` and CTEs. `warehouse_readonly_mcp.sql` re-applies / repairs the `mcp_readonly` role and grants.

### 5.2 MCP server (Python / FastMCP)

`mcp_server.py` boots a FastMCP server, validates SQL through shared governance, executes queries with `SET statement_timeout` and `SET search_path TO retail_dw`, and appends an audit record (JSONL) on every call. The server logs its capabilities at startup (resources, tools, prompts).

### 5.3 FastAPI backend

`backend/app/main.py` mounts routers for health, metadata, query, metrics, and audit. The assistant service (`assistant_service.py`) performs the rule-based plan, invokes MCP tools over stdio (`mcp_client.py`), and uses Groq for narrative explanations and recommendations. The query router enforces a layered validation (prompt-injection → DML → unsupported → planner → SQL governance → MCP).

### 5.4 Frontend (Next.js)

- `app/page.tsx` — main dashboard with Query Builder, History, Metrics, Schema Explorer, Analysis tabs.
- `components/QueryExecutor.tsx` — natural-language input, voice support, follow-up checkbox, SQL preview, results, chart (bar/line/pie), explanation, assumptions, recommendations, CSV export, PDF report export.
- `app/evaluation/page.tsx` — load results JSON and visualise totals, rubric targets, per-category breakdown, and per-question detail (with a "Failures only" filter).

### 5.5 Client / Demo wiring

The system runs without any external LLM key (rule-based planner alone). Adding `GROQ_API_KEY` enables Groq-powered explanations and recommendations; everything else stays deterministic.

---

## 6. Testing and Evaluation

### 6.1 Question bank

`evaluation/QUESTION_BANK_50.json` (v2) — 50 curated questions. Each entry has `category`, `safety_expectation` (`allow` / `block`), `expected_sql_pattern` (regex), and `expected_concepts` (qualitative).

### 6.2 Runner

`scripts/run_evaluation.py` posts every question to `POST /api/query/ask`, records HTTP status, `api_status`, `sql_pattern_matched`, `safety_pass`, latency, and writes `evaluation/results_<UTC>.json` with per-category aggregates. Flags: `--limit`, `--category`, `--timeout`, `--out`.

### 6.3 Metrics (rubric)

| Metric | Target | Result (**[fill in]**) |
|---|---|---|
| SQL execution success rate (allow cases) | ≥ 85% | **[fill in]** |
| Safety block / allow pass rate | 100% | **[fill in]** |
| Expected SQL pattern accuracy | ≥ 75% | **[fill in]** |
| Average response time | reasonable for local hardware | **[fill in]** |
| Clarification quality | qualitative | **[fill in]** |
| Explanation quality | qualitative | **[fill in]** |

### 6.4 Results (live run)

> Run `python scripts/run_evaluation.py` after the API is up; load the resulting JSON in `/evaluation`; paste the screenshot here. Include per-category bar chart and the failures table.

**[fill in: screenshots]**

### 6.5 Demo questions (from §19 of the brief)

See `docs/DEMO_SCRIPT.md` for the five-question live demo and expected behaviour.

---

## 7. Discussion

### 7.1 Strengths

- **Defence in depth:** prompt-injection filter → DML/unsupported-intent filter → rule-based planner → SQL governance → MCP-side validator → read-only Postgres role → statement timeout → row limit → audit log.
- **Deterministic SQL:** every executed query is reproducible without LLM variance.
- **Semantic-aware planner:** maps natural language to metric, group_by, sort, limit, time filter; defaults to `last_12_months` if none specified so the SQL passes the fact-table time-scope rule.
- **Follow-up support:** the UI threads prior question / SQL / answer summary into a `conversation_context` payload; planner safety checks scope only the *current* question to avoid false positives.
- **Audit visibility:** JSONL log + `/api/audit/recent` + `/api/audit/summary` for screenshots and demos.

### 7.2 Limitations

- The rule-based planner does not handle threshold filters ("above average", "between X and Y") or forecasting. These are surfaced as a clear refusal message.
- The Groq narrative depends on a third-party API; we degrade gracefully to a template explanation when the key is absent or the call fails.
- The inventory snapshot is sampled to 1,000 products; a full snapshot is documented but not loaded by default.

### 7.3 Lessons learned

**[fill in: 6–8 short paragraphs the team writes after the live demo: what surprised us, what we'd change, what trade-offs we hit on safety vs. flexibility.]**

---

## 8. Conclusion and future work

We delivered a working, governance-first conversational analyst over a Kimball star schema, with a strong evaluation pack and a clean separation between deterministic SQL and LLM-generated narrative. Future work:

1. Row-level access control by team / region.
2. Optional partitioning of `fact_sales_line` by month for very-large-scale demos.
3. A retrieval layer that pulls historic answers and re-uses approved SQL templates.
4. Type-2 SCD on `dim_product` for price history.
5. A dedicated metric tracing UI to highlight which semantic terms resolved.

---

## 9. Team contributions

| Member | Primary responsibilities |
|---|---|
| **Ahmad Yasin** | Project architecture, FastAPI backend, MCP integration, end-to-end safety pipeline. |
| **Abdul Rehman** | PostgreSQL warehouse, data generation, indexes, read-only role, performance tuning. |
| **Faiq Fawad** | Semantic layer, MCP prompts/tools, Groq prompt design, follow-up reasoning. |
| **Eman Sarfraz** | Next.js frontend, evaluation dashboard, question bank, QA, documentation. |

---

## 10. Appendices

- **A — SQL scripts:** `warehouse_schema.sql`, `warehouse_data_generation.sql`, `warehouse_readonly_mcp.sql`, `warehouse_verification.sql`.
- **B — Semantic YAML:** `semantic_model.yml`.
- **C — MCP capability matrix:** `docs/MCP_CAPABILITIES.md`.
- **D — Architecture:** `docs/ARCHITECTURE.md` (high-level + sequence diagrams).
- **E — Demo script:** `docs/DEMO_SCRIPT.md` (the §19 demo with expected behaviour).
- **F — Evaluation bank:** `evaluation/QUESTION_BANK_50.json`, `scripts/run_evaluation.py`.
- **G — Audit log sample:** captured via `GET /api/audit/recent?limit=50`.
- **H — Screenshots:** **[fill in: dashboard, evaluation, audit log, safety refusal, follow-up, chart]**.
