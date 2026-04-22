from __future__ import annotations

from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class ProduccionCruda(Base):
    __tablename__ = "produccion_cruda"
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

    fecha: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    cantidad_toneladas: Mapped[float] = mapped_column(Numeric(), nullable=False)
    observaciones: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class ProduccionMineral(Base):
    __tablename__ = "produccion_mineral"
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

    id_mineral: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.minerales.id", ondelete="RESTRICT"),
        nullable=False,
    )

    fecha: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    cantidad_gramos: Mapped[float] = mapped_column(Numeric(), nullable=False)
    observaciones: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
