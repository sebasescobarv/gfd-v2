from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.models.frente_produccion import FrenteProduccion
from app.models.titulo_minero import TituloMinero
from app.models.user import User, UserRole
from app.schemas.frente_produccion import (
    FrenteProduccionCreate,
    FrenteProduccionListOut,
    FrenteProduccionOut,
    FrenteProduccionUpdate,
)

router = APIRouter(prefix="/frentes-produccion", tags=["frentes-produccion"])


# =========================================================
# CREATE (solo admin_gfd)
# =========================================================
@router.post("", response_model=FrenteProduccionOut, status_code=201)
async def create_frente_produccion(
    data: FrenteProduccionCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    # validar título existe
    res = await db.execute(
        select(TituloMinero).where(TituloMinero.id == data.id_titulo_minero)
    )
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    # coherencia: titular del frente debe coincidir con titular del título
    if titulo.id_titular != data.id_titular:
        raise HTTPException(
            status_code=409,
            detail="id_titular no coincide con el titular del título minero",
        )

    # Nota: coordenadas (geometry) se setea por trigger en DB a partir de lat/lng
    frente = FrenteProduccion(
        id_usuario_creador=user.id,
        id_titular=data.id_titular,
        id_titulo_minero=data.id_titulo_minero,
        nombre=data.nombre.strip(),
        lat=data.lat,
        lng=data.lng,
        tipo_frente=data.tipo_frente.strip() if data.tipo_frente else None,
    )
    db.add(frente)
    await db.flush()  # para obtener frente.id antes de auditar

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="frente_produccion",
        entidad_id=frente.id,
        descripcion=f"Creación frente id={frente.id} titulo_id={data.id_titulo_minero}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(frente)

    return FrenteProduccionOut(
        id=frente.id,
        id_usuario_creador=frente.id_usuario_creador,
        id_titular=frente.id_titular,
        id_titulo_minero=frente.id_titulo_minero,
        nombre=frente.nombre,
        lat=frente.lat,
        lng=frente.lng,
        tipo_frente=frente.tipo_frente,
        is_active=frente.is_active,
        created_at=frente.created_at,
        updated_at=frente.updated_at,
    )


# =========================================================
# LIST
# admin: todos
# titular: solo sus frentes
# operario: NO en V1
# =========================================================
@router.get("", response_model=list[FrenteProduccionListOut])
async def list_frentes_produccion(
    id_titulo_minero: int | None = None,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(
        FrenteProduccion.id,
        FrenteProduccion.id_titulo_minero,
        FrenteProduccion.nombre,
        FrenteProduccion.lat,
        FrenteProduccion.lng,
    )

    if not include_inactive:
        stmt = stmt.where(FrenteProduccion.is_active.is_(True))

    if id_titulo_minero is not None:
        stmt = stmt.where(FrenteProduccion.id_titulo_minero == id_titulo_minero)

    if user.rol == UserRole.admin_gfd:
        pass
    elif user.rol == UserRole.titular:
        stmt = stmt.where(FrenteProduccion.id_titular == user.id)
    else:
        raise HTTPException(status_code=403, detail="No autorizado")

    res = await db.execute(stmt.order_by(FrenteProduccion.id.desc()))
    rows = res.all()

    return [
        FrenteProduccionListOut(
            id=row.id,
            id_titulo_minero=row.id_titulo_minero,
            nombre=row.nombre,
            lat=row.lat,
            lng=row.lng,
        )
        for row in rows
    ]


# =========================================================
# LIST MINE (solo titular)
# ruta explícita para frontend titular
# =========================================================
@router.get("/mine", response_model=list[FrenteProduccionListOut])
async def list_my_frentes_produccion(
    id_titulo_minero: int | None = None,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.titular)),
):
    stmt = select(
        FrenteProduccion.id,
        FrenteProduccion.id_titulo_minero,
        FrenteProduccion.nombre,
        FrenteProduccion.lat,
        FrenteProduccion.lng,
    ).where(FrenteProduccion.id_titular == user.id)

    if not include_inactive:
        stmt = stmt.where(FrenteProduccion.is_active.is_(True))

    if id_titulo_minero is not None:
        stmt = stmt.where(FrenteProduccion.id_titulo_minero == id_titulo_minero)

    res = await db.execute(stmt.order_by(FrenteProduccion.id.desc()))
    rows = res.all()

    return [
        FrenteProduccionListOut(
            id=row.id,
            id_titulo_minero=row.id_titulo_minero,
            nombre=row.nombre,
            lat=row.lat,
            lng=row.lng,
        )
        for row in rows
    ]


