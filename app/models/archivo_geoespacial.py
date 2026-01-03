from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class ArchivoGeoespacial(Base):
    __tablename__ = "archivos_geoespaciales"
    __table_args__ = {"schema": "gfd"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    id_titulo_minero: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
        nullable=False,
    )

    tipo_archivo: Mapped[str] = mapped_column(String(30), nullable=False)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    ruta_url: Mapped[str] = mapped_column(String(255), nullable=False)

    fecha_carga: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    descripcion: Mapped[str | None] = mapped_column(String(255), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
