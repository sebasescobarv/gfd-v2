from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_role

from app.models.user import User, UserRole
from app.models.operario import OperarioProfile
from app.models.titulo_minero import TituloMinero
from app.models.frente_produccion import FrenteProduccion
from app.models.mineral import Mineral
from app.models.turno import Turno
from app.models.produccion import Produccion
from app.models.titulo_mineral import TituloMineral
from app.models.operario_frente import OperarioFrente
from app.schemas.produccion import ProduccionDashboardTituloOut

from sqlalchemy import func

from app.schemas.produccion import (
    ProduccionCreate,
    ProduccionUpdate,
    ProduccionOut,
    ProduccionListOut,
    ProduccionContextOut,
    ProduccionContextTurnoOut,
    ProduccionResumenTituloOut,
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
    res = await db.execute(
        select(OperarioProfile).where(OperarioProfile.id_usuario == user.id)
    )
    op_profile = res.scalar_one_or_none()
    if not op_profile:
        raise HTTPException(status_code=403, detail="Operario sin perfil asociado")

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

    if titulo.id_titular != op_profile.id_titular:
        raise HTTPException(status_code=403, detail="No autorizado")

    frentes_res = await db.execute(
        select(OperarioFrente.id_frente_produccion).where(
            OperarioFrente.id_operario == user.id
        )
    )
    frentes_ids = list(frentes_res.scalars().all())

    if len(frentes_ids) == 0:
        raise HTTPException(status_code=409, detail="Operario sin frentes asignados")

    if len(frentes_ids) > 1:
        raise HTTPException(
            status_code=409,
            detail="Operario tiene múltiples frentes asignados",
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

    if not (
        await db.execute(select(Turno).where(Turno.id == data.id_turno))
    ).scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Turno no encontrado")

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
            detail="Título minero tiene múltiples minerales asociados",
        )

    id_mineral = minerales_ids[0]

    if data.cantidad_bruto <= 0:
        raise HTTPException(
            status_code=422,
            detail="cantidad_bruto debe ser mayor que 0",
        )

    if data.cantidad_puro < 0:
        raise HTTPException(
            status_code=422,
            detail="cantidad_puro no puede ser negativa",
        )

    if data.cantidad_puro > data.cantidad_bruto:
        raise HTTPException(
            status_code=422,
            detail="cantidad_puro no puede ser mayor que cantidad_bruto",
        )

    fecha_produccion = datetime.now(timezone.utc)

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
        descripcion=f"Creación producción id={prod.id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


# =========================================================
# LIST
# =========================================================
@router.get("", response_model=list[ProduccionListOut])
async def list_produccion(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = (
        select(
            Produccion,
            User.nombre1,
            User.apellido1,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            FrenteProduccion.nombre,
            Turno.tipo,
            Mineral.nombre,
        )
        .join(User, User.id == Produccion.id_operario)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        .join(FrenteProduccion, FrenteProduccion.id == Produccion.id_frente_produccion)
        .join(Turno, Turno.id == Produccion.id_turno)
        .join(Mineral, Mineral.id == Produccion.id_mineral)
    )

    if user.rol == UserRole.admin_gfd:
        pass
    elif user.rol == UserRole.operario:
        stmt = stmt.where(Produccion.id_operario == user.id)
    elif user.rol == UserRole.titular:
        stmt = stmt.where(TituloMinero.id_titular == user.id)
    else:
        raise HTTPException(status_code=403, detail="No autorizado")

    res = await db.execute(stmt.order_by(Produccion.id.desc()).distinct())
    rows = res.all()

    result = []

    for prod, nombre1, apellido1, placa, nombre_proyecto, frente, turno, mineral in rows:
        result.append(
            {
                "id": prod.id,
                "id_operario": prod.id_operario,
                "operario_nombre": f"{nombre1} {apellido1}",
                "id_titulo_minero": prod.id_titulo_minero,
                "titulo_nombre": nombre_proyecto if nombre_proyecto else placa,
                "titulo_placa": placa,
                "id_frente_produccion": prod.id_frente_produccion,
                "frente_nombre": frente,
                "id_turno": prod.id_turno,
                "turno_nombre": turno,
                "id_mineral": prod.id_mineral,
                "mineral_nombre": mineral,
                "fecha_produccion": prod.fecha_produccion,
                "cantidad_bruto": prod.cantidad_bruto,
                "unidad_cantidad_bruto": prod.unidad_cantidad_bruto,
                "cantidad_puro": prod.cantidad_puro,
                "unidad_cantidad_puro": prod.unidad_cantidad_puro,
            }
        )

    return result


# =========================================================
# RESUMEN PRODUCCIÓN POR TÍTULO
# =========================================================
@router.get("/resumen/{titulo_id}", response_model=ProduccionResumenTituloOut)
async def get_resumen_produccion_titulo(
    titulo_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == titulo_id)
        )
    ).scalar_one_or_none()

    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    if user.rol == UserRole.titular and titulo.id_titular != user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    stmt = select(
        func.count(Produccion.id),
        func.coalesce(func.sum(Produccion.cantidad_bruto), 0),
        func.coalesce(func.sum(Produccion.cantidad_puro), 0),
        func.min(Produccion.fecha_produccion),
        func.max(Produccion.fecha_produccion),
        func.max(Produccion.unidad_cantidad_bruto),
        func.max(Produccion.unidad_cantidad_puro),
    ).where(Produccion.id_titulo_minero == titulo_id)

    res = await db.execute(stmt)
    row = res.first()

    return ProduccionResumenTituloOut(
        id_titulo_minero=titulo_id,
        total_registros=row[0],
        total_bruto=row[1],
        unidad_bruto=row[5],
        total_puro=row[2],
        unidad_puro=row[6],
        primera_fecha=row[3],
        ultima_fecha=row[4],
    )


