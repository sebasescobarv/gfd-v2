from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.core.security import hash_password
from app.models.user import User, UserRole, DocumentType
from app.models.operario import OperarioProfile
from app.models.titulo_minero import TituloMinero
from app.schemas.operario import (
    OperarioCreateByAdmin,
    OperarioCreateByTitular,
    OperarioOut,
    OperarioUpdateByTitular,
)


class OperarioOutNullable(BaseModel):
    """Response model para filas existentes donde id_titulo_minero puede ser NULL."""
    model_config = ConfigDict(from_attributes=True)
    id_usuario: int
    id_titular: int
    nombre: str | None = None
    nombre_titular: str | None = None
    id_titulo_minero: int | None = None
    placa_titulo_minero: str | None = None
    nombre_proyecto_minero: str | None = None
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None
    email: str | None = None
    is_active: bool | None = None
    created_at: datetime | None = None


def _profile_to_dict(
    profile: OperarioProfile,
    placa_mina: str | None,
    nombre_proyecto: str | None,
    nombre_usuario: str | None = None,
    nombre_titular: str | None = None,
    email: str | None = None,
    is_active: bool | None = None,
    created_at: datetime | None = None,
) -> dict:
    return {
        "id_usuario": profile.id_usuario,
        "id_titular": profile.id_titular,
        "nombre": nombre_usuario,
        "nombre_titular": nombre_titular,
        "id_titulo_minero": profile.id_titulo_minero,
        "placa_titulo_minero": placa_mina,
        "nombre_proyecto_minero": nombre_proyecto,
        "telefono": profile.telefono,
        "tipo_direccion": profile.tipo_direccion,
        "direccion": profile.direccion,
        "email": email,
        "is_active": is_active,
        "created_at": created_at,
    }

router = APIRouter(prefix="/operarios", tags=["operarios"])


# ---------------- Admin ----------------

