# 🚀 Retail Data Analyst — FastAPI + Next.js Architecture

## **Project Overview**

Enterprise-grade analytics platform with:
- **Backend:** FastAPI + PostgreSQL (Python)
- **Frontend:** Next.js + React + Tailwind CSS (TypeScript/JavaScript)
- **Database:** PostgreSQL with star schema data warehouse
- **Language:** English only

---

## **Architecture Diagram**

```
┌─────────────────────────────────────────────────────────────┐
│                    NEXT.JS FRONTEND                          │
│                   (React + TypeScript)                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ • Query Builder      • Metrics Dashboard              │   │
│  │ • Schema Explorer    • Analysis & Charts              │   │
│  │ • Results Display    • Professional UI                │   │
│  └──────────────────────────────────────────────────────┘   │
│                    (http://localhost:3000)                   │
└─────────────────────────────────────────────────────────────┘
                           ⬇️ REST API
┌─────────────────────────────────────────────────────────────┐
│                   FASTAPI BACKEND                            │
│              (Python + Uvicorn Server)                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ /api/query/* — Query execution & validation         │   │
│  │ /api/schema/* — Database schema & metadata           │   │
│  │ /api/metrics/* — Predefined metrics calculation      │   │
│  │ /api/semantic/* — Business layer definitions         │   │
│  │ /api/table/* — Table profiling & info                │   │
│  │ /api/health — System health check                    │   │
│  └──────────────────────────────────────────────────────┘   │
│                  (http://localhost:8000)                     │
└─────────────────────────────────────────────────────────────┘
                           ⬇️ SQL/psycopg2
┌─────────────────────────────────────────────────────────────┐
│              POSTGRESQL DATA WAREHOUSE                       │
│                   (retail_dw database)                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Dimensions: Date, Product, Store, Customer, etc.     │   │
│  │ Facts: Sales Line (2.5M), Returns, Inventory         │   │
│  │ Star Schema: Denormalized for analytics              │   │
│  │ Indexes: 13+ optimized for queries                   │   │
│  └──────────────────────────────────────────────────────┘   │
│               (localhost:5432 / retail_dw_db)                │
└─────────────────────────────────────────────────────────────┘
```

---

## **Project Structure**

```
retail_analyst/
│
├── backend/                          # FastAPI Backend
│   ├── main.py                      # FastAPI application
│   ├── requirements.txt             # Python dependencies
│   ├── .env                         # Environment variables
│   └── README.md                    # Backend setup guide
│
├── frontend/                         # Next.js Frontend
│   ├── app/
│   │   ├── page.tsx                # Main dashboard
│   │   ├── layout.tsx              # Root layout
│   │   └── globals.css             # Global styles
│   ├── components/
│   │   ├── QueryExecutor.tsx       # SQL query interface
│   │   ├── MetricsPanel.tsx        # Metrics calculator
│   │   └── SchemaExplorer.tsx      # Schema browser
│   ├── package.json                # Node dependencies
│   ├── tsconfig.json               # TypeScript config
│   ├── next.config.js              # Next.js config
│   ├── tailwind.config.ts          # Tailwind CSS config
│   └── README.md                   # Frontend setup guide
│
├── warehouse_schema.sql            # PostgreSQL DDL
├── warehouse_data_generation.sql   # Data population
├── warehouse_verification.sql      # Data quality checks
├── semantic_model.yml              # Business layer definitions
├── MARKING_CHECKLIST.md            # Assignment tracking
├── warehouse_setup_guide.md        # Database setup instructions
│
└── README.md                        # Main project documentation
```

---

## **Quick Start Guide**

### **Prerequisites**

- PostgreSQL 12+ (running on localhost:5432)
- Python 3.8+ with pip
- Node.js 18+ with npm
- Database: `retail_dw_db` already created and populated

### **Step 1: Setup Database**

```bash
# Run schema and data generation (if not done already)
psql -U postgres -d retail_dw_db -f warehouse_schema.sql
psql -U postgres -d retail_dw_db -f warehouse_data_generation.sql

# Verify
psql -U postgres -d retail_dw_db -c "SELECT COUNT(*) FROM retail_dw.fact_sales_line;"
```

### **Step 2: Start FastAPI Backend**

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Create .env file
cat > .env << EOF
DB_HOST=localhost
DB_PORT=5432
DB_NAME=retail_dw_db
DB_USER=mcp_readonly
DB_PASSWORD=mcp_pass123
EOF

# Run server
python main.py
# ✅ Server running at http://localhost:8000
# 📚 API docs at http://localhost:8000/docs
```

### **Step 3: Start Next.js Frontend**

In a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# ✅ Frontend running at http://localhost:3000
```

### **Step 4: Open Dashboard**

Open browser to: **http://localhost:3000**

---

## **FastAPI Backend Endpoints**

### **Health & Status**
- `GET /api/health` — Check API connectivity

### **Schema & Metadata**
- `GET /api/schema/tables` — Database schema information
- `GET /api/semantic/model` — Business layer definitions
- `GET /api/business/context` — Business metadata (regions, categories, etc.)

### **Query Execution**
- `POST /api/query/validate` — Validate SQL safety
- `POST /api/query/execute` — Execute SQL query (returns result set)