# =========================================================
# DASHBOARD PRODUCCIÓN POR TÍTULO (GEOVISOR)
# =========================================================
@router.get("/dashboard/{titulo_id}", response_model=ProduccionDashboardTituloOut)
async def get_dashboard_produccion_titulo(
    titulo_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == titulo_id)
        )
    ).scalar_one_or_none()

    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    if user.rol == UserRole.titular and titulo.id_titular != user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    stmt = select(
        func.count(Produccion.id),
        func.coalesce(func.sum(Produccion.cantidad_bruto), 0),
        func.coalesce(func.sum(Produccion.cantidad_puro), 0),
        func.avg(Produccion.ley_mineral),
        func.min(Produccion.fecha_produccion),
        func.max(Produccion.fecha_produccion),
        func.max(Produccion.unidad_cantidad_bruto),
        func.max(Produccion.unidad_cantidad_puro),
        func.count(func.distinct(Produccion.id_frente_produccion)),
    ).where(Produccion.id_titulo_minero == titulo_id)

    res = await db.execute(stmt)
    row = res.first()

    return ProduccionDashboardTituloOut(
        id_titulo_minero=titulo_id,
        total_registros=row[0],
        total_bruto=row[1],
        unidad_bruto=row[6],
        total_puro=row[2],
        unidad_puro=row[7],
        ley_promedio=row[3],
        primera_fecha=row[4],
        ultima_fecha=row[5],
        total_frentes_activos=row[8],
    )



# =========================================================
# CONTEXT — CONTEXTO AUTOMÁTICO PARA REGISTRO DE PRODUCCIÓN
# =========================================================
@router.get("/contexto", response_model=ProduccionContextOut)
async def get_produccion_contexto(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.operario)),
):
    res = await db.execute(
        select(OperarioProfile).where(OperarioProfile.id_usuario == user.id)
    )
    op_profile = res.scalar_one_or_none()

    if not op_profile:
        raise HTTPException(status_code=403, detail="Operario sin perfil asociado")

    if op_profile.id_titulo_principal is None:
        raise HTTPException(
            status_code=409,
            detail="Operario sin título principal asignado",
        )

    id_titulo_minero = op_profile.id_titulo_principal

    frentes_res = await db.execute(
        select(OperarioFrente.id_frente_produccion).where(
            OperarioFrente.id_operario == user.id
        )
    )
    frentes_ids = list(frentes_res.scalars().all())

    if len(frentes_ids) != 1:
        raise HTTPException(
            status_code=409,
            detail="Operario debe tener exactamente un frente asignado",
        )

    id_frente_produccion = frentes_ids[0]

    minerales_res = await db.execute(
        select(TituloMineral.id_mineral).where(
            TituloMineral.id_titulo_minero == id_titulo_minero
        )
    )
    minerales_ids = list(minerales_res.scalars().all())

    if len(minerales_ids) != 1:
        raise HTTPException(
            status_code=409,
            detail="Título minero debe tener exactamente un mineral",
        )

    id_mineral = minerales_ids[0]

    turnos_res = await db.execute(select(Turno.id))
    turnos = [
        ProduccionContextTurnoOut(id=t)
        for t in turnos_res.scalars().all()
    ]

    return ProduccionContextOut(
        id_operario=user.id,
        id_titulo_minero=id_titulo_minero,
        id_frente_produccion=id_frente_produccion,
        id_mineral=id_mineral,
        turnos=turnos,
    )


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
# UPDATE (CORRECCIONES) — SOLO ADMIN
# =========================================================
@router.put("/{produccion_id}", response_model=ProduccionOut)
async def update_produccion(
    produccion_id: int,
    data: ProduccionUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    prod = (
        await db.execute(
            select(Produccion).where(Produccion.id == produccion_id)
        )
    ).scalar_one_or_none()

    if not prod:
        raise HTTPException(status_code=404, detail="Producción no encontrada")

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

    if prod.cantidad_bruto is not None and prod.cantidad_bruto <= 0:
        raise HTTPException(
            status_code=422,
            detail="cantidad_bruto debe ser mayor que 0",
        )

    if prod.cantidad_puro is not None and prod.cantidad_puro < 0:
        raise HTTPException(
            status_code=422,
            detail="cantidad_puro no puede ser negativa",
        )

    if (
        prod.cantidad_bruto is not None
        and prod.cantidad_puro is not None
        and prod.cantidad_puro > prod.cantidad_bruto
    ):
        raise HTTPException(
            status_code=422,
            detail="cantidad_puro no puede ser mayor que cantidad_bruto",
        )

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

    