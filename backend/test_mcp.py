import asyncio
import sys
import os

# Add app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.mcp_client import mcp_validate_sql, mcp_run_query

async def test():
    print("Testing MCP Validation...")
    res = await mcp_validate_sql(
        "SELECT COUNT(*) AS n FROM retail_dw.fact_sales_line f "
        "JOIN retail_dw.dim_date d ON f.date_key = d.date_key WHERE d.year_number = 2025"
    )
    print(f"Validation Keys: {list(res.keys())}")
    print(f"Validation Message: {res.get('message', '').encode('ascii', 'ignore').decode('ascii')}")
    
    print("\nTesting MCP Query...")
    res = await mcp_run_query("SELECT COUNT(*) AS n FROM retail_dw.dim_store")
    print(f"Query Result Count: {res.get('row_count')}")
    print(f"Query Columns: {res.get('columns')}")

if __name__ == "__main__":
    asyncio.run(test())
