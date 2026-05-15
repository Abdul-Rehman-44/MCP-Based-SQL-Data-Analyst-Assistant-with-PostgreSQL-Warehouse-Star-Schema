import logging

import psycopg2
import psycopg2.extras
from fastapi import HTTPException

from ..core.config import QUERY_ROW_LIMIT, QUERY_TIMEOUT_SECONDS
from ..core.database import get_db_connection
from ..core.security import validate_sql

logger = logging.getLogger(__name__)


def validate_query(sql: str):
    return validate_sql(sql)


def execute_query(sql: str):
    is_valid, message = validate_sql(sql)
    if not is_valid:
        logger.warning("Query blocked: %s", message)
        raise HTTPException(status_code=400, detail=f"Query blocked: {message}")

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    try:
        cur.execute(f"SET statement_timeout = '{QUERY_TIMEOUT_SECONDS * 1000}';")
        cur.execute("SET search_path TO retail_dw;")
        cur.execute(sql)

        rows = cur.fetchmany(QUERY_ROW_LIMIT + 1)
        truncated = len(rows) > QUERY_ROW_LIMIT
        rows = rows[:QUERY_ROW_LIMIT]
        columns = list(rows[0].keys()) if rows else []
        data = [dict(row) for row in rows]

        logger.info("Query executed successfully. Rows returned: %s", len(data))

        return {
            "columns": columns,
            "rows": data,
            "row_count": len(data),
            "truncated": truncated,
        }
    except psycopg2.errors.QueryCanceled:
        raise HTTPException(status_code=408, detail="Query timeout (10 seconds)")
    except Exception as exc:
        logger.error("Query execution error: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))
    finally:
        cur.close()
        conn.close()
