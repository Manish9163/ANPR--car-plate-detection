"""
PlateVision — FastAPI Application Entrypoint

Production-grade Automated Number Plate Recognition (ANPR) API.
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

import threading
from backend.app.core.config import settings
from backend.app.core.database import SessionLocal
from backend.app.core.exceptions import register_exception_handlers
from backend.app.db.seed import init_db
from backend.app.api.routes import health, auth, users, anpr, recognitions, analytics
from backend.app.services.parallel_inference import parallel_model_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Initialize DB tables and default accounts
    db = SessionLocal()
    try:
        init_db(db)
    finally:
        db.close()

    # Pre-warm dual AI models in background thread (zero startup delay, warm RAM)
    threading.Thread(target=parallel_model_manager.warmup, daemon=True, name="AI-Warmup").start()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Portfolio-grade Automated Number Plate Recognition (ANPR) platform with computer vision pipeline visualization.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# 1. CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Register Global Exception Handlers
register_exception_handlers(app)

# 3. Mount Static Uploads Directory
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# 4. Include API Routers
app.include_router(health.router, prefix=settings.API_V1_STR)
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)
app.include_router(anpr.router, prefix=settings.API_V1_STR)
app.include_router(recognitions.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Root"])
def root():
    return {
        "name": settings.PROJECT_NAME,
        "version": "1.0.0",
        "status": "online",
        "docs": "/api/docs",
        "health": "/api/health",
    }
