from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.core.audit import audit

from app.models.user import User, UserRole
from app.models.mineral import Mineral
from app.schemas.mineral import MineralCreate, MineralOut, MineralUpdate

router = APIRouter(prefix="/minerales", tags=["minerales"])


# =========================================================
# CREATE (solo admin_gfd)
# =========================================================
@router.post("", response_model=MineralOut, status_code=201)
async def create_mineral(
    data: MineralCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    # nombre único
    res = await db.execute(select(Mineral).where(Mineral.nombre == data.nombre))
    if res.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="nombre ya existe")

    mineral = Mineral(
        nombre=data.nombre.strip(),
        precio_referencia=data.precio_referencia,
        unidad_referencia=data.unidad_referencia,
        uso_descripcion=data.uso_descripcion,
        is_active=True,
    )
    db.add(mineral)

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="mineral",
        entidad_id=None,  # lo seteamos después del flush/commit
        descripcion=f"Creación mineral '{data.nombre.strip()}'",
        origen_ip=request.client.host if request.client else None,
    )

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=409, detail="nombre ya existe")

    await db.refresh(mineral)

    # actualizar audit con entidad_id real (sin “parches”: lo hacemos bien con 2do log)
    # Alternativa: hacer flush antes. Prefiero flush limpio aquí:
    await audit(
        db,
        user_id=user.id,
        accion="create_ref",
        entidad="mineral",
        entidad_id=mineral.id,
        descripcion="Asignación id post-creación",
        origen_ip=request.client.host if request.client else None,
    )
    await db.commit()

    return mineral


# =========================================================
# LIST (admin ve todo; demás solo activos)
# =========================================================
@router.get("", response_model=list[MineralOut])
async def list_minerales(
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Mineral)

    if user.rol != UserRole.admin_gfd:
        stmt = stmt.where(Mineral.is_active.is_(True))
    else:
        if not include_inactive:
            stmt = stmt.where(Mineral.is_active.is_(True))

    res = await db.execute(stmt.order_by(Mineral.id.desc()))
    return list(res.scalars().all())


# =========================================================
# DETAIL (admin puede ver inactivos; demás no)
# =========================================================
@router.get("/{mineral_id}", response_model=MineralOut)
async def get_mineral(
    mineral_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(Mineral).where(Mineral.id == mineral_id))
    mineral = res.scalar_one_or_none()
    if not mineral:
        raise HTTPException(status_code=404, detail="Mineral no encontrado")

    if user.rol != UserRole.admin_gfd and not mineral.is_active:
        raise HTTPException(status_code=404, detail="Mineral no encontrado")

    return mineral


# =========================================================
# UPDATE (solo admin_gfd)
# =========================================================
@router.put("/{mineral_id}", response_model=MineralOut)
async def update_mineral(
    mineral_id: int,
    data: MineralUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(select(Mineral).where(Mineral.id == mineral_id))
    mineral = res.scalar_one_or_none()
    if not mineral:
        raise HTTPException(status_code=404, detail="Mineral no encontrado")

    payload = data.model_dump(exclude_unset=True)
    if "nombre" in payload and payload["nombre"] is not None:
        payload["nombre"] = payload["nombre"].strip()

    for k, v in payload.items():
        setattr(mineral, k, v)

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="mineral",
        entidad_id=mineral_id,
        descripcion=f"Actualización mineral id={mineral_id}",
        origen_ip=request.client.host if request.client else None,
    )

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=409, detail="nombre ya existe")

    await db.refresh(mineral)
    return mineral


# =========================================================
# DEACTIVATE (solo admin_gfd) - borrado lógico
# =========================================================
@router.patch("/{mineral_id}/deactivate", response_model=MineralOut)
async def deactivate_mineral(
    mineral_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(select(Mineral).where(Mineral.id == mineral_id))
    mineral = res.scalar_one_or_none()
    if not mineral:
        raise HTTPException(status_code=404, detail="Mineral no encontrado")

    mineral.is_active = False

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="mineral",
        entidad_id=mineral_id,
        descripcion=f"Desactivación mineral id={mineral_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(mineral)
    return mineral
