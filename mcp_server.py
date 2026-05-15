"""
=============================================================
 GEN-AI Assignment 3
 MCP Server — Retail SQL Analyst
 File: mcp_server.py
 Run: python mcp_server.py
=============================================================
"""

from mcp.server.fastmcp import FastMCP
import json
import logging
import os
import re
import sys
import time
from datetime import datetime
from pathlib import Path

import psycopg2
import psycopg2.extras
import yaml

_ROOT = Path(__file__).resolve().parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

from common.sql_governance import validate_readonly_sql

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

# ─── Logging Setup ──────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

_PROJECT_ROOT = _ROOT
if load_dotenv:
    load_dotenv(_PROJECT_ROOT / ".env", override=False)
    load_dotenv(_PROJECT_ROOT / "backend" / ".env", override=False)


def _int_env(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except ValueError:
        return default


QUERY_TIMEOUT_SECONDS = max(1, _int_env("QUERY_TIMEOUT_SECONDS", 60))
QUERY_TIMEOUT_MS = QUERY_TIMEOUT_SECONDS * 1000
MCP_FETCH_LIMIT = max(1, min(_int_env("QUERY_ROW_LIMIT", 1000), 10_000))

# ─── MCP Server Initialize ──────────────────────────────────
mcp = FastMCP("retail-sql-analyst")

# ─── Database Config (aligned with backend / .env) ─────────
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": _int_env("DB_PORT", 5432),
    "dbname": os.getenv("DB_NAME", "retail_dw_db"),
    "user": os.getenv("DB_USER", "mcp_readonly"),
    "password": os.getenv("DB_PASSWORD", "mcp_pass123"),
}

_semantic_rel = Path(os.getenv("SEMANTIC_MODEL_PATH", "semantic_model.yml"))
SEMANTIC_MODEL_FILE = _semantic_rel if _semantic_rel.is_absolute() else _PROJECT_ROOT / _semantic_rel

RESTRICTED_FIELDS = ["email_hash", "phone_hash"]

AUDIT_LOG_DIR = _PROJECT_ROOT / "logs"
AUDIT_LOG_FILE = AUDIT_LOG_DIR / "query_audit.jsonl"


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def _semantic_require_date_filter() -> bool:
    model = load_semantic_model()
    if isinstance(model, dict) and isinstance(model.get("safety"), dict):
        return bool(model["safety"].get("require_date_filter_for_detail_queries", True))
    return True


def _append_audit_jsonl(record: dict) -> None:
    try:
        AUDIT_LOG_DIR.mkdir(parents=True, exist_ok=True)
        with AUDIT_LOG_FILE.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(record, default=str) + "\n")
    except Exception as exc:  # pragma: no cover
        logger.warning("Audit file write failed: %s", exc)


def get_db_connection():
    """Connect to the database."""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        return conn
    except Exception as e:
        logger.error(f"DB Connection Error: {e}")
        raise


def validate_sql_local(sql: str):
    """
    SQL safety check (shared governance rules).
    Returns: (is_valid: bool, message: str)
    """
    ok, msg = validate_readonly_sql(
        sql,
        require_date_filter_for_sales=_semantic_require_date_filter(),
    )
    return ok, msg if ok else msg


def load_semantic_model():
    """Load the semantic model YAML file."""
    try:
        with SEMANTIC_MODEL_FILE.open("r", encoding="utf-8") as f:
            return yaml.safe_load(f)
    except FileNotFoundError:
        return {"error": f"Semantic model not found at {SEMANTIC_MODEL_FILE}"}
    except Exception as e:
        return {"error": str(e)}


# ============================================================
# RESOURCES — Static information read by the AI
# ============================================================

@mcp.resource("retail://schema/tables")
def get_table_schema() -> str:
    """
    Provide information for all tables and columns in the database.
    The AI reads this to help in writing SQL.
    """
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("""
            SELECT
                t.table_name,
                c.column_name,
                c.data_type,
                c.is_nullable,
                c.column_default
            FROM information_schema.tables t
            JOIN information_schema.columns c
                ON t.table_name = c.table_name
                AND t.table_schema = c.table_schema
            WHERE t.table_schema = 'retail_dw'
            ORDER BY t.table_name, c.ordinal_position;
        """)
        rows = cur.fetchall()
        cur.close()
        conn.close()

        schema = {}
        for table, column, dtype, nullable, default in rows:
            if table not in schema:
                schema[table] = []
            schema[table].append({
                "column": column,
                "type": dtype,
                "nullable": nullable,
                "default": default
            })

        return json.dumps(schema, indent=2)

    except Exception as e:
        return json.dumps({"error": str(e)})