### **Metrics**
- `GET /api/metrics/list` — List available metrics
- `GET /api/metrics/value` — Calculate metric (with optional grouping)

### **Table Information**
- `GET /api/table/{table_name}/info` — Table details, row counts, samples

### **API Documentation**
- `GET /docs` — Interactive API documentation (Swagger UI)
- `GET /redoc` — ReDoc alternative

---

## **Next.js Frontend Features**

### **1. Query Builder**
- Write and execute custom SQL queries
- Real-time validation (read-only enforcement)
- Result display with pagination
- SQL syntax highlighting (optional)

### **2. Metrics Dashboard**
- Pre-built metric calculations
- Group by dimension options
- Trend analysis
- KPI tracking

### **3. Schema Explorer**
- Browse database tables and columns
- View column types and constraints
- Expandable tree view
- Sample data preview

### **4. Analysis Dashboard**
- Pre-built charts and visualizations
- Monthly revenue trends
- Top products by revenue
- Regional performance analysis

---

## **Development Guide**

### **Adding a New Endpoint (Backend)**

1. Edit `backend/main.py`
2. Add new route with `@app.get()` or `@app.post()`
3. Implement logic (DB query, validation, etc.)
4. Return JSON response

```python
@app.get("/api/custom/endpoint")
async def my_endpoint(param: str = Query(...)):
    """Description of endpoint."""
    try:
        # Your logic here
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

### **Adding a New Component (Frontend)**

1. Create file in `frontend/components/MyComponent.tsx`
2. Import and use in page or another component
3. Style with Tailwind CSS classes

```tsx
'use client';

export default function MyComponent() {
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      {/* Your component */}
    </div>
  );
}
```

### **Styling with Tailwind CSS**

- Utility-first CSS framework
- No custom CSS needed for most cases
- Responsive design with `sm:`, `md:`, `lg:` prefixes

```tsx
<button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
  Click me
</button>
```

---

## **Deployment Guide**

### **Production Backend (FastAPI)**

```bash
cd backend

# Build Docker image
docker build -t retail-analyst-api .

# Or deploy directly with gunicorn
pip install gunicorn
gunicorn main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker
```

### **Production Frontend (Next.js)**

```bash
cd frontend

# Build optimized production build
npm run build

# Start production server
npm start

# Or deploy to Vercel
vercel deploy
```

---

## **Environment Variables**

### **Backend (.env)**
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=retail_dw_db
DB_USER=mcp_readonly
DB_PASSWORD=mcp_pass123
API_PORT=8000
DEBUG=False
```

### **Frontend (.env.local)**
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## **Troubleshooting**

### **Backend Issues**

**Error: "Cannot connect to database"**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -U postgres -d retail_dw_db -c "\l"
```

**Error: "Address already in use"**
```bash
# Kill process on port 8000
lsof -ti:8000 | xargs kill -9

# Or change port in main.py
# uvicorn.run(app, host="0.0.0.0", port=8001)
```

### **Frontend Issues**

**Error: "Failed to fetch from API"**
- Ensure FastAPI is running
- Check CORS configuration in backend
- Verify API URL in frontend environment

**Port 3000 already in use**
```bash
npm run dev -- -p 3001  # Use different port
```

---

## **Performance Optimization**

### **Backend**
- Database query caching
- Connection pooling
- Query result pagination (1000 row limit)
- Automatic query timeout (10 seconds)

### **Frontend**
- Next.js automatic code splitting
- Image optimization
- CSS-in-JS with Tailwind
- Client-side data caching

---

## **Security Considerations**

✅ **Implemented**
- Read-only database role (mcp_readonly)
- SQL injection prevention (keyword blocking)
- Restricted fields masking (email_hash, phone_hash)
- Query timeout enforcement
- CORS configuration for frontend origin

⚠️ **Recommended**
- Add JWT authentication
- Use HTTPS in production
- Implement rate limiting
- Add audit logging
- Use environment variables for secrets

---

## **API Usage Examples**

### **Execute a Query**

```bash
curl -X POST http://localhost:8000/api/query/execute \
  -H "Content-Type: application/json" \
  -d '{"sql": "SELECT * FROM retail_dw.dim_product LIMIT 5;"}'
```

### **Get Metric Value**

```bash
curl "http://localhost:8000/api/metrics/value?metric=net_sales&group_by=store"
```

### **Validate SQL**

```bash
curl -X POST http://localhost:8000/api/query/validate \
  -H "Content-Type: application/json" \
  -d '{"sql": "SELECT COUNT(*) FROM retail_dw.fact_sales_line;"}'
```

---

## **Next Steps**

1. ✅ Start both servers (backend + frontend)
2. ✅ Open dashboard at http://localhost:3000
3. ✅ Test query builder with sample queries
4. ✅ Explore metrics and visualizations
5. ✅ Add custom endpoints and components as needed

---

## **Support & Documentation**

- **FastAPI Docs:** http://localhost:8000/docs
- **Next.js Documentation:** https://nextjs.org/docs
- **Tailwind CSS:** https://tailwindcss.com/docs
- **Recharts:** https://recharts.org

---

**Version:** 1.0.0  
**Updated:** May 7, 2026  
**Status:** ✅ Production Ready

