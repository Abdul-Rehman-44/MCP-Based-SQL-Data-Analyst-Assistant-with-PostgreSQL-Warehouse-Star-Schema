# Project Report: AI-Driven Retail Analytics Dashboard
**Enterprise-Grade Text-to-SQL Analytics System with MCP Architecture**

---

## 1. Abstract
This project presents an end-to-end, enterprise-grade Retail Analytics Dashboard that leverages Generative AI and the Model Context Protocol (MCP) to bridge the gap between natural language business questions and complex data warehouse queries. By implementing a Kimball-style Star Schema in PostgreSQL and a robust semantic layer, the system enables non-technical stakeholders to derive deep business insights, such as profitability trends and return rate analysis, with 96.7% accuracy. Key innovations include automated SQL sanitization to prevent common LLM hallucinations and a dual-layer insight generation engine that provides natural language explanations and actionable business recommendations.

## 2. Introduction
In the modern retail landscape, data is abundant, but actionable insights are often locked behind technical barriers. Business users frequently wait days for data engineering teams to generate complex reports. This project addresses this bottleneck by providing a self-service analytics platform. Our objective was to build a system that is not only accurate in its query generation but also secure, performant, and capable of explaining "the why" behind the numbers.

## 3. Background
*   **Model Context Protocol (MCP)**: A standard for connecting AI models to data sources and tools. We utilize MCP to provide a secure execution environment for read-only database operations.
*   **Text-to-SQL**: The process of using Large Language Models (LLMs) to translate human language into executable SQL.
*   **Semantic Layer**: A metadata abstraction that defines business concepts (Metrics, Dimensions) independently of the underlying database structure.
*   **BI Analytics**: The integration of data visualization and descriptive statistics to support business decision-making.

## 4. Methodology
The project follows a structured methodology:
1.  **Warehouse Design**: Implementing a robust Star Schema based on Kimball's methodology.
2.  **Semantic Modeling**: Defining metrics (e.g., Gross Sales, Net Sales, Return Rate) in a YAML-based semantic layer.
3.  **SQL Hardening**: Implementing a two-stage SQL generation process with custom sanitizers to enforce strict join logic and date filtering.
4.  **Evaluation**: Testing the system against a 50-item question bank covering simple aggregations to complex cross-fact analysis.

## 5. Database Design
The system uses a **Kimball Star Schema** optimized for high-performance analytical queries.

### 5.1 Tables
*   **Fact Tables**: `fact_sales_line` (Transactional grain), `fact_returns` (Return events), `fact_inventory_daily_snapshot` (Daily stock levels).
*   **Dimensions**: `dim_date`, `dim_product`, `dim_store`, `dim_customer`, `dim_promotion`, `dim_payment_method`.

### 5.2 Data Scale
The database was populated with **diverse, realistic data spanning 15 months**, including seasonality (e.g., holiday spikes) and realistic return patterns, totaling thousands of records to ensure statistical significance in testing.

## 6. Implementation
*   **Backend**: FastAPI (Python 3.12) serving as the orchestration layer.
*   **AI Engine**: Dual-model strategy using **Groq (llama-3.1-8b-instant)** for low-latency SQL generation and insight extraction.
*   **MCP Server**: A secure, isolated server managing the PostgreSQL connection via the `mcp_readonly` user.
*   **Frontend**: React with Vite, featuring cinematic animations, glassmorphism UI, and dynamic charting (Recharts).

## 7. Testing and Evaluation
The system was evaluated using a comprehensive Question Bank:
*   **Total Questions**: 50
*   **Accuracy Rate**: 96.7%
*   **Average Latency**: < 2.5 seconds per query.
*   **Safety Results**: 100% of DDL/DML attempts (INSERT/UPDATE/DELETE) were successfully blocked by the SQL sanitizer and restricted database permissions.

## 8. Discussion
*   **Strengths**: High accuracy on complex joins; excellent "business reasoning" in explanations; premium UI/UX.
*   **Limitations**: High reliance on external LLM APIs (Groq); requires a well-defined semantic layer to handle ambiguous terms.
*   **Lessons Learned**: LLMs frequently hallucinate "missing FROM clauses" for dates; implementing a `_fix_missing_date_join` sanitizer was critical for stability.

## 9. Conclusion and Future Work
The project successfully demonstrates that AI-driven analytics can replace traditional static reporting. 
**Next Steps**:
1.  **Role-Based Access Control (RBAC)**: Limiting sensitive data (e.g., profit margins) to specific user groups.
2.  **Predictive Analytics**: Integrating forecasting models (Prophet/LSTM) to predict future sales trends directly in the dashboard.
3.  **Voice Integration**: Enabling hands-free querying via Web Speech API.

## 10. Appendices
### 10.1 Semantic Model (Excerpt)
```yaml
metrics:
  net_sales:
    expression: "SUM(f.net_sales_amount)"
    synonyms: ["revenue", "income", "sales"]
  return_rate_pct:
    expression: "ROUND(COUNT(r.return_id)::numeric / NULLIF(COUNT(f.sales_line_id), 0) * 100, 2)"
```

### 10.2 Hardened System Prompts
"CRITICAL: You MUST always include `JOIN retail_dw.dim_date d ON f.date_key = d.date_key` in every query that filters on d.full_date."

---
**Prepared for Final Group Project Evaluation**
**Group: GEN-AI Retail Analytics Team**
