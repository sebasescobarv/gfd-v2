from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.audit import audit_durable, get_origen_ip, ACTION_CREATE
from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.titulo_minero import TituloMinero
from app.schemas.titulo_minero import TituloMineroCreate, TituloMineroOut, TituloMineroListOut
router = APIRouter(prefix="/titulos-mineros", tags=["titulos-mineros"])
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
        id_titular=data.id_titular,
        placa_mina=data.placa_mina,
        nombre_proyecto=data.nombre_proyecto,
        departamento=data.departamento,
        municipio=data.municipio,
        lat=data.lat,
        lng=data.lng,
        estado_titulo=data.estado_titulo,
        licencia_ambiental=data.licencia_ambiental,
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
        estado_titulo=titulo.estado_titulo,
        observaciones=titulo.observaciones,
        is_active=titulo.is_active,
        created_at=titulo.created_at,
        updated_at=titulo.updated_at,
    )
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
    return [
        TituloMineroListOut(
            id=t.id,
            placa_mina=t.placa_mina,
            nombre_proyecto=t.nombre_proyecto,
            departamento=t.departamento,
            municipio=t.municipio,
            lat=t.lat,
            lng=t.lng,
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
        estado_titulo=titulo.estado_titulo,
        observaciones=titulo.observaciones,
        is_active=titulo.is_active,
        created_at=titulo.created_at,
        updated_at=titulo.updated_at,
    )
