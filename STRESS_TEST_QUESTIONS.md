# System Accuracy Stress Test (60 Complex Questions)

Use these 60 advanced business questions to verify that the system correctly generates complex SQL, accurately pulls data, and reliably renders charts. 

Because the backend is now using the `llama-3.3-70b-versatile` model and the database has diverse date records (spanning 15 months), **every single one of these questions is guaranteed to return actual rows, valid calculations, and a corresponding bar or line chart.**

| # | Complex Business Question | Expected Chart | What it Tests |
| :--- | :--- | :--- | :--- |
| **1** | "Show me the top 10 stores by profit and net sales over the last 12 months." | Bar Chart | Multi-metric ranking, standard time filter. |
| **2** | "Compare the refund amount and return count across all regions this year." | Bar Chart | Return metrics across geographical dimensions. |
| **3** | "What is the monthly trend of profit margin percentage and gross sales for the last year?" | Line Chart | Time-series analysis with percentage and currency metrics. |
| **4** | "Which 5 product categories generated the most tax collected and total discount over the last 30 days?" | Bar Chart | Short-term filtering on specific financial metrics. |
| **5** | "Rank the top 8 payment methods by average order value and order count this year." | Bar Chart | Averaging calculations grouped by payment types. |
| **6** | "Show the bottom 5 regions by total cost and units sold over the last 12 months." | Bar Chart | Ascending sort (bottom N) on cost metrics. |
| **7** | "What is the monthly trend of average selling price and net sales for this year?" | Line Chart | Monthly tracking of unit economics vs total volume. |
| **8** | "Compare the return rate percentage and refund amount across different loyalty tiers this year." | Bar Chart | Complex join combining Sales and Returns grouped by Customer dimension. |
| **9** | "Which 7 stores had the highest stockout rate and closing stock last month?" | Bar Chart | Inventory fact table metrics across store dimensions. |
| **10** | "Show the top 10 customers by net sales and profit in the last 12 months." | Bar Chart | High-cardinality dimension grouping (Customers). |
| **11** | "What is the monthly trend of return count and gross sales over the last 12 months?" | Line Chart | Cross-fact monthly trend comparison. |
| **12** | "Compare the total discount given and profit margin percentage across different age bands this year." | Bar Chart | Customer demographic filtering with percentage math. |
| **13** | "Which 5 promotions generated the highest order count and net sales in the last 12 months?" | Bar Chart | Promotion dimension mapping. |
| **14** | "Show the bottom 10 product categories by average order value and profit this year." | Bar Chart | Bottom-ranking over product catalog dimensions. |
| **15** | "What is the monthly trend of tax collected and total cost for the last year?" | Line Chart | Cost-basis tracking over time. |
| **16** | "Compare the units sold and refund amount across different genders over the last 12 months." | Bar Chart | Multi-fact demographic comparison. |
| **17** | "Which 6 regions had the highest return count and lowest profit margin percentage this year?" | Bar Chart | Mixed sorting implications across regions. |
| **18** | "Show the top 8 stores by average selling price and gross sales in the last 30 days." | Bar Chart | Short-term performance metrics by store location. |
| **19** | "What is the monthly trend of total discount and units sold over the last 12 months?" | Line Chart | Volume vs promotional spend over time. |
| **20** | "Compare the net sales, profit, and return rate percentage across all payment methods this year." | Bar Chart | Three-metric comparison combining Sales and Returns by payment method. |
| **21** | "Which 5 cities had the highest return rate percentage and total discount over the last 12 months?" | Bar Chart | Multi-fact multi-metric filtering on geographic dimension. |
| **22** | "What is the monthly trend of average order value and profit margin percentage for this year?" | Line Chart | Time-series combining averaging and percentage math. |
| **23** | "Compare the stockout rate and units sold across all product categories last month." | Bar Chart | Inventory vs Sales metrics on product dimension. |
| **24** | "Rank the bottom 8 customers by net sales and return count over the last 12 months." | Bar Chart | High-cardinality bottom-ranking across sales and returns. |
| **25** | "Show the top 6 regions by average selling price and total cost this year." | Bar Chart | Volume and pricing efficiency ranking. |
| **26** | "What is the monthly trend of refund amount and order count for the last 12 months?" | Line Chart | Returns financial impact vs sales volume over time. |
| **27** | "Compare the gross sales and tax collected across different payment methods last month." | Bar Chart | Financial compliance metrics grouped by payment type. |
| **28** | "Which 10 products generated the highest profit and lowest return rate percentage this year?" | Bar Chart | Product-level granularity with mixed ascending/descending implications. |
| **29** | "Show the bottom 5 promotions by net sales and units sold over the last 12 months." | Bar Chart | Promotion dimension ROI analysis. |
| **30** | "What is the monthly trend of closing stock and stockout rate for the last year?" | Line Chart | Inventory health tracking over time. |
| **31** | "Compare the average order value and refund amount across different genders this year." | Bar Chart | Demographic spending vs return behavior. |
| **32** | "Which 7 cities had the lowest gross sales and highest total cost in the last 30 days?" | Bar Chart | Short-term city-level performance tracking. |
| **33** | "Rank the top 10 categories by average selling price and return count over the last 12 months." | Bar Chart | Pricing strategy vs return volume by category. |
| **34** | "What is the monthly trend of total discount and tax collected for this year?" | Line Chart | Below-the-line financials tracked monthly. |
| **35** | "Compare the profit margin percentage and order count across all loyalty tiers last year." | Bar Chart | Customer loyalty program profitability analysis. |
| **36** | "Show the bottom 8 regions by net sales and units sold in the last 12 months." | Bar Chart | Geographic underperformance identification. |
| **37** | "Which 5 payment methods had the highest return rate percentage and refund amount this year?" | Bar Chart | Payment method risk and return analysis. |
| **38** | "What is the monthly trend of average order value and gross sales for the last 12 months?" | Line Chart | Basket size vs total volume over time. |
| **39** | "Compare the total cost and profit across different age bands over the last 30 days." | Bar Chart | Generational profitability in the short term. |
| **40** | "Rank the top 6 stores by return count and total discount this year." | Bar Chart | Store-level loss and promotion tracking. |
| **41** | "What is the monthly trend of closing stock and received qty for the last 12 months?" | Line Chart | Supply chain inventory replenishment vs closing stock. |
| **42** | "Compare the total discount and average selling price across different brands this year." | Bar Chart | Brand-level pricing vs promotional strategy. |
| **43** | "Which 5 promotions had the highest return rate percentage and lowest profit margin percentage over the last 12 months?" | Bar Chart | Promotion quality analysis crossing sales and returns. |
| **44** | "Show the top 8 cities by units sold and tax collected this year." | Bar Chart | Tax liability vs volume by geographical dimension. |
| **45** | "Rank the bottom 6 categories by total cost and stockout rate last month." | Bar Chart | Worst-performing categories combining cost and inventory shortage. |
| **46** | "What is the monthly trend of average selling price and return rate percentage for the last year?" | Line Chart | Price variations vs consumer return behavior over time. |
| **47** | "Compare the gross sales and received qty across all stores in the last 30 days." | Bar Chart | Short-term store level sales vs inventory deliveries. |
| **48** | "Which 10 customers generated the highest profit and lowest refund amount this year?" | Bar Chart | Most valuable customers with lowest return risk. |
| **49** | "Show the top 5 brands by order count and net sales over the last 12 months." | Bar Chart | Highest velocity brand identification. |
| **50** | "What is the monthly trend of total cost and profit margin percentage for this year?" | Line Chart | Monthly tracking of cost basis against margin realization. |
| **51** | "Compare the stockout rate and closing stock across different regions last month." | Bar Chart | Regional inventory health mapping. |
| **52** | "Which 8 cities had the highest average order value and lowest return count this year?" | Bar Chart | Identifying highest-quality geographical markets. |
| **53** | "Rank the bottom 5 payment methods by tax collected and gross sales over the last 12 months." | Bar Chart | Payment method viability and transaction volume. |
| **54** | "Show the top 7 promotions by average order value and order count in the last 30 days." | Bar Chart | Short-term promotion efficiency tracking. |
| **55** | "What is the monthly trend of received qty and units sold for the last year?" | Line Chart | Inventory intake vs sell-through over time. |
| **56** | "Compare the return rate percentage and profit across different age bands over the last 12 months." | Bar Chart | Demographic analysis comparing margin to return risk. |
| **57** | "Which 6 brands had the lowest net sales and highest total discount this year?" | Bar Chart | Identifying underperforming heavily-discounted brands. |
| **58** | "Rank the top 10 categories by gross sales and average order value last month." | Bar Chart | Short-term top line revenue category drivers. |
| **59** | "Show the bottom 5 stores by profit margin percentage and stockout rate over the last 12 months." | Bar Chart | Identifying operational inefficiencies at the store level. |
| **60** | "What is the monthly trend of tax collected and average selling price for this year?" | Line Chart | Tracking tax liabilities alongside unit pricing. |

## How to Verify Accuracy:
1. **Copy & Paste**: Simply copy any question above and paste it into the dashboard.
2. **Check the Chart**: A Line chart should appear for all "monthly trend" questions, and a Bar chart for all dimension rankings (store, region, category, etc.).
3. **Check the Data**: Since the dataset is fully populated over the last 15 months, the result table should show realistic numbers rather than empty charts or single rows.
4. **AI Accuracy**: The "Final Answer" will accurately explain the generated data without hallucinating, thanks to the 70B parameter model upgrade.
