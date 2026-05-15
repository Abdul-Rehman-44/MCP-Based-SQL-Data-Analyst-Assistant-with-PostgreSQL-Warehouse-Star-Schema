from fastapi import APIRouter, HTTPException
from ..services.mcp_client import mcp_validate_sql, mcp_run_query
from ..services.assistant_service import answer_question

router = APIRouter(tags=["Query"])

@router.post("/api/query/validate")
async def query_validate(request: dict[str, str]):
    sql = request.get("sql", "").strip()
    result = await mcp_validate_sql(sql)
    return {"status": "success", **result}

@router.post("/api/query/execute")
async def query_execute(request: dict[str, str]):
    sql = request.get("sql", "").strip()
    result = await mcp_run_query(sql)
    if "error" in result:
        return {"status": "error", "detail": result["error"]}
    return {"status": "success", **result}

@router.post("/api/query/ask")
async def query_ask(request: dict):
    question = (request.get("question") or "").strip()
    role = request.get("role")
    conversation_context = request.get("conversation_context")
    if not question:
        raise HTTPException(status_code=400, detail="Question is required")

    try:
        # Note: answer_question still uses the custom rule-based generator for now,
        # but the execution part in answer_question should also be updated to use MCP.
        result = await answer_question(question, role, conversation_context=conversation_context)

        if result.get("status") == "error":
            detail = result.get("detail")
            if not detail:
                detail = "The query could not be executed. Check database connectivity and MCP logs."
            return {"status": "error", "detail": str(detail)}

        # If the result includes SQL, let's make sure it's validated by MCP
        if "sql" in result:
            try:
                mcp_val = await mcp_validate_sql(result["sql"])
                result["mcp_validated"] = mcp_val.get("valid", False)
            except Exception as exc:
                # Do not fail the whole ask flow if MCP client hiccups after a successful run
                result["mcp_validated"] = False
                result["mcp_validation_note"] = str(exc)

        return {"status": "success", **result}
    except ValueError as exc:
        return {"status": "error", "detail": str(exc)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
