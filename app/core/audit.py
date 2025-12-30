from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit_log import AuditLog


async def audit(
    db: AsyncSession,
    *,
    user_id: int | None,
    accion: str,
    entidad: str,
    entidad_id: int | str | None = None,
    descripcion: str | None = None,
    origen_ip: str | None = None,
) -> None:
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
