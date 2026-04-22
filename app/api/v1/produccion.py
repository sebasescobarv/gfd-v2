from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_role

from app.models.user import User, UserRole
from app.models.operario import OperarioProfile
from app.models.titulo_minero import TituloMinero
from app.models.mineral import Mineral
from app.models.produccion import ProduccionCruda, ProduccionMineral
from app.models.titulo_mineral import TituloMineral

from app.schemas.produccion import (
    ProduccionCrudaCreate,
    ProduccionCrudaAdminCreate,
    ProduccionCrudaUpdate,
    ProduccionCrudaOut,
    ProduccionCrudaListOut,
    ProduccionMineralCreate,
    ProduccionMineralAdminCreate,
    ProduccionMineralUpdate,
    ProduccionMineralOut,
    ProduccionMineralListOut,
    ProduccionContextOut,
)

router = APIRouter(prefix="/produccion", tags=["produccion"])


# ── Response schemas ──────────────────────────────────────────────────────────

class ProduccionDashboardTituloOut(BaseModel):
    id_titulo_minero: int
    total_registros: int
    total_bruto: float
    unidad_bruto: str | None
    total_puro: float
    unidad_puro: str | None
    primera_fecha: str | None
    ultima_fecha: str | None


# ── helpers ──────────────────────────────────────────────────────────────────

async def _get_operario_titulo(user: User, db: AsyncSession) -> OperarioProfile:
    """Devuelve el perfil del operario autenticado; lanza 403/409 si falta."""
    res = await db.execute(
        select(OperarioProfile).where(OperarioProfile.id_usuario == user.id)
    )
    op = res.scalar_one_or_none()
    if not op:
        raise HTTPException(status_code=403, detail="Operario sin perfil asociado")
    if op.id_titulo_minero is None:
        raise HTTPException(
            status_code=422,
            detail="Operario sin título minero asignado",
        )
    return op


# ── DASHBOARD POR TÍTULO ─────────────────────────────────────────────────────