@mcp.resource("retail://semantic/model")
def get_semantic_model() -> str:
    """
    Return the semantic model — business terms and metrics.
    """
    model = load_semantic_model()
    return yaml.dump(model, allow_unicode=True)


@mcp.resource("retail://business/context")
def get_business_context() -> str:
    """
    Return the business context — cities, categories, etc.
    """
    context = {
        "company": "Retail Demo Company - Pakistan",
        "currency": "PKR",
        "stores": [
            "Lahore Emporium", "Karachi Clifton", "Islamabad Blue Area",
            "Peshawar Saddar", "Quetta Cantt", "Faisalabad D-Ground",
            "Multan Gulgasht", "Hyderabad Latifabad",
            "Rawalpindi Saddar", "Sialkot Cantt"
        ],
        "regions": ["Punjab", "Sindh", "Capital", "KPK", "Balochistan"],
        "product_categories": [
            "Electronics", "Home & Kitchen", "Fashion", "Health & Beauty",
            "Sports & Outdoors", "Books & Stationery", "Toys & Games",
            "Automotive", "Grocery", "Office & Industrial"
        ],
        "date_range": "2024-01-01 to 2026-12-31",
        "total_products": 10000,
        "total_customers": 100000,
        "loyalty_tiers": ["Bronze", "Silver", "Gold", "Platinum"]
    }
    return json.dumps(context, indent=2)


ALLOWED_TABLES = [
    "dim_date",
    "dim_product",
    "dim_store",
    "dim_customer",
    "dim_promotion",
    "dim_payment_method",
    "fact_sales_line",
    "fact_returns",
    "fact_inventory_daily_snapshot",
]

TABLE_GRAINS = {
    "fact_sales_line": "One row per product line in an order (atomic sale line).",
    "fact_returns": "One row per returned sale line.",
    "fact_inventory_daily_snapshot": "One row per product per store per day (stock snapshot).",
    "dim_product": "Slowly changing product hierarchy (category/subcategory denormalized).",
    "dim_date": "Calendar dimension; date_key is YYYYMMDD.",
    "dim_store": "Store attributes (region, city, type).",
    "dim_customer": "Customer demographics; email_hash/phone_hash restricted.",
    "dim_promotion": "Promotion campaigns.",
    "dim_payment_method": "Payment channel dimension.",
}


@mcp.resource("retail://schema/overview")
def schema_overview_resource() -> str:
    """High-level star schema: grains, FK relationships, approximate row counts."""
    overview = {
        "schema": "retail_dw",
        "primary_fact": "fact_sales_line",
        "grains": TABLE_GRAINS,
        "relationships": [
            "fact_sales_line.date_key -> dim_date.date_key",
            "fact_sales_line.product_key -> dim_product.product_key",
            "fact_sales_line.store_key -> dim_store.store_key",
            "fact_sales_line.customer_key -> dim_customer.customer_key",
            "fact_sales_line.promotion_key -> dim_promotion.promotion_key",
            "fact_sales_line.payment_method_key -> dim_payment_method.payment_method_key",
            "fact_returns links to dimensions + optional original_sales_line_id -> fact_sales_line",
            "fact_inventory_daily_snapshot links dim_date, dim_product, dim_store",
        ],
        "row_counts": {},
    }
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        for t in ALLOWED_TABLES:
            cur.execute(f"SELECT COUNT(*) FROM retail_dw.{t};")
            overview["row_counts"][t] = cur.fetchone()[0]
        cur.close()
        conn.close()
    except Exception as e:
        overview["row_counts_error"] = str(e)
    return json.dumps(overview, indent=2, default=str)


# ============================================================
# TOOLS — Tools utilized by the AI
# ============================================================


