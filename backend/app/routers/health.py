from datetime import datetime

from fastapi import APIRouter
import psycopg2.extras

from ..core.database import get_db_connection

router = APIRouter(tags=["Health"])


@router.get("/api/health")
async def health():
    try:
        conn = get_db_connection()
        conn.close()
        return {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "database": "connected",
        }
    except Exception as exc:
        return {
            "status": "unhealthy",
            "error": str(exc),
        }


@router.get("/api/health/data")
async def data_health():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    try:
        cur.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM retail_dw.fact_sales_line) AS sales_rows,
                (SELECT COUNT(*) FROM retail_dw.fact_returns) AS return_rows,
                (SELECT COUNT(*) FROM retail_dw.dim_store) AS store_rows,
                (SELECT COUNT(*) FROM retail_dw.dim_customer) AS customer_rows,
                (SELECT COUNT(*) FROM retail_dw.dim_product) AS product_rows
            """
        )
        counts = dict(cur.fetchone() or {})

        cur.execute(
            """
            SELECT
                COUNT(DISTINCT f.store_key) AS distinct_store_keys_in_sales,
                COUNT(DISTINCT f.customer_key) AS distinct_customer_keys_in_sales,
                COUNT(DISTINCT f.product_key) AS distinct_product_keys_in_sales,
                COUNT(DISTINCT s.region) AS distinct_regions_in_sales
            FROM retail_dw.fact_sales_line f
            JOIN retail_dw.dim_store s ON f.store_key = s.store_key
            """
        )
        coverage = dict(cur.fetchone() or {})

        cur.execute(
            """
            SELECT
                s.region,
                COUNT(*) AS sales_rows
            FROM retail_dw.fact_sales_line f
            JOIN retail_dw.dim_store s ON f.store_key = s.store_key
            GROUP BY s.region
            ORDER BY sales_rows DESC
            LIMIT 10
            """
        )
        top_regions = [dict(row) for row in cur.fetchall()]

        warnings = []
        if coverage.get("distinct_store_keys_in_sales", 0) <= 1:
            warnings.append("fact_sales_line has sales for one or fewer store_key values")
        if coverage.get("distinct_customer_keys_in_sales", 0) <= 1:
            warnings.append("fact_sales_line has sales for one or fewer customer_key values")
        if coverage.get("distinct_product_keys_in_sales", 0) <= 1:
            warnings.append("fact_sales_line has sales for one or fewer product_key values")
        if coverage.get("distinct_regions_in_sales", 0) <= 1:
            warnings.append("fact_sales_line maps to one or fewer regions")

        return {
            "status": "healthy" if not warnings else "degraded",
            "timestamp": datetime.now().isoformat(),
            "database": "connected",
            "counts": counts,
            "coverage": coverage,
            "top_regions_by_sales_rows": top_regions,
            "warnings": warnings,
        }
    except Exception as exc:
        return {
            "status": "unhealthy",
            "timestamp": datetime.now().isoformat(),
            "error": str(exc),
        }
    finally:
        cur.close()
        conn.close()
