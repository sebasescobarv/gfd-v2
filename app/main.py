from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.routes.health import router as health_router
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.titulos_mineros import router as titulos_mineros_router
from app.api.v1.minerales import router as minerales_router
from app.api.v1.titulo_mineral import router as titulo_mineral_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS_LIST,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(auth_router, prefix="/api/v1", tags=["auth"])
app.include_router(users_router, prefix="/api/v1", tags=["users"])
app.include_router(titulos_mineros_router, prefix="/api/v1", tags=["titulos-mineros"])
app.include_router(minerales_router, prefix="/api/v1", tags=["minerales"])
app.include_router(titulo_mineral_router, prefix="/api/v1", tags=["titulos-mineros-minerales"])


@app.get("/health", tags=["health"])
async def health_root():
    return {"status": "ok"}
