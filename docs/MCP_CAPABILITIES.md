# MCP capability matrix

Mapping of every capability exposed by `mcp_server.py` to the assignment brief (§8 "Advanced MCP Server Design"). Assignment minimum is 10 capabilities; we expose **22** (13 tools + 4 resources + 5 prompts).

## Resources

| URI | Returns | Mapped requirement |
|---|---|---|
| `retail://schema/tables` | Full `information_schema` for `retail_dw` | §8 *get_schema* |
| `retail://schema/overview` | Star schema overview: grains, FKs, row counts | §8 *get_schema* |
| `retail://semantic/model` | Semantic YAML model | §8 *get_semantic_model* |
| `retail://business/context` | Company, regions, stores, categories | Business glossary |

## Tools

| Name | Inputs | Returns | Mapped requirement |
|---|---|---|---|
| `validate_sql` | `sql` | `{valid, message, sql_preview}` | §8 *validate_sql* |
| `run_readonly_query` | `sql` | `{columns, rows, exec_ms, truncated}` or `{error}` | §8 *run_readonly_query* |
| `get_table_info` | `table_name` | columns, row count, 3 sample rows | §8 *profile_table* |
| `get_metric_value` | `metric_name`, optional `group_by`, `limit` | metric calculation result | Semantic metric lookup |
| `profile_table` | `table_name`, `sample_limit` | columns, null %, masked samples | §8 *profile_table* |
| `generate_chart_data` | `columns`, `rows`, `x_key` | Recharts payload | §8 *generate_chart_data* |
| `explain_result` | `question`, `sql`, `columns`, `rows` | business explanation (Groq when available) | §8 *explain_result* |
| `generate_sql` | `question`, `role` | guidance + reasoning summary (full synthesis in FastAPI) | §8 *generate_sql* |
| `clarify_question` | `question` | one clarification or "specific enough" | §8 *clarify_question* |
| `audit_tool_call` | `sql`, `question`, `user`, `role`, `valid`, `exec_ms`, `row_count`, `status` | audit record (JSONL appended) | §8 *audit_tool_call* |
| `audit_query` | `sql`, `question` | backward-compat alias for `audit_tool_call` | §8 *audit_tool_call* |
| `suggest_visualization` | `columns`, `row_count`, `metric` | chart recommendation | §8 *suggest_chart* |
| `suggest_chart` | `columns`, `row_count`, `metric` | assignment naming alias | §8 *suggest_chart* |

## Prompts

| Name | Purpose | Mapped requirement |
|---|---|---|
| `analyst_system_prompt` | Defines analyst persona, semantic awareness, safety rules | §11 *analyst_system_prompt* |
| `sql_generation_prompt` | NL → SQL with semantic constraints, returns JSON | §11 *sql_generation_prompt* |
| `sql_review_prompt` | Pre-execution SQL review with revised_sql | §11 *sql_review_prompt* |
| `result_explanation_prompt` | Executive-level explanation | §11 *result_explanation_prompt* |
| `visualization_prompt` | Chart-type suggestion | §11 *visualization_prompt* |

## How the LLM client uses these

A compliant MCP client (Claude Desktop, Cursor, custom Python) connects to `mcp_server.py` over stdio and:

1. **Reads resources** to ingest schema + semantic model.
2. **Selects prompts** to scaffold the analyst persona.
3. **Calls `validate_sql` → `run_readonly_query`** for any SQL it produces.
4. **Calls `explain_result` + `suggest_chart`** to turn rows into business answers.
5. **Falls back to `clarify_question`** when the question is ambiguous.
6. **Calls `audit_tool_call`** to log final outcomes.

The FastAPI backend acts as our primary client and exposes the same capabilities to the Next.js UI under `/api/*`.
