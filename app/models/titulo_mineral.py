from __future__ import annotations

from sqlalchemy import ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class TituloMineral(Base):
    """
    Tabla 7: Relación Título–Mineral (M:N)
    PK compuesta: (id_titulo_minero, id_mineral)
    """
    __tablename__ = "titulos_mineros_minerales"
    __table_args__ = {"schema": "gfd"}

    id_titulo_minero: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
        primary_key=True,
    )

    id_mineral: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gfd.minerales.id", ondelete="RESTRICT"),
        primary_key=True,
    )
