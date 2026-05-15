import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .core.config import CORS_ORIGINS
from .middleware.request_id import RequestIDMiddleware
from .routers.audit import router as audit_router
from .routers.health import router as health_router
from .routers.metadata import router as metadata_router
from .routers.metrics import router as metrics_router
from .routers.query import router as query_router
from .services.mcp_client import MCPClientService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await MCPClientService.shutdown()
    logger.info("MCP client session closed.")


app = FastAPI(
    title="Retail Data Analyst API",
    description="Enterprise-grade SQL analytics API for retail data warehouse",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestIDMiddleware)

app.include_router(health_router)
app.include_router(metadata_router)
app.include_router(query_router)
app.include_router(metrics_router)
app.include_router(audit_router)


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"status": "error", "detail": exc.detail})


@app.get("/")
async def root():
    return {
        "name": "Retail Data Analyst API",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "health": "GET /api/health",
            "data_health": "GET /api/health/data",
            "schema": "GET /api/schema/tables",
            "semantic": "GET /api/semantic/model",
            "context": "GET /api/business/context",
            "validate": "POST /api/query/validate",
            "execute": "POST /api/query/execute",
            "metrics": "GET /api/metrics/list",
            "metric_value": "GET /api/metrics/value",
            "audit_recent": "GET /api/audit/recent",
            "audit_summary": "GET /api/audit/summary",
            "ask": "POST /api/query/ask",
        },
    }
