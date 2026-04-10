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
from app.models.frente_produccion import FrenteProduccion
from app.models.mineral import Mineral
from app.models.produccion import Produccion
from app.models.titulo_mineral import TituloMineral
from app.models.titulo_minero import TituloMinero
from app.models.user import User, UserRole

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


# ── Response schemas ─────────────────────────────────────────────────────

class KPIsOut(BaseModel):
    cantidad_bruta_total: float
    cantidad_pura_total: float
    ley_mineral_promedio: float | None
    titulos_activos: int
    titulos_con_alertas: int


class PeriodoOut(BaseModel):
    periodo: str
    cantidad_bruta: float
    cantidad_pura: float


class PorMineralOut(BaseModel):
    id_mineral: int
    nombre: str
    cantidad_bruta: float
    cantidad_pura: float


class PorDepartamentoOut(BaseModel):
    departamento: str | None
    cantidad_bruta: float


class PorTituloOut(BaseModel):
    id: int
    placa_mina: str
    nombre_proyecto: str | None
    titular: str
    mineral: str | None
    municipio: str | None
    cantidad_bruta: float
    cantidad_pura: float
    ley_promedio: float | None
    inversion_global: float | None
    inversion_ejecutada: float | None


class AlertaOut(BaseModel):
    id: int
    placa_mina: str
    motivo: str
    severidad: str  # "alta" | "media" | "baja"


class PorFrenteOut(BaseModel):
    id_frente: int
    nombre: str
    cantidad_bruta: float
    cantidad_pura: float


class DashboardProduccionOut(BaseModel):
    kpis: KPIsOut
    serie_temporal: list[PeriodoOut]
    por_mineral: list[PorMineralOut]
    por_departamento: list[PorDepartamentoOut]
    por_titulo: list[PorTituloOut]
    alertas: list[AlertaOut]
    por_frente: list[PorFrenteOut]


# ── Helpers ──────────────────────────────────────────────────────────────

def _apply(stmt, filters: list):
    """Apply a list of WHERE clauses only when non-empty."""
    if filters:
        return stmt.where(and_(*filters))
    return stmt


def _prod_filters(
    fecha_inicio: date | None,
    fecha_fin: date | None,
    id_mineral: int | None,
    id_titulo_minero: int | None,
    id_frente_produccion: int | None,
) -> list:
    f = []
    if fecha_inicio:
        f.append(func.date(Produccion.fecha_produccion) >= fecha_inicio)
    if fecha_fin:
        f.append(func.date(Produccion.fecha_produccion) <= fecha_fin)
    if id_mineral:
        f.append(Produccion.id_mineral == id_mineral)
    if id_titulo_minero:
        f.append(Produccion.id_titulo_minero == id_titulo_minero)
    if id_frente_produccion:
        f.append(Produccion.id_frente_produccion == id_frente_produccion)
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
    """Filters on TituloMinero used when joining from Produccion queries."""
    f = []
    if departamento:
        f.append(TituloMinero.departamento == departamento)
    if municipio:
        f.append(TituloMinero.municipio == municipio)
    return f


# ── Endpoint ─────────────────────────────────────────────────────────────

