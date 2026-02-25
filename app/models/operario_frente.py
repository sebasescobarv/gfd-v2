from __future__ import annotations

from sqlalchemy import ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class OperarioFrente(Base):
    __tablename__ = "operarios_frentes"
    __table_args__ = {"schema": "gfd"}

    id_operario: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.usuarios.id", ondelete="CASCADE"),
        primary_key=True,
    )

    id_frente_produccion: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.frentes_produccion.id", ondelete="CASCADE"),
        primary_key=True,
    )
