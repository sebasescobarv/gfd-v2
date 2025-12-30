from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.core.audit import audit

from app.models.user import User, UserRole
from app.models.titulo_minero import TituloMinero
from app.models.mineral import Mineral
from app.models.titulo_mineral import TituloMineral
from app.schemas.mineral import MineralOut
from app.schemas.titulo_minero import TituloMineroListOut

router = APIRouter(prefix="/titulos-mineros", tags=["titulos-mineros-minerales"])


# =========================================================
# ASSOCIATE (solo admin_gfd)
# POST /titulos-mineros/{titulo_id}/minerales/{mineral_id}
# =========================================================
@router.post("/{titulo_id}/minerales/{mineral_id}", status_code=201)
async def add_mineral_to_titulo(
    titulo_id: int,
    mineral_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    # validar título existe
    res = await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    # validar mineral existe
    res = await db.execute(select(Mineral).where(Mineral.id == mineral_id))
    mineral = res.scalar_one_or_none()
    if not mineral:
        raise HTTPException(status_code=404, detail="Mineral no encontrado")

    # validar no exista relación
    res = await db.execute(
        select(TituloMineral).where(
            (TituloMineral.id_titulo_minero == titulo_id)
            & (TituloMineral.id_mineral == mineral_id)
        )
    )
    if res.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="El mineral ya está asociado a este título")

    rel = TituloMineral(id_titulo_minero=titulo_id, id_mineral=mineral_id)
    db.add(rel)

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="titulo_mineral",
        entidad_id=f"{titulo_id}:{mineral_id}",
        descripcion=f"Asocia mineral_id={mineral_id} a titulo_id={titulo_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    return {"id_titulo_minero": titulo_id, "id_mineral": mineral_id}


# =========================================================
# DISASSOCIATE (solo admin_gfd)
# DELETE /titulos-mineros/{titulo_id}/minerales/{mineral_id}
# =========================================================
@router.delete("/{titulo_id}/minerales/{mineral_id}", status_code=204)
async def remove_mineral_from_titulo(
    titulo_id: int,
    mineral_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(
        select(TituloMineral).where(
            (TituloMineral.id_titulo_minero == titulo_id)
            & (TituloMineral.id_mineral == mineral_id)
        )
    )
    rel = res.scalar_one_or_none()
    if not rel:
        raise HTTPException(status_code=404, detail="Asociación título–mineral no encontrada")

    await db.delete(rel)

    await audit(
        db,
        user_id=user.id,
        accion="delete",
        entidad="titulo_mineral",
        entidad_id=f"{titulo_id}:{mineral_id}",
        descripcion=f"Quita mineral_id={mineral_id} de titulo_id={titulo_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    return None


# =========================================================
# LIST MINERALS BY TITLE
# GET /titulos-mineros/{titulo_id}/minerales
# admin: cualquier título
# titular: solo si el título es suyo
# operario: NO en V1
# =========================================================
@router.get("/{titulo_id}/minerales", response_model=list[MineralOut])
async def list_minerales_by_titulo(
    titulo_id: int,
    include_inactive: bool = False,  # solo aplica para admin
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # validar título existe y scope
    res = await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    if user.rol == UserRole.titular:
        if titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
    elif user.rol == UserRole.admin_gfd:
        pass
    else:
        raise HTTPException(status_code=403, detail="No autorizado")

    stmt = (
        select(Mineral)
        .join(TituloMineral, TituloMineral.id_mineral == Mineral.id)
        .where(TituloMineral.id_titulo_minero == titulo_id)
    )

    # reglas de visibilidad de inactivos
    if user.rol != UserRole.admin_gfd:
        stmt = stmt.where(Mineral.is_active.is_(True))
    else:
        if not include_inactive:
            stmt = stmt.where(Mineral.is_active.is_(True))

    res = await db.execute(stmt.order_by(Mineral.id.desc()))
    return list(res.scalars().all())


# =========================================================
# LIST TITLES BY MINERAL (con lat/lng)
# GET /titulos-mineros/minerales/{mineral_id}/titulos-mineros
# admin: todos
# titular: solo sus títulos
# operario: NO en V1
# =========================================================
@router.get("/minerales/{mineral_id}/titulos-mineros", response_model=list[TituloMineroListOut])
async def list_titulos_by_mineral(
    mineral_id: int,
    include_inactive: bool = False,  # solo admin
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # validar mineral existe
    res = await db.execute(select(Mineral).where(Mineral.id == mineral_id))
    mineral = res.scalar_one_or_none()
    if not mineral:
        raise HTTPException(status_code=404, detail="Mineral no encontrado")

    if user.rol not in (UserRole.admin_gfd, UserRole.titular):
        raise HTTPException(status_code=403, detail="No autorizado")

    stmt = (
        select(
            TituloMinero.id,
            TituloMinero.placa_mina,
            TituloMinero.departamento,
            TituloMinero.municipio,
            func.ST_Y(TituloMinero.coordenadas).label("lat"),
            func.ST_X(TituloMinero.coordenadas).label("lng"),
        )
        .join(TituloMineral, TituloMineral.id_titulo_minero == TituloMinero.id)
        .where(TituloMineral.id_mineral == mineral_id)
    )

    # scope por rol
    if user.rol == UserRole.titular:
        stmt = stmt.where(TituloMinero.id_titular == user.id)

    # visibilidad de inactivos
    if user.rol == UserRole.admin_gfd:
        if not include_inactive:
            stmt = stmt.where(TituloMinero.is_active.is_(True))
    else:
        stmt = stmt.where(TituloMinero.is_active.is_(True))

    res = await db.execute(stmt.order_by(TituloMinero.id.desc()))
    rows = res.all()

    return [
        TituloMineroListOut(
            id=row.id,
            placa_mina=row.placa_mina,
            departamento=row.departamento,
            municipio=row.municipio,
            lat=row.lat,
            lng=row.lng,
        )
        for row in rows
    ]
