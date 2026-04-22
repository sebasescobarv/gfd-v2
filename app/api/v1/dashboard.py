from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.db import get_db
from app.core.deps import require_role
from app.models.mineral import Mineral
from app.models.produccion import ProduccionCruda, ProduccionMineral
from app.models.titulo_mineral import TituloMineral
from app.models.titulo_minero import TituloMinero
from app.models.user import User, UserRole

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


# ── Response schemas ──────────────────────────────────────────────────────────

class KPIsOut(BaseModel):
    toneladas_totales: float
    gramos_totales: float
    titulos_activos: int
    titulos_con_alertas: int


class PeriodoOut(BaseModel):
    periodo: str
    toneladas: float
    gramos: float


class PorMineralOut(BaseModel):
    id_mineral: int
    nombre: str
    cantidad_gramos: float


class PorDepartamentoOut(BaseModel):
    departamento: str | None
    toneladas: float


class PorTituloOut(BaseModel):
    id: int
    placa_mina: str
    nombre_proyecto: str | None
    titular: str
    mineral: str | None
    municipio: str | None
    toneladas: float
    gramos: float
    inversion_global: float | None
    inversion_ejecutada: float | None


class AlertaOut(BaseModel):
    id: int
    placa_mina: str
    motivo: str
    severidad: str  # "alta" | "media" | "baja"


class DashboardProduccionOut(BaseModel):
    kpis: KPIsOut
    serie_temporal: list[PeriodoOut]
    por_mineral: list[PorMineralOut]
    por_departamento: list[PorDepartamentoOut]
    por_titulo: list[PorTituloOut]
    alertas: list[AlertaOut]


# ── Helpers ───────────────────────────────────────────────────────────────────

def _apply(stmt, filters: list):
    if filters:
        return stmt.where(and_(*filters))
    return stmt


def _cruda_filters(
    fecha_inicio: date | None,
    fecha_fin: date | None,
    id_titulo_minero: int | None,
) -> list:
    f = []
    if fecha_inicio:
        f.append(func.date(ProduccionCruda.fecha) >= fecha_inicio)
    if fecha_fin:
        f.append(func.date(ProduccionCruda.fecha) <= fecha_fin)
    if id_titulo_minero:
        f.append(ProduccionCruda.id_titulo_minero == id_titulo_minero)
    return f


def _mineral_filters(
    fecha_inicio: date | None,
    fecha_fin: date | None,
    id_mineral: int | None,
    id_titulo_minero: int | None,
) -> list:
    f = []
    if fecha_inicio:
        f.append(func.date(ProduccionMineral.fecha) >= fecha_inicio)
    if fecha_fin:
        f.append(func.date(ProduccionMineral.fecha) <= fecha_fin)
    if id_mineral:
        f.append(ProduccionMineral.id_mineral == id_mineral)
    if id_titulo_minero:
        f.append(ProduccionMineral.id_titulo_minero == id_titulo_minero)
    return f


def _titulo_filters(
    id_titulo_minero: int | None,
    departamento: str | None,
    municipio: str | None,
) -> list:
    f: list = [TituloMinero.is_active.is_(True)]
    if id_titulo_minero:
        f.append(TituloMinero.id == id_titulo_minero)
    if departamento:
        f.append(TituloMinero.departamento == departamento)
    if municipio:
        f.append(TituloMinero.municipio == municipio)
    return f


def _geo_titulo_filters(departamento: str | None, municipio: str | None) -> list:
    f = []
    if departamento:
        f.append(TituloMinero.departamento == departamento)
    if municipio:
        f.append(TituloMinero.municipio == municipio)
    return f