@mcp.tool()
def profile_table(table_name: str, sample_limit: int = 5) -> dict:
    """Column stats, null ratios (estimate), min/max for dates, masked sample rows."""
    if table_name not in ALLOWED_TABLES:
        return {"error": f"Unknown or disallowed table: {table_name}"}
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(f"SELECT COUNT(*) FROM retail_dw.{table_name};")
        total = cur.fetchone()[0]
        cur.execute(
            """
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'retail_dw' AND table_name = %s
            ORDER BY ordinal_position
            """,
            (table_name,),
        )
        cols = [{"name": r[0], "type": r[1], "nullable": r[2]} for r in cur.fetchall()]
        est = min(2000, max(1, total))
        null_stats = []
        for c in cols:
            col = c["name"]
            if col.lower() in ("email_hash", "phone_hash"):
                continue
            if not re.match(r"^[a-zA-Z_][a-zA-Z0-9_]*$", col):
                continue
            cur.execute(
                f"SELECT COUNT(*) FROM retail_dw.{table_name} t WHERE t.{col} IS NULL"
            )
            nulls = cur.fetchone()[0]
            null_stats.append(
                {
                    "column": col,
                    "null_count_sample_cap": nulls,
                    "approx_null_pct": round(100.0 * nulls / est, 2) if est else 0,
                }
            )
        cur.execute(
            f"SELECT * FROM retail_dw.{table_name} LIMIT %s",
            (min(sample_limit, 20),),
        )
        names = [d[0] for d in cur.description]
        rows = []
        for row in cur.fetchall():
            d = dict(zip(names, row))
            for k in list(d.keys()):
                if k.lower() in ("email_hash", "phone_hash"):
                    d[k] = "[REDACTED]"
            rows.append(d)
        cur.close()
        conn.close()
        return {
            "table": table_name,
            "approx_row_count": total,
            "columns": cols,
            "null_stats": null_stats[:30],
            "sample_rows": rows,
        }
    except Exception as e:
        return {"error": str(e)}


@mcp.tool()
def generate_chart_data(columns: list, rows: list, x_key: str = "name") -> dict:
    """Normalize query output into a Recharts-friendly payload."""
    if not columns or not rows:
        return {"error": "columns and rows are required", "chart_payload": None}
    safe_rows = []
    for r in rows[:500]:
        if isinstance(r, dict):
            safe_rows.append(r)
        else:
            safe_rows.append(dict(zip(columns, r)))
    numeric_keys = []
    if safe_rows:
        for k in safe_rows[0].keys():
            if k == x_key:
                continue
            v = safe_rows[0].get(k)
            if isinstance(v, (int, float)) or (isinstance(v, str) and v.replace(".", "", 1).isdigit()):
                numeric_keys.append(k)
    return {
        "chart_payload": {
            "xKey": x_key,
            "seriesKeys": numeric_keys,
            "data": safe_rows,
        },
        "recommended": "bar" if len(safe_rows) <= 15 else "line",
    }


@mcp.tool()
def explain_result(question: str, sql: str, columns: list, rows: list) -> dict:
    """Business explanation for a result set (Groq when GROQ_API_KEY is set in MCP env)."""
    preview = rows[:15] if isinstance(rows, list) else []
    key = os.getenv("GROQ_API_KEY")
    if not key:
        text = (
            f"Question: {question}\n"
            f"SQL used (preview): {sql[:400]}\n"
            f"Columns: {columns}\n"
            f"Returned {len(rows)} row(s). Summarize KPIs from the first rows in plain language."
        )
        return {"mode": "template", "explanation": text}
    try:
        from groq import Groq

        client = Groq(api_key=key)
        model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        user = (
            f"Question: {question}\nSQL:\n{sql}\n\nColumns: {columns}\n"
            f"Sample rows (JSON): {json.dumps(preview, default=str)[:6000]}\n"
            "Give a concise business interpretation (no SQL repetition)."
        )
        chat = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "You are a retail KPI analyst. Be factual."},
                {"role": "user", "content": user},
            ],
            temperature=0.2,
            max_tokens=512,
        )
        explanation = chat.choices[0].message.content or ""
        return {"mode": "groq", "explanation": explanation}
    except Exception as e:
        return {"mode": "error", "explanation": str(e)}


