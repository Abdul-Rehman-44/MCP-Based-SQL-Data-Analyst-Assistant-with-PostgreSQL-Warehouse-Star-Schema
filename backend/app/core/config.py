from pathlib import Path
import os

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(BASE_DIR / ".env", override=True)
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    # Try parent directory if BASE_DIR/root doesn't work for some reason
    load_dotenv(BASE_DIR / "backend" / ".env", override=True)
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")

GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

DATABASE_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "5432")),
    "dbname": os.getenv("DB_NAME", "retail_dw_db"),
    "user": os.getenv("DB_USER", "mcp_readonly"),
    "password": os.getenv("DB_PASSWORD", "mcp_pass123"),
}

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:3001").split(",")
    if origin.strip()
]

API_HOST = os.getenv("API_HOST", "0.0.0.0")
API_PORT = int(os.getenv("API_PORT", "8000"))
QUERY_TIMEOUT_SECONDS = int(os.getenv("QUERY_TIMEOUT_SECONDS", "60"))
QUERY_ROW_LIMIT = int(os.getenv("QUERY_ROW_LIMIT", "1000"))
MAX_QUERY_LIMIT = int(os.getenv("MAX_QUERY_LIMIT", "10000"))
SEMANTIC_MODEL_PATH = Path(os.getenv("SEMANTIC_MODEL_PATH", "semantic_model.yml"))
if not SEMANTIC_MODEL_PATH.is_absolute():
    SEMANTIC_MODEL_PATH = BASE_DIR / SEMANTIC_MODEL_PATH

FORBIDDEN_KEYWORDS = [
    "insert", "update", "delete", "drop", "alter",
    "truncate", "create", "copy", "grant", "revoke",
    "exec", "execute", "pg_sleep", "pg_read_file",
    "vacuum", "analyze", "call",
]

RESTRICTED_FIELDS = ["email_hash", "phone_hash"]
ALLOWED_TABLES = [
    "dim_date",
    "dim_product",
    "dim_store",
    "dim_customer",
    "dim_promotion",
    "dim_payment_method",
    "fact_sales_line",
    "fact_returns",
    "fact_inventory_daily_snapshot",
]
