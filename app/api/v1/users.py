from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import (
    audit_durable,
    get_origen_ip,
    ACTION_CREATE,
    ACTION_UPDATE,
    ACTION_ACTIVATE,
    ACTION_DEACTIVATE,
)
from app.core.db import get_db
from app.core.deps import require_role
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.schemas.user import UserOut, UserCreate, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get(
    "",
    response_model=list[UserOut],
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def list_users(db: AsyncSession = Depends(get_db)):
    stmt = select(User).order_by(User.id.asc())
    users = (await db.execute(stmt)).scalars().all()
    return users


@router.get(
    "/{user_id}",
    response_model=UserOut,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def get_user(user_id: int, db: AsyncSession = Depends(get_db)):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user


@router.post(
    "",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def create_user(
    request: Request,
    payload: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin_gfd)),
):
    # Unicidad por email
    stmt = select(User).where(User.email == payload.email)
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email ya registrado")

    # Unicidad por documento
    stmt = select(User).where(User.numero_documento == payload.numero_documento)
    if (await db.execute(stmt)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Número de documento ya registrado")

    user = User(
        nombre1=payload.nombre1,
        nombre2=payload.nombre2,
        apellido1=payload.apellido1,
        apellido2=payload.apellido2,
        tipo_documento=payload.tipo_documento,
        numero_documento=payload.numero_documento,
        email=payload.email,
        password_hash=get_password_hash(payload.password),
        rol=payload.rol,
        is_active=True,
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    await audit_durable(
        user_id=current_user.id,
        accion=ACTION_CREATE,
        entidad="usuarios",
        entidad_id=user.id,
        descripcion=f"Usuario creado: {user.email}",
        origen_ip=get_origen_ip(request),
    )
    return user


@router.patch(
    "/{user_id}",
    response_model=UserOut,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def update_user(
    request: Request,
    user_id: int,
    payload: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin_gfd)),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    data = payload.model_dump(exclude_unset=True)

    # Validar unicidad si cambian email o documento
    if "email" in data and data["email"] != user.email:
        stmt = select(User).where(User.email == data["email"])
        if (await db.execute(stmt)).scalar_one_or_none():
            raise HTTPException(status_code=409, detail="Email ya registrado")

    if "numero_documento" in data and data["numero_documento"] != user.numero_documento:
        stmt = select(User).where(User.numero_documento == data["numero_documento"])
        if (await db.execute(stmt)).scalar_one_or_none():
            raise HTTPException(status_code=409, detail="Número de documento ya registrado")

    for k, v in data.items():
        setattr(user, k, v)

    await db.commit()
    await db.refresh(user)

    await audit_durable(
        user_id=current_user.id,
        accion=ACTION_UPDATE,
        entidad="usuarios",
        entidad_id=user.id,
        descripcion=f"Usuario actualizado: {user.email}",
        origen_ip=get_origen_ip(request),
    )
    return user


@router.post(
    "/{user_id}/activate",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def activate_user(
    request: Request,
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin_gfd)),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    user.is_active = True
    await db.commit()

    await audit_durable(
        user_id=current_user.id,
        accion=ACTION_ACTIVATE,
        entidad="usuarios",
        entidad_id=user.id,
        descripcion=f"Usuario activado: {user.email}",
        origen_ip=get_origen_ip(request),
    )
    return None


@router.post(
    "/{user_id}/deactivate",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def deactivate_user(
    request: Request,
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin_gfd)),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    user.is_active = False
    await db.commit()

    await audit_durable(
        user_id=current_user.id,
        accion=ACTION_DEACTIVATE,
        entidad="usuarios",
        entidad_id=user.id,
        descripcion=f"Usuario desactivado: {user.email}",
        origen_ip=get_origen_ip(request),
    )
    return None
