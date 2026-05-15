import logging

import psycopg2
from fastapi import HTTPException

from .config import DATABASE_CONFIG

logger = logging.getLogger(__name__)


def get_db_connection():
    """Create a PostgreSQL connection using environment-backed settings."""
    try:
        return psycopg2.connect(**DATABASE_CONFIG)
    except Exception as exc:
        logger.error("DB connection error: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))
