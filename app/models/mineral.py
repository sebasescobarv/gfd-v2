from __future__ import annotations

from sqlalchemy import Boolean, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Mineral(Base):
    __tablename__ = "minerales"
    __table_args__ = {"schema": "gfd"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, index=True)

    precio_referencia: Mapped[object | None] = mapped_column(Numeric(14, 4), nullable=True)
    unidad_referencia: Mapped[str | None] = mapped_column(String(20), nullable=True)
    uso_descripcion: Mapped[str | None] = mapped_column(String(255), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
