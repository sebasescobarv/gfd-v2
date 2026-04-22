from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import audit_durable, get_origen_ip, ACTION_CREATE, ACTION_UPDATE
from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.models.titulo_minero import TituloMinero
from app.models.user import User, UserRole
from app.schemas.titulo_minero import (
    TituloMineroCreate,
    TituloMineroOut,
    TituloMineroListOut,
    TituloMineroUpdate,
)

router = APIRouter(prefix="/titulos-mineros", tags=["titulos-mineros"])


def _full_name(user: User | None) -> str | None:
    if user is None:
        return None
    parts = [user.nombre1, user.nombre2, user.apellido1, user.apellido2]
    return " ".join(p for p in parts if p)


def _build_out(titulo: TituloMinero, admin: User | None = None, titular: User | None = None) -> TituloMineroOut:
    return TituloMineroOut(
        id=titulo.id,
        id_admin_creador=titulo.id_admin_creador,
        id_titular=titulo.id_titular,
        operador=titulo.operador,
        tipo_operador=titulo.tipo_operador,
        tipo_documento_operador=titulo.tipo_documento_operador,
        numero_documento_operador=titulo.numero_documento_operador,
        placa_mina=titulo.placa_mina,
        nombre_proyecto=titulo.nombre_proyecto,
        etapa_actual=titulo.etapa_actual,
        departamento=titulo.departamento,
        municipio=titulo.municipio,
        lat=titulo.lat,
        lng=titulo.lng,
        reservas_minerales=titulo.reservas_minerales,
        tipo_mina=titulo.tipo_mina,
        tipo_explotacion=titulo.tipo_explotacion,
        vida_util=titulo.vida_util,
        fecha_expiracion=titulo.fecha_expiracion,
        licencia_ambiental=titulo.licencia_ambiental,
        autoridad_ambiental=titulo.autoridad_ambiental,
        resolucion_licencia_ambiental=titulo.resolucion_licencia_ambiental,
        ruta_pdf_licencia_ambiental=titulo.ruta_pdf_licencia_ambiental,
        inversion_global=titulo.inversion_global,
        inversion_ejecutada=titulo.inversion_ejecutada,
        empleados=titulo.empleados,
        tipo_yacimiento=titulo.tipo_yacimiento,
        pto=titulo.pto,
        resolucion_aprobado_anm=titulo.resolucion_aprobado_anm,
        ruta_pdf_pto=titulo.ruta_pdf_pto,
        vertices_poligono=titulo.vertices_poligono,
        area_ha=float(titulo.area_ha) if titulo.area_ha is not None else None,
        fecha_inscripcion=titulo.fecha_inscripcion,
        clasificacion=titulo.clasificacion,
        estado_titulo=titulo.estado_titulo,
        observaciones=titulo.observaciones,
        is_active=titulo.is_active,
        created_at=titulo.created_at,
        updated_at=titulo.updated_at,
        nombre_admin_creador=_full_name(admin),
        nombre_titular=_full_name(titular),
    )


@router.post("", response_model=TituloMineroOut, status_code=201)
async def create_titulo_minero(
    request: Request,
    data: TituloMineroCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(select(TituloMinero).where(TituloMinero.placa_mina == data.placa_mina))
    if res.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="placa_mina ya existe")
    titulo = TituloMinero(
        id_admin_creador=user.id,
        **data.model_dump(exclude_unset=False)
    )
    db.add(titulo)
    await db.commit()
    await db.refresh(titulo)
    await audit_durable(
        user_id=user.id,
        accion=ACTION_CREATE,
        entidad="titulos_mineros",
        entidad_id=titulo.id,
        descripcion=f"Título minero creado: {titulo.placa_mina}",
        origen_ip=get_origen_ip(request),
    )
    admin_res = await db.execute(select(User).where(User.id == titulo.id_admin_creador))
    titular_res = await db.execute(select(User).where(User.id == titulo.id_titular))
    return _build_out(titulo, admin_res.scalar_one_or_none(), titular_res.scalar_one_or_none())


@router.get("", response_model=list[TituloMineroListOut])
async def list_titulos_mineros(
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(TituloMinero)
    if not include_inactive:
        stmt = stmt.where(TituloMinero.is_active.is_(True))
    if user.rol == UserRole.admin_gfd:
        pass
    elif user.rol == UserRole.titular:
        stmt = stmt.where(TituloMinero.id_titular == user.id)
    else:
        raise HTTPException(status_code=403, detail="No autorizado")
    res = await db.execute(stmt.order_by(TituloMinero.id.desc()))
    rows = res.scalars().all()

    titular_ids = {t.id_titular for t in rows if t.id_titular is not None}
    titular_map: dict[int, User] = {}
    if titular_ids:
        u_res = await db.execute(select(User).where(User.id.in_(titular_ids)))
        for u in u_res.scalars().all():
            titular_map[u.id] = u

    return [
        TituloMineroListOut(
            id=t.id,
            placa_mina=t.placa_mina,
            nombre_proyecto=t.nombre_proyecto,
            departamento=t.departamento,
            municipio=t.municipio,
            lat=t.lat,
            lng=t.lng,
            fecha_expiracion=t.fecha_expiracion,
            id_titular=t.id_titular,
            nombre_titular=_full_name(titular_map.get(t.id_titular)) if t.id_titular else None,
        )
        for t in rows
    ]


@router.get("/{titulo_id}", response_model=TituloMineroOut)
async def get_titulo_minero(
    titulo_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")
    if user.rol == UserRole.titular and titulo.id_titular != user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    admin_res = await db.execute(select(User).where(User.id == titulo.id_admin_creador))
    titular_res = await db.execute(select(User).where(User.id == titulo.id_titular))
    return _build_out(titulo, admin_res.scalar_one_or_none(), titular_res.scalar_one_or_none())


@router.put("/{titulo_id}", response_model=TituloMineroOut)
async def update_titulo_minero(
    titulo_id: int,
    request: Request,
    data: TituloMineroUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin_gfd)),
):
    res = await db.execute(select(TituloMinero).where(TituloMinero.id == titulo_id))
    titulo = res.scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")

    changes = data.model_dump(exclude_unset=True)

    # Check placa_mina uniqueness if it's being changed
    new_placa = changes.get("placa_mina")
    if new_placa and new_placa != titulo.placa_mina:
        dup = await db.execute(select(TituloMinero).where(TituloMinero.placa_mina == new_placa))
        if dup.scalar_one_or_none():
            raise HTTPException(status_code=409, detail="placa_mina ya existe")

    for field, value in changes.items():
        setattr(titulo, field, value)

    titulo.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(titulo)

    await audit_durable(
        user_id=user.id,
        accion=ACTION_UPDATE,
        entidad="titulos_mineros",
        entidad_id=titulo.id,
        descripcion=f"Título minero actualizado: {titulo.placa_mina}",
        origen_ip=get_origen_ip(request),
    )

    admin_res = await db.execute(select(User).where(User.id == titulo.id_admin_creador))
    titular_res = await db.execute(select(User).where(User.id == titulo.id_titular))
    return _build_out(titulo, admin_res.scalar_one_or_none(), titular_res.scalar_one_or_none())
