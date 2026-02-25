from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_role, require_role_in

from app.models.user import User, UserRole
from app.models.operario import OperarioProfile
from app.models.titulo_minero import TituloMinero
from app.models.frente_produccion import FrenteProduccion
from app.models.turno import Turno
from app.models.produccion import Produccion
from app.models.titulo_mineral import TituloMineral
from app.models.operario_frente import OperarioFrente

from app.schemas.produccion import (
    ProduccionCreate,
    ProduccionUpdate,
    ProduccionOut,
    ProduccionListOut,
)

router = APIRouter(prefix="/produccion", tags=["produccion"])


# =========================================================
# CREATE — SOLO OPERARIO
# =========================================================
@router.post("", response_model=ProduccionOut, status_code=201)
async def create_produccion(
    data: ProduccionCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.operario)),
):
    # -----------------------------------------------------
    # 1) Perfil operario obligatorio
    # -----------------------------------------------------
    res = await db.execute(
        select(OperarioProfile).where(OperarioProfile.id_usuario == user.id)
    )
    op_profile = res.scalar_one_or_none()
    if not op_profile:
        raise HTTPException(status_code=403, detail="Operario sin perfil asociado")

    # -----------------------------------------------------
    # 2) Título minero resuelto desde operario
    # -----------------------------------------------------
    if op_profile.id_titulo_principal is None:
        raise HTTPException(
            status_code=409,
            detail="Operario sin título principal asignado",
        )

    id_titulo_minero = op_profile.id_titulo_principal

    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == id_titulo_minero)
        )
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    # -----------------------------------------------------
    # 3) Scope: título pertenece al titular del operario
    # -----------------------------------------------------
    if titulo.id_titular != op_profile.id_titular:
        raise HTTPException(status_code=403, detail="No autorizado")

    # -----------------------------------------------------
    # 4) Frente resuelto desde frentes asignados al operario
    # -----------------------------------------------------
    frentes_res = await db.execute(
        select(OperarioFrente.id_frente_produccion).where(
            OperarioFrente.id_operario == user.id
        )
    )
    frentes_ids = list(frentes_res.scalars().all())

    if len(frentes_ids) == 0:
        raise HTTPException(
            status_code=409,
            detail="Operario sin frentes asignados",
        )
    if len(frentes_ids) > 1:
        raise HTTPException(
            status_code=409,
            detail="Operario tiene múltiples frentes asignados; resolución automática pendiente",
        )

    id_frente_produccion = frentes_ids[0]

    frente = (
        await db.execute(
            select(FrenteProduccion).where(
                FrenteProduccion.id == id_frente_produccion
            )
        )
    ).scalar_one_or_none()
    if not frente:
        raise HTTPException(status_code=404, detail="Frente de producción no encontrado")

    if not frente.is_active:
        raise HTTPException(status_code=409, detail="Frente de producción inactivo")

    if frente.id_titulo_minero != id_titulo_minero:
        raise HTTPException(
            status_code=409,
            detail="El frente no pertenece al título minero del operario",
        )

    # -----------------------------------------------------
    # 5) Turno válido
    # -----------------------------------------------------
    if not (
        await db.execute(select(Turno).where(Turno.id == data.id_turno))
    ).scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Turno no encontrado")

    # -----------------------------------------------------
    # 6) Mineral resuelto desde TituloMineral (tabla intermedia)
    # -----------------------------------------------------
    minerales_res = await db.execute(
        select(TituloMineral.id_mineral).where(
            TituloMineral.id_titulo_minero == id_titulo_minero
        )
    )
    minerales_ids = list(minerales_res.scalars().all())

    if len(minerales_ids) == 0:
        raise HTTPException(
            status_code=409,
            detail="Título minero sin minerales asociados",
        )
    if len(minerales_ids) > 1:
        raise HTTPException(
            status_code=409,
            detail="Título minero tiene múltiples minerales asociados; resolución automática pendiente",
        )

    id_mineral = minerales_ids[0]

    # -----------------------------------------------------
    # 7) Fecha producción: now() backend
    # -----------------------------------------------------
    fecha_produccion = datetime.now(timezone.utc)

    # -----------------------------------------------------
    # 8) Crear producción
    # -----------------------------------------------------
    prod = Produccion(
        id_operario=user.id,
        id_titulo_minero=id_titulo_minero,
        id_frente_produccion=id_frente_produccion,
        id_turno=data.id_turno,
        id_mineral=id_mineral,
        fecha_produccion=fecha_produccion,
        cantidad_bruto=data.cantidad_bruto,
        unidad_cantidad_bruto=data.unidad_cantidad_bruto.strip(),
        cantidad_puro=data.cantidad_puro,
        unidad_cantidad_puro=data.unidad_cantidad_puro.strip(),
        ley_mineral=data.ley_mineral,
        observaciones=data.observaciones.strip() if data.observaciones else None,
    )

    db.add(prod)
    await db.flush()

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="produccion",
        entidad_id=prod.id,
        descripcion=(
            f"Creación producción id={prod.id} "
            f"operario_id={user.id} titulo_id={id_titulo_minero}"
        ),
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