# =========================================================
# DETAIL
# admin: cualquiera
# titular: solo su ámbito
# operario: NO en V1
# =========================================================
@router.get("/{frente_id}", response_model=FrenteProduccionOut)
async def get_frente_produccion(
    frente_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(FrenteProduccion).where(FrenteProduccion.id == frente_id)
    )
    frente = res.scalar_one_or_none()
    if not frente:
        raise HTTPException(
            status_code=404, detail="Frente de producción no encontrado"
        )

    if user.rol == UserRole.titular and frente.id_titular != user.id:
        raise HTTPException(status_code=403, detail="No autorizado")
    if user.rol not in (UserRole.admin_gfd, UserRole.titular):
        raise HTTPException(status_code=403, detail="No autorizado")

    return FrenteProduccionOut(
        id=frente.id,
        id_usuario_creador=frente.id_usuario_creador,
        id_titular=frente.id_titular,
        id_titulo_minero=frente.id_titulo_minero,
        nombre=frente.nombre,
        lat=frente.lat,
        lng=frente.lng,
        tipo_frente=frente.tipo_frente,
        is_active=frente.is_active,
        created_at=frente.created_at,
        updated_at=frente.updated_at,
    )


# =========================================================
# UPDATE (solo admin_gfd)
# =========================================================
@router.put("/{frente_id}", response_model=FrenteProduccionOut)
async def update_frente_produccion(
    frente_id: int,
    data: FrenteProduccionUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(
        select(FrenteProduccion).where(FrenteProduccion.id == frente_id)
    )
    frente = res.scalar_one_or_none()
    if not frente:
        raise HTTPException(
            status_code=404, detail="Frente de producción no encontrado"
        )

    payload = data.model_dump(exclude_unset=True)

    if "nombre" in payload and payload["nombre"] is not None:
        frente.nombre = payload["nombre"].strip()

    if "tipo_frente" in payload:
        frente.tipo_frente = (
            payload["tipo_frente"].strip() if payload["tipo_frente"] else None
        )

    # actualizar coordenadas solo si vienen ambos (lat y lng)
    if ("lat" in payload) ^ ("lng" in payload):
        raise HTTPException(
            status_code=422,
            detail="Debe enviar lat y lng juntos para actualizar coordenadas",
        )

    if (
        "lat" in payload
        and "lng" in payload
        and payload["lat"] is not None
        and payload["lng"] is not None
    ):
        # Nota: el trigger en DB recalcula FrenteProduccion.coordenadas
        frente.lat = payload["lat"]
        frente.lng = payload["lng"]

    # updated_at: lo seteamos desde app para cambios no-geo
    frente.updated_at = datetime.utcnow()

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="frente_produccion",
        entidad_id=frente_id,
        descripcion=f"Actualización frente id={frente_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(frente)

    return FrenteProduccionOut(
        id=frente.id,
        id_usuario_creador=frente.id_usuario_creador,
        id_titular=frente.id_titular,
        id_titulo_minero=frente.id_titulo_minero,
        nombre=frente.nombre,
        lat=frente.lat,
        lng=frente.lng,
        tipo_frente=frente.tipo_frente,
        is_active=frente.is_active,
        created_at=frente.created_at,
        updated_at=frente.updated_at,
    )


# =========================================================
# DEACTIVATE (solo admin_gfd) - borrado lógico
# =========================================================
@router.patch("/{frente_id}/deactivate", response_model=FrenteProduccionOut)
async def deactivate_frente_produccion(
    frente_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(
        select(FrenteProduccion).where(FrenteProduccion.id == frente_id)
    )
    frente = res.scalar_one_or_none()
    if not frente:
        raise HTTPException(
            status_code=404, detail="Frente de producción no encontrado"
        )

    frente.is_active = False
    frente.updated_at = datetime.utcnow()

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="frente_produccion",
        entidad_id=frente_id,
        descripcion=f"Desactivación frente id={frente_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(frente)

    return FrenteProduccionOut(
        id=frente.id,
        id_usuario_creador=frente.id_usuario_creador,
        id_titular=frente.id_titular,
        id_titulo_minero=frente.id_titulo_minero,
        nombre=frente.nombre,
        lat=frente.lat,
        lng=frente.lng,
        tipo_frente=frente.tipo_frente,
        is_active=frente.is_active,
        created_at=frente.created_at,
        updated_at=frente.updated_at,
    )