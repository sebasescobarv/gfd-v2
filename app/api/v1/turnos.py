from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.core.audit import audit

from app.models.user import User, UserRole
from app.models.turno import Turno
from app.schemas.turno import TurnoCreate, TurnoOut, TurnoUpdate

router = APIRouter(prefix="/turnos", tags=["turnos"])


# =========================================================
# CREATE (solo admin_gfd)
# =========================================================
@router.post("", response_model=TurnoOut, status_code=201)
async def create_turno(
    data: TurnoCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    turno = Turno(
        tipo=data.tipo.strip(),
        hora_inicio=data.hora_inicio,
        hora_fin=data.hora_fin,
    )
    db.add(turno)
    await db.flush()  # obtenemos turno.id sin commit

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="turno",
        entidad_id=turno.id,
        descripcion=f"Creación turno '{turno.tipo}'",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(turno)
    return turno


# =========================================================
# LIST (todos autenticados)
# =========================================================
@router.get("", response_model=list[TurnoOut])
async def list_turnos(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(Turno).order_by(Turno.id.desc()))
    return list(res.scalars().all())


# =========================================================
# DETAIL (todos autenticados)
# =========================================================
@router.get("/{turno_id}", response_model=TurnoOut)
async def get_turno(
    turno_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(Turno).where(Turno.id == turno_id))
    turno = res.scalar_one_or_none()
    if not turno:
        raise HTTPException(status_code=404, detail="Turno no encontrado")
    return turno


# =========================================================
# UPDATE (solo admin_gfd)
# =========================================================
@router.put("/{turno_id}", response_model=TurnoOut)
async def update_turno(
    turno_id: int,
    data: TurnoUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(select(Turno).where(Turno.id == turno_id))
    turno = res.scalar_one_or_none()
    if not turno:
        raise HTTPException(status_code=404, detail="Turno no encontrado")

    payload = data.model_dump(exclude_unset=True)
    if "tipo" in payload and payload["tipo"] is not None:
        payload["tipo"] = payload["tipo"].strip()

    for k, v in payload.items():
        setattr(turno, k, v)

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="turno",
        entidad_id=turno_id,
        descripcion=f"Actualización turno id={turno_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(turno)
    return turno