# =========================================================
# LIST
# admin → todo
# titular → solo su ámbito
# operario → solo sus registros
# =========================================================
@router.get("", response_model=list[ProduccionListOut])
async def list_produccion(
    id_titulo_minero: int | None = None,
    id_frente_produccion: int | None = None,
    id_mineral: int | None = None,
    id_operario: int | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(
        Produccion.id,
        Produccion.id_operario,
        Produccion.id_titulo_minero,
        Produccion.id_frente_produccion,
        Produccion.id_turno,
        Produccion.id_mineral,
        Produccion.fecha_produccion,
        Produccion.cantidad_bruto,
        Produccion.unidad_cantidad_bruto,
        Produccion.cantidad_puro,
        Produccion.unidad_cantidad_puro,
    )

    # filtros
    if id_titulo_minero is not None:
        stmt = stmt.where(Produccion.id_titulo_minero == id_titulo_minero)
    if id_frente_produccion is not None:
        stmt = stmt.where(Produccion.id_frente_produccion == id_frente_produccion)
    if id_mineral is not None:
        stmt = stmt.where(Produccion.id_mineral == id_mineral)
    if id_operario is not None:
        stmt = stmt.where(Produccion.id_operario == id_operario)
    if date_from is not None:
        stmt = stmt.where(Produccion.fecha_produccion >= date_from)
    if date_to is not None:
        stmt = stmt.where(Produccion.fecha_produccion <= date_to)

    # scope por rol
    if user.rol == UserRole.admin_gfd:
        pass
    elif user.rol == UserRole.titular:
        stmt = (
            stmt.join(
                TituloMinero,
                TituloMinero.id == Produccion.id_titulo_minero,
            )
            .where(TituloMinero.id_titular == user.id)
        )
    elif user.rol == UserRole.operario:
        stmt = stmt.where(Produccion.id_operario == user.id)
    else:
        raise HTTPException(status_code=403, detail="No autorizado")

    res = await db.execute(stmt.order_by(Produccion.id.desc()))
    rows = res.all()

    return [
        ProduccionListOut(
            id=r.id,
            id_operario=r.id_operario,
            id_titulo_minero=r.id_titulo_minero,
            id_frente_produccion=r.id_frente_produccion,
            id_turno=r.id_turno,
            id_mineral=r.id_mineral,
            fecha_produccion=r.fecha_produccion,
            cantidad_bruto=r.cantidad_bruto,
            unidad_cantidad_bruto=r.unidad_cantidad_bruto,
            cantidad_puro=r.cantidad_puro,
            unidad_cantidad_puro=r.unidad_cantidad_puro,
        )
        for r in rows
    ]


# =========================================================
# DETAIL
# =========================================================
@router.get("/{produccion_id}", response_model=ProduccionOut)
async def get_produccion(
    produccion_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prod = (
        await db.execute(
            select(Produccion).where(Produccion.id == produccion_id)
        )
    ).scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=404, detail="Producción no encontrada")

    if user.rol == UserRole.admin_gfd:
        return prod

    if user.rol == UserRole.operario:
        if prod.id_operario != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        return prod

    if user.rol == UserRole.titular:
        titulo = (
            await db.execute(
                select(TituloMinero).where(
                    TituloMinero.id == prod.id_titulo_minero
                )
            )
        ).scalar_one_or_none()
        if not titulo or titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        return prod

    raise HTTPException(status_code=403, detail="No autorizado")


# =========================================================
# UPDATE (CORRECCIONES) — SOLO TITULAR / ADMIN
# =========================================================
@router.put("/{produccion_id}", response_model=ProduccionOut)
async def update_produccion(
    produccion_id: int,
    data: ProduccionUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role_in([UserRole.admin_gfd, UserRole.titular])),
):
    prod = (
        await db.execute(
            select(Produccion).where(Produccion.id == produccion_id)
        )
    ).scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=404, detail="Producción no encontrada")

    # scope titular
    if user.rol == UserRole.titular:
        titulo = (
            await db.execute(
                select(TituloMinero).where(
                    TituloMinero.id == prod.id_titulo_minero
                )
            )
        ).scalar_one_or_none()
        if not titulo or titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")

    before = {
        "fecha_produccion": prod.fecha_produccion,
        "cantidad_bruto": prod.cantidad_bruto,
        "unidad_cantidad_bruto": prod.unidad_cantidad_bruto,
        "cantidad_puro": prod.cantidad_puro,
        "unidad_cantidad_puro": prod.unidad_cantidad_puro,
        "ley_mineral": prod.ley_mineral,
        "observaciones": prod.observaciones,
    }

    payload = data.model_dump(exclude_unset=True)

    for field, value in payload.items():
        if value is not None:
            if isinstance(value, str):
                value = value.strip()
            setattr(prod, field, value)

    prod.updated_at = datetime.utcnow()

    after = {k: getattr(prod, k) for k in before.keys()}
    changed = [k for k in before if before[k] != after[k]]

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="produccion",
        entidad_id=produccion_id,
        descripcion=(
            f"Corrección producción id={produccion_id}; "
            f"campos={','.join(changed) if changed else 'sin_cambios'}"
        ),
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod