# FastAPI Backend - Retail Data Analyst

## Setup Instructions

### Prerequisites
- Python 3.8+
- PostgreSQL database with retail_dw schema
- pip package manager

### Installation

1. **Create virtual environment**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. **Install dependencies**
```bash
pip install -r requirements.txt
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. **Run server**
```bash
python main.py
```

Server will start at `http://localhost:8000`

### API Documentation
- Interactive Docs: http://localhost:8000/docs
- Alternative Docs: http://localhost:8000/redoc

### Available Endpoints

#### Health Check
- `GET /api/health` - Check API status

#### Schema & Metadata
- `GET /api/schema/tables` - Database tables and columns
- `GET /api/semantic/model` - Business definitions
- `GET /api/business/context` - Business metadata

#### Query Execution
- `POST /api/query/validate` - Validate SQL
- `POST /api/query/execute` - Execute SQL query

#### Metrics
- `GET /api/metrics/list` - Available metrics
- `GET /api/metrics/value` - Calculate metric

#### Table Information
- `GET /api/table/{name}/info` - Table details

### Configuration

Edit `main.py` to configure:
- Database connection details
- CORS allowed origins
- Query timeout (currently 10 seconds)
- Row limit (currently 1000 rows)
