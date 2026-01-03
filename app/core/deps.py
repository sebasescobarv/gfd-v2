from typing import Callable, Iterable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.jwt import decode_token
from app.models.user import User, UserRole


# Esto hace que Swagger muestre un campo para pegar el token Bearer
bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    db: AsyncSession = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> User:
    # Validación de header Authorization: Bearer <token>
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No autenticado",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials

    try:
        payload = decode_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise ValueError("Missing sub")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )

    stmt = select(User).where(User.id == int(user_id))
    user = (await db.execute(stmt)).scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=401, detail="Usuario no encontrado")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Usuario inactivo")

    return user


def require_role(role: UserRole) -> Callable:
    async def _dep(user: User = Depends(get_current_user)) -> User:
        if user.rol != role:
            raise HTTPException(status_code=403, detail="No autorizado")
        return user

    return _dep


def require_role_in(roles: Iterable[UserRole]) -> Callable:
    roles_set = set(roles)

    async def _dep(user: User = Depends(get_current_user)) -> User:
        if user.rol not in roles_set:
            raise HTTPException(status_code=403, detail="No autorizado")
        return user

    return _dep
