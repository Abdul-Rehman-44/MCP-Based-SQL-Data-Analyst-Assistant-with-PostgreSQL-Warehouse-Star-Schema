"""Read-only access to the MCP audit log (logs/query_audit.jsonl).

Exposes /api/audit/recent and /api/audit/summary for the evaluation dashboard,
the report appendix, and quick demo screenshots. The MCP server writes audit
records as JSON-lines after every validation / execution. We never write to it
from here — this is observation only.
"""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

from fastapi import APIRouter, Query

router = APIRouter(tags=["Audit"])

_AUDIT_FILE = Path(__file__).resolve().parents[3] / "logs" / "query_audit.jsonl"


def _load_records(limit: int = 200) -> list[dict]:
    if not _AUDIT_FILE.exists():
        return []
    try:
        # Tail the last `limit*2` lines, then parse leniently and return the
        # last `limit` parseable records (newest first).
        with _AUDIT_FILE.open("r", encoding="utf-8", errors="replace") as fh:
            lines = fh.readlines()
    except Exception:
        return []
    parsed: list[dict] = []
    for line in lines[-(limit * 2):]:
        line = line.strip()
        if not line:
            continue
        try:
            parsed.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    parsed.reverse()
    return parsed[:limit]


@router.get("/api/audit/recent")
async def audit_recent(limit: int = Query(50, ge=1, le=500)):
    """Return the most recent audit entries (JSONL tail)."""
    records = _load_records(limit=limit)
    return {
        "status": "success",
        "path": str(_AUDIT_FILE),
        "count": len(records),
        "records": records,
    }


@router.get("/api/audit/summary")
async def audit_summary(limit: int = Query(500, ge=1, le=5000)):
    """Aggregate counts over the tail of the audit log."""
    records = _load_records(limit=limit)
    by_tool: Counter = Counter()
    by_status: Counter = Counter()
    blocked = 0
    executed = 0
    total_exec_ms = 0.0
    exec_samples = 0
    for r in records:
        by_tool[r.get("tool", "?")] += 1
        by_status[r.get("status", "?")] += 1
        if r.get("status") == "blocked" or r.get("valid") is False:
            blocked += 1
        if r.get("status") == "executed":
            executed += 1
            ems = r.get("exec_ms")
            if isinstance(ems, (int, float)):
                total_exec_ms += float(ems)
                exec_samples += 1
    avg_exec_ms = round(total_exec_ms / exec_samples, 2) if exec_samples else None
    return {
        "status": "success",
        "sample_size": len(records),
        "by_tool": dict(by_tool),
        "by_status": dict(by_status),
        "blocked": blocked,
        "executed": executed,
        "avg_exec_ms_executed": avg_exec_ms,
    }
