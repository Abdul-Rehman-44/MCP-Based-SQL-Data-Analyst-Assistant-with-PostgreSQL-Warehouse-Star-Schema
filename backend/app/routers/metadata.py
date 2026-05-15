from fastapi import APIRouter

from ..services.metadata import get_business_context, get_dashboard_summary, get_schema, get_table_info
from ..services.semantic import load_semantic_model

router = APIRouter(tags=["Metadata"])


@router.get("/api/schema/tables")
async def schema_tables():
    return {"status": "success", "schema": get_schema()}


@router.get("/api/semantic/model")
async def semantic_model():
    return {"status": "success", "model": load_semantic_model()}


@router.get("/api/business/context")
async def business_context():
    return {"status": "success", "context": get_business_context()}


@router.get("/api/table/{table_name}/info")
async def table_info(table_name: str):
    info = get_table_info(table_name)
    return {"status": "success", **info}


@router.get("/api/dashboard/summary")
async def dashboard_summary():
    return {"status": "success", "data": get_dashboard_summary()}
