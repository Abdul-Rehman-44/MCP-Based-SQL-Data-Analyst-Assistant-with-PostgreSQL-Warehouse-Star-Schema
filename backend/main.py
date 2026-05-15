"""Backend entrypoint for the structured FastAPI app."""

from app.main import app


if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.getenv("API_PORT", 8001))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=False)
