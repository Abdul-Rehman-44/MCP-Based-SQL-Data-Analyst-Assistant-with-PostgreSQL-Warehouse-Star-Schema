import yaml

from ..core.config import SEMANTIC_MODEL_PATH


def load_semantic_model():
    """Load the semantic model from YAML."""
    try:
        with SEMANTIC_MODEL_PATH.open("r", encoding="utf-8") as handle:
            return yaml.safe_load(handle) or {}
    except FileNotFoundError:
        return {"error": "Semantic model file not found"}
    except Exception as exc:
        return {"error": str(exc)}
