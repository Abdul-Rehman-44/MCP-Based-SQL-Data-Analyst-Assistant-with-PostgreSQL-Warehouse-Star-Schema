# Deployment guide — Retail Data Analyst

This stack is **FastAPI (Python) + Next.js + PostgreSQL**. There is no single mandatory host; below are production-ready patterns used in industry.

## 1. Secrets and configuration

- **Never commit** `.env` (already in `.gitignore`). Copy `backend/.env.example` and fill values on the server.
- **Rotate keys** if they were ever pasted into chat, tickets, or screenshots.
- Runtime database user should remain **`mcp_readonly`** with **SELECT-only** grants (`warehouse_readonly_mcp.sql`).

Required variables (minimum):

| Variable | Purpose |
|----------|---------|
| `DB_HOST`, `DB_PORT`, `DB_NAME` | PostgreSQL |
| `DB_USER`, `DB_PASSWORD` | Use `mcp_readonly` + matching password |
| `GROQ_API_KEY` | Optional; explanations fall back to templates if unset |
| `NEXT_PUBLIC_API_URL` | Frontend must point to the public API URL (e.g. `https://api.yourdomain.com`) |

## 2. PostgreSQL

1. Create database `retail_dw_db`.
2. Run `warehouse_schema.sql` → `warehouse_data_generation.sql` → `warehouse_readonly_mcp.sql` as superuser.
3. Open firewall only to app subnets; prefer **SSL** (`sslmode=require` in connection string if you add it to the app).

## 3. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt   # Windows
export $(grep -v '^#' ../.env | xargs)         # Linux — or use a process manager env file
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
```

For Windows services, use **NSSM** or a scheduled task; for Linux use **systemd** with `Restart=always`.

## 4. Frontend (Next.js)

```bash
cd frontend
npm ci
npm run build
npm run start -- -p 3000
```

Set **`NEXT_PUBLIC_API_URL`** at build time (Next.js bakes public env into the client bundle).

## 5. Reverse proxy (recommended)

Put **Caddy** or **nginx** in front:

- TLS termination (HTTPS)
- gzip / HTTP2
- Route `/` → Next.js, `/api` → FastAPI (or separate subdomains `app.` and `api.`)

Ensure **CORS** in FastAPI (`backend/app/core/config.py`) includes your production UI origin.

## 6. MCP server

The API spawns `mcp_server.py` over stdio. Deploy the **same repo** on the API host so paths to `semantic_model.yml` and `.env` resolve. No separate MCP port is required for the web demo.

## 7. Health checks

- Liveness: `GET /api/health`
- Optional data check: `GET /api/health/data` (if exposed in your branch)

## 8. Optional containers

A minimal `Dockerfile` per service (API, UI, Postgres) is left as an exercise unless your course requires Docker; the scripts above are sufficient for a VM or PaaS (Railway, Render, Fly.io) with a managed Postgres add-on.

---

**Course deliverable:** include this file path and a one-page “deployment architecture” diagram in your final report appendix.
