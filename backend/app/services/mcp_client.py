import json
import logging
import os
import sys
import time
from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List, Optional

# Ensure the project root (parent of backend/) is in sys.path so that
# `from common.sql_governance import ...` works when uvicorn is launched
# from the backend/ directory.
# Path: mcp_client.py → parents[0]=services, [1]=app, [2]=backend, [3]=project root
_PROJECT_ROOT = str(Path(__file__).resolve().parents[3])
if _PROJECT_ROOT not in sys.path:
    sys.path.insert(0, _PROJECT_ROOT)

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────────────
# DIRECT DATABASE FALLBACK
# Used when the MCP stdio subprocess cannot be reached.
# ──────────────────────────────────────────────────────────────

def _direct_run_query(sql: str) -> Dict[str, Any]:
    """Execute a read-only SQL query directly via psycopg2 (MCP bypass)."""
    import psycopg2
    import psycopg2.extras
    from ..core.config import DATABASE_CONFIG, QUERY_TIMEOUT_SECONDS, QUERY_ROW_LIMIT
    from common.sql_governance import validate_readonly_sql

    # Safety validation first
    ok, msg = validate_readonly_sql(sql)
    if not ok:
        return {"error": f"Query blocked — {msg}", "blocked": True}

    timeout_ms = QUERY_TIMEOUT_SECONDS * 1000
    try:
        t0 = time.perf_counter()
        conn = psycopg2.connect(**DATABASE_CONFIG)
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute(f"SET statement_timeout = '{timeout_ms}';")
        cur.execute("SET search_path TO retail_dw;")
        cur.execute(sql)
        rows = cur.fetchmany(QUERY_ROW_LIMIT)

        columns = [str(k) for k in rows[0].keys()] if rows else []

        def _sanitize(v):
            if isinstance(v, Decimal):
                return float(v) if v % 1 else int(v)
            if v is None:
                return None
            if hasattr(v, '__class__') and 'psycopg2' in str(v.__class__):
                return str(v)
            return v

        data = [{str(k): _sanitize(v) for k, v in dict(row).items()} for row in rows]
        cur.close()
        conn.close()

        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        logger.info("Direct DB query returned %d rows in %.1fms", len(data), elapsed_ms)
        return {
            "columns": columns,
            "rows": data,
            "row_count": len(data),
            "truncated": len(data) == QUERY_ROW_LIMIT,
            "execution_time_ms": elapsed_ms,
        }
    except psycopg2.errors.QueryCanceled:
        return {"error": f"Query timed out after {QUERY_TIMEOUT_SECONDS}s. Try simplifying the query."}
    except Exception as exc:
        logger.error("Direct DB query failed: %s", exc)
        return {"error": str(exc)}


def _direct_validate_sql(sql: str) -> Dict[str, Any]:
    """Validate SQL directly using shared governance (MCP bypass)."""
    from common.sql_governance import validate_readonly_sql
    ok, msg = validate_readonly_sql(sql)
    return {
        "valid": ok,
        "message": msg,
        "sql_preview": sql[:200] + "..." if len(sql) > 200 else sql,
    }


# ──────────────────────────────────────────────────────────────
# MCP STDIO CLIENT (best-effort; falls back to direct DB above)
# ──────────────────────────────────────────────────────────────

