from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.titulo_minero import TituloMinero
from app.models.archivo_geoespacial import ArchivoGeoespacial
from app.schemas.archivo_geoespacial import (
    ArchivoGeoespacialCreate,
    ArchivoGeoespacialListOut,
    ArchivoGeoespacialOut,
    ArchivoGeoespacialUpdate,
)

router = APIRouter(prefix="/archivos-geoespaciales", tags=["archivos-geoespaciales"])


# =========================================================
# CREATE (solo admin_gfd)
# =========================================================
@router.post("", response_model=ArchivoGeoespacialOut, status_code=201)
async def create_archivo_geoespacial(
    data: ArchivoGeoespacialCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    # validar título existe
    titulo = (
        await db.execute(select(TituloMinero).where(TituloMinero.id == data.id_titulo_minero))
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    item = ArchivoGeoespacial(
        id_titulo_minero=data.id_titulo_minero,
        tipo_archivo=data.tipo_archivo.strip(),
        nombre=data.nombre.strip(),
        ruta_url=data.ruta_url.strip(),
        descripcion=data.descripcion.strip() if data.descripcion else None,
    )

    db.add(item)
    await db.flush()

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="archivo_geoespacial",
        entidad_id=item.id,
        descripcion=f"Registro archivo geoespacial id={item.id} titulo_id={data.id_titulo_minero}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(item)
    return item


# =========================================================
# LIST
# admin: todos
# titular: solo por sus títulos
# operario: NO
# =========================================================
@router.get("", response_model=list[ArchivoGeoespacialListOut])
async def list_archivos_geoespaciales(
    id_titulo_minero: int | None = None,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.rol not in (UserRole.admin_gfd, UserRole.titular):
        raise HTTPException(status_code=403, detail="No autorizado")

    stmt = select(
        ArchivoGeoespacial.id,
        ArchivoGeoespacial.id_titulo_minero,
        ArchivoGeoespacial.tipo_archivo,
        ArchivoGeoespacial.nombre,
        ArchivoGeoespacial.ruta_url,
        ArchivoGeoespacial.fecha_carga,
    )

    if id_titulo_minero is not None:
        stmt = stmt.where(ArchivoGeoespacial.id_titulo_minero == id_titulo_minero)

    # activos/inactivos
    if user.rol == UserRole.admin_gfd:
        if not include_inactive:
            stmt = stmt.where(ArchivoGeoespacial.is_active.is_(True))
    else:
        stmt = stmt.where(ArchivoGeoespacial.is_active.is_(True))

    # scope titular
    if user.rol == UserRole.titular:
        stmt = (
            stmt.join(TituloMinero, TituloMinero.id == ArchivoGeoespacial.id_titulo_minero)
            .where(TituloMinero.id_titular == user.id)
        )

    res = await db.execute(stmt.order_by(ArchivoGeoespacial.id.desc()))
    rows = res.all()

    return [
        ArchivoGeoespacialListOut(
            id=r.id,
            id_titulo_minero=r.id_titulo_minero,
            tipo_archivo=r.tipo_archivo,
            nombre=r.nombre,
            ruta_url=r.ruta_url,
            fecha_carga=r.fecha_carga,
        )
        for r in rows
    ]


# =========================================================
# DETAIL
# admin: cualquiera
# titular: solo si el título es suyo
# operario: NO
# =========================================================
@router.get("/{archivo_id}", response_model=ArchivoGeoespacialOut)
async def get_archivo_geoespacial(
    archivo_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.rol not in (UserRole.admin_gfd, UserRole.titular):
        raise HTTPException(status_code=403, detail="No autorizado")

    item = (
        await db.execute(select(ArchivoGeoespacial).where(ArchivoGeoespacial.id == archivo_id))
    ).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Archivo geoespacial no encontrado")

    if user.rol == UserRole.titular:
        titulo = (
            await db.execute(select(TituloMinero).where(TituloMinero.id == item.id_titulo_minero))
        ).scalar_one_or_none()
        if not titulo or titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")

    # titular solo ve activos
    if user.rol == UserRole.titular and not item.is_active:
        raise HTTPException(status_code=404, detail="Archivo geoespacial no encontrado")

    return item


# =========================================================
# UPDATE (solo admin_gfd)
# =========================================================
@router.put("/{archivo_id}", response_model=ArchivoGeoespacialOut)
async def update_archivo_geoespacial(
    archivo_id: int,
    data: ArchivoGeoespacialUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    item = (
        await db.execute(select(ArchivoGeoespacial).where(ArchivoGeoespacial.id == archivo_id))
    ).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Archivo geoespacial no encontrado")

    payload = data.model_dump(exclude_unset=True)

    for k, v in payload.items():
        if v is None:
            setattr(item, k, None)
        else:
            setattr(item, k, v.strip() if isinstance(v, str) else v)

    item.updated_at = datetime.utcnow()

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="archivo_geoespacial",
        entidad_id=archivo_id,
        descripcion=f"Actualización archivo geoespacial id={archivo_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(item)
    return item


# =========================================================
# DEACTIVATE (solo admin_gfd) - borrado lógico
# =========================================================
@router.patch("/{archivo_id}/deactivate", response_model=ArchivoGeoespacialOut)
async def deactivate_archivo_geoespacial(
    archivo_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    item = (
        await db.execute(select(ArchivoGeoespacial).where(ArchivoGeoespacial.id == archivo_id))
    ).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Archivo geoespacial no encontrado")

    item.is_active = False
    item.updated_at = datetime.utcnow()

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="archivo_geoespacial",
        entidad_id=archivo_id,
        descripcion=f"Desactivación archivo geoespacial id={archivo_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(item)
    return item
