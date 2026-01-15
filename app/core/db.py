from typing import AsyncGenerator  # Se requiere para la anotación de tipo

from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


# =========================
# ASYNC (FastAPI runtime)
# =========================

async_engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True,
)

# ✅ Sessionmaker reutilizable (lo puedes importar en audit_durable)
AsyncSessionLocal = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

# ✅ Alias explícito para dejar claro su uso desde otros módulos (ej: app/core/audit.py)
async_session_maker = AsyncSessionLocal


# FIX: El tipo de retorno debe ser AsyncGenerator,
# ya que la función usa 'yield'.
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session


# =========================
# SYNC (scripts / seeds)
# =========================

# Convert async URL -> sync URL
SYNC_DATABASE_URL = settings.DATABASE_URL.replace(
    "postgresql+asyncpg", "postgresql"
)

engine = create_engine(
    SYNC_DATABASE_URL,
    echo=False,
    future=True,
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)