class MCPClientService:
    _session = None
    _exit_stack = None
    _mcp_unavailable: bool = False   # set True after first connection failure

    @classmethod
    async def get_session(cls):
        if cls._mcp_unavailable:
            raise RuntimeError("MCP subprocess previously failed; using direct DB fallback.")
        if cls._session is not None:
            return cls._session

        try:
            from mcp import ClientSession, StdioServerParameters
            from mcp.client.stdio import stdio_client
        except ImportError:
            cls._mcp_unavailable = True
            raise RuntimeError("mcp package not installed")

        server_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "../../../mcp_server.py")
        )

        env = os.environ.copy()
        env.setdefault("PYTHONUTF8", "1")
        env.setdefault("PYTHONIOENCODING", "utf-8")

        server_params = StdioServerParameters(
            command=sys.executable,
            args=[server_path],
            cwd=os.path.dirname(server_path),
            env=env,
        )

        logger.info("Connecting to MCP Server at %s ...", server_path)
        try:
            from contextlib import AsyncExitStack
            cls._exit_stack = AsyncExitStack()
            read_stream, write_stream = await cls._exit_stack.enter_async_context(
                stdio_client(server_params)
            )
            cls._session = await cls._exit_stack.enter_async_context(
                ClientSession(read_stream, write_stream)
            )
            await cls._session.initialize()
            logger.info("MCP Session initialized successfully.")
            return cls._session
        except Exception as exc:
            cls._mcp_unavailable = True
            cls._session = None
            if cls._exit_stack:
                try:
                    await cls._exit_stack.aclose()
                except Exception:
                    pass
                cls._exit_stack = None
            logger.warning("MCP subprocess unavailable (%s); falling back to direct DB.", exc)
            raise

    @classmethod
    async def shutdown(cls) -> None:
        """Close MCP stdio session gracefully."""
        stack = cls._exit_stack
        cls._exit_stack = None
        cls._session = None
        cls._mcp_unavailable = False
        if stack is None:
            return
        try:
            await stack.aclose()
        except RuntimeError as exc:
            if "cancel scope" not in str(exc).lower():
                logger.warning("MCP shutdown RuntimeError: %s", exc)
        except BaseException as exc:
            logger.debug("MCP shutdown suppressed: %s", type(exc).__name__)

    @classmethod
    async def call_tool(cls, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call an MCP tool, with transparent fallback to direct DB execution."""
        # ── Direct fallback path ──
        if cls._mcp_unavailable:
            return cls._direct_fallback(tool_name, arguments)

        try:
            session = await cls.get_session()
            logger.info("Calling MCP Tool: %s with %s", tool_name, arguments)
            result = await session.call_tool(tool_name, arguments)

            if hasattr(result, 'content'):
                text_content = "".join(
                    item.text for item in result.content if hasattr(item, 'text')
                )
                if not text_content:
                    logger.warning("MCP Tool %s returned empty content; falling back.", tool_name)
                    return cls._direct_fallback(tool_name, arguments)
                try:
                    return json.loads(text_content)
                except json.JSONDecodeError as je:
                    logger.error("MCP result JSON parse error: %s. Content: %s", je, text_content[:200])
                    return {"text": text_content, "error": f"JSON parse error: {je}"}

            return {"error": "No content in tool result (protocol error)"}

        except Exception as exc:
            logger.warning("MCP call_tool failed (%s); falling back to direct DB.", exc)
            cls._mcp_unavailable = True
            return cls._direct_fallback(tool_name, arguments)

    @classmethod
    def _direct_fallback(cls, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Synchronous direct-DB fallback for supported MCP tools."""
        if tool_name == "run_readonly_query":
            return _direct_run_query(arguments.get("sql", ""))
        if tool_name == "validate_sql":
            return _direct_validate_sql(arguments.get("sql", ""))
        # For other tools, return a graceful stub
        logger.warning("MCP tool '%s' has no direct fallback; returning empty result.", tool_name)
        return {"error": f"MCP unavailable and no fallback for tool '{tool_name}'"}

    @classmethod
    async def get_resource(cls, uri: str) -> str:
        session = await cls.get_session()
        result = await session.read_resource(uri)
        if hasattr(result, 'contents') and result.contents:
            return result.contents[0].text
        return ""


# ──────────────────────────────────────────────────────────────
# Public async helpers
# ──────────────────────────────────────────────────────────────

async def mcp_validate_sql(sql: str) -> Dict[str, Any]:
    return await MCPClientService.call_tool("validate_sql", {"sql": sql})

async def mcp_run_query(sql: str) -> Dict[str, Any]:
    return await MCPClientService.call_tool("run_readonly_query", {"sql": sql})

async def mcp_get_metric(metric_name: str, group_by: Optional[str] = None) -> Dict[str, Any]:
    args: Dict[str, Any] = {"metric_name": metric_name}
    if group_by:
        args["group_by"] = group_by
    return await MCPClientService.call_tool("get_metric_value", args)

async def mcp_suggest_viz(columns: List[str], row_count: int) -> Dict[str, Any]:
    return await MCPClientService.call_tool("suggest_visualization", {
        "columns": columns,
        "row_count": row_count,
    })
