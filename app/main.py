from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.routes.health import router as health_router
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.titulares import router as titulares_router
from app.api.v1.operarios import router as operarios_router
from app.api.v1.titulares_operarios import router as titulares_operarios_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="0.1.0",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS_LIST,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(auth_router, prefix="/api/v1", tags=["auth"])
app.include_router(users_router, prefix="/api/v1", tags=["users"])
app.include_router(titulares_router, prefix="/api/v1", tags=["titulares"])
app.include_router(operarios_router, prefix="/api/v1", tags=["operarios"])
app.include_router(titulares_operarios_router, prefix="/api/v1", tags=["titulares-operarios"])

@app.get("/health", tags=["health"])
async def health_root():
    return {"status": "ok"}