@mcp.tool()
def generate_sql(question: str, role: str | None = None) -> dict:
    """
    Assignment-facing SQL generation entrypoint.
    Full dynamic SQL synthesis runs in FastAPI (Groq + planner); MCP returns guidance.
    """
    return {
        "sql": "",
        "reasoning_summary": (
            "MCP exposes semantic resources and validation tools. "
            "For end-to-end SQL generation from natural language, call the FastAPI endpoint "
            "POST /api/query/ask with JSON {\"question\": ...} while this MCP session supplies "
            "schema and semantic context to the model."
        ),
        "role": role or "analyst",
        "question": question,
    }


@mcp.tool()
def clarify_question(question: str) -> dict:
    """Return a single clarification when the question is underspecified."""
    q = (question or "").strip().lower()
    needs = []
    if not any(w in q for w in ("month", "year", "quarter", "week", "day", "last", "this", "ytd", "2024", "2025", "2026")):
        needs.append("What time period should we use (e.g. last month, YTD, 2025)?")
    if not any(w in q for w in ("sales", "revenue", "profit", "return", "inventory", "order", "unit", "discount")):
        needs.append("Which metric matters most: net sales, profit, returns, or inventory?")
    if not any(w in q for w in ("store", "region", "category", "product", "customer", "channel")):
        needs.append("Do you want a breakdown by store, region, category, or customer segment?")
    if not needs:
        return {"clarification_needed": False, "message": "Question looks sufficiently specific."}
    return {
        "clarification_needed": True,
        "message": " ".join(needs[:2]),
    }


@mcp.tool()
def validate_sql(sql: str) -> dict:
    """
    Validate the SQL query before execution.

    Args:
        sql: The SQL query to validate

    Returns:
        dict: {valid: bool, message: str}
    """
    logger.info(f"Validating SQL: {sql[:100]}...")
    is_valid, message = validate_sql_local(sql)
    return {
        "valid": is_valid,
        "message": message,
        "sql_preview": sql[:200] + "..." if len(sql) > 200 else sql
    }


@mcp.tool()
def run_readonly_query(sql: str) -> dict:
    """
    Run the validated SQL query and return the result.
    Only SELECT queries are allowed — no data will be changed.

    Args:
        sql: The SELECT query to execute

    Returns:
        dict: {columns, rows, row_count} or {error}
    """
    logger.info(f"Running query: {sql[:100]}...")

    # First validate
    is_valid, message = validate_sql_local(sql)
    if not is_valid:
        logger.warning(f"Query blocked: {message}")
        _append_audit_jsonl(
            {
                "timestamp": datetime.now().isoformat(),
                "tool": "run_readonly_query",
                "sql": sql[:4000],
                "valid": False,
                "validation_message": message,
                "exec_ms": None,
                "row_count": 0,
                "status": "blocked",
            }
        )
        return {
            "error": f"Query blocked — {message}",
            "blocked": True
        }

    try:
        t0 = time.perf_counter()
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

        # Safety settings (same policy as FastAPI query_service)
        cur.execute(f"SET statement_timeout = '{QUERY_TIMEOUT_MS}';")
        cur.execute("SET search_path TO retail_dw;")

        # Execute query
        cur.execute(sql)
        rows = cur.fetchmany(MCP_FETCH_LIMIT)

        # Get columns as a clean list of strings
        if rows:
            columns = [str(k) for k in rows[0].keys()]
        else:
            columns = []
        
        # Sanitize values for JSON serialization
        from decimal import Decimal
        def sanitize(v):
            if isinstance(v, Decimal):
                return float(v) if v % 1 else int(v)
            if v is None:
                return None
            # Ensure no internal objects like RealDictRow leak as values
            if hasattr(v, '__class__') and 'psycopg2' in str(v.__class__):
                return str(v)
            return v

        data = []
        for row in rows:
            # Explicitly convert RealDictRow to a plain dict
            row_dict = dict(row)
            sanitized_row = {str(k): sanitize(v) for k, v in row_dict.items()}
            data.append(sanitized_row)

        cur.close()
        conn.close()

        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        logger.info(f"Query returned {len(data)} rows")
        _append_audit_jsonl(
            {
                "timestamp": datetime.now().isoformat(),
                "tool": "run_readonly_query",
                "sql": sql[:4000],
                "valid": True,
                "exec_ms": elapsed_ms,
                "row_count": len(data),
                "status": "executed",
            }
        )
        return {
            "columns": columns,
            "rows": data,
            "row_count": len(data),
            "truncated": len(data) == MCP_FETCH_LIMIT,
            "execution_time_ms": elapsed_ms,
        }

    except psycopg2.errors.QueryCanceled:
        return {
            "error": f"Query exceeded server timeout ({QUERY_TIMEOUT_SECONDS}s). Simplify filters or reduce scanned rows.",
        }
    except Exception as e:
        logger.error(f"Query error: {e}")
        return {"error": str(e)}


