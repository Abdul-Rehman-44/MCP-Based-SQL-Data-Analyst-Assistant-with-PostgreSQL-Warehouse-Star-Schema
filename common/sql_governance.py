"""
Shared read-only SQL validation for MCP server and FastAPI.
Aligned with semantic_model.yml safety rules.
"""

from __future__ import annotations

import re
from typing import Tuple

FORBIDDEN_KEYWORDS = [
    "insert",
    "update",
    "delete",
    "drop",
    "alter",
    "truncate",
    "create",
    "copy",
    "grant",
    "revoke",
    "exec",
    "execute",
    "pg_sleep",
    "pg_read_file",
    "vacuum",
    "analyze",
    "call",
]

RESTRICTED_FIELDS = ["email_hash", "phone_hash"]


def _normalize(sql: str) -> str:
    return sql.strip().lower()


def check_sales_line_time_scope(sql_lower: str) -> Tuple[bool, str]:
    """
    If query touches fact_sales_line, require explicit calendar scope
    (dim_date / full_date / date_trunc / CURRENT_DATE / etc.).
    """
    compact = re.sub(r"\s+", " ", sql_lower)
    if "fact_sales_line" not in compact:
        return True, ""
    time_evidence = (
        "dim_date" in compact
        or "full_date" in compact
        or " date_key" in compact
        or ".date_key" in compact
        or "year_number" in compact
        or "month_number" in compact
        or "quarter_number" in compact
        or "current_date" in compact
        or "current_timestamp" in compact
        or "date_trunc(" in compact
        or "interval '" in compact
        or "between" in compact
        or "extract(" in compact
        or "to_char(" in compact
        or "max(full_date)" in compact
        or "min(full_date)" in compact
        or "now()" in compact
    )
    if time_evidence:
        return True, ""
    return (
        False,
        "Queries referencing fact_sales_line must include a time scope "
        "(e.g. join dim_date and filter on full_date / year_number, or use CURRENT_DATE / date_trunc).",
    )


def validate_readonly_sql(
    sql: str,
    *,
    require_date_filter_for_sales: bool = True,
) -> Tuple[bool, str]:
    """
    Returns (ok, message). Message is user-facing English for consistency with API.
    """
    if not sql or not sql.strip():
        return False, "SQL is empty."

    normalized = _normalize(sql)

    if not (normalized.startswith("select") or normalized.startswith("with")):
        return False, "Only SELECT or WITH queries are allowed."

    clean = normalized.rstrip(";")
    if ";" in clean:
        return False, "Multiple SQL statements are not allowed."

    if "--" in normalized or "/*" in normalized or "*/" in normalized:
        return False, "SQL comments are not allowed."

    for word in FORBIDDEN_KEYWORDS:
        if re.search(rf"\b{re.escape(word)}\b", normalized):
            return False, f"Forbidden keyword detected: {word.upper()}"

    for field in RESTRICTED_FIELDS:
        if field in normalized:
            return False, f"Restricted field '{field}' cannot appear in queries."

    if require_date_filter_for_sales:
        ok, msg = check_sales_line_time_scope(normalized)
        if not ok:
            return False, msg

    return True, "SQL is safe for read-only execution."