async def _build_dashboard(
    db,
    cruda_f: list,
    mineral_f: list,
    titulo_f: list,
    geo_f: list,
    intervalo: str,
    titular_scope: int | None = None,
) -> DashboardProduccionOut:
    need_geo = bool(geo_f)

    # ── KPIs ─────────────────────────────────────────────────────────────────
    cruda_stmt = select(func.coalesce(func.sum(ProduccionCruda.cantidad_toneladas), 0)).select_from(ProduccionCruda)
    cruda_stmt = _apply(cruda_stmt, cruda_f)
    if need_geo:
        cruda_stmt = cruda_stmt.join(TituloMinero, TituloMinero.id == ProduccionCruda.id_titulo_minero)
        cruda_stmt = _apply(cruda_stmt, geo_f)
    if titular_scope:
        cruda_stmt = cruda_stmt.join(TituloMinero, TituloMinero.id == ProduccionCruda.id_titulo_minero, isouter=True).where(TituloMinero.id_titular == titular_scope)

    mineral_stmt = select(func.coalesce(func.sum(ProduccionMineral.cantidad_gramos), 0)).select_from(ProduccionMineral)
    mineral_stmt = _apply(mineral_stmt, mineral_f)
    if titular_scope:
        mineral_stmt = mineral_stmt.join(TituloMinero, TituloMinero.id == ProduccionMineral.id_titulo_minero, isouter=True).where(TituloMinero.id_titular == titular_scope)

    toneladas_totales = float((await db.execute(cruda_stmt)).scalar() or 0)
    gramos_totales = float((await db.execute(mineral_stmt)).scalar() or 0)

    titulos_activos = (
        await db.execute(select(func.count(TituloMinero.id)).where(and_(*titulo_f)))
    ).scalar() or 0

    today = date.today()
    alert_cond = or_(
        and_(TituloMinero.fecha_expiracion.isnot(None), TituloMinero.fecha_expiracion <= today),
        TituloMinero.licencia_ambiental.is_(False),
        TituloMinero.pto.is_(False),
        TituloMinero.estado_titulo.in_(["suspendido", "cancelado", "caducado"]),
    )
    titulos_con_alertas = (
        await db.execute(
            select(func.count(TituloMinero.id)).where(and_(*titulo_f, alert_cond))
        )
    ).scalar() or 0

    kpis = KPIsOut(
        toneladas_totales=toneladas_totales,
        gramos_totales=gramos_totales,
        titulos_activos=titulos_activos,
        titulos_con_alertas=titulos_con_alertas,
    )

    # ── Serie temporal (ProduccionCruda + ProduccionMineral) ──────────────────
    periodo_expr_cruda = func.date_trunc(intervalo, ProduccionCruda.fecha)
    periodo_expr_mineral = func.date_trunc(intervalo, ProduccionMineral.fecha)

    cruda_cte = (
        select(
            periodo_expr_cruda.label("periodo"),
            func.coalesce(func.sum(ProduccionCruda.cantidad_toneladas), 0).label("tons"),
        )
        .select_from(ProduccionCruda)
        .group_by(periodo_expr_cruda)
    )
    cruda_cte = _apply(cruda_cte, cruda_f)
    if titular_scope:
        cruda_cte = cruda_cte.join(
            TituloMinero, TituloMinero.id == ProduccionCruda.id_titulo_minero, isouter=True
        ).where(TituloMinero.id_titular == titular_scope)
    cruda_cte = cruda_cte.cte("cruda_serie")

    mineral_cte = (
        select(
            periodo_expr_mineral.label("periodo"),
            func.coalesce(func.sum(ProduccionMineral.cantidad_gramos), 0).label("gramos"),
        )
        .select_from(ProduccionMineral)
        .group_by(periodo_expr_mineral)
    )
    mineral_cte = _apply(mineral_cte, mineral_f)
    if titular_scope:
        mineral_cte = mineral_cte.join(
            TituloMinero, TituloMinero.id == ProduccionMineral.id_titulo_minero, isouter=True
        ).where(TituloMinero.id_titular == titular_scope)
    mineral_cte = mineral_cte.cte("mineral_serie")

    periodos_union = (
        select(cruda_cte.c.periodo)
        .union(select(mineral_cte.c.periodo))
        .subquery("periodos")
    )
    serie_final = (
        select(
            periodos_union.c.periodo,
            func.coalesce(cruda_cte.c.tons, 0).label("tons"),
            func.coalesce(mineral_cte.c.gramos, 0).label("gramos"),
        )
        .select_from(periodos_union)
        .outerjoin(cruda_cte, cruda_cte.c.periodo == periodos_union.c.periodo)
        .outerjoin(mineral_cte, mineral_cte.c.periodo == periodos_union.c.periodo)
        .order_by(periodos_union.c.periodo)
    )

    serie_rows = (await db.execute(serie_final)).all()
    serie_temporal = [
        PeriodoOut(
            periodo=row.periodo.isoformat() if row.periodo else "",
            toneladas=float(row.tons),
            gramos=float(row.gramos),
        )
        for row in serie_rows
    ]

    # ── Por mineral (ProduccionMineral) ───────────────────────────────────────
    pm_stmt = (
        select(
            ProduccionMineral.id_mineral,
            Mineral.nombre.label("mineral_nombre"),
            func.coalesce(func.sum(ProduccionMineral.cantidad_gramos), 0).label("gramos"),
        )
        .select_from(ProduccionMineral)
        .join(Mineral, Mineral.id == ProduccionMineral.id_mineral)
        .group_by(ProduccionMineral.id_mineral, Mineral.nombre)
        .order_by(func.sum(ProduccionMineral.cantidad_gramos).desc())
    )
    pm_stmt = _apply(pm_stmt, mineral_f)
    if titular_scope:
        pm_stmt = pm_stmt.join(TituloMinero, TituloMinero.id == ProduccionMineral.id_titulo_minero, isouter=True).where(TituloMinero.id_titular == titular_scope)

    pm_rows = (await db.execute(pm_stmt)).all()
    por_mineral = [
        PorMineralOut(id_mineral=r.id_mineral, nombre=r.mineral_nombre, cantidad_gramos=float(r.gramos))
        for r in pm_rows
    ]

    # ── Por departamento (ProduccionCruda) ────────────────────────────────────
    dept_stmt = (
        select(
            TituloMinero.departamento,
            func.coalesce(func.sum(ProduccionCruda.cantidad_toneladas), 0).label("tons"),
        )
        .select_from(ProduccionCruda)
        .join(TituloMinero, TituloMinero.id == ProduccionCruda.id_titulo_minero)
        .group_by(TituloMinero.departamento)
        .order_by(func.sum(ProduccionCruda.cantidad_toneladas).desc())
    )
    dept_stmt = _apply(dept_stmt, cruda_f)
    dept_stmt = _apply(dept_stmt, geo_f)
    if titular_scope:
        dept_stmt = dept_stmt.where(TituloMinero.id_titular == titular_scope)

    dept_rows = (await db.execute(dept_stmt)).all()
    por_departamento = [
        PorDepartamentoOut(departamento=r.departamento, toneladas=float(r.tons))
        for r in dept_rows
    ]

    # ── Por título ────────────────────────────────────────────────────────────
    TitularUser = aliased(User, name="titular_user")

    mineral_subq = (
        select(func.string_agg(Mineral.nombre, ", "))
        .join(TituloMineral, TituloMineral.id_mineral == Mineral.id)
        .where(TituloMineral.id_titulo_minero == TituloMinero.id)
        .correlate(TituloMinero)
        .scalar_subquery()
    )

    gramos_subq = (
        select(func.coalesce(func.sum(ProduccionMineral.cantidad_gramos), 0))
        .where(ProduccionMineral.id_titulo_minero == TituloMinero.id)
        .correlate(TituloMinero)
        .scalar_subquery()
    )

    titulo_stmt = (
        select(
            TituloMinero.id,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            (TitularUser.nombre1 + " " + TitularUser.apellido1).label("titular"),
            mineral_subq.label("mineral"),
            TituloMinero.municipio,
            func.coalesce(func.sum(ProduccionCruda.cantidad_toneladas), 0).label("tons"),
            gramos_subq.label("gramos"),
            TituloMinero.inversion_global,
            TituloMinero.inversion_ejecutada,
        )
        .select_from(ProduccionCruda)
        .join(TituloMinero, TituloMinero.id == ProduccionCruda.id_titulo_minero)
        .join(TitularUser, TitularUser.id == TituloMinero.id_titular)
        .group_by(
            TituloMinero.id,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            TitularUser.nombre1,
            TitularUser.apellido1,
            TituloMinero.municipio,
            TituloMinero.inversion_global,
            TituloMinero.inversion_ejecutada,
        )
        .order_by(func.sum(ProduccionCruda.cantidad_toneladas).desc())
    )
    titulo_stmt = _apply(titulo_stmt, cruda_f)
    titulo_stmt = _apply(titulo_stmt, geo_f)
    if titular_scope:
        titulo_stmt = titulo_stmt.where(TituloMinero.id_titular == titular_scope)

    titulo_rows = (await db.execute(titulo_stmt)).all()
    por_titulo = [
        PorTituloOut(
            id=r.id,
            placa_mina=r.placa_mina,
            nombre_proyecto=r.nombre_proyecto,
            titular=r.titular,
            mineral=r.mineral,
            municipio=r.municipio,
            toneladas=float(r.tons),
            gramos=float(r.gramos),
            inversion_global=float(r.inversion_global) if r.inversion_global is not None else None,
            inversion_ejecutada=float(r.inversion_ejecutada) if r.inversion_ejecutada is not None else None,
        )
        for r in titulo_rows
    ]

    # ── Alertas ───────────────────────────────────────────────────────────────
    alertas_stmt = (
        select(
            TituloMinero.id,
            TituloMinero.placa_mina,
            TituloMinero.fecha_expiracion,
            TituloMinero.licencia_ambiental,
            TituloMinero.pto,
            TituloMinero.estado_titulo,
        )
        .where(and_(*titulo_f, alert_cond))
        .order_by(TituloMinero.id)
    )
    alertas_rows = (await db.execute(alertas_stmt)).all()

    alertas: list[AlertaOut] = []
    for row in alertas_rows:
        if row.fecha_expiracion and row.fecha_expiracion <= today:
            alertas.append(
                AlertaOut(
                    id=row.id,
                    placa_mina=row.placa_mina,
                    motivo="Título expirado" if row.fecha_expiracion < today else "Título expira hoy",
                    severidad="alta",
                )
            )
        if not row.licencia_ambiental:
            alertas.append(AlertaOut(id=row.id, placa_mina=row.placa_mina, motivo="Sin licencia ambiental", severidad="alta"))
        if not row.pto:
            alertas.append(AlertaOut(id=row.id, placa_mina=row.placa_mina, motivo="Sin PTO aprobado", severidad="media"))
        if row.estado_titulo in ("suspendido", "cancelado", "caducado"):
            alertas.append(
                AlertaOut(
                    id=row.id,
                    placa_mina=row.placa_mina,
                    motivo=f"Estado del título: {row.estado_titulo}",
                    severidad="alta" if row.estado_titulo in ("cancelado", "caducado") else "media",
                )
            )

    return DashboardProduccionOut(
        kpis=kpis,
        serie_temporal=serie_temporal,
        por_mineral=por_mineral,
        por_departamento=por_departamento,
        por_titulo=por_titulo,
        alertas=alertas,
    )


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/admin/produccion", response_model=DashboardProduccionOut)
async def get_dashboard_admin_produccion(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    id_mineral: Optional[int] = Query(None, gt=0),
    id_titulo_minero: Optional[int] = Query(None, gt=0),
    departamento: Optional[str] = Query(None),
    municipio: Optional[str] = Query(None),
    intervalo: str = Query("month"),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(require_role(UserRole.admin_gfd)),
):
    if intervalo not in {"day", "week", "month", "year"}:
        raise HTTPException(status_code=422, detail="intervalo debe ser: day | week | month | year")

    return await _build_dashboard(
        db=db,
        cruda_f=_cruda_filters(fecha_inicio, fecha_fin, id_titulo_minero),
        mineral_f=_mineral_filters(fecha_inicio, fecha_fin, id_mineral, id_titulo_minero),
        titulo_f=_titulo_filters(id_titulo_minero, departamento, municipio),
        geo_f=_geo_titulo_filters(departamento, municipio),
        intervalo=intervalo,
    )


