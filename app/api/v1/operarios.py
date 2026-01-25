from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.core.security import hash_password
from app.models.user import User, UserRole, DocumentType
from app.models.operario import OperarioProfile
from app.schemas.operario import (
    OperarioCreateByAdmin,
    OperarioCreateByTitular,
    OperarioOut,
    OperarioUpdateByTitular,
)

router = APIRouter(prefix="/operarios", tags=["operarios"])


# ---------------- Admin ----------------

@router.get(
    "",
    response_model=list[OperarioOut],
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def admin_list_operarios(db: AsyncSession = Depends(get_db)):
    stmt = select(OperarioProfile).order_by(OperarioProfile.id_usuario.asc())
    return (await db.execute(stmt)).scalars().all()


@router.get(
    "/{id_usuario:int}",
    response_model=OperarioOut,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def admin_get_operario(id_usuario: int, db: AsyncSession = Depends(get_db)):
    item = await db.get(OperarioProfile, id_usuario)
    if not item:
        raise HTTPException(status_code=404, detail="Operario no encontrado")
    return item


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
            detail=[
                {
                    "loc": ["body", "id_titular"],
                    "msg": "Titular inválido",
                    "type": "value_error",
                }
            ],
        )

    # duplicados: email/documento
    stmt = select(User).where(
        or_(
            User.email == payload.user.email,
            User.numero_documento == payload.user.numero_documento,
        )
    )
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Ya existe un usuario con ese email o documento",
        )

    try:
        # usuario base (operario)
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
        await db.flush()  # user.id

        # perfil operario
        profile = OperarioProfile(
            id_usuario=user.id,
            id_titular=payload.id_titular,
            id_titulo_principal=payload.id_titulo_principal,
        )
        db.add(profile)

        await db.commit()
        await db.refresh(profile)
        return profile

    except Exception:
        await db.rollback()
        raise


# ---------------- Titular (crea y gestiona los suyos) ----------------

@router.get(
    "/mine",
    response_model=list[OperarioOut],
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_list_my_operarios(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(OperarioProfile).where(OperarioProfile.id_titular == current_user.id)
    return (await db.execute(stmt)).scalars().all()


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
    # duplicados: email/documento
    stmt = select(User).where(
        or_(
            User.email == payload.email,
            User.numero_documento == payload.numero_documento,
        )
    )
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Ya existe un usuario con ese email o documento",
        )

    try:
        # usuario base (operario)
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
        await db.flush()  # user.id

        # perfil operario (asociado al titular actual)
        profile = OperarioProfile(
            id_usuario=user.id,
            id_titular=current_user.id,
            id_titulo_principal=payload.id_titulo_principal,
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
    for k, v in data.items():
        setattr(profile, k, v)

    await db.commit()
    await db.refresh(profile)
    return profile
