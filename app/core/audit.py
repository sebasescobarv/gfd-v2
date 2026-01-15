# app/core/audit.py
from __future__ import annotations

from typing import Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit_log import AuditLog

from app.core.db import async_session_maker

# OPCIONAL: si tienes un async_sessionmaker en app.core.db, úsalo aquí
# from app.core.db import async_session_maker


async def audit(
    db: AsyncSession,
    *,
    user_id: int | None,
    accion: str,
    entidad: str,
    entidad_id: int | str | None = None,
    descripcion: str | None = None,
    origen_ip: str | None = None,
    swallow_errors: bool = True,
) -> None:
    """
    Auditoría dentro de la misma transacción/AsyncSession del request.
    Requiere que el flujo principal haga COMMIT para que persista.
    """
    try:
        log = AuditLog(
            user_id=user_id,
            accion=accion,
            entidad=entidad,
            entidad_id=str(entidad_id) if entidad_id is not None else None,
            descripcion=descripcion,
            origen_ip=origen_ip,
        )
        db.add(log)
        await db.flush()
    except Exception:
        # Importante: auditoría no debe romper el endpoint en prod
        if not swallow_errors:
            raise


async def audit_durable(
    *,
    user_id: int | None,
    accion: str,
    entidad: str,
    entidad_id: int | str | None = None,
    descripcion: str | None = None,
    origen_ip: str | None = None,
    swallow_errors: bool = True,
) -> None:
    try:
        async with async_session_maker() as db:
            log = AuditLog(
                user_id=user_id,
                accion=accion,
                entidad=entidad,
                entidad_id=str(entidad_id) if entidad_id is not None else None,
                descripcion=descripcion,
                origen_ip=origen_ip,
            )
            db.add(log)
            await db.commit()
    except Exception:
        if not swallow_errors:
            raise


def get_origen_ip(request: Any) -> Optional[str]:
    """
    FastAPI/Starlette: request.client.host o X-Forwarded-For
    """
    try:
        xff = request.headers.get("x-forwarded-for")
        if xff:
            return xff.split(",")[0].strip()
        client = getattr(request, "client", None)
        if client and getattr(client, "host", None):
            return client.host
    except Exception:
        return None
    return None


# Sugerencia: constantes para acciones (evita typos)
ACTION_CREATE = "create"
ACTION_UPDATE = "update"
ACTION_ACTIVATE = "activate"
ACTION_DEACTIVATE = "deactivate"
