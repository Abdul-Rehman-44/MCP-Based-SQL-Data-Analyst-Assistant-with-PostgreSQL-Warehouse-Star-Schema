import asyncio
import sys
import os

# Add app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.assistant_service import answer_question

questions = [
    "What is the total net sales and profit for the entire company?",
    "Show me the monthly trend of net sales for the year 2024.",
    "Which are the top 5 stores by total revenue?",
    "Rank all product categories by units sold.",
    "What is the total count of returns and refund amount by category?",
    "Compare the net sales across different regions.",
    "What is the average order value for each loyalty tier?",
    "How much revenue did we generate in the last 30 days?",
    "Show me the top 10 most profitable products.",
    "Which payment method is most frequently used by customers?"
]

async def verify():
    for q in questions:
        print(f"\n--- Verifying: {q} ---")
        try:
            res = await answer_question(q)
            print(f"Status: SUCCESS")
            print(f"SQL: {res.get('sql')[:100]}...")
            print(f"Rows: {res.get('row_count')}")
        except Exception as e:
            print(f"Status: FAILED - {e}")

if __name__ == "__main__":
    asyncio.run(verify())
