# Architecture

This document is the technical companion to `docs/REPORT.md`. It explains the **end-to-end execution flow**, the **MCP boundary**, the **layered safety pipeline**, and the **data flow** from a natural-language question to a final business answer.

---

## 1. High-level system

```mermaid
flowchart LR
    user[User in browser] --> ui[Next.js UI<br/>QueryExecutor.tsx]
    ui -- "POST /api/query/ask" --> api[FastAPI<br/>backend/app]
    api -- stdio --> mcp[FastMCP Server<br/>mcp_server.py]
    mcp -- read-only --> pg[(PostgreSQL<br/>retail_dw)]
    api -- explanation/recs --> groq[Groq LLM]
    api -- response --> ui
    mcp -- JSONL --> audit[(logs/query_audit.jsonl)]
```

Key boundaries:

- **UI ↔ API:** plain JSON over HTTP. The browser never speaks SQL.
- **API ↔ MCP:** stdio JSON-RPC. The API spawns one MCP subprocess and reuses the session.
- **MCP ↔ DB:** PostgreSQL with a **read-only role**, `SET statement_timeout`, `SET search_path TO retail_dw`, row-limited `fetchmany`.
- **API ↔ LLM:** Groq REST. Only narrative content (explanation / assumptions / recommendations) flows through the LLM; **the SQL itself is deterministic**.

---

## 2. Request lifecycle (sequence)

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant FE as Next.js UI
    participant API as FastAPI
    participant ASR as Assistant Service
    participant MCP as MCP Server
    participant DB as PostgreSQL
    participant LLM as Groq

    U->>FE: Ask "Top 5 stores by net sales this year"
    FE->>API: POST /api/query/ask {question, conversation_context}
    API->>ASR: answer_question(question, conversation_context)
    ASR->>ASR: prompt-injection check (current question only)
    ASR->>ASR: DML / unsupported-intent check (current question)
    ASR->>ASR: plan(metric, group_by, time_filter, sort, limit) using merged context
    ASR->>MCP: run_readonly_query(sql)
    MCP->>MCP: validate_readonly_sql (governance)
    MCP->>DB: SET statement_timeout, SELECT ...
    DB-->>MCP: rows
    MCP-->>ASR: columns, rows, exec_ms, truncated, audit JSONL appended
    ASR->>LLM: explain_result + recommendations
    LLM-->>ASR: business explanation + assumptions + recommendations
    ASR-->>API: result dict
    API->>MCP: validate_sql (post-check / heartbeat)
    API-->>FE: JSON {status, sql, columns, rows, chart, explanation, ...}
    FE-->>U: SQL preview + table + chart + narrative + export
```

---

## 3. Layered safety pipeline

```mermaid
flowchart TD
    Q[User question] --> A1[Prompt-injection filter<br/>assistant_service]
    A1 -- pass --> A2[DML intent filter]
    A2 -- pass --> A3[Unsupported intent filter]
    A3 -- pass --> A4[Rule-based planner<br/>builds SQL with time scope]
    A4 --> G[Shared governance<br/>common/sql_governance.py]
    G -- pass --> M[MCP validate_sql]
    M -- pass --> R[MCP run_readonly_query<br/>SET statement_timeout, fetchmany]
    R --> DB[(retail_dw — mcp_readonly)]
    A1 -- refused --> X[Clear refusal in UI]
    A2 -- refused --> X
    A3 -- refused --> X
    G -- refused --> X
    M -- refused --> X
```

Each refusal point produces a **human-readable message** the UI surfaces verbatim, so reviewers can see exactly why a request was blocked.

---

## 4. MCP capability map

| Type | Capability | Purpose |
|---|---|---|
| Resource | `retail://schema/tables` | Full information_schema for retail_dw |
| Resource | `retail://schema/overview` | High-level star schema, grains, FKs, row counts |
| Resource | `retail://semantic/model` | YAML semantic model |
| Resource | `retail://business/context` | Company / regions / stores / categories |
| Tool | `validate_sql` | Read-only SQL validator |
| Tool | `run_readonly_query` | Validated SQL execution with timeout |
| Tool | `get_table_info` | Columns + row count + sample for an allowed table |
| Tool | `get_metric_value` | Pre-defined metric lookup (no NL needed) |
| Tool | `profile_table` | Null %, types, masked samples |
| Tool | `generate_chart_data` | Recharts-friendly payload from result |
| Tool | `explain_result` | Business explanation (Groq when available) |
| Tool | `generate_sql` | Assignment-facing entrypoint (delegates to FastAPI) |
| Tool | `clarify_question` | One clarification when underspecified |
| Tool | `audit_tool_call` / `audit_query` | Append to JSONL audit |
| Tool | `suggest_visualization` / `suggest_chart` | Chart-type recommendation |
| Prompt | `analyst_system_prompt` | Core analyst persona + safety rules |
| Prompt | `sql_generation_prompt` | NL → SQL with semantic model + JSON output |
| Prompt | `sql_review_prompt` | SQL critique with approved/issues/revised_sql |
| Prompt | `result_explanation_prompt` | Executive-level result explanation |
| Prompt | `visualization_prompt` | Chart-type suggestion |

Total: **13 tools + 4 resources + 5 prompts = 22 MCP capabilities** (assignment minimum: 10).

---

## 5. Data flow inside the assistant

```mermaid
flowchart LR
    subgraph Planner
        N[Normalised question] --> Sem[semantic_model.yml]
        Sem --> Plan[QueryPlan<br/>metric, group_by, time_filter, sort, limit, chart]
    end
    Plan --> SQL[SQL builder]
    SQL --> Gov[Governance validator]
    Gov --> Exec[MCP run_readonly_query]
    Exec --> Result[Columns + Rows]
    Result --> Chart[Chart payload]
    Result --> Narr[Groq narrative]
    Chart & Narr --> Resp[Response to UI]
```

---

## 6. Storage & governance configuration

- DB user: **`mcp_readonly`** — `GRANT SELECT ON ALL TABLES IN SCHEMA retail_dw`. No writes possible at the database layer.
- Session settings on each query: `SET statement_timeout = '10s'`, `SET search_path TO retail_dw`.
- Row limit: `MCP_FETCH_LIMIT` (default 1000, capped 10000).
- Audit log: `logs/query_audit.jsonl` (timestamp, tool, sql preview, valid, exec_ms, row_count, status, validation_message).

---

## 7. Failure modes & how we surface them

| Failure | Where caught | What the user sees |
|---|---|---|
| Prompt injection | `assistant_service._detect_prompt_injection` | "Request refused — prompt-injection pattern detected …" |
| DML intent | `assistant_service._detect_dml_intent` | "This interface only supports read-only analytics …" |
| Unsupported intent | `assistant_service._detect_unsupported_intent` | "This question uses … not supported by the rule-based SQL generator yet." |
| Multi-statement | `common/sql_governance.validate_readonly_sql` | "Multiple SQL statements are not allowed." |
| Forbidden keyword | governance | "Forbidden keyword detected: DROP" |
| Restricted PII | governance | "Restricted field 'email_hash' cannot appear in queries." |
| Missing time scope on `fact_sales_line` | governance | "Queries referencing fact_sales_line must include a time scope …" |
| Query timeout | psycopg2 `QueryCanceled` | "Query exceeded server timeout (10s). Simplify filters …" |
| DB connect / role mismatch | `get_db_connection` | API `/api/health` returns `unhealthy` with detail |
