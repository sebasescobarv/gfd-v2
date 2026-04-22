import traceback
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.routes.health import router as health_router
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.titulos_mineros import router as titulos_mineros_router
from app.api.v1.minerales import router as minerales_router
from app.api.v1.titulo_mineral import router as titulo_mineral_router
from app.api.v1.turnos import router as turnos_router
from app.api.v1.produccion import router as produccion_router
from app.api.v1.archivos_geoespaciales import router as archivos_geo_router
from app.api.v1.operarios import router as operarios_router
from app.api.v1.dashboard import router as dashboard_router
app = FastAPI(title=settings.PROJECT_NAME, version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS_LIST,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin", "")
    headers: dict[str, str] = {}
    if origin in settings.CORS_ORIGINS_LIST:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "traceback": traceback.format_exc()},
        headers=headers,
    )
app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(auth_router, prefix="/api/v1", tags=["auth"])
app.include_router(users_router, prefix="/api/v1", tags=["users"])
app.include_router(titulos_mineros_router, prefix="/api/v1", tags=["titulos-mineros"])
app.include_router(minerales_router, prefix="/api/v1", tags=["minerales"])
app.include_router(titulo_mineral_router, prefix="/api/v1", tags=["titulos-mineros-minerales"])
app.include_router(turnos_router, prefix="/api/v1", tags=["turnos"])
app.include_router(produccion_router, prefix="/api/v1", tags=["produccion"])
app.include_router(archivos_geo_router, prefix="/api/v1", tags=["archivos-geoespaciales"])
app.include_router(operarios_router, prefix="/api/v1", tags=["operarios"])
app.include_router(dashboard_router, prefix="/api/v1", tags=["dashboard"])
@app.get("/health", tags=["health"])
async def health_root():
    return {"status": "ok"}
