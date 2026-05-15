import asyncio
import sys
import os

# Add app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.assistant_service import answer_question

questions = [
    "Which stores have the highest stockout rate in their inventory?",
    "What is the return rate for each product category?",
    "Show me the top 5 product subcategories with the highest refund amounts."
]

async def verify():
    for q in questions:
        print(f"\n--- Verifying: {q} ---")
        try:
            res = await answer_question(q)
            print(f"Status: SUCCESS")
            print(f"SQL: {res.get('sql')[:150]}...")
            print(f"Rows: {res.get('row_count')}")
        except Exception as e:
            print(f"Status: FAILED - {e}")

if __name__ == "__main__":
    asyncio.run(verify())
