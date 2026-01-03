from __future__ import annotations

from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Produccion(Base):
    __tablename__ = "produccion"
    __table_args__ = {"schema": "gfd"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    id_operario: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
        nullable=False,
    )

    id_titulo_minero: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
        nullable=False,
    )

    id_frente_produccion: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.frentes_produccion.id", ondelete="RESTRICT"),
        nullable=False,
    )

    id_turno: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.turnos.id", ondelete="RESTRICT"),
        nullable=False,
    )

    id_mineral: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.minerales.id", ondelete="RESTRICT"),
        nullable=False,
    )

    fecha_produccion: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    cantidad_bruto: Mapped[float] = mapped_column(Numeric(), nullable=False)
    unidad_cantidad_bruto: Mapped[str] = mapped_column(String(10), nullable=False)

    cantidad_puro: Mapped[float] = mapped_column(Numeric(), nullable=False)
    unidad_cantidad_puro: Mapped[str] = mapped_column(String(10), nullable=False)

    ley_mineral: Mapped[float | None] = mapped_column(Numeric(), nullable=True)
    observaciones: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
