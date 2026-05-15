# Assignment 3 — requirement coverage (quick audit)

Cross-check the repository against the course brief **GEN-AI Assignment 3** (MCP SQL analyst + PostgreSQL star schema + semantic layer + evaluation). Use this as a viva / submission checklist.

| Brief area | Repo evidence |
|------------|----------------|
| Kimball star schema, grain, surrogate keys | `warehouse_schema.sql`, `docs/REPORT.md` §4 |
| ≥10 categories / 100 subcategories / 10k products / 10 stores / 2–3M sales lines | `warehouse_data_generation.sql` (named subcategories, 2.5M default) |
| Indexes & performance notes | `warehouse_schema.sql` |
| Semantic layer (metrics, dimensions, joins, synonyms, time grains, safety) | `semantic_model.yml`, `GET /api/semantic/model` |
| MCP ≥10 capabilities | `mcp_server.py` + `docs/MCP_CAPABILITIES.md` (22 capabilities) |
| Read-only role, validator, timeout, limits, audit | `warehouse_readonly_mcp.sql`, `common/sql_governance.py`, `logs/query_audit.jsonl`, `GET /api/audit/*` |
| Prompt templates | MCP prompts in `mcp_server.py` (`analyst_system_prompt`, `sql_generation_prompt`, …) |
| NL → safe SQL → explain → chart | FastAPI `assistant_service.py`, `QueryExecutor.tsx` |
| Follow-up context | Checkbox + `conversation_context` in `/api/query/ask` |
| 50-question bank + evaluation | `evaluation/QUESTION_BANK_50.json`, `scripts/run_evaluation.py`, `/evaluation` |
| Client UI | Next.js dashboard + evaluation page |
| Team & deliverables | `README.md`, `/about`, footer on `/` |
| Deployment hygiene | `docs/DEPLOYMENT.md`, `.gitignore` for `.env` |

**Non-code deliverables** (you still fill in locally): final PDF report, demo video, screenshots — see `docs/REPORT.md` and README checklist.
