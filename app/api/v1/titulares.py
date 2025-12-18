from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.titular import TitularProfile
from app.schemas.titular import TitularCreate, TitularOut, TitularUpdate

router = APIRouter(prefix="/titulares", tags=["titulares"])


# ---------- Titular "me" (DEBE IR ANTES DE /{id_usuario}) ----------

@router.get(
    "/me",
    response_model=TitularOut,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def get_my_titular_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(TitularProfile, current_user.id)
    if not item:
        raise HTTPException(status_code=404, detail="Perfil titular no existe")
    return item


@router.patch(
    "/me",
    response_model=TitularOut,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def update_my_titular_profile(
    payload: TitularUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(TitularProfile, current_user.id)
    if not item:
        raise HTTPException(status_code=404, detail="Perfil titular no existe")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(item, k, v)

    await db.commit()
    await db.refresh(item)
    return item


# ---------- Admin CRUD ----------

@router.get(
    "",
    response_model=list[TitularOut],
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def list_titulares(db: AsyncSession = Depends(get_db)):
    stmt = select(TitularProfile).order_by(TitularProfile.id_usuario.asc())
    items = (await db.execute(stmt)).scalars().all()
    return items


@router.get(
    "/{id_usuario:int}",
    response_model=TitularOut,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def get_titular(id_usuario: int, db: AsyncSession = Depends(get_db)):
    item = await db.get(TitularProfile, id_usuario)
    if not item:
        raise HTTPException(status_code=404, detail="Titular no encontrado")
    return item


@router.post(
    "",
    response_model=TitularOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def create_titular(payload: TitularCreate, db: AsyncSession = Depends(get_db)):
    user = await db.get(User, payload.id_usuario)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario base no encontrado")

    if user.rol != UserRole.titular:
        raise HTTPException(status_code=400, detail="El usuario no tiene rol titular")

    existing = await db.get(TitularProfile, payload.id_usuario)
    if existing:
        raise HTTPException(status_code=409, detail="Perfil titular ya existe")

    item = TitularProfile(**payload.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.patch(
    "/{id_usuario:int}",
    response_model=TitularOut,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def update_titular(id_usuario: int, payload: TitularUpdate, db: AsyncSession = Depends(get_db)):
    item = await db.get(TitularProfile, id_usuario)
    if not item:
        raise HTTPException(status_code=404, detail="Titular no encontrado")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(item, k, v)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete(
    "/{id_usuario:int}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(UserRole.admin_gfd))],
)
async def delete_titular_profile(id_usuario: int, db: AsyncSession = Depends(get_db)):
    item = await db.get(TitularProfile, id_usuario)
    if not item:
        raise HTTPException(status_code=404, detail="Titular no encontrado")

    await db.delete(item)
    await db.commit()
    return None
