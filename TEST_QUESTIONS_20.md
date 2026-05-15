# 20 Comprehensive English Questions for Query Planner Testing

## Category 1: Basic Aggregations (No Grouping)

**Q1: What is the total net sales for the entire company?**
- Expected: No grouping, metric=net_sales, limit=1000
- Complexity: Simple aggregate, no dimensions

**Q2: How much total profit did we make last month?**
- Expected: No grouping, metric=profit, time_filter=last_month, limit=1000
- Complexity: Time-filtered aggregate

**Q3: What is the total refund amount across all returns?**
- Expected: No grouping, metric=refund_amount, limit=1000
- Complexity: Return metric aggregate

---

## Category 2: Single Dimension Grouping (Top/Bottom N)

**Q4: Which 5 stores have the highest net sales this month?**
- Expected: group_by=store, limit=5, metric=net_sales, time_filter=this_month
- Complexity: Store ranking with time filter

**Q5: Show me the top 10 product categories by profit margin percentage.**
- Expected: group_by=category, limit=10, metric=profit_margin_pct
- Complexity: Percentage metric ranking

**Q6: What are the bottom 3 regions by revenue last year?**
- Expected: group_by=region, limit=3, metric=net_sales, sort_direction=ASC, time_filter=last_year
- Complexity: Ascending sort (bottom N)

**Q7: Which 8 customers spent the most last month?**
- Expected: group_by=customer, limit=8, metric=net_sales, time_filter=last_month
- Complexity: Customer ranking with time filter

**Q8: Show the top 15 stores by order count this month.**
- Expected: group_by=store, limit=15, metric=order_count, time_filter=this_month
- Complexity: Count metric ranking with time filter

---

## Category 3: Time-Based Grouping (Trends)

**Q9: Show net sales by month for the entire year.**
- Expected: group_by=month, metric=net_sales, time_filter=last_year, limit=1000
- Complexity: Monthly trend analysis

**Q10: What was profit by month for the last 12 months?**
- Expected: group_by=month, metric=profit, time_filter=last_year, limit=1000
- Complexity: Profit trend over time

**Q11: Display the monthly revenue trend and calculate profit change month over month.**
- Expected: group_by=month, metrics=[net_sales, profit, profit_change], limit=1000
- Complexity: Derived metric calculation

---

## Category 4: Multi-Metric Comparisons

**Q12: Compare net sales, profit, and return count for the top 10 product categories.**
- Expected: group_by=category, limit=10, metrics=[net_sales, profit, return_count]
- Complexity: Sales + returns combined, 3 metrics

**Q13: Show gross sales, net sales, total discount, and profit by store.**
- Expected: group_by=store, metrics=[gross_sales, net_sales, total_discount, profit], limit=1000
- Complexity: 4 sales metrics comparison

**Q14: Compare average order value and average selling price by region.**
- Expected: group_by=region, metrics=[average_order_value, average_selling_price], limit=1000
- Complexity: Average metrics comparison

**Q15: Show units sold, order count, and profit margin by category.**
- Expected: group_by=category, metrics=[units_sold, order_count, profit_margin_pct], limit=1000
- Complexity: Mixed metric types (sum, count, percentage)

---

## Category 5: Complex Time + Dimension Queries

**Q16: Which 7 categories generated the highest profit in the previous month?**
- Expected: group_by=category, limit=7, metric=profit, time_filter=last_month
- Complexity: Time filter + ranking

**Q17: Compare net sales and profit for the top 12 stores in the current month.**
- Expected: group_by=store, limit=12, metrics=[net_sales, profit], time_filter=this_month
- Complexity: Multi-metric with time filter and ranking

**Q18: Show the top 20 customers by spending in the last calendar month.**
- Expected: group_by=customer, limit=20, metric=net_sales, time_filter=last_month
- Complexity: Explicit time reference + ranking

---

## Category 6: Advanced Comparisons

**Q19: Show total cost and tax collected by store for the entire period.**
- Expected: group_by=store, metrics=[total_cost, tax_collected], limit=1000
- Complexity: Financial metrics

**Q20: Compare all sales metrics (gross sales, net sales, discount, profit) and return metrics for the top 5 regions.**
- Expected: group_by=region, limit=5, metrics=[gross_sales, net_sales, total_discount, profit, return_count, refund_amount]
- Complexity: Maximum complexity - all dimensions + all metrics

---

## Testing Guidelines

### How to Evaluate:
1. **GROUP_BY Detection** ✓/✗
   - Does it detect: store, region, category, customer, month, or None?

2. **LIMIT Extraction** ✓/✗
   - Does it correctly parse "top N", "bottom N", "which N", "Rank the N", etc.?

3. **METRIC Detection** ✓/✗
   - Does it identify all requested metrics correctly?

