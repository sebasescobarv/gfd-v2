from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_role

from app.models.mineral import Mineral
from app.models.titulo_minero import TituloMinero
from app.models.titulo_mineral import TituloMineral
from app.models.user import User, UserRole

from app.schemas.mineral import MineralOut
from app.schemas.titulo_minero import TituloMineroListOut
from app.schemas.titulo_mineral import TituloMineralAssign, TituloMineralOut

router = APIRouter(prefix="/titulos-mineros", tags=["titulos-mineros-minerales"])


# =========================================================
# ASSIGN (reemplazo total, atómico) - solo admin_gfd
# PUT /titulos-mineros/{titulo_id}/minerales
# =========================================================
@router.put("/{titulo_id}/minerales", response_model=list[TituloMineralOut])
async def assign_minerales_to_titulo(
    titulo_id: int,
    data: TituloMineralAssign,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    # validar título existe
    res = await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    # normalizar ids (evita duplicados)
    minerales_ids = list(dict.fromkeys(data.minerales_ids))

    # validar minerales existen
    res = await db.execute(select(Mineral.id).where(Mineral.id.in_(minerales_ids)))
    found = set(res.scalars().all())
    missing = [mid for mid in minerales_ids if mid not in found]
    if missing:
        raise HTTPException(status_code=404, detail=f"Minerales no encontrados: {missing}")

    # borrar relaciones actuales
    await db.execute(
        delete(TituloMineral).where(TituloMineral.id_titulo_minero == titulo_id)
    )

    # crear nuevas
    db.add_all(
        [TituloMineral(id_titulo_minero=titulo_id, id_mineral=mid) for mid in minerales_ids]
    )

    await audit(
        db,
        user_id=user.id,
        accion="replace",
        entidad="titulo_mineral",
        entidad_id=str(titulo_id),
        descripcion=f"Reemplaza minerales del titulo_id={titulo_id} por {minerales_ids}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()

    return [TituloMineralOut(id_mineral=mid) for mid in minerales_ids]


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
# =========================================================
@router.get("/{titulo_id}/minerales", response_model=list[MineralOut])
async def list_minerales_by_titulo(
    titulo_id: int,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    if user.rol == UserRole.titular:
        if titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
    elif user.rol != UserRole.admin_gfd:
        raise HTTPException(status_code=403, detail="No autorizado")

    stmt = (
        select(Mineral)
        .join(TituloMineral, TituloMineral.id_mineral == Mineral.id)
        .where(TituloMineral.id_titulo_minero == titulo_id)
    )

    if user.rol != UserRole.admin_gfd or not include_inactive:
        stmt = stmt.where(Mineral.is_active.is_(True))

    res = await db.execute(stmt.order_by(Mineral.id.desc()))
    return list(res.scalars().all())


# =========================================================
# LIST TITLES BY MINERAL
# =========================================================
@router.get("/minerales/{mineral_id}/titulos-mineros", response_model=list[TituloMineroListOut])
async def list_titulos_by_mineral(
    mineral_id: int,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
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

    if user.rol == UserRole.titular:
        stmt = stmt.where(TituloMinero.id_titular == user.id)

    if user.rol != UserRole.admin_gfd or not include_inactive:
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