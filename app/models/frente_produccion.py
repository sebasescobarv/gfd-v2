from __future__ import annotations

from datetime import datetime

from geoalchemy2 import Geometry
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class FrenteProduccion(Base):
    __tablename__ = "frentes_produccion"
    __table_args__ = {"schema": "gfd"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    id_usuario_creador: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
        nullable=False,
    )

    id_titular: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
        nullable=False,
    )

    id_titulo_minero: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
        nullable=False,
    )

    nombre: Mapped[str] = mapped_column(String(100), nullable=False)

    coordenadas: Mapped[object] = mapped_column(
        Geometry(geometry_type="POINT", srid=4326),
        nullable=False,
    )

    tipo_frente: Mapped[str | None] = mapped_column(String(50), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