@router.get(
    "",
    response_model=list[OperarioOutNullable],
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def admin_list_operarios(db: AsyncSession = Depends(get_db)):
    TitularUser = aliased(User)
    stmt = (
        select(
            OperarioProfile,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            User.nombre1,
            User.apellido1,
            TitularUser.nombre1.label("titular_nombre1"),
            TitularUser.apellido1.label("titular_apellido1"),
        )
        .join(User, User.id == OperarioProfile.id_usuario)
        .join(TitularUser, TitularUser.id == OperarioProfile.id_titular)
        .outerjoin(TituloMinero, TituloMinero.id == OperarioProfile.id_titulo_minero)
        .order_by(OperarioProfile.id_usuario.asc())
    )
    rows = (await db.execute(stmt)).all()
    return [
        _profile_to_dict(p, placa, nombre, f"{n1} {a1}", f"{tn1} {ta1}")
        for p, placa, nombre, n1, a1, tn1, ta1 in rows
    ]


@router.get(
    "/{id_usuario:int}",
    response_model=OperarioOutNullable,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def admin_get_operario(id_usuario: int, db: AsyncSession = Depends(get_db)):
    TitularUser = aliased(User)
    stmt = (
        select(
            OperarioProfile,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            User.nombre1,
            User.apellido1,
            TitularUser.nombre1.label("titular_nombre1"),
            TitularUser.apellido1.label("titular_apellido1"),
        )
        .join(User, User.id == OperarioProfile.id_usuario)
        .join(TitularUser, TitularUser.id == OperarioProfile.id_titular)
        .outerjoin(TituloMinero, TituloMinero.id == OperarioProfile.id_titulo_minero)
        .where(OperarioProfile.id_usuario == id_usuario)
    )
    row = (await db.execute(stmt)).one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Operario no encontrado")
    profile, placa_mina, nombre_proyecto, n1, a1, tn1, ta1 = row
    return _profile_to_dict(profile, placa_mina, nombre_proyecto, f"{n1} {a1}", f"{tn1} {ta1}")


@router.post(
    "",
    response_model=OperarioOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def admin_create_operario(
    payload: OperarioCreateByAdmin,
    db: AsyncSession = Depends(get_db),
):
    # Validar titular
    titular = await db.get(User, payload.id_titular)
    if not titular or titular.rol != UserRole.titular:
        raise HTTPException(
            status_code=422,
            detail=[{"loc": ["body", "id_titular"], "msg": "Titular inválido", "type": "value_error"}],
        )

    # Validar que el título pertenezca al titular indicado
    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == payload.id_titulo_minero)
        )
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")
    if titulo.id_titular != payload.id_titular:
        raise HTTPException(status_code=403, detail="No autorizado")

    # duplicados: email/documento
    stmt = select(User).where(
        or_(
            User.email == payload.user.email,
            User.numero_documento == payload.user.numero_documento,
        )
    )
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Ya existe un usuario con ese email o documento")

    try:
        user = User(
            nombre1=payload.user.nombre1,
            nombre2=payload.user.nombre2,
            apellido1=payload.user.apellido1,
            apellido2=payload.user.apellido2,
            tipo_documento=DocumentType(payload.user.tipo_documento),
            numero_documento=payload.user.numero_documento,
            email=payload.user.email,
            password_hash=hash_password(payload.user.password),
            rol=UserRole.operario,
            is_active=payload.user.is_active if payload.user.is_active is not None else True,
        )
        db.add(user)
        await db.flush()

        profile = OperarioProfile(
            id_usuario=user.id,
            id_titular=payload.id_titular,
            id_titulo_minero=payload.id_titulo_minero,
            telefono=payload.telefono,
            tipo_direccion=payload.tipo_direccion,
            direccion=payload.direccion,
        )
        db.add(profile)
        await db.commit()
        await db.refresh(profile)
        return profile

    except Exception:
        await db.rollback()
        raise


# ---------------- Operario self ----------------

@router.get(
    "/me",
    response_model=OperarioOutNullable,
    dependencies=[Depends(require_role(UserRole.operario))],
)
async def operario_get_self(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(
            OperarioProfile,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            User.nombre1,
            User.apellido1,
            User.email,
            User.is_active,
            User.created_at,
        )
        .join(User, User.id == OperarioProfile.id_usuario)
        .outerjoin(TituloMinero, TituloMinero.id == OperarioProfile.id_titulo_minero)
        .where(OperarioProfile.id_usuario == current_user.id)
    )
    row = (await db.execute(stmt)).one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Perfil de operario no encontrado")
    profile, placa_mina, nombre_proyecto, n1, a1, email, is_active, created_at = row
    return _profile_to_dict(
        profile, placa_mina, nombre_proyecto,
        nombre_usuario=f"{n1} {a1}",
        email=email,
        is_active=is_active,
        created_at=created_at,
    )


# ---------------- Titular ----------------

@router.get(
    "/mine",
    response_model=list[OperarioOutNullable],
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_list_my_operarios(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(
            OperarioProfile,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            User.nombre1,
            User.apellido1,
        )
        .join(User, User.id == OperarioProfile.id_usuario)
        .outerjoin(TituloMinero, TituloMinero.id == OperarioProfile.id_titulo_minero)
        .where(OperarioProfile.id_titular == current_user.id)
    )
    rows = (await db.execute(stmt)).all()
    return [_profile_to_dict(p, placa, nombre, f"{n1} {a1}") for p, placa, nombre, n1, a1 in rows]


@router.post(
    "/mine",
    response_model=OperarioOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_create_operario(
    payload: OperarioCreateByTitular,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Validar que el título pertenezca al titular actual
    titulo = (
        await db.execute(
            select(TituloMinero).where(TituloMinero.id == payload.id_titulo_minero)
        )
    ).scalar_one_or_none()
    if not titulo:
        raise HTTPException(status_code=404, detail="Título minero no encontrado")
    if titulo.id_titular != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    # duplicados: email/documento
    stmt = select(User).where(
        or_(
            User.email == payload.email,
            User.numero_documento == payload.numero_documento,
        )
    )
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Ya existe un usuario con ese email o documento")

    try:
        user = User(
            nombre1=payload.nombre1,
            nombre2=payload.nombre2,
            apellido1=payload.apellido1,
            apellido2=payload.apellido2,
            tipo_documento=DocumentType(payload.tipo_documento),
            numero_documento=payload.numero_documento,
            email=payload.email,
            password_hash=hash_password(payload.password),
            rol=UserRole.operario,
            is_active=True,
        )
        db.add(user)
        await db.flush()

        profile = OperarioProfile(
            id_usuario=user.id,
            id_titular=current_user.id,
            id_titulo_minero=payload.id_titulo_minero,
            telefono=payload.telefono,
            tipo_direccion=payload.tipo_direccion,
            direccion=payload.direccion,
        )
        db.add(profile)
        await db.commit()
        await db.refresh(profile)
        return profile

    except Exception:
        await db.rollback()
        raise


@router.get(
    "/mine/{id_usuario:int}",
    response_model=OperarioOutNullable,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_get_my_operario(
    id_usuario: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(
            OperarioProfile,
            TituloMinero.placa_mina,
            TituloMinero.nombre_proyecto,
            User.nombre1,
            User.apellido1,
            User.email,
            User.is_active,
            User.created_at,
        )
        .join(User, User.id == OperarioProfile.id_usuario)
        .outerjoin(TituloMinero, TituloMinero.id == OperarioProfile.id_titulo_minero)
        .where(OperarioProfile.id_usuario == id_usuario)
    )
    row = (await db.execute(stmt)).one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Operario no encontrado")
    profile, placa_mina, nombre_proyecto, n1, a1, email, is_active, created_at = row
    if profile.id_titular != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado")
    return _profile_to_dict(
        profile, placa_mina, nombre_proyecto,
        nombre_usuario=f"{n1} {a1}",
        email=email,
        is_active=is_active,
        created_at=created_at,
    )


@router.patch(
    "/mine/{id_usuario:int}",
    response_model=OperarioOut,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_update_my_operario(
    id_usuario: int,
    payload: OperarioUpdateByTitular,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    profile = await db.get(OperarioProfile, id_usuario)
    if not profile:
        raise HTTPException(status_code=404, detail="Operario no encontrado")
    if profile.id_titular != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    data = payload.model_dump(exclude_unset=True)

    if "id_titulo_minero" in data and data["id_titulo_minero"] is not None:
        titulo = (
            await db.execute(
                select(TituloMinero).where(TituloMinero.id == data["id_titulo_minero"])
            )
        ).scalar_one_or_none()
        if not titulo:
            raise HTTPException(status_code=404, detail="Título minero no encontrado")
        if titulo.id_titular != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado")

    for k, v in data.items():
        setattr(profile, k, v)

    await db.commit()
    await db.refresh(profile)
    return profile
