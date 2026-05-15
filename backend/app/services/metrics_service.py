import psycopg2.extras
from fastapi import HTTPException

from ..core.config import MAX_QUERY_LIMIT, QUERY_TIMEOUT_SECONDS
from ..core.database import get_db_connection
from .semantic import load_semantic_model

METRIC_SQL_MAP = {
    "gross_sales": "SUM(f.gross_sales_amount)",
    "net_sales": "SUM(f.net_sales_amount)",
    "total_discount": "SUM(f.discount_amount)",
    "total_cost": "SUM(f.cost_amount)",
    "profit": "SUM(f.profit_amount)",
    "profit_margin_pct": "ROUND(SUM(f.profit_amount) / NULLIF(SUM(f.net_sales_amount), 0) * 100, 2)",
    "units_sold": "SUM(f.quantity_sold)",
    "order_count": "COUNT(DISTINCT f.order_id)",
    "average_order_value": "ROUND(SUM(f.net_sales_amount) / NULLIF(COUNT(DISTINCT f.order_id), 0), 2)",
    "average_selling_price": "ROUND(SUM(f.net_sales_amount) / NULLIF(SUM(f.quantity_sold), 0), 2)",
    "tax_collected": "SUM(f.tax_amount)",
    "return_count": "COUNT(r.return_id)",
    "refund_amount": "SUM(r.refund_amount)",
}

GROUP_BY_MAP = {
    "store": {
        "sales": "s.store_name",
        "returns": "s.store_name",
        "joins": [
            "JOIN retail_dw.dim_store s ON src.store_key = s.store_key",
        ],
    },
    "category": {
        "sales": "p.category_name",
        "returns": "p.category_name",
        "joins": [
            "JOIN retail_dw.dim_product p ON src.product_key = p.product_key",
        ],
    },
    "region": {
        "sales": "s.region",
        "returns": "s.region",
        "joins": [
            "JOIN retail_dw.dim_store s ON src.store_key = s.store_key",
        ],
    },
    "customer": {
        "sales": "c.full_name",
        "returns": "c.full_name",
        "joins": [
            "JOIN retail_dw.dim_customer c ON src.customer_key = c.customer_key",
        ],
    },
    "month": {
        "sales": "TO_CHAR(d.full_date, 'YYYY-MM')",
        "returns": "TO_CHAR(d.full_date, 'YYYY-MM')",
        "joins": [
            "JOIN retail_dw.dim_date d ON src.date_key = d.date_key",
        ],
        "order_expr": "MIN(d.full_date)",
    },
}


def list_metrics():
    model = load_semantic_model()
    metrics = model.get("metrics", {})

    metric_list = [
        {
            "name": name,
            "description": info.get("description", ""),
            "format": info.get("format", "string"),
            "synonyms": info.get("synonyms", []),
        }
        for name, info in metrics.items()
    ]

    return metric_list


def get_metric_value(metric: str, group_by: str | None = None, limit: int = 10):
    if metric not in METRIC_SQL_MAP:
        raise HTTPException(status_code=400, detail=f"Unknown metric: {metric}")

    limit = max(1, min(limit, MAX_QUERY_LIMIT))
    metric_expr = METRIC_SQL_MAP[metric]
    source = "r" if metric in {"return_count", "refund_amount"} else "f"
    metric_alias = metric

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    try:
        cur.execute(f"SET statement_timeout = '{QUERY_TIMEOUT_SECONDS * 1000}';")
        cur.execute("SET search_path TO retail_dw;")

        if group_by:
            if group_by not in GROUP_BY_MAP:
                raise HTTPException(status_code=400, detail=f"Unknown group_by: {group_by}")

            group_config = GROUP_BY_MAP[group_by]
            group_expr = group_config["returns" if source == "r" else "sales"]
            joins = "\n                ".join(group_config["joins"])

            base_table = "fact_returns r" if source == "r" else "fact_sales_line f"
            source_alias = "r" if source == "r" else "f"
            order_clause = "ORDER BY 1 ASC" if group_by == "month" else "ORDER BY 2 DESC"

            sql = f"""
                SELECT {group_expr} AS group_value, {metric_expr} AS {metric_alias}
                FROM retail_dw.{base_table}
                {joins.replace('src', source_alias)}
                GROUP BY {group_expr}{', d.month_number, d.year_number' if group_by == 'month' else ''}
                {order_clause}
                LIMIT {limit};
            """
        else:
            base_table = "retail_dw.fact_returns r" if source == "r" else "retail_dw.fact_sales_line f"
            sql = f"SELECT {metric_expr} AS {metric_alias} FROM {base_table};"

        cur.execute(sql)
        rows = cur.fetchall()
        columns = list(rows[0].keys()) if rows else []

        return {
            "metric": metric,
            "group_by": group_by,
            "columns": columns,
            "rows": [dict(row) for row in rows],
            "row_count": len(rows),
        }
    finally:
        cur.close()
        conn.close()