4. **TIME FILTER Recognition** ✓/✗
   - Does it catch: "last month", "this month", "last year", "this year", "previous month", "entire year"?

5. **SORT DIRECTION** ✓/✗
   - Does it detect ASC for "bottom", "least", "lowest", "worst"?
   - Does it default to DESC for "top", "highest", "most", "best"?

6. **SQL Correctness** ✓/✗
   - Is the generated SQL syntactically valid?
   - Does it properly join dimensions?
   - Are WHERE clauses applied correctly?

### Scoring:
- **Perfect (6/6):** Generate all in frontend, confirm they produce 10 results
- **Good (5/6):** Most aspects correct, minor metric/limit issue
- **Fair (4/6):** Core logic sound, multiple issues
- **Poor (3/6 or less):** Fundamental misunderstanding

---

## Expected System Behavior

### What Should Pass (18/20):
- All basic aggregations
- Single dimension grouping
- Time-based grouping
- Most multi-metric comparisons
- Complex time + dimension combinations

### What Might Struggle (2/20):
- Q5: "profit margin percentage" → may not have "percentage" synonym
- Q19: "tax collected" → may not be in metric aliases

---

## Usage Instructions

1. Copy each question into the frontend query box
2. Record the generated SQL
3. Check if it matches the expected behavior
4. Calculate success percentage
5. Document any edge cases or errors

**Target: 85%+ accuracy on all 20 questions**

---

## 20 Advanced English Questions for Result Validation

**A1: Which 5 regions generated the highest gross sales in the previous month?**
- Expected: group_by=region, limit=5, metric=gross_sales, time_filter=last_month

**A2: Compare net sales, profit, and tax collected for the top 10 stores this month.**
- Expected: group_by=store, limit=10, metrics=[net_sales, profit, tax_collected], time_filter=this_month

**A3: Which 7 product categories had the lowest profit margin percentage last year?**
- Expected: group_by=category, limit=7, metric=profit_margin_pct, sort_direction=ASC, time_filter=last_year

**A4: Show monthly net sales and profit for the last 12 months.**
- Expected: group_by=month, metrics=[net_sales, profit], time_filter=last_year

**A5: Which 8 customers placed the highest number of orders last month?**
- Expected: group_by=customer, limit=8, metric=order_count, time_filter=last_month

**A6: Compare total cost, tax collected, and refund amount by region.**
- Expected: group_by=region, metrics=[total_cost, tax_collected, refund_amount]

**A7: Show the top 15 stores by units sold and average order value this year.**
- Expected: group_by=store, limit=15, metrics=[units_sold, average_order_value], time_filter=this_year

**A8: Which 10 categories had the highest refund amount in the previous month?**
- Expected: group_by=category, limit=10, metric=refund_amount, time_filter=last_month

**A9: Compare gross sales and net sales for the bottom 5 regions this year.**
- Expected: group_by=region, limit=5, metrics=[gross_sales, net_sales], sort_direction=ASC, time_filter=this_year

**A10: What was the profit change month over month for the current year?**
- Expected: group_by=month, metric=profit_change, time_filter=this_year

**A11: Show return count and refund amount for the top 12 stores last month.**
- Expected: group_by=store, limit=12, metrics=[return_count, refund_amount], time_filter=last_month

**A12: Which 6 product categories generated the most net sales and profit in the current month?**
- Expected: group_by=category, limit=6, metrics=[net_sales, profit], time_filter=this_month

**A13: Compare total discount and profit margin by region for the last year.**
- Expected: group_by=region, metrics=[total_discount, profit_margin_pct], time_filter=last_year

**A14: Show the top 20 customers by spending and order count this year.**
- Expected: group_by=customer, limit=20, metrics=[net_sales, order_count], time_filter=this_year

**A15: Which 5 stores had the lowest profit last month?**
- Expected: group_by=store, limit=5, metric=profit, sort_direction=ASC, time_filter=last_month

**A16: Compare average selling price and units sold for the top 10 regions.**
- Expected: group_by=region, limit=10, metrics=[average_selling_price, units_sold]

**A17: Show gross sales, net sales, profit, and tax collected by category.**
- Expected: group_by=category, metrics=[gross_sales, net_sales, profit, tax_collected]

**A18: Which 7 customers had the highest refund amount in the last 30 days?**
- Expected: group_by=customer, limit=7, metric=refund_amount, time_filter=last_30_days

**A19: Show monthly order count and units sold for the last quarter.**
- Expected: group_by=month, metrics=[order_count, units_sold], time_filter=qtd

**A20: Compare all sales and return metrics for the top 5 stores this month.**
- Expected: group_by=store, limit=5, metrics=[gross_sales, net_sales, total_discount, profit, return_count, refund_amount], time_filter=this_month
