from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.operario import OperarioProfile

router = APIRouter(prefix="/titulares/operarios", tags=["titulares-operarios"])


@router.post(
    "/{id_operario:int}/deactivate",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_deactivate_operario(
    id_operario: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # validar relación operario -> titular
    prof = await db.get(OperarioProfile, id_operario)
    if not prof:
        raise HTTPException(status_code=404, detail="Operario no encontrado")

    if prof.id_titular != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    # desactivar usuario base
    user = await db.get(User, id_operario)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario base no encontrado")

    user.is_active = False
    await db.commit()
    return None


@router.post(
    "/{id_operario:int}/activate",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(UserRole.titular))],
)
async def titular_activate_operario(
    id_operario: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prof = await db.get(OperarioProfile, id_operario)
    if not prof:
        raise HTTPException(status_code=404, detail="Operario no encontrado")

    if prof.id_titular != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado")

    user = await db.get(User, id_operario)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario base no encontrado")

    user.is_active = True
    await db.commit()
    return None