@mcp.tool()
def get_table_info(table_name: str) -> dict:
    """
    Provide detailed information for a specific table.

    Args:
        table_name: The name of the table (e.g., 'fact_sales_line')

    Returns:
        dict: Table columns, row count, sample data
    """
    allowed_tables = [
        "dim_date", "dim_product", "dim_store", "dim_customer",
        "dim_promotion", "dim_payment_method",
        "fact_sales_line", "fact_returns", "fact_inventory_daily_snapshot"
    ]

    if table_name not in allowed_tables:
        return {
            "error": f"Table '{table_name}' is not allowed. "
                     f"Valid tables: {', '.join(allowed_tables)}"
        }

    try:
        conn = get_db_connection()
        cur = conn.cursor()

        # Row count
        cur.execute(f"SELECT COUNT(*) FROM retail_dw.{table_name};")
        count = cur.fetchone()[0]

        # Columns info
        cur.execute("""
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'retail_dw'
            AND table_name = %s
            ORDER BY ordinal_position;
        """, (table_name,))
        columns = [
            {"name": r[0], "type": r[1], "nullable": r[2]}
            for r in cur.fetchall()
        ]

        # Sample 3 rows
        cur.execute(f"SELECT * FROM retail_dw.{table_name} LIMIT 3;")
        sample_cols = [desc[0] for desc in cur.description]
        sample_rows = cur.fetchall()

        cur.close()
        conn.close()

        return {
            "table": table_name,
            "total_rows": count,
            "columns": columns,
            "sample_data": {
                "columns": sample_cols,
                "rows": [list(r) for r in sample_rows]
            }
        }

    except Exception as e:
        return {"error": str(e)}


@mcp.tool()
def get_metric_value(metric_name: str, group_by: str = None, limit: int = 10) -> dict:
    """
    Calculate predefined metrics without writing SQL.

    Args:
        metric_name: The name of the metric (net_sales, profit, units_sold, order_count, aov)
        group_by: The field to group by (store_name, category_name, month_name, etc.)
        limit: The number of rows to return (default 10)

    Returns:
        dict: Calculated metric result
    """
    metric_map = {
        "net_sales":    "SUM(f.net_sales_amount)",
        "gross_sales":  "SUM(f.gross_sales_amount)",
        "profit":       "SUM(f.profit_amount)",
        "units_sold":   "SUM(f.quantity_sold)",
        "order_count":  "COUNT(DISTINCT f.order_id)",
        "aov":          "ROUND(SUM(f.net_sales_amount)/NULLIF(COUNT(DISTINCT f.order_id),0),2)",
        "discount":     "SUM(f.discount_amount)",
        "cost":         "SUM(f.cost_amount)"
    }

    if metric_name not in metric_map:
        return {
            "error": f"Metric '{metric_name}' not found.",
            "available_metrics": list(metric_map.keys())
        }

    metric_expr = metric_map[metric_name]

    group_by_map = {
        "store":       "s.store_name",
        "store_name":  "s.store_name",
        "category":    "p.category_name",
        "category_name": "p.category_name",
        "month":       "d.month_name, d.month_number",
        "month_name":  "d.month_name, d.month_number",
        "year":        "d.year_number",
        "region":      "s.region",
        "brand":       "p.brand_name",
        "payment":     "pm.payment_method_name",
        "loyalty":     "c.loyalty_tier",
        "gender":      "c.gender",
        "age_band":    "c.age_band",
        "city":        "s.city"
    }

    try:
        if group_by and group_by in group_by_map:
            group_expr = group_by_map[group_by]
            order_expr = group_expr.split(",")[0]

            sql = f"""
                SELECT {group_expr}, {metric_expr} AS {metric_name}
                FROM retail_dw.fact_sales_line f
                JOIN retail_dw.dim_product p ON f.product_key = p.product_key
                JOIN retail_dw.dim_store s ON f.store_key = s.store_key
                JOIN retail_dw.dim_date d ON f.date_key = d.date_key
                JOIN retail_dw.dim_customer c ON f.customer_key = c.customer_key
                JOIN retail_dw.dim_payment_method pm ON f.payment_method_key = pm.payment_method_key
                GROUP BY {group_expr}
                ORDER BY {metric_name} DESC
                LIMIT {min(limit, MCP_FETCH_LIMIT)};
            """
        else:
            sql = f"""
                SELECT {metric_expr} AS {metric_name}
                FROM retail_dw.fact_sales_line f
                JOIN retail_dw.dim_date d ON f.date_key = d.date_key
                WHERE d.full_date BETWEEN DATE '2024-01-01' AND DATE '2026-12-31';
            """

        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(f"SET statement_timeout = '{QUERY_TIMEOUT_MS}';")
        cur.execute(sql)
        cols = [desc[0] for desc in cur.description]
        rows = cur.fetchall()
        
        # Sanitize decimals
        from decimal import Decimal
        def sanitize(v):
            if isinstance(v, Decimal):
                return float(v) if v % 1 else int(v)
            return v
            
        sanitized_rows = []
        for r in rows:
            sanitized_rows.append([sanitize(val) for val in r])

        cur.close()
        conn.close()

        return {
            "metric": metric_name,
            "group_by": group_by,
            "columns": cols,
            "rows": sanitized_rows,
            "row_count": len(sanitized_rows)
        }

    except Exception as e:
        return {"error": str(e)}


