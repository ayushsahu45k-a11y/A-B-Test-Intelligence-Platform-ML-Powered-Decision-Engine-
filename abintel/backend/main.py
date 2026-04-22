"""
ABIntel — ML-Powered A/B Testing Platform
FastAPI Backend — Production Ready
"""
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import asyncio
import json
import logging
from contextlib import asynccontextmanager
from routes import experiments, auth, analytics, ml_engine, api_keys
from services.websocket_manager import manager
from services.redis_service import redis_client

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("ABIntel platform starting up...")
    yield
    logger.info("ABIntel platform shutting down...")

app = FastAPI(
    title="ABIntel — ML A/B Testing Platform",
    description="Production-grade ML-powered A/B test decision engine",
    version="3.2.1",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(experiments.router, prefix="/api/v1/experiments", tags=["Experiments"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["Analytics"])
app.include_router(ml_engine.router, prefix="/api/v1/ml", tags=["ML Engine"])
app.include_router(api_keys.router, prefix="/api/v1/keys", tags=["API Keys"])

@app.get("/api/v1/health")
async def health_check():
    return {
        "status": "healthy",
        "version": "3.2.1",
        "model_version": "bayesian-v3",
        "services": {
            "api": "up",
            "ml_engine": "up",
            "websocket": "up"
        }
    }

@app.websocket("/ws/{experiment_id}")
async def websocket_endpoint(websocket: WebSocket, experiment_id: str):
    await manager.connect(websocket, experiment_id)
    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data)
            # Process live event and broadcast update
            await manager.broadcast_update(experiment_id, {
                "type": "live_update",
                "experiment_id": experiment_id,
                "event": payload
            })
    except WebSocketDisconnect:
        manager.disconnect(websocket, experiment_id)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
