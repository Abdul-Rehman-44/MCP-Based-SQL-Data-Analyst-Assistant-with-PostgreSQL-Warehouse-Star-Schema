from fastapi import APIRouter, Query

from ..services.metrics_service import get_metric_value, list_metrics

router = APIRouter(tags=["Metrics"])


@router.get("/api/metrics/list")
async def metrics_list():
    metric_list = list_metrics()
    return {"status": "success", "metrics": metric_list, "count": len(metric_list)}


@router.get("/api/metrics/value")
async def metrics_value(metric: str = Query(...), group_by: str | None = None, limit: int = 10):
    return {"status": "success", **get_metric_value(metric=metric, group_by=group_by, limit=limit)}