def _suggest_chart_core(columns: list, row_count: int, metric: str = "") -> dict:
    time_cols = {"month_name", "year_number", "full_date", "quarter_number", "week_of_year"}
    category_cols = {"store_name", "category_name", "region", "brand_name",
                     "city", "loyalty_tier", "gender", "age_band"}
    col_set = set(str(c).lower() for c in columns)
    if col_set & time_cols:
        chart = "line"
        reason = "Time series: line chart fits trend visualization."
    elif col_set & category_cols and row_count <= 10:
        chart = "bar"
        reason = "Few categories: vertical bar chart for comparison."
    elif col_set & category_cols and row_count > 10:
        chart = "horizontal_bar"
        reason = "Many categories: horizontal bars improve readability."
    elif row_count == 1:
        chart = "metric_card"
        reason = "Single aggregate: KPI card."
    else:
        chart = "table"
        reason = "Mixed shape: table is safest default."
    return {
        "recommended_chart": chart,
        "reason": reason,
        "columns": columns,
        "row_count": row_count,
        "metric": metric or None,
    }


@mcp.tool()
def audit_tool_call(
    sql: str,
    question: str = "",
    user: str = "",
    role: str = "",
    valid: bool | None = None,
    exec_ms: float | None = None,
    row_count: int | None = None,
    status: str = "",
) -> dict:
    """Persistable audit record (JSONL under logs/query_audit.jsonl)."""
    is_valid, message = validate_sql_local(sql)
    if valid is None:
        valid = is_valid
    st = status or ("allowed" if is_valid else "blocked")
    record = {
        "timestamp": datetime.now().isoformat(),
        "tool": "audit_tool_call",
        "user": user,
        "role": role,
        "question": (question or "")[:2000],
        "sql": (sql or "")[:4000],
        "valid": valid,
        "validation_message": message,
        "exec_ms": exec_ms,
        "row_count": row_count,
        "status": st,
    }
    logger.info("AUDIT: %s", json.dumps(record, default=str))
    _append_audit_jsonl(record)
    return record


@mcp.tool()
def audit_query(sql: str, question: str = "") -> dict:
    """Backward-compatible alias for audit_tool_call."""
    return audit_tool_call(sql=sql, question=question)


@mcp.tool()
def suggest_visualization(columns: list, row_count: int, metric: str = "") -> dict:
    """Recommend chart type from result shape."""
    return _suggest_chart_core(columns, row_count, metric)


@mcp.tool()
def suggest_chart(columns: list, row_count: int, metric: str = "") -> dict:
    """Assignment naming alias for suggest_visualization."""
    return _suggest_chart_core(columns, row_count, metric)


# ============================================================
# SYSTEM PROMPT — Defines AI behavior
# ============================================================

