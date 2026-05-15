import sys

import yaml

from .config import BASE_DIR, SEMANTIC_MODEL_PATH

if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from common.sql_governance import validate_readonly_sql  # noqa: E402


def _semantic_require_date_filter() -> bool:
    try:
        with SEMANTIC_MODEL_PATH.open("r", encoding="utf-8") as fh:
            model = yaml.safe_load(fh)
        if isinstance(model, dict) and isinstance(model.get("safety"), dict):
            return bool(model["safety"].get("require_date_filter_for_detail_queries", True))
    except OSError:
        pass
    return True


def validate_sql(sql: str) -> tuple[bool, str]:
    """Validate SQL for read-only usage (shared rules with MCP server)."""
    return validate_readonly_sql(
        sql,
        require_date_filter_for_sales=_semantic_require_date_filter(),
    )