@router.get("/titular/produccion", response_model=DashboardProduccionOut)
async def get_dashboard_titular_produccion(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    id_mineral: Optional[int] = Query(None, gt=0),
    id_titulo_minero: Optional[int] = Query(None, gt=0),
    intervalo: str = Query("month"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.titular)),
):
    if intervalo not in {"day", "week", "month", "year"}:
        raise HTTPException(status_code=422, detail="intervalo debe ser: day | week | month | year")

    if id_titulo_minero:
        owned = (
            await db.execute(
                select(TituloMinero.id).where(
                    TituloMinero.id == id_titulo_minero,
                    TituloMinero.id_titular == current_user.id,
                )
            )
        ).scalar()
        if not owned:
            raise HTTPException(status_code=403, detail="El título minero no pertenece al titular autenticado")

    titulo_f: list = [TituloMinero.is_active.is_(True), TituloMinero.id_titular == current_user.id]
    if id_titulo_minero:
        titulo_f.append(TituloMinero.id == id_titulo_minero)

    return await _build_dashboard(
        db=db,
        cruda_f=_cruda_filters(fecha_inicio, fecha_fin, id_titulo_minero),
        mineral_f=_mineral_filters(fecha_inicio, fecha_fin, id_mineral, id_titulo_minero),
        titulo_f=titulo_f,
        geo_f=[],
        intervalo=intervalo,
        titular_scope=current_user.id,
    )