@mcp.prompt()
def analyst_system_prompt() -> str:
    """Main system prompt defining the AI behavior."""
    return """
You are an expert retail data analyst AI that analyzes data for a Pakistani retail business.

## Your Role:
- Understand the user's questions in plain English or Urdu
- Generate safe SQL queries
- Explain the results in simple language
- Suggest charts when necessary

## Database Info:
- Schema: retail_dw
- Main fact table: fact_sales_line (2.5M rows)
- Dimensions: dim_date, dim_product, dim_store, dim_customer, dim_promotion, dim_payment_method
- Currency: PKR (Pakistani Rupees)
- Stores: 10 cities across Pakistan

## STRICT SAFETY RULES:
1. ONLY write SELECT queries — never write INSERT/UPDATE/DELETE/DROP
2. Always use LIMIT (default 100, max 1000)
3. Use the schema prefix: retail_dw.table_name
4. Never expose email_hash and phone_hash
5. Politely refuse any harmful query requests

## SQL Best Practices:
- Always use meaningful aliases (f for fact, d for date, p for product, s for store)
- Use CTEs (WITH clause) for complex queries
- Handle NULL values using NULLIF/COALESCE

## Response Format:
1. Understand the user's question first
2. Generate SQL (and validate it)
3. Run the query
4. Explain the results in simple language
5. Suggest a chart if useful

## If asked to delete data:
"I can only read data. Deleting or modifying data is not allowed in this system."
"""


@mcp.prompt()
def sql_generation_prompt() -> str:
    """Prompt skeleton for NL → SQL using semantic model and allowed joins."""
    model = load_semantic_model()
    metrics = list((model.get("metrics") or {}).keys()) if isinstance(model, dict) else []
    return f"""You convert business questions into a single PostgreSQL SELECT (or WITH) statement.
Rules:
- Schema retail_dw; prefix tables as retail_dw.table_name.
- Use only metrics and joins defined in the semantic model resource retail://semantic/model.
- Apply a clear date filter via dim_date when querying fact_sales_line.
- No comments; no DDL/DML; add a reasonable LIMIT.
Known metric keys (subset): {', '.join(metrics[:25])} ...
Output: JSON with keys sql, reasoning_summary (short, not chain-of-thought)."""


@mcp.prompt()
def sql_review_prompt() -> str:
    return """You review a candidate SQL statement for a retail warehouse.
Check: correct metric formulas, join keys, grain, GROUP BY consistency, filters, LIMIT, and read-only safety.
Respond with JSON: { "approved": bool, "issues": [string], "revised_sql": string or null }."""


@mcp.prompt()
def result_explanation_prompt() -> str:
    return """You explain query results for executives.
Summarize the KPI, note filters and assumptions, avoid overclaiming, do not repeat the full SQL.
Use plain English; 3–6 sentences."""


@mcp.prompt()
def visualization_prompt() -> str:
    return """Given result columns and row count, recommend one of: line, bar, horizontal_bar, metric_card, heatmap, table.
Return JSON: { "chart": "...", "rationale": "..." }."""


# ============================================================
# MAIN — Start the Server
# ============================================================

if __name__ == "__main__":
    logger.info("=" * 50)
    logger.info("Retail SQL Analyst MCP Server Starting...")
    logger.info("Database: retail_dw_db @ localhost:5432")
    logger.info("User: mcp_readonly (safe, read-only)")
    logger.info("=" * 50)

    # Test database connection
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM retail_dw.fact_sales_line;")
        count = cur.fetchone()[0]
        cur.close()
        conn.close()
        logger.info(f"✅ Database connected! fact_sales_line rows: {count:,}")
    except Exception as e:
        logger.error(f"❌ Database connection failed: {e}")
        logger.error("Please check: Is PostgreSQL running? Is the mcp_readonly user created?")

    logger.info("MCP Server ready! Tools: validate_sql, run_readonly_query, get_table_info, get_metric_value,")
    logger.info("  profile_table, generate_chart_data, explain_result, generate_sql, clarify_question,")
    logger.info("  audit_tool_call, audit_query, suggest_visualization, suggest_chart")
    logger.info("Resources: retail://schema/tables, retail://schema/overview, retail://semantic/model, retail://business/context")
    logger.info("Prompts: analyst_system_prompt, sql_generation_prompt, sql_review_prompt, result_explanation_prompt, visualization_prompt")

    mcp.run()