@router.get("/dashboard/{titulo_id}", response_model=ProduccionDashboardTituloOut)
async def get_dashboard_produccion_titulo(
    titulo_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Resumen de producción para un título minero específico (usado por el geovisor)."""
    titulo = (
        await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    if user.rol == UserRole.titular and titulo.id_titular != user.id:
        raise HTTPException(status_code=403, detail="No autorizado")
    if user.rol == UserRole.operario:
        op = (
            await db.execute(
                select(OperarioProfile).where(OperarioProfile.id_usuario == user.id)
            )
        ).scalar_one_or_none()
        if not op or op.id_titulo_minero != titulo_id:
            raise HTTPException(status_code=403, detail="No autorizado")

    # Aggregate ProduccionCruda: count, sum, min/max fecha
    cruda_row = (
        await db.execute(
            select(
                func.count(ProduccionCruda.id),
                func.coalesce(func.sum(ProduccionCruda.cantidad_toneladas), 0),
                func.min(ProduccionCruda.fecha),
                func.max(ProduccionCruda.fecha),
            ).where(ProduccionCruda.id_titulo_minero == titulo_id)
        )
    ).one()

    total_registros: int = cruda_row[0] or 0
    total_bruto: float = float(cruda_row[1] or 0)
    primera_fecha: str | None = cruda_row[2].isoformat() if cruda_row[2] else None
    ultima_fecha: str | None = cruda_row[3].isoformat() if cruda_row[3] else None

    # Aggregate ProduccionMineral: sum gramos
    total_puro: float = float(
        (
            await db.execute(
                select(func.coalesce(func.sum(ProduccionMineral.cantidad_gramos), 0)).where(
                    ProduccionMineral.id_titulo_minero == titulo_id
                )
            )
        ).scalar()
        or 0
    )

    return ProduccionDashboardTituloOut(
        id_titulo_minero=titulo_id,
        total_registros=total_registros,
        total_bruto=total_bruto,
        unidad_bruto="toneladas",
        total_puro=total_puro,
        unidad_puro="gramos",
        primera_fecha=primera_fecha,
        ultima_fecha=ultima_fecha,
    )


# ── PRODUCCION CRUDA ─────────────────────────────────────────────────────────

@router.post("/cruda", response_model=ProduccionCrudaOut, status_code=201)
async def create_produccion_cruda(
    data: ProduccionCrudaCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.operario)),
):
    op = await _get_operario_titulo(user, db)

    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == op.id_titulo_minero)
        )
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    prod = ProduccionCruda(
        id_operario=user.id,
        id_titulo_minero=op.id_titulo_minero,
        fecha=datetime.now(timezone.utc),
        cantidad_toneladas=data.cantidad_toneladas,
        observaciones=data.observaciones.strip() if data.observaciones else None,
    )
    db.add(prod)
    await db.flush()

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="produccion_cruda",
        entidad_id=prod.id,
        descripcion=f"Creación produccion_cruda id={prod.id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


@router.get("/cruda", response_model=list[ProduccionCrudaListOut])
async def list_produccion_cruda(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = (
        select(
            ProduccionCruda,
            User.nombre1,
            User.apellido1,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
        )
        .join(User, User.id == ProduccionCruda.id_operario)
        .join(TituloMinero, TituloMinero.id == ProduccionCruda.id_titulo_minero)
    )

    if user.rol == UserRole.admin_gfd:
        pass
    elif user.rol == UserRole.operario:
        stmt = stmt.where(ProduccionCruda.id_operario == user.id)
    elif user.rol == UserRole.titular:
        stmt = stmt.where(TituloMinero.id_titular == user.id)
    else:
        raise HTTPException(status_code=403, detail="No autorizado")

    rows = (await db.execute(stmt.order_by(ProduccionCruda.id.desc()))).all()

    return [
        ProduccionCrudaListOut(
            id=prod.id,
            id_operario=prod.id_operario,
            operario_nombre=f"{nombre1} {apellido1}",
            id_titulo_minero=prod.id_titulo_minero,
            titulo_nombre=nombre_proyecto or placa,
            titulo_placa=placa,
            fecha=prod.fecha,
            cantidad_toneladas=float(prod.cantidad_toneladas),
        )
        for prod, nombre1, apellido1, placa, nombre_proyecto in rows
    ]


@router.post("/cruda/admin", response_model=ProduccionCrudaOut, status_code=201)
async def admin_create_produccion_cruda(
    data: ProduccionCrudaAdminCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == data.id_titulo_minero)
        )
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    prod = ProduccionCruda(
        id_operario=data.id_operario,
        id_titulo_minero=data.id_titulo_minero,
        fecha=data.fecha,
        cantidad_toneladas=data.cantidad_toneladas,
        observaciones=data.observaciones.strip() if data.observaciones else None,
    )
    db.add(prod)
    await db.flush()

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="produccion_cruda",
        entidad_id=prod.id,
        descripcion=f"Admin creó produccion_cruda id={prod.id} para operario {data.id_operario}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


@router.get("/cruda/{produccion_id}", response_model=ProduccionCrudaOut)
async def get_produccion_cruda(
    produccion_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prod = (
        await db.execute(
            select(ProduccionCruda).where(ProduccionCruda.id == produccion_id)
        )
    ).scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=404, detail="Registro no encontrado")

    if user.rol == UserRole.admin_gfd:
        return prod
    if user.rol == UserRole.operario:
        if prod.id_operario != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        return prod
    if user.rol == UserRole.titular:
        titulo = (
            await db.execute(
                select(TituloMinero).where(TituloMinero.id == prod.id_titulo_minero)
            )
        ).scalar_one_or_none()
        if not titulo or titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        return prod
    raise HTTPException(status_code=403, detail="No autorizado")


@router.put("/cruda/{produccion_id}", response_model=ProduccionCrudaOut)
async def update_produccion_cruda(
    produccion_id: int,
    data: ProduccionCrudaUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    prod = (
        await db.execute(
            select(ProduccionCruda).where(ProduccionCruda.id == produccion_id)
        )
    ).scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=404, detail="Registro no encontrado")

    payload = data.model_dump(exclude_unset=True)
    for field, value in payload.items():
        if value is not None:
            setattr(prod, field, value)

    prod.updated_at = datetime.utcnow()

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="produccion_cruda",
        entidad_id=produccion_id,
        descripcion=f"Corrección produccion_cruda id={produccion_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


# ── PRODUCCION MINERAL ───────────────────────────────────────────────────────

@router.post("/mineral", response_model=ProduccionMineralOut, status_code=201)
async def create_produccion_mineral(
    data: ProduccionMineralCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.operario)),
):
    op = await _get_operario_titulo(user, db)

    # Validar que el mineral pertenezca al título del operario
    tm = (
        await db.execute(
            select(TituloMineral).where(
                TituloMineral.id_titulo_minero == op.id_titulo_minero,
                TituloMineral.id_mineral == data.id_mineral,
            )
        )
    ).scalar_one_or_none()
    if not tm:
        raise HTTPException(
            status_code=422,
            detail="El mineral no está asociado al título minero del operario",
        )

    prod = ProduccionMineral(
        id_operario=user.id,
        id_titulo_minero=op.id_titulo_minero,
        id_mineral=data.id_mineral,
        fecha=datetime.now(timezone.utc),
        cantidad_gramos=data.cantidad_gramos,
        observaciones=data.observaciones.strip() if data.observaciones else None,
    )
    db.add(prod)
    await db.flush()

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="produccion_mineral",
        entidad_id=prod.id,
        descripcion=f"Creación produccion_mineral id={prod.id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


@router.get("/mineral", response_model=list[ProduccionMineralListOut])
async def list_produccion_mineral(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = (
        select(
            ProduccionMineral,
            User.nombre1,
            User.apellido1,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            Mineral.nombre,
        )
        .join(User, User.id == ProduccionMineral.id_operario)
        .join(TituloMinero, TituloMinero.id == ProduccionMineral.id_titulo_minero)
        .join(Mineral, Mineral.id == ProduccionMineral.id_mineral)
    )

    if user.rol == UserRole.admin_gfd:
        pass
    elif user.rol == UserRole.operario:
        stmt = stmt.where(ProduccionMineral.id_operario == user.id)
    elif user.rol == UserRole.titular:
        stmt = stmt.where(TituloMinero.id_titular == user.id)
    else:
        raise HTTPException(status_code=403, detail="No autorizado")

    rows = (await db.execute(stmt.order_by(ProduccionMineral.id.desc()))).all()

    return [
        ProduccionMineralListOut(
            id=prod.id,
            id_operario=prod.id_operario,
            operario_nombre=f"{nombre1} {apellido1}",
            id_titulo_minero=prod.id_titulo_minero,
            titulo_nombre=nombre_proyecto or placa,
            titulo_placa=placa,
            id_mineral=prod.id_mineral,
            mineral_nombre=mineral_nombre,
            fecha=prod.fecha,
            cantidad_gramos=float(prod.cantidad_gramos),
        )
        for prod, nombre1, apellido1, placa, nombre_proyecto, mineral_nombre in rows
    ]


@router.post("/mineral/admin", response_model=ProduccionMineralOut, status_code=201)
async def admin_create_produccion_mineral(
    data: ProduccionMineralAdminCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == data.id_titulo_minero)
        )
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    prod = ProduccionMineral(
        id_operario=data.id_operario,
        id_titulo_minero=data.id_titulo_minero,
        id_mineral=data.id_mineral,
        fecha=data.fecha,
        cantidad_gramos=data.cantidad_gramos,
        observaciones=data.observaciones.strip() if data.observaciones else None,
    )
    db.add(prod)
    await db.flush()

    await audit(
        db,
        user_id=user.id,
        accion="create",
        entidad="produccion_mineral",
        entidad_id=prod.id,
        descripcion=f"Admin creó produccion_mineral id={prod.id} para operario {data.id_operario}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


@router.get("/mineral/{produccion_id}", response_model=ProduccionMineralOut)
async def get_produccion_mineral(
    produccion_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prod = (
        await db.execute(
            select(ProduccionMineral).where(ProduccionMineral.id == produccion_id)
        )
    ).scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=404, detail="Registro no encontrado")

    if user.rol == UserRole.admin_gfd:
        return prod
    if user.rol == UserRole.operario:
        if prod.id_operario != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        return prod
    if user.rol == UserRole.titular:
        titulo = (
            await db.execute(
                select(TituloMinero).where(TituloMinero.id == prod.id_titulo_minero)
            )
        ).scalar_one_or_none()
        if not titulo or titulo.id_titular != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        return prod
    raise HTTPException(status_code=403, detail="No autorizado")


@router.put("/mineral/{produccion_id}", response_model=ProduccionMineralOut)
async def update_produccion_mineral(
    produccion_id: int,
    data: ProduccionMineralUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    prod = (
        await db.execute(
            select(ProduccionMineral).where(ProduccionMineral.id == produccion_id)
        )
    ).scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=404, detail="Registro no encontrado")

    payload = data.model_dump(exclude_unset=True)
    for field, value in payload.items():
        if value is not None:
            setattr(prod, field, value)

    prod.updated_at = datetime.utcnow()

    await audit(
        db,
        user_id=user.id,
        accion="update",
        entidad="produccion_mineral",
        entidad_id=produccion_id,
        descripcion=f"Corrección produccion_mineral id={produccion_id}",
        origen_ip=request.client.host if request.client else None,
    )

    await db.commit()
    await db.refresh(prod)
    return prod


# ── CONTEXTO (solo operario) ─────────────────────────────────────────────────

@router.get("/contexto", response_model=ProduccionContextOut)
async def get_produccion_contexto(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.operario)),
):
    op = await _get_operario_titulo(user, db)

    # Buscar mineral único del título (None si hay varios o ninguno)
    minerales = (
        await db.execute(
            select(TituloMineral.id_mineral).where(
                TituloMineral.id_titulo_minero == op.id_titulo_minero
            )
        )
    ).scalars().all()

    id_mineral = minerales[0] if len(minerales) == 1 else None

    return ProduccionContextOut(
        id_operario=user.id,
        id_titulo_minero=op.id_titulo_minero,
        id_mineral=id_mineral,
        minerales_ids=list(minerales),
    )
