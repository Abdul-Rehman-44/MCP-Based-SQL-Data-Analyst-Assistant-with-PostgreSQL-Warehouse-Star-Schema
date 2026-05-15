from fastapi import HTTPException

from ..core.config import ALLOWED_TABLES
from ..core.database import get_db_connection


def get_schema():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT
                t.table_name,
                c.column_name,
                c.data_type,
                c.is_nullable
            FROM information_schema.tables t
            JOIN information_schema.columns c
                ON t.table_name = c.table_name
                AND t.table_schema = c.table_schema
            WHERE t.table_schema = 'retail_dw'
            ORDER BY t.table_name, c.ordinal_position;
            """
        )
        rows = cur.fetchall()

        schema = {}
        for table, column, dtype, nullable in rows:
            schema.setdefault(table, []).append(
                {
                    "name": column,
                    "type": dtype,
                    "nullable": nullable == "YES",
                }
            )

        return schema
    finally:
        cur.close()
        conn.close()


def get_business_context():
    return {
        "company": "Retail Analytics Company",
        "currency": "PKR",
        "regions": ["Punjab", "Sindh", "Capital", "KPK", "Balochistan"],
        "stores": [
            "Lahore Emporium",
            "Karachi Clifton",
            "Islamabad Blue Area",
            "Peshawar Saddar",
            "Quetta Cantt",
            "Faisalabad D-Ground",
            "Multan Gulgasht",
            "Hyderabad Latifabad",
            "Rawalpindi Saddar",
            "Sialkot Cantt",
        ],
        "categories": [
            "Electronics",
            "Home & Kitchen",
            "Fashion",
            "Health & Beauty",
            "Sports & Outdoors",
            "Books & Stationery",
            "Toys & Games",
            "Automotive",
            "Grocery",
            "Office & Industrial",
        ],
        "loyalty_tiers": ["Bronze", "Silver", "Gold", "Platinum"],
    }


def get_table_info(table_name: str):
    if table_name not in ALLOWED_TABLES:
        raise HTTPException(status_code=400, detail=f"Table not allowed: {table_name}")

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(f"SELECT COUNT(*) FROM retail_dw.{table_name};")
        total_rows = cur.fetchone()[0]

        cur.execute(
            """
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'retail_dw' AND table_name = %s
            ORDER BY ordinal_position;
            """,
            (table_name,),
        )
        columns = [
            {"name": name, "type": dtype, "nullable": nullable == "YES"}
            for name, dtype, nullable in cur.fetchall()
        ]

        cur.execute(f"SELECT * FROM retail_dw.{table_name} LIMIT 5;")
        sample_columns = [desc[0] for desc in cur.description]
        sample_rows = cur.fetchall()

        return {
            "table": table_name,
            "total_rows": total_rows,
            "columns": columns,
            "sample": {
                "columns": sample_columns,
                "rows": [list(row) for row in sample_rows],
            },
        }
    finally:
        cur.close()
        conn.close()


def get_dashboard_summary():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SET search_path TO retail_dw;")
        
        cur.execute("SELECT COUNT(*) FROM fact_sales_line;")
        sales_rows = cur.fetchone()[0]
        
        cur.execute("SELECT COUNT(*) FROM dim_store;")
        store_count = cur.fetchone()[0]
        
        cur.execute("SELECT COUNT(*) FROM dim_product;")
        product_count = cur.fetchone()[0]
        
        cur.execute("SELECT COUNT(*) FROM dim_customer;")
        customer_count = cur.fetchone()[0]
        
        # Monthly Revenue (Last 6 months of data available)
        cur.execute("""
            SELECT d.month_name, SUM(f.net_sales_amount) as revenue
            FROM fact_sales_line f
            JOIN dim_date d ON f.date_key = d.date_key
            GROUP BY d.month_name, d.month_number, d.year_number
            ORDER BY d.year_number, d.month_number
            LIMIT 12;
        """)
        monthly_revenue = [{"month": row[0][:3], "revenue": float(row[1])} for row in cur.fetchall()]
        
        # Top Categories
        cur.execute("""
            SELECT p.category_name, SUM(f.net_sales_amount) as revenue
            FROM fact_sales_line f
            JOIN dim_product p ON f.product_key = p.product_key
            GROUP BY p.category_name
            ORDER BY revenue DESC
            LIMIT 4;
        """)
        top_categories = [{"product": row[0], "revenue": float(row[1])} for row in cur.fetchall()]
        
        return {
            "summary": {
                "sales_rows": sales_rows,
                "store_count": store_count,
                "product_count": product_count,
                "customer_count": customer_count,
            },
            "charts": {
                "monthly_revenue": monthly_revenue,
                "top_categories": top_categories
            }
        }
    finally:
        cur.close()
        conn.close()