@router.get("/admin/produccion", response_model=DashboardProduccionOut)
async def get_dashboard_admin_produccion(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    id_mineral: Optional[int] = Query(None, gt=0),
    id_titulo_minero: Optional[int] = Query(None, gt=0),
    id_frente_produccion: Optional[int] = Query(None, gt=0),
    departamento: Optional[str] = Query(None),
    municipio: Optional[str] = Query(None),
    intervalo: str = Query("month"),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(require_role(UserRole.admin_gfd)),
):
    if intervalo not in {"day", "week", "month", "year"}:
        raise HTTPException(
            status_code=422,
            detail="intervalo debe ser: day | week | month | year",
        )

    prod_f = _prod_filters(
        fecha_inicio, fecha_fin, id_mineral, id_titulo_minero, id_frente_produccion
    )
    titulo_f = _titulo_filters(id_titulo_minero, departamento, municipio)
    geo_f = _geo_titulo_filters(departamento, municipio)
    need_titulo_join = bool(geo_f)

    # ── KPIs: producción ──────────────────────────────────────────────────
    kpi_stmt = select(
        func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
        func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        func.avg(Produccion.ley_mineral).label("ley_avg"),
    ).select_from(Produccion)
    kpi_stmt = _apply(kpi_stmt, prod_f)
    if need_titulo_join:
        kpi_stmt = kpi_stmt.join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        kpi_stmt = _apply(kpi_stmt, geo_f)
    kpi_row = (await db.execute(kpi_stmt)).first()

    # ── KPIs: títulos activos y con alertas ───────────────────────────────
    titulos_activos = (
        await db.execute(
            select(func.count(TituloMinero.id)).where(and_(*titulo_f))
        )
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
        cantidad_bruta_total=float(kpi_row.bruta),
        cantidad_pura_total=float(kpi_row.pura),
        ley_mineral_promedio=float(kpi_row.ley_avg) if kpi_row.ley_avg is not None else None,
        titulos_activos=titulos_activos,
        titulos_con_alertas=titulos_con_alertas,
    )

    # ── Serie temporal ────────────────────────────────────────────────────
    periodo_expr = func.date_trunc(intervalo, Produccion.fecha_produccion)
    serie_stmt = (
        select(
            periodo_expr.label("periodo"),
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        )
        .select_from(Produccion)
        .group_by(periodo_expr)
        .order_by(periodo_expr)
    )
    serie_stmt = _apply(serie_stmt, prod_f)
    if need_titulo_join:
        serie_stmt = serie_stmt.join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        serie_stmt = _apply(serie_stmt, geo_f)

    serie_rows = (await db.execute(serie_stmt)).all()
    serie_temporal = [
        PeriodoOut(
            periodo=row.periodo.isoformat() if row.periodo else "",
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
        )
        for row in serie_rows
    ]

    # ── Por mineral ───────────────────────────────────────────────────────
    mineral_stmt = (
        select(
            Produccion.id_mineral,
            Mineral.nombre.label("mineral_nombre"),
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        )
        .select_from(Produccion)
        .join(Mineral, Mineral.id == Produccion.id_mineral)
        .group_by(Produccion.id_mineral, Mineral.nombre)
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    mineral_stmt = _apply(mineral_stmt, prod_f)
    if need_titulo_join:
        mineral_stmt = mineral_stmt.join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        mineral_stmt = _apply(mineral_stmt, geo_f)

    mineral_rows = (await db.execute(mineral_stmt)).all()
    por_mineral = [
        PorMineralOut(
            id_mineral=row.id_mineral,
            nombre=row.mineral_nombre,
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
        )
        for row in mineral_rows
    ]

    # ── Por departamento ──────────────────────────────────────────────────
    dept_stmt = (
        select(
            TituloMinero.departamento,
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
        )
        .select_from(Produccion)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        .group_by(TituloMinero.departamento)
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    dept_stmt = _apply(dept_stmt, prod_f)
    dept_stmt = _apply(dept_stmt, geo_f)

    dept_rows = (await db.execute(dept_stmt)).all()
    por_departamento = [
        PorDepartamentoOut(
            departamento=row.departamento,
            cantidad_bruta=float(row.bruta),
        )
        for row in dept_rows
    ]

    # ── Por título ────────────────────────────────────────────────────────
    TitularUser = aliased(User, name="titular_user")

    mineral_subq = (
        select(func.string_agg(Mineral.nombre, ", "))
        .join(TituloMineral, TituloMineral.id_mineral == Mineral.id)
        .where(TituloMineral.id_titulo_minero == TituloMinero.id)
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
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
            func.avg(Produccion.ley_mineral).label("ley_avg"),
            TituloMinero.inversion_global,
            TituloMinero.inversion_ejecutada,
        )
        .select_from(Produccion)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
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
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    titulo_stmt = _apply(titulo_stmt, prod_f)
    titulo_stmt = _apply(titulo_stmt, geo_f)

    titulo_rows = (await db.execute(titulo_stmt)).all()
    por_titulo = [
        PorTituloOut(
            id=row.id,
            placa_mina=row.placa_mina,
            nombre_proyecto=row.nombre_proyecto,
            titular=row.titular,
            mineral=row.mineral,
            municipio=row.municipio,
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
            ley_promedio=float(row.ley_avg) if row.ley_avg is not None else None,
            inversion_global=float(row.inversion_global) if row.inversion_global is not None else None,
            inversion_ejecutada=float(row.inversion_ejecutada) if row.inversion_ejecutada is not None else None,
        )
        for row in titulo_rows
    ]

    # ── Alertas ───────────────────────────────────────────────────────────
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
            alertas.append(
                AlertaOut(
                    id=row.id,
                    placa_mina=row.placa_mina,
                    motivo="Sin licencia ambiental",
                    severidad="alta",
                )
            )
        if not row.pto:
            alertas.append(
                AlertaOut(
                    id=row.id,
                    placa_mina=row.placa_mina,
                    motivo="Sin PTO aprobado",
                    severidad="media",
                )
            )
        if row.estado_titulo in ("suspendido", "cancelado", "caducado"):
            alertas.append(
                AlertaOut(
                    id=row.id,
                    placa_mina=row.placa_mina,
                    motivo=f"Estado del título: {row.estado_titulo}",
                    severidad="alta" if row.estado_titulo in ("cancelado", "caducado") else "media",
                )
            )

    # ── Por frente ────────────────────────────────────────────────────────
    frente_stmt = (
        select(
            FrenteProduccion.id.label("id_frente"),
            FrenteProduccion.nombre,
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        )
        .select_from(Produccion)
        .join(FrenteProduccion, FrenteProduccion.id == Produccion.id_frente_produccion)
        .group_by(FrenteProduccion.id, FrenteProduccion.nombre)
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    frente_stmt = _apply(frente_stmt, prod_f)
    if need_titulo_join:
        frente_stmt = frente_stmt.join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        frente_stmt = _apply(frente_stmt, geo_f)

    frente_rows = (await db.execute(frente_stmt)).all()
    por_frente = [
        PorFrenteOut(
            id_frente=row.id_frente,
            nombre=row.nombre,
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
        )
        for row in frente_rows
    ]

    return DashboardProduccionOut(
        kpis=kpis,
        serie_temporal=serie_temporal,
        por_mineral=por_mineral,
        por_departamento=por_departamento,
        por_titulo=por_titulo,
        alertas=alertas,
        por_frente=por_frente,
    )


# ── Titular endpoint ──────────────────────────────────────────────────────

@router.get("/titular/produccion", response_model=DashboardProduccionOut)
async def get_dashboard_titular_produccion(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    id_mineral: Optional[int] = Query(None, gt=0),
    id_titulo_minero: Optional[int] = Query(None, gt=0),
    id_frente_produccion: Optional[int] = Query(None, gt=0),
    intervalo: str = Query("month"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.titular)),
):
    if intervalo not in {"day", "week", "month", "year"}:
        raise HTTPException(
            status_code=422,
            detail="intervalo debe ser: day | week | month | year",
        )

    # Verify ownership of id_titulo_minero before applying filter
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
            raise HTTPException(
                status_code=403,
                detail="El título minero no pertenece al titular autenticado",
            )

    # Always scope production to this titular's titles
    titular_f = [TituloMinero.id_titular == current_user.id]
    prod_f = _prod_filters(fecha_inicio, fecha_fin, id_mineral, id_titulo_minero, id_frente_produccion)
    all_prod_f = prod_f + titular_f

    # ── KPIs: producción ──────────────────────────────────────────────────
    kpi_stmt = (
        select(
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
            func.avg(Produccion.ley_mineral).label("ley_avg"),
        )
        .select_from(Produccion)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
    )
    kpi_stmt = _apply(kpi_stmt, all_prod_f)
    kpi_row = (await db.execute(kpi_stmt)).first()

    # ── KPIs: títulos activos y con alertas ───────────────────────────────
    titulo_f: list = [TituloMinero.is_active.is_(True), TituloMinero.id_titular == current_user.id]
    if id_titulo_minero:
        titulo_f.append(TituloMinero.id == id_titulo_minero)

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
        cantidad_bruta_total=float(kpi_row.bruta),
        cantidad_pura_total=float(kpi_row.pura),
        ley_mineral_promedio=float(kpi_row.ley_avg) if kpi_row.ley_avg is not None else None,
        titulos_activos=titulos_activos,
        titulos_con_alertas=titulos_con_alertas,
    )

    # ── Serie temporal ────────────────────────────────────────────────────
    periodo_expr = func.date_trunc(intervalo, Produccion.fecha_produccion)
    serie_stmt = (
        select(
            periodo_expr.label("periodo"),
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        )
        .select_from(Produccion)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        .group_by(periodo_expr)
        .order_by(periodo_expr)
    )
    serie_stmt = _apply(serie_stmt, all_prod_f)
    serie_rows = (await db.execute(serie_stmt)).all()
    serie_temporal = [
        PeriodoOut(
            periodo=row.periodo.isoformat() if row.periodo else "",
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
        )
        for row in serie_rows
    ]

    # ── Por mineral ───────────────────────────────────────────────────────
    mineral_stmt = (
        select(
            Produccion.id_mineral,
            Mineral.nombre.label("mineral_nombre"),
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        )
        .select_from(Produccion)
        .join(Mineral, Mineral.id == Produccion.id_mineral)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        .group_by(Produccion.id_mineral, Mineral.nombre)
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    mineral_stmt = _apply(mineral_stmt, all_prod_f)
    mineral_rows = (await db.execute(mineral_stmt)).all()
    por_mineral = [
        PorMineralOut(
            id_mineral=row.id_mineral,
            nombre=row.mineral_nombre,
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
        )
        for row in mineral_rows
    ]

    # ── Por título ────────────────────────────────────────────────────────
    TitularUser = aliased(User, name="titular_user")

    mineral_subq = (
        select(func.string_agg(Mineral.nombre, ", "))
        .join(TituloMineral, TituloMineral.id_mineral == Mineral.id)
        .where(TituloMineral.id_titulo_minero == TituloMinero.id)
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
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
            func.avg(Produccion.ley_mineral).label("ley_avg"),
            TituloMinero.inversion_global,
            TituloMinero.inversion_ejecutada,
        )
        .select_from(Produccion)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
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
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    titulo_stmt = _apply(titulo_stmt, all_prod_f)
    titulo_rows = (await db.execute(titulo_stmt)).all()
    por_titulo = [
        PorTituloOut(
            id=row.id,
            placa_mina=row.placa_mina,
            nombre_proyecto=row.nombre_proyecto,
            titular=row.titular,
            mineral=row.mineral,
            municipio=row.municipio,
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
            ley_promedio=float(row.ley_avg) if row.ley_avg is not None else None,
            inversion_global=float(row.inversion_global) if row.inversion_global is not None else None,
            inversion_ejecutada=float(row.inversion_ejecutada) if row.inversion_ejecutada is not None else None,
        )
        for row in titulo_rows
    ]

    # ── Alertas ───────────────────────────────────────────────────────────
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
            alertas.append(
                AlertaOut(id=row.id, placa_mina=row.placa_mina, motivo="Sin licencia ambiental", severidad="alta")
            )
        if not row.pto:
            alertas.append(
                AlertaOut(id=row.id, placa_mina=row.placa_mina, motivo="Sin PTO aprobado", severidad="media")
            )
        if row.estado_titulo in ("suspendido", "cancelado", "caducado"):
            alertas.append(
                AlertaOut(
                    id=row.id,
                    placa_mina=row.placa_mina,
                    motivo=f"Estado del título: {row.estado_titulo}",
                    severidad="alta" if row.estado_titulo in ("cancelado", "caducado") else "media",
                )
            )

    # ── Por frente ────────────────────────────────────────────────────────
    frente_stmt = (
        select(
            FrenteProduccion.id.label("id_frente"),
            FrenteProduccion.nombre,
            func.coalesce(func.sum(Produccion.cantidad_bruto), 0).label("bruta"),
            func.coalesce(func.sum(Produccion.cantidad_puro), 0).label("pura"),
        )
        .select_from(Produccion)
        .join(FrenteProduccion, FrenteProduccion.id == Produccion.id_frente_produccion)
        .join(TituloMinero, TituloMinero.id == Produccion.id_titulo_minero)
        .group_by(FrenteProduccion.id, FrenteProduccion.nombre)
        .order_by(func.sum(Produccion.cantidad_bruto).desc())
    )
    frente_stmt = _apply(frente_stmt, all_prod_f)
    frente_rows = (await db.execute(frente_stmt)).all()
    por_frente = [
        PorFrenteOut(
            id_frente=row.id_frente,
            nombre=row.nombre,
            cantidad_bruta=float(row.bruta),
            cantidad_pura=float(row.pura),
        )
        for row in frente_rows
    ]

    return DashboardProduccionOut(
        kpis=kpis,
        serie_temporal=serie_temporal,
        por_mineral=por_mineral,
        por_departamento=[],
        por_titulo=por_titulo,
        alertas=alertas,
        por_frente=por_frente,
    )
